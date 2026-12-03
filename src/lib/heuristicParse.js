import { DEFAULT_TITLES } from './cvModel'

// Section heading keywords (English + Vietnamese). Matched against short lines only.
const HEADINGS = {
  summary: /^(professional\s+)?(summary|profile|about( me)?|objective|career objective|introduction)$|^(giới thiệu|tóm tắt|mục tiêu)/i,
  skills: /^(core\s+|technical\s+|key\s+)?(skills?|competencies|expertise|technologies|tools)( & tools| and tools)?$|^kỹ năng/i,
  experience: /^(work\s+|professional\s+)?(experience|employment( history)?|work history|career history)$|^kinh nghiệm/i,
  projects: /^(key\s+|personal\s+)?projects?( portfolio| experience)?$|^dự án/i,
  education: /^(education|certifications?|certificates?|qualifications|education\s*(&|and)\s*certifications?|languages)$|^(học vấn|chứng chỉ|bằng cấp|trình độ)/i,
}

const MONTH = '(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?|tháng\\s*\\d{1,2}'
const DATE = `(?:(?:${MONTH})\\s*[/.,-]?\\s*)?(?:\\d{1,2}\\s*[/.-]\\s*)?\\d{4}`
const RANGE = new RegExp(`(${DATE})\\s*(?:[-–—~]|to|đến)\\s*(${DATE}|present|now|current|nay|hiện tại|hiện nay)`, 'i')
const BULLET = /^[•●▪◦‣∙·\-–*✓✔➢►]\s*/
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/
const PHONE = /(\+?\d[\d\s().-]{7,}\d)/
const URL = /(https?:\/\/\S+|(?:www\.)?(?:linkedin|github)\.com\/\S+)/i
const BIRTH = /\b\d{1,2}[/.-]\d{1,2}[/.-](19|20)\d{2}\b/
const META = /^(team(?:\s*size)?|client|customer|tools?|technolog(?:y|ies)|tech stack|quy mô|khách hàng|công cụ)\s*:/i

function headingOf(line) {
  const t = line.text.replace(/[:：]$/, '').trim()
  if (t.length > 45 || t.split(' ').length > 6) return null
  for (const [key, re] of Object.entries(HEADINGS)) if (re.test(t)) return key
  return null
}

function contactFrom(text) {
  const out = []
  let rest = text
  const take = (re, icon) => {
    const m = rest.match(re)
    if (m) {
      out.push({ icon, text: m[0].trim() })
      rest = rest.replace(m[0], ' ')
    }
  }
  take(EMAIL, '✉')
  take(URL, '🔗')
  take(BIRTH, '🎂')
  take(PHONE, '☎')
  if (!out.length) return { contacts: out, rest: text.trim() }
  // drop the icons / separators that sat between the contact items
  rest = rest.replace(/[|,•·]/g, ' ').replace(/[^\p{L}\p{N}\s&().'-]/gu, ' ').replace(/\s+/g, ' ').trim()
  return { contacts: out, rest }
}

function splitDate(text) {
  const m = text.match(RANGE)
  if (!m) return { text: text.replace(/\s*\|\s*/g, ' — ').trim(), date: '' }
  const rest = text
    .replace(m[0], ' ')
    .replace(/[()]/g, ' ')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' — ')
    .replace(/\s+/g, ' ')
    .replace(/[\s,|—-]+$/, '')
    .trim()
  return { text: rest, date: m[0].trim() }
}

/**
 * Offline, rule-based CV parser. Good enough for most single-column CVs;
 * anything it can't classify ends up in the summary so nothing is lost.
 */
export function heuristicParse(lines, lang = 'en') {
  const titles = { ...DEFAULT_TITLES[lang] }
  const buckets = { header: [], summary: [], skills: [], experience: [], projects: [], education: [] }
  let current = 'header'
  for (const line of lines) {
    const h = headingOf(line)
    if (h) {
      current = h
      titles[h] = line.text.replace(/[:：]$/, '').trim()
      continue
    }
    buckets[current].push(line.text)
  }

  // ── Header: name, title, contacts
  const contacts = []
  const headerText = []
  for (const text of buckets.header) {
    const { contacts: c, rest } = contactFrom(text)
    contacts.push(...c)
    if (rest && !(c.length && rest.length < 4)) headerText.push(rest)
  }
  const name = headerText.shift() || ''
  const title = headerText.length && headerText[0].length < 80 ? headerText.shift() : ''
  const summaryExtra = headerText.join(' ')

  // ── Summary
  const summary = [summaryExtra, buckets.summary.join(' ')].filter(Boolean).join('\n').trim()

  // ── Skills: "Label: value" → grid rows, otherwise one value per line
  const skills = []
  for (const raw of buckets.skills) {
    const text = raw.replace(BULLET, '')
    const m = text.match(/^([^:|]{2,40}):\s*(.+)$/) || text.match(/^([^|]{2,40}?)\s*\|\s*(.+)$/)
    if (m) skills.push({ label: m[1].trim(), value: m[2].trim() })
    else if (skills.length && !BULLET.test(raw) && (/^[a-z,]/.test(text) || /[,;&/-]$/.test(skills[skills.length - 1].value)))
      skills[skills.length - 1].value += ' ' + text
    else skills.push({ label: '', value: text })
  }
  const allLabelled = skills.length && skills.filter((s) => s.label).length >= skills.length / 2
  const skillGroups = skills.length
    ? [{ title: titles.skills, layout: allLabelled ? 'grid' : 'row', skills }]
    : []

  // ── Experience: a line with a date range starts a job; following lines are details
  const experience = []
  for (const raw of buckets.experience) {
    const { text, date } = splitDate(raw)
    const isBullet = BULLET.test(raw)
    if (date && !isBullet) {
      experience.push({ title: text, date, details: [] })
    } else if (!experience.length) {
      experience.push({ title: text, date: '', details: [] })
    } else {
      const job = experience[experience.length - 1]
      if (!job.title && !isBullet) job.title = text
      else if (!isBullet && job.details.length === 0 && text.length < 60 && !/[.]$/.test(text))
        job.title = job.title ? `${job.title} — ${text}` : text
      else if (isBullet || !job.details.length) job.details.push(raw.replace(BULLET, ''))
      else job.details[job.details.length - 1] += ' ' + text
    }
  }

  // ── Projects
  const projects = []
  let lastWasBullet = false
  for (const raw of buckets.projects) {
    const isBullet = BULLET.test(raw)
    const { text, date } = splitDate(raw)
    let proj = projects[projects.length - 1]
    const startsNew = !proj || (date && !isBullet) || (!isBullet && lastWasBullet && !META.test(raw))
    if (startsNew) {
      proj = { name: text, date, team: '', client: '', tools: '', description: '', respTitle: titles.respTitle, responsibilities: [] }
      projects.push(proj)
    } else if (META.test(raw)) {
      for (const part of raw.split('|')) {
        const m = part.trim().match(/^([^:]+):\s*(.*)$/)
        if (!m) continue
        const k = m[1].toLowerCase()
        if (/team|quy mô/.test(k)) proj.team = m[2].trim()
        else if (/client|customer|khách/.test(k)) proj.client = m[2].trim()
        else proj.tools = m[2].trim()
      }
    } else if (isBullet) {
      proj.responsibilities.push(raw.replace(BULLET, ''))
    } else if (/^(responsibilities|role|trách nhiệm|vai trò)\s*:?$/i.test(text)) {
      proj.respTitle = text.replace(/:$/, '')
    } else if (proj.responsibilities.length) {
      proj.responsibilities[proj.responsibilities.length - 1] += ' ' + text
    } else {
      proj.description = proj.description ? `${proj.description} ${text}` : text
    }
    lastWasBullet = isBullet
  }

  // ── Education: a non-indented line starts an item, the next one is its detail
  const education = []
  for (const raw of buckets.education) {
    const text = raw.replace(BULLET, '').replace(/\s*\|\s*/g, ' — ')
    const last = education[education.length - 1]
    if (last && !last.detail && (RANGE.test(text) || /\b(19|20)\d{2}\b/.test(text) || text.length > 50))
      last.detail = text
    else education.push({ name: text, detail: '' })
  }

  return { name, title, contacts, summary, sectionTitles: titles, skillGroups, experience, projects, education }
}
