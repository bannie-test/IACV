import { useRef } from 'react'
import Editable from './Editable'
import { AddButton, DeleteButton, DupButton, Handle, useReorder } from './controls'
import { useCv } from './CvContext'
import { uid } from '../lib/uid'
import { cloneWithNewIds, moveItem, DEFAULT_TITLES } from '../lib/cvModel'

const removeById = (arr, id) => {
  const i = arr.findIndex((x) => x.id === id)
  if (i !== -1) arr.splice(i, 1)
}
const duplicateById = (arr, id) => {
  const i = arr.findIndex((x) => x.id === id)
  if (i !== -1) arr.splice(i + 1, 0, cloneWithNewIds(arr[i]))
}

function SectionTitle({ k }) {
  const { cv, edit } = useCv()
  return (
    <Editable as="div" className="section-title" value={cv.sectionTitles[k]} onChange={(v) => edit((d) => (d.sectionTitles[k] = v))} />
  )
}

// ── Header pieces ────────────────────────────────────────────
export function NameBlock() {
  const { cv, edit } = useCv()
  return (
    <div className="name-block">
      <Editable as="h1" value={cv.name} onChange={(v) => edit((d) => (d.name = v))} placeholder="Your name" />
      <Editable as="div" className="title" value={cv.title} onChange={(v) => edit((d) => (d.title = v))} placeholder="Job title" />
    </div>
  )
}

export function Contacts() {
  const { cv, edit } = useCv()
  const { handle, target } = useReorder('contacts', (a, b) => edit((d) => moveItem(d.contacts, a, b)))
  return (
    <div className="contacts">
      {cv.contacts.map((c, i) => (
        <span key={c.id} className="contact-item" {...target(i)}>
          <Handle {...handle(i)} />
          <Editable className="contact-icon" value={c.icon} onChange={(v) => edit((d) => (d.contacts[i].icon = v))} />
          <Editable value={c.text} onChange={(v) => edit((d) => (d.contacts[i].text = v))} />
          <DeleteButton onClick={() => edit((d) => removeById(d.contacts, c.id))} />
        </span>
      ))}
      <AddButton label="Contact" onClick={() => edit((d) => d.contacts.push({ id: uid(), icon: '✉', text: 'email@example.com' }))} />
    </div>
  )
}

export function Avatar() {
  const { avatar, showAvatar, setAvatar } = useCv()
  const input = useRef(null)
  if (!showAvatar) return null
  const onFile = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setAvatar(reader.result)
    reader.readAsDataURL(file)
  }
  return (
    <div className="avatar-wrap" title="Click to change photo" onClick={() => input.current.click()}>
      <img src={avatar} alt="Profile" />
      <div className="avatar-overlay no-print">📷</div>
      <input ref={input} type="file" accept="image/*" hidden onChange={onFile} />
    </div>
  )
}

// ── Summary ──────────────────────────────────────────────────
export function Summary() {
  const { cv, edit } = useCv()
  return (
    <div className="section summary">
      <SectionTitle k="summary" />
      <Editable as="p" multiline value={cv.summary} onChange={(v) => edit((d) => (d.summary = v))} placeholder="Summary" />
    </div>
  )
}

// ── Skills ───────────────────────────────────────────────────
export function Skills() {
  const { cv, edit } = useCv()
  const groups = useReorder('skill-groups', (a, b) => edit((d) => moveItem(d.skillGroups, a, b)))
  // skills can be dragged between groups: positions are [groupIndex, skillIndex]
  const skills = useReorder('skills', ([ga, sa], [gb, sb]) =>
    edit((d) => {
      const [item] = d.skillGroups[ga].skills.splice(sa, 1)
      d.skillGroups[gb].skills.splice(sb, 0, item)
    }),
  )
  const setAll = (layout) => edit((d) => d.skillGroups.forEach((g) => (g.layout = layout)))

  return (
    <div className="skills-block">
      {cv.skillGroups.map((g, gi) => (
        <div key={g.id} className="section skill-group" {...groups.target(gi)}>
          <div className="group-head">
            <Handle {...groups.handle(gi)} />
            <Editable as="div" className="section-title" value={g.title} onChange={(v) => edit((d) => (d.skillGroups[gi].title = v))} />
            <div className="seg no-print">
              {['grid', 'row'].map((l) => (
                <button key={l} type="button" className={g.layout === l ? 'active' : ''} onClick={() => edit((d) => (d.skillGroups[gi].layout = l))}>
                  {l === 'grid' ? 'Grid' : 'Row'}
                </button>
              ))}
            </div>
            <DupButton title="Duplicate group" onClick={() => edit((d) => duplicateById(d.skillGroups, g.id))} />
            <DeleteButton title="Delete group" onClick={() => edit((d) => removeById(d.skillGroups, g.id))} />
          </div>

          <div className={`skills-${g.layout}`} {...(g.skills.length ? {} : skills.target([gi, 0]))}>
            {g.skills.map((s, si) => (
              <div key={s.id} className="skill-row" {...skills.target([gi, si])}>
                <Handle {...skills.handle([gi, si])} />
                {g.layout === 'grid' && (
                  <Editable className="skill-label" value={s.label} onChange={(v) => edit((d) => (d.skillGroups[gi].skills[si].label = v))} placeholder="Category" />
                )}
                <Editable className="skill-value" value={s.value} onChange={(v) => edit((d) => (d.skillGroups[gi].skills[si].value = v))} placeholder="Skills" />
                <DeleteButton onClick={() => edit((d) => removeById(d.skillGroups[gi].skills, s.id))} />
                <DupButton onClick={() => edit((d) => duplicateById(d.skillGroups[gi].skills, s.id))} />
              </div>
            ))}
          </div>
          <AddButton
            label="Skill"
            onClick={() => edit((d) => d.skillGroups[gi].skills.push({ id: uid(), label: 'Skill Category', value: 'Tool, Tool, Tool' }))}
          />
        </div>
      ))}
      <div className="no-print skills-actions">
        <AddButton
          label="Skill Group"
          onClick={() =>
            edit((d) => d.skillGroups.push({ id: uid(), title: d.sectionTitles.skills, layout: 'grid', skills: [] }))
          }
        />
        <span className="muted">All groups:</span>
        <button type="button" className="link-btn" onClick={() => setAll('grid')}>Grid</button>
        <button type="button" className="link-btn" onClick={() => setAll('row')}>Row</button>
      </div>
    </div>
  )
}

// ── Experience ───────────────────────────────────────────────
export function Experience() {
  const { cv, edit } = useCv()
  const { handle, target } = useReorder('experience', (a, b) => edit((d) => moveItem(d.experience, a, b)))
  return (
    <div className="section">
      <SectionTitle k="experience" />
      {cv.experience.map((job, i) => (
        <div key={job.id} className="job-item" {...target(i)}>
          <div className="job">
            <Handle {...handle(i)} />
            <Editable className="job-title" value={job.title} onChange={(v) => edit((d) => (d.experience[i].title = v))} placeholder="Role — Company" />
            <Editable className="job-date" value={job.date} onChange={(v) => edit((d) => (d.experience[i].date = v))} placeholder="Dates" />
            <DeleteButton onClick={() => edit((d) => removeById(d.experience, job.id))} />
            {job.details == null && (
              <button type="button" className="link-btn no-print" onClick={() => edit((d) => (d.experience[i].details = ''))}>
                + details
              </button>
            )}
          </div>
          {job.details != null && (
            <Editable as="div" multiline className="job-details" value={job.details} onChange={(v) => edit((d) => (d.experience[i].details = v))} placeholder="One point per line" />
          )}
        </div>
      ))}
      <AddButton label="Job" block onClick={() => edit((d) => d.experience.push({ id: uid(), title: 'Job Title — Company', date: 'Month Year – Present', details: null }))} />
    </div>
  )
}

// ── Projects ─────────────────────────────────────────────────
function ProjectCard({ p, i, handleProps }) {
  const { edit } = useCv()
  const set = (k) => (v) => edit((d) => (d.projects[i][k] = v))
  const resp = useReorder(`resp-${p.id}`, (a, b) => edit((d) => moveItem(d.projects[i].responsibilities, a, b)))
  return (
    <div className="project">
      <div className="project-header">
        <Handle {...handleProps} />
        <Editable className="project-name" value={p.name} onChange={set('name')} placeholder="Project name" />
        <Editable className="project-date" value={p.date} onChange={set('date')} placeholder="Dates" />
        <DeleteButton onClick={() => edit((d) => removeById(d.projects, p.id))} />
        <DupButton onClick={() => edit((d) => duplicateById(d.projects, p.id))} />
      </div>
      {(p.team || p.client || p.tools) ? (
        <div className="project-meta">
          <span>Team:&nbsp;<Editable value={p.team} onChange={set('team')} /></span>
          <span className="project-meta-sep">|</span>
          <span>Client:&nbsp;<Editable value={p.client} onChange={set('client')} /></span>
          <span className="project-meta-sep">|</span>
          <span>Tools:&nbsp;<Editable value={p.tools} onChange={set('tools')} /></span>
        </div>
      ) : (
        <button type="button" className="link-btn no-print" onClick={() => edit((d) => Object.assign(d.projects[i], { team: '0', client: 'Client', tools: 'Tool' }))}>
          + team / client / tools
        </button>
      )}
      <Editable as="div" multiline className="project-desc" value={p.description} onChange={set('description')} placeholder="Short description" />
      <Editable as="div" className="resp-title" value={p.respTitle} onChange={set('respTitle')} />
      <ul className="resp-list">
        {p.responsibilities.map((r, ri) => (
          <li key={r.id} {...resp.target(ri)}>
            <Handle {...resp.handle(ri)} />
            <Editable multiline value={r.text} onChange={(v) => edit((d) => (d.projects[i].responsibilities[ri].text = v))} />
            <DeleteButton onClick={() => edit((d) => removeById(d.projects[i].responsibilities, r.id))} />
          </li>
        ))}
      </ul>
      <AddButton label="Responsibility" onClick={() => edit((d) => d.projects[i].responsibilities.push({ id: uid(), text: 'New responsibility.' }))} />
    </div>
  )
}

export function Projects() {
  const { cv, edit, lang } = useCv()
  const { handle, target } = useReorder('projects', (a, b) => edit((d) => moveItem(d.projects, a, b)))
  return (
    <div className="section">
      <SectionTitle k="projects" />
      {cv.projects.map((p, i) => (
        <div key={p.id} {...target(i)}>
          <ProjectCard p={p} i={i} handleProps={handle(i)} />
        </div>
      ))}
      <AddButton
        label="Project"
        block
        onClick={() =>
          edit((d) =>
            d.projects.push({
              id: uid(),
              name: 'Project Name',
              date: 'Month Year – Month Year',
              team: '0',
              client: 'Client',
              tools: 'Tool, Tool',
              description: 'Short project description.',
              respTitle: DEFAULT_TITLES[lang].respTitle,
              responsibilities: [{ id: uid(), text: 'Describe your contribution here.' }],
            }),
          )
        }
      />
    </div>
  )
}

// ── Education ────────────────────────────────────────────────
export function Education() {
  const { cv, edit } = useCv()
  const { handle, target } = useReorder('education', (a, b) => edit((d) => moveItem(d.education, a, b)))
  return (
    <div className="section">
      <SectionTitle k="education" />
      {cv.education.map((e, i) => (
        <div key={e.id} className="edu-item" {...target(i)}>
          <div className="edu-name">
            <Handle {...handle(i)} />
            <Editable value={e.name} onChange={(v) => edit((d) => (d.education[i].name = v))} placeholder="Qualification" />
            <DeleteButton onClick={() => edit((d) => removeById(d.education, e.id))} />
          </div>
          <Editable as="div" className="edu-detail" value={e.detail} onChange={(v) => edit((d) => (d.education[i].detail = v))} placeholder="Institution, year" />
        </div>
      ))}
      <AddButton label="Certificate / Degree" block onClick={() => edit((d) => d.education.push({ id: uid(), name: 'Certification / Degree', detail: 'Institution, Year' }))} />
    </div>
  )
}
