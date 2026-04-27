import { useState, useRef, useEffect } from 'react'
import styles from './EditableName.module.css'

interface Props {
  name: string
  onChange: (name: string) => void
  className?: string
}

export default function EditableName({ name, onChange, className = '' }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(name)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setDraft(name)
  }, [name])

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  const save = () => {
    const trimmed = draft.trim()
    if (trimmed) onChange(trimmed)
    else setDraft(name)
    setEditing(false)
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        className={`${styles.input} ${className}`}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save()
          if (e.key === 'Escape') {
            setDraft(name)
            setEditing(false)
          }
        }}
        maxLength={20}
        aria-label="Edit player name"
      />
    )
  }

  return (
    <button
      className={`${styles.nameBtn} ${className}`}
      onClick={() => setEditing(true)}
      title="Click to edit name"
      aria-label={`Player name: ${name}. Click to edit.`}
    >
      <span className={styles.nameText}>{name}</span>
      <span className={styles.editIcon} aria-hidden="true">✏️</span>
    </button>
  )
}
