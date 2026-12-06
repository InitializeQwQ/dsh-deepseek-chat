export interface ComposerPaint {
  fill: string
  radius: string
  border: string
  shadow: string
}

/** Read only paint properties from the host skin's public composer hook. */
export function readHostComposerPaint(sample: HTMLElement): ComposerPaint & { filter: string } {
  const card = getComputedStyle(sample)
  const underlay = getComputedStyle(sample, '::before')
  const hasUnderlay = underlay.content !== 'none' && underlay.content !== 'normal'
  const hasUnderlayFill = hasUnderlay && underlay.backgroundColor !== 'rgba(0, 0, 0, 0)'
  return {
    fill: hasUnderlayFill ? underlay.backgroundColor : card.backgroundColor,
    radius: card.borderRadius,
    border: card.borderTopColor,
    shadow: card.boxShadow,
    filter: hasUnderlay && underlay.backdropFilter !== 'none' ? underlay.backdropFilter : card.backdropFilter,
  }
}

/** Serialized into the guest. Style the verified composer shell and leave its controls intact. */
export function applyWebsiteComposerPaint(doc: Document, origin: string, paint: ComposerPaint | null): void {
  const id = 'dsh-chat-website-composer-paint'
  let style = doc.getElementById(id)
  if (origin !== 'https://chat.deepseek.com' || !paint) {
    style?.dispatchEvent(new Event('dsh-chat-composer-dispose'))
    style?.remove()
    return
  }
  const scope = 'html[data-dsh-chat-host-backdrop]:not([data-dsh-chat-settings-view],[data-dsh-chat-preparing])'
  const composer = `${scope} [data-dsh-chat-content] ._77cefa5:has(textarea._27c9245):not([role="dialog"] *, .ds-modal-content *)`
  const css = `${composer}{
    background:${paint.fill}!important;
    border-radius:${paint.radius}!important;
    border-color:${paint.border}!important;
    box-shadow:${paint.shadow}!important;
    backdrop-filter:none!important;
  }
  ${composer} textarea._27c9245{background:transparent!important}`
  if (!style) {
    style = doc.createElement('style')
    style.id = id
    doc.head.append(style)
    let target: Element | null = null
    let frame = 0
    let previous: string | undefined
    const view = doc.defaultView
    if (view) {
      const measure = () => {
        view.cancelAnimationFrame(frame)
        frame = view.requestAnimationFrame(() => {
          const next = doc.querySelector(composer)
          if (next !== target) {
            observer.disconnect()
            if (next) observer.observe(next)
            target = next
          }
          const rect = target?.getBoundingClientRect()
          const result = rect && rect.width > 0 && rect.height > 0
            ? JSON.stringify([rect.left, rect.top, rect.width, rect.height]) : 'null'
          if (result !== previous) {
            previous = result
            console.info('dsh-chat-composer-rect:' + result)
          }
        })
      }
      const observer = new ResizeObserver(measure)
      style.addEventListener('dsh-chat-composer-measure', measure)
      view.addEventListener('resize', measure)
      doc.addEventListener('scroll', measure, true)
      style.addEventListener('dsh-chat-composer-dispose', () => {
        view.cancelAnimationFrame(frame)
        observer.disconnect()
        view.removeEventListener('resize', measure)
        doc.removeEventListener('scroll', measure, true)
        console.info('dsh-chat-composer-rect:null')
      }, { once: true })
    }
  }
  if (style.textContent !== css) style.textContent = css
  style.dispatchEvent(new Event('dsh-chat-composer-measure'))
}

/** Only accept a composer rectangle wholly inside the current guest viewport. */
export function parseComposerRect(message: string, width: number, height: number): [number, number, number, number] | null {
  const prefix = 'dsh-chat-composer-rect:'
  if (message.length > 160 || !message.startsWith(prefix)) return null
  try {
    const rect: unknown = JSON.parse(message.slice(prefix.length))
    if (!Array.isArray(rect) || rect.length !== 4 || !rect.every(Number.isFinite)) return null
    const [x, y, w, h] = rect
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > width + 1 || y + h > height + 1) return null
    return [x, y, w, h]
  } catch { return null }
}
