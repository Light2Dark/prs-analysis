import { useRef, type ComponentProps, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import * as Select from '@radix-ui/react-select'
import { providerIcons } from './providers.tsx'

function PickerTrigger(props: ComponentProps<typeof Select.Trigger>) {
  const pressed = useRef(false)
  return (
    <Select.Trigger
      {...props}
      onPointerDown={event => {
        pressed.current = event.pointerType !== 'mouse'
      }}
      onPointerCancel={() => {
        pressed.current = false
      }}
      onClick={event => {
        // A touch dismissing the menu can send its click to the newly exposed trigger.
        if (event.detail > 0 && !pressed.current) event.preventDefault()
        pressed.current = false
      }}
    />
  )
}

function Chevron({ up = false }: { up?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={up ? 'M4 10l4-4 4 4' : 'M4 6l4 4 4-4'} />
    </svg>
  )
}

const iconSvg = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  'aria-hidden': 'true',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round'
} as const

const categoryIcons: Record<string, () => ReactNode> = {
  Aggressive: () => (
    <svg className="category-icon" {...iconSvg}>
      <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
    </svg>
  ),
  Moderate: () => (
    <svg className="category-icon" {...iconSvg}>
      <path d="M12 3v18M7 21h10M4 7h16" />
      <path d="M7 7 4 13h6L7 7ZM17 7l-3 6h6l-3-6Z" />
    </svg>
  ),
  Cautious: () => (
    <svg className="category-icon" {...iconSvg}>
      <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  'Target Date': () => (
    <svg className="category-icon" {...iconSvg}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </svg>
  ),
  'Non-core': () => (
    <svg className="category-icon" {...iconSvg}>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </svg>
  )
}

export interface PickerOption {
  value: string
  label: string
}

interface PickerSelectProps {
  id: string
  label: string
  value: string
  options: PickerOption[]
  onValueChange: (value: string) => void
  className?: string
}

export function PickerSelect({ id, label, value, options, onValueChange, className }: PickerSelectProps) {
  const selected = options.find(option => option.value === value) ?? options[0]
  return (
    <Select.Root value={value} onValueChange={onValueChange}>
      <PickerTrigger id={id} className={className ? 'picker ' + className : 'picker'} aria-label={label}>
        <Select.Value>{selected?.label}</Select.Value>
        <Select.Icon className="picker-icon">
          <Chevron />
        </Select.Icon>
      </PickerTrigger>
      <Select.Portal>
        <Select.Content position="popper" sideOffset={5} collisionPadding={10} className="pick-menu">
          <Select.ScrollUpButton className="pick-scroll">
            <Chevron up />
          </Select.ScrollUpButton>
          <Select.Viewport>
            {options.map(option => (
              <Select.Item className="pick-choice" key={option.value} value={option.value} textValue={option.label}>
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator className="pick-check">✓</Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="pick-scroll">
            <Chevron />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}

function Dropdown({ field, label }: { field: HTMLSelectElement; label: string }) {
  const id = field.id
  const options = Array.from(field.options)
  const title = (option: HTMLOptionElement): string => option.text
  const selected = options[field.selectedIndex]
  if (!selected) return null
  const rate = (option: HTMLOptionElement): ReactNode =>
    option.dataset.rate ? <span className="inline-rate">{option.dataset.rate}</span> : null
  const isProvider = id === 'provider'
  const isCategory = id === 'category'
  const hasIcons = isProvider || isCategory
  const iconText = (text: string): ReactNode => {
    if (isProvider) {
      const src = text !== 'All' ? providerIcons[text] : ''
      return src ? <img className="provider-icon" alt="" width="16" height="16" src={src} /> : null
    }
    return isCategory ? (categoryIcons[text]?.() ?? null) : null
  }
  function choose(value: string): void {
    field.selectedIndex = Number(value)
    field.dispatchEvent(new Event('input', { bubbles: true }))
    field.dispatchEvent(new Event('change', { bubbles: true }))
  }
  return (
    <Select.Root value={String(field.selectedIndex)} onValueChange={choose}>
      <PickerTrigger
        className={'picker' + (hasIcons ? ' icon-picker' : '') + (selected.value === '' ? ' is-all' : '')}
        id={id + 'Picker'}
        aria-label={label}
        title={id === 'benchmark' ? selected.text : undefined}
      >
        {iconText(selected.text)}
        <Select.Value>{title(selected)}</Select.Value>
        {rate(selected)}
        <Select.Icon className="picker-icon">
          <Chevron />
        </Select.Icon>
      </PickerTrigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={5}
          collisionPadding={10}
          className={id === 'benchmark' ? 'pick-menu benchmark-menu' : 'pick-menu'}
        >
          <Select.ScrollUpButton className="pick-scroll">
            <Chevron up />
          </Select.ScrollUpButton>
          <Select.Viewport>
            {options.map((option, i) => (
              <Select.Item
                className={id === 'benchmark' ? 'pick-choice benchmark-choice' : 'pick-choice'}
                key={option.value}
                value={String(i)}
                textValue={title(option)}
              >
                {hasIcons ? (
                  <span className="pick-label">
                    <span className="pick-icon-slot">{iconText(title(option))}</span>
                    <Select.ItemText>{title(option)}</Select.ItemText>
                  </span>
                ) : (
                  <Select.ItemText>{title(option)}</Select.ItemText>
                )}
                {rate(option)}
                <Select.ItemIndicator className="pick-check">✓</Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="pick-scroll">
            <Chevron />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}

// Keep the native controls as the model's source of truth, including form reset.
export function initPickers(): () => void {
  const updates: (() => void)[] = []
  for (const field of document.querySelectorAll<HTMLSelectElement>('select[id]')) {
    const parent = field.closest('label')
    const label = field.getAttribute('aria-label') || parent?.firstChild?.textContent || field.id
    const host = document.createElement('span')
    host.className = 'picker-host'
    field.after(host)
    field.hidden = true
    if (parent) parent.htmlFor = field.id + 'Picker'
    const root = createRoot(host)
    let previous: string | undefined
    updates.push(() => {
      const key = [field.selectedIndex, field.length, field.dataset.age].join('/')
      if (previous === key || field.selectedIndex < 0) return
      previous = key
      root.render(<Dropdown field={field} label={label} />)
    })
  }
  const syncPickers = (): void => updates.forEach(update => update())
  syncPickers()
  return syncPickers
}
