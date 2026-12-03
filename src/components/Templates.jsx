import { NameBlock, Contacts, Avatar, Summary, Skills, Experience, Projects, Education } from './sections'

export const TEMPLATES = [
  { id: 'classic', name: 'Classic', hint: 'Your original layout' },
  { id: 'modern', name: 'Modern', hint: 'Coloured sidebar, two columns' },
  { id: 'minimal', name: 'Minimal', hint: 'Centered, serif, ink only' },
  { id: 'compact', name: 'Compact', hint: 'Dense one-pager' },
]

export function CvPage({ template }) {
  if (template === 'modern') {
    return (
      <div className="page tpl-modern">
        <aside className="sidebar">
          <Avatar />
          <Contacts />
          <Skills />
          <Education />
        </aside>
        <main className="main">
          <div className="header">
            <NameBlock />
          </div>
          <Summary />
          <Experience />
          <Projects />
        </main>
      </div>
    )
  }
  return (
    <div className={`page tpl-${template}`}>
      <div className="header">
        <div className="header-left">
          <NameBlock />
          <Contacts />
        </div>
        <Avatar />
      </div>
      <Summary />
      <Skills />
      <Experience />
      <Projects />
      <Education />
    </div>
  )
}
