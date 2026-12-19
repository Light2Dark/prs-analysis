import { useEffect, useRef } from 'react'
import { bindHelp } from '../help.ts'

interface HelpButtonProps {
  label: string
  tip: string
  id: string
}

function useHelp() {
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!buttonRef.current) return
    return bindHelp(buttonRef.current)
  }, [])

  return buttonRef
}

export function HelpButton({ label, tip, id }: HelpButtonProps) {
  const buttonRef = useHelp()

  return (
    <>
      <button ref={buttonRef} type="button" className="info" aria-label={'More about ' + label} aria-describedby={id}>
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        >
          <circle cx="10" cy="10" r="8" />
          <path d="M10 9v5M10 6v.2" />
        </svg>
      </button>
      <span role="tooltip" id={id}>
        {tip}
      </span>
    </>
  )
}

export function HelpLabel({ label, tip, id }: HelpButtonProps) {
  const buttonRef = useHelp()

  return (
    <>
      <button ref={buttonRef} type="button" className="info label-tip" aria-label={'More about ' + label} aria-describedby={id}>
        {label}
      </button>
      <span role="tooltip" id={id}>
        {tip}
      </span>
    </>
  )
}
