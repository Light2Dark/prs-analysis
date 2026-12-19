import type { FeeLine } from '../feeLines.ts'
import { HelpButton } from './HelpButton.tsx'

interface FeeLinesProps {
  lines: FeeLine[]
  idPrefix: string
}

export function FeeLines({ lines, idPrefix }: FeeLinesProps) {
  return (
    <>
      {lines.map((line, i) => {
        if (line.kind === 'heading') {
          return (
            <div className="fee-heading" key={i}>
              {line.text}
            </div>
          )
        }
        if (line.kind === 'note') {
          return <p key={i}>{line.text}</p>
        }
        if (line.kind === 'links') {
          return (
            <div className="fee-links" key={i}>
              {line.items.map(([text, url]) => (
                <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                  {text} ↗
                </a>
              ))}
            </div>
          )
        }
        return (
          <div className="fee-row field" style={{ marginTop: 0 }} key={i}>
            <div className="field-title">
              {line.label}
              {line.tip ? <HelpButton label={line.label} tip={line.tip} id={idPrefix + 'Tip' + i} /> : null}
            </div>
            <strong className={line.muted ? 'muted-fee' : undefined}>{line.value}</strong>
          </div>
        )
      })}
    </>
  )
}
