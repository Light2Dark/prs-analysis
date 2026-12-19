export function closeHelp(): void {
  document.querySelectorAll<HTMLElement>('.info.visible').forEach(button => button.classList.remove('visible'))
}

export function bindHelp(button: HTMLButtonElement): () => void {
  const group = button.parentElement
  const showHelp = (): void => {
    closeHelp()
    button.classList.add('visible')
  }
  const onPointerEnter = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') showHelp()
  }
  const onPointerLeave = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') button.classList.remove('visible')
  }
  const onFocus = (): void => {
    if (button.matches(':focus-visible')) showHelp()
  }
  const onBlur = (): void => button.classList.remove('visible')
  const onClick = (e: MouseEvent): void => {
    if ((e as PointerEvent).pointerType === 'touch' && button.classList.contains('visible')) closeHelp()
    else showHelp()
  }
  button.onpointerenter = onPointerEnter
  if (group) group.onpointerleave = onPointerLeave
  button.onfocus = onFocus
  button.onblur = onBlur
  button.onclick = onClick
  return () => {
    button.onpointerenter = null
    if (group) group.onpointerleave = null
    button.onfocus = null
    button.onblur = null
    button.onclick = null
  }
}

export function initHelp(): void {
  document.addEventListener('pointerdown', e => {
    if (!(e.target instanceof Element) || !e.target.closest('.field-title,.stmt-help')) closeHelp()
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeHelp()
  })
  window.addEventListener('hashchange', closeHelp)
  document.querySelectorAll<HTMLButtonElement>('.info:not(.fee-box .info):not(.stmt-help .info)').forEach(button => bindHelp(button))
}
