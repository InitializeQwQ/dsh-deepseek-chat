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
  const listSelector = '.ds-virtual-list._2bd7b35:has(> .ds-virtual-list-items._6f2c522)'
  const footerSelector = '._871cbca:has(> .d72636e2)'
  const dockMarker = 'data-dsh-chat-docked-transcript'
  const parentMarker = 'data-dsh-chat-transcript-parent'
  const docked = `${scope} [data-dsh-chat-content] ${listSelector}[${dockMarker}]`
  // The border moves the native overflow edge above the composer. The footer
  // keeps its DOM parent but is positioned from outside that overflow clip.
  const css = `${scope} [${parentMarker}]{position:relative!important}
  ${docked}{position:static!important;box-sizing:border-box!important;border-bottom:var(--dsh-chat-dock-height) solid transparent!important}
  ${docked} > ${footerSelector}{
    position:absolute!important;top:auto!important;bottom:var(--dsh-chat-dock-bottom)!important;
    left:var(--dsh-chat-dock-left)!important;right:var(--dsh-chat-dock-right)!important;
    width:auto!important;min-width:0!important;box-sizing:border-box!important;z-index:2;
  }
  ${composer}{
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
    let list: HTMLElement | null = null
    let parent: HTMLElement | null = null
    let positionedParent: HTMLElement | null = null
    const dockProperties = ['--dsh-chat-dock-height', '--dsh-chat-dock-left', '--dsh-chat-dock-bottom', '--dsh-chat-dock-right']
    const clearDock = () => {
      list?.removeAttribute(dockMarker)
      for (const property of dockProperties) list?.style.removeProperty(property)
      positionedParent?.removeAttribute(parentMarker)
      positionedParent = null
    }
    let frame = 0
    let previous: string | undefined
    const view = doc.defaultView
    if (view) {
      const measure = () => {
        const next = doc.querySelector(composer)
        const footer = next?.closest<HTMLElement>(footerSelector)
        const nextList = footer?.parentElement?.matches(listSelector) ? footer.parentElement : null
        const nextParent = nextList?.parentElement ?? null
        if (next !== target || nextList !== list || nextParent !== parent) {
          clearDock()
          observer.disconnect()
          if (next) observer.observe(next)
          if (footer) observer.observe(footer)
          if (nextList) observer.observe(nextList, { box: 'border-box' })
          if (nextParent) observer.observe(nextParent)
          target = next
          list = nextList
          parent = nextParent
        }
        if (list && parent && footer) {
          const listRect = list.getBoundingClientRect()
          const footerRect = footer.getBoundingClientRect()
          if (footerRect.height > 0 && listRect.height > footerRect.height && list.clientWidth > 0) {
            const parentRect = parent.getBoundingClientRect()
            const bottom = parentRect.top + parent.clientTop + parent.clientHeight - parent.scrollTop - listRect.bottom
            // Keep both edges within the containing block. A fixed content
            // width can pick up the footer's padding and overflow to the right.
            const parentLeft = parentRect.left + parent.clientLeft - parent.scrollLeft
            const listLeft = listRect.left + list.clientLeft
            const left = Math.max(0, listLeft - parentLeft)
            const right = Math.max(0, parent.clientWidth - (Math.min(listLeft + list.clientWidth, view.innerWidth) - parentLeft))
            const values = [Math.ceil(footerRect.height), left, bottom, right]
            for (const [index, property] of dockProperties.entries()) {
              const value = `${values[index]}px`
              if (list.style.getPropertyValue(property) !== value) list.style.setProperty(property, value)
            }
            if (!list.hasAttribute(dockMarker)) {
              if (view.getComputedStyle(parent).position === 'static') {
                parent.setAttribute(parentMarker, '')
                positionedParent = parent
              }
              list.setAttribute(dockMarker, '')
              // A containing block on the scrollport would also clip the footer.
              if (footer.offsetParent !== parent) clearDock()
            }
          } else {
            clearDock()
          }
        }
        const rect = target?.getBoundingClientRect()
        const result = rect && rect.width > 0 && rect.height > 0
          ? JSON.stringify([rect.left, rect.top, rect.width, rect.height]) : 'null'
        if (result !== previous) {
          previous = result
          console.info('dsh-chat-composer-rect:' + result)
        }
      }
      const scheduleMeasurement = () => {
        view.cancelAnimationFrame(frame)
        frame = view.requestAnimationFrame(measure)
      }
      const observer = new ResizeObserver(measure)
      style.addEventListener('dsh-chat-composer-measure', scheduleMeasurement)
      view.addEventListener('resize', measure)
      const onScroll = (event: Event) => {
        if (event.target !== list || !list?.hasAttribute(dockMarker)) scheduleMeasurement()
      }
      doc.addEventListener('scroll', onScroll, true)
      style.addEventListener('dsh-chat-composer-dispose', () => {
        view.cancelAnimationFrame(frame)
        observer.disconnect()
        clearDock()
        view.removeEventListener('resize', measure)
        doc.removeEventListener('scroll', onScroll, true)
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
