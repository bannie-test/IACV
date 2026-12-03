import { useEffect, useRef } from 'react'

/**
 * Inline contenteditable field. The DOM owns the text while focused so the caret
 * never jumps; outside changes (language switch, import, undo) are synced on blur.
 */
export default function Editable({ value, onChange, as: Tag = 'span', multiline = false, className = '', placeholder = '' }) {
  const ref = useRef(null)
  const focused = useRef(false)

  useEffect(() => {
    if (!focused.current && ref.current && ref.current.innerText !== value) ref.current.innerText = value ?? ''
  }, [value])

  return (
    <Tag
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      data-placeholder={placeholder}
      className={['ef', multiline && 'ef--multiline', !value && 'ef--empty', className].filter(Boolean).join(' ')}
      onFocus={() => (focused.current = true)}
      onBlur={() => {
        focused.current = false
        if (ref.current.innerText !== value) ref.current.innerText = value ?? ''
      }}
      onInput={(e) => onChange(e.currentTarget.innerText.replace(/\n$/, ''))}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !multiline) {
          e.preventDefault()
          e.currentTarget.blur()
        }
      }}
      onPaste={(e) => {
        // paste as plain text so styling from other documents doesn't leak in
        e.preventDefault()
        const text = e.clipboardData.getData('text/plain')
        document.execCommand('insertText', false, multiline ? text : text.replace(/\s*\n\s*/g, ' '))
      }}
    />
  )
}
