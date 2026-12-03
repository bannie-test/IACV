import { useRef } from 'react'

export function AddButton({ label = 'Add', block = false, onClick }) {
  return (
    <button type="button" className={`add-btn no-print${block ? ' section-add-btn' : ''}`} onClick={(e) => { e.stopPropagation(); onClick() }}>
      + {label}
    </button>
  )
}

export function DeleteButton({ onClick, title = 'Delete' }) {
  return (
    <button type="button" className="delete-btn no-print" title={title} onClick={(e) => { e.stopPropagation(); onClick() }}>
      ×
    </button>
  )
}

export function DupButton({ onClick, title = 'Duplicate' }) {
  return (
    <button type="button" className="dup-btn no-print" title={title} onClick={(e) => { e.stopPropagation(); onClick() }}>
      ⎘
    </button>
  )
}

// Shared drag state: which list the dragged item came from and where.
let dragging = null

/**
 * Drag-to-reorder via a small handle (so dragging never fights with text editing).
 * `group` names the list family; items can only be dropped within the same family.
 * `onMove(from, to)` receives the opaque positions passed to `handle`/`target`.
 */
export function useReorder(group, onMove) {
  const over = useRef(null)
  return {
    handle: (pos) => ({
      className: 'drag-handle no-print',
      title: 'Drag to reorder',
      draggable: true,
      onDragStart: (e) => {
        e.stopPropagation()
        dragging = { group, pos }
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', group)
        const row = e.currentTarget.closest('[data-drop]')
        if (row) e.dataTransfer.setDragImage(row, 10, 10)
      },
      onDragEnd: () => (dragging = null),
    }),
    target: (pos) => ({
      'data-drop': group,
      onDragOver: (e) => {
        if (dragging?.group !== group) return
        e.preventDefault()
        e.stopPropagation()
        if (over.current !== e.currentTarget) {
          over.current?.classList.remove('drop-over')
          over.current = e.currentTarget
          e.currentTarget.classList.add('drop-over')
        }
      },
      onDragLeave: (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove('drop-over')
      },
      onDrop: (e) => {
        e.currentTarget.classList.remove('drop-over')
        over.current = null
        if (dragging?.group !== group) return
        e.preventDefault()
        e.stopPropagation()
        onMove(dragging.pos, pos)
        dragging = null
      },
    }),
  }
}

export function Handle(props) {
  return <span {...props}>⋮⋮</span>
}
