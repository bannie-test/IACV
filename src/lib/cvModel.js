import { uid } from './uid'
import { viData } from '../data/cvDataVi'
import { enData } from '../data/cvDataEn'

export const LANGS = ['vi', 'en']

export const DEFAULT_TITLES = {
  vi: {
    summary: 'Giới Thiệu Bản Thân',
    skills: 'Kỹ Năng Chuyên Môn',
    experience: 'Kinh Nghiệm Làm Việc',
    projects: 'Dự Án',
    education: 'Học Vấn & Chứng Chỉ',
    respTitle: 'Trách nhiệm',
  },
  en: {
    summary: 'Professional Summary',
    skills: 'Core Skills',
    experience: 'Work Experience',
    projects: 'Project Portfolio',
    education: 'Education & Certifications',
    respTitle: 'Responsibilities',
  },
}

const str = (v) => (v == null ? '' : String(v))

/** Bring any CV-shaped object (seed data, imported JSON, AI output) into the editor's shape. */
export function normalizeCv(raw = {}, lang = 'en') {
  const t = DEFAULT_TITLES[lang] || DEFAULT_TITLES.en
  const titles = { ...t, ...(raw.sectionTitles || {}) }
  delete titles.respTitle

  let skillGroups = Array.isArray(raw.skillGroups) ? raw.skillGroups : null
  if (!skillGroups) {
    const skills = Array.isArray(raw.skills) ? raw.skills : []
    skillGroups = skills.length ? [{ title: titles.skills, layout: 'grid', skills }] : []
  }

  return {
    name: str(raw.name),
    title: str(raw.title),
    sectionTitles: titles,
    contacts: (raw.contacts || []).map((c) => ({ id: uid(), icon: str(c.icon), text: str(c.text) })),
    summary: str(raw.summary),
    skillGroups: skillGroups.map((g) => ({
      id: uid(),
      title: str(g.title) || titles.skills,
      layout: g.layout === 'row' ? 'row' : 'grid',
      skills: (g.skills || []).map((s) => ({ id: uid(), label: str(s.label), value: str(s.value) })),
    })),
    experience: (raw.experience || []).map((e) => ({
      id: uid(),
      title: str(e.title),
      date: str(e.date),
      details: (Array.isArray(e.details) ? e.details.join('\n') : str(e.details)).trim() || null,
    })),
    projects: (raw.projects || []).map((p) => ({
      id: uid(),
      name: str(p.name),
      date: str(p.date),
      team: str(p.team),
      client: str(p.client),
      tools: str(p.tools),
      description: str(p.description),
      respTitle: str(p.respTitle) || t.respTitle,
      responsibilities: (p.responsibilities || []).map((r) => ({
        id: uid(),
        text: typeof r === 'string' ? r : str(r.text),
      })),
    })),
    education: (raw.education || []).map((e) => ({ id: uid(), name: str(e.name), detail: str(e.detail) })),
  }
}

export function myDefaultCv(lang) {
  return normalizeCv(lang === 'vi' ? viData(uid) : enData(uid), lang)
}

export function blankCv(lang) {
  const t = DEFAULT_TITLES[lang]
  return normalizeCv(
    {
      name: lang === 'vi' ? 'HỌ VÀ TÊN' : 'YOUR NAME',
      title: lang === 'vi' ? 'Vị trí ứng tuyển' : 'Job Title',
      contacts: [{ icon: '✉', text: 'email@example.com' }, { icon: '☎', text: '0000 000 000' }],
      summary: lang === 'vi' ? 'Giới thiệu ngắn về bản thân.' : 'A short professional summary.',
      skillGroups: [{ title: t.skills, layout: 'grid', skills: [{ label: 'Category', value: 'Skill, Skill' }] }],
      experience: [{ title: 'Job Title — Company', date: 'Month Year – Present' }],
      projects: [],
      education: [{ name: 'Degree / Certificate', detail: 'Institution, Year' }],
    },
    lang,
  )
}

/** Strip ids so the CV can be exported / sent somewhere cleanly. */
export function stripIds(value) {
  if (Array.isArray(value)) return value.map(stripIds)
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) if (k !== 'id') out[k] = stripIds(v)
    return out
  }
  return value
}

/** Deep copy with fresh ids (used by duplicate buttons). */
export function cloneWithNewIds(value) {
  if (Array.isArray(value)) return value.map(cloneWithNewIds)
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) out[k] = k === 'id' ? uid() : cloneWithNewIds(v)
    return out
  }
  return value
}

export function moveItem(arr, from, to) {
  if (from === to || from < 0 || to < 0 || from >= arr.length || to >= arr.length) return
  const [item] = arr.splice(from, 1)
  arr.splice(to, 0, item)
}
