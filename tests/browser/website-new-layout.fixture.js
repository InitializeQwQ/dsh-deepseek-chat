import { parseComposerRect, readHostComposerPaint } from '../../src/website-composer-paint.ts'
import { chatStyles, hostBackdropSelector } from '../../src/styles.ts'
import { websiteCommandScript } from '../../src/website-navigation.ts'

// Redacted public DOM from the redesigned DeepSeek chat page (#29): the
// sidebar root starts below a 41px host bar, compact icon buttons are 16x16
// anonymous divs, and the footer account row is a div[tabindex=0] whose avatar
// is a plain div (no <img>). Synthetic structure, no site state or credentials.
window.fixtureDone = (async () => {
  const results = []
  const check = (name, value) => { results.push({name, passed: !!value}); if (!value) throw new Error(name) }
  const frame = document.createElement('iframe')
  frame.style.cssText = 'width:1024px;height:780px;border:0'
  document.body.append(frame)
  const doc = frame.contentDocument
  const iconButton = '<div class="iconbtn" role="button" tabindex="0"><svg width="16" height="16"><path d="M1 1h14"/></svg></div>'
  const style = `<style>
    html,body{margin:0;height:100%;font:14px Arial}.host{height:780px;box-sizing:border-box;padding-top:41px;display:flex}
    html,body,.host,main{background:white}textarea{background:white}._77cefa5{background:white;border:1px solid black;border-radius:4px}
    aside{position:relative;flex:none;width:261px;height:739px}main{flex:1;min-width:0}
    .ds-virtual-list._2bd7b35{position:relative;height:100%;overflow:auto}
    .ds-virtual-list-items._6f2c522{height:1500px}
    ._871cbca{position:sticky;left:0;right:0;bottom:0;background:#161616;isolation:isolate;padding-inline:24px;box-sizing:content-box}
    .d72636e2{position:absolute;z-index:-1;bottom:100%;inset-inline:0;height:24px;background:linear-gradient(transparent,#161616)}
    .d72636e2::before,.d72636e2::after{content:"";background:#161616}
    ._871cbca .aaff8b8f{max-width:800px;margin-inline:auto}
    ._871cbca textarea{margin:8px 20px;max-width:calc(100% - 40px)}
    .fixture-actions{text-align:right}
    ._0fcaa63{text-align:center;background:#161616;color:#aaa}
    article{height:100%;background:#efefef}
    .f93f59e4{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;background:#161616;border:1px solid #444;border-radius:999px;color:#eee}
    .f93f59e4:hover{background:#222}
    ._245c867,._5ab5d64,.c99b79f8{background:#161616}
    ._74c0879{position:relative}
    ._245c867{position:sticky;top:0;z-index:7;height:34px;margin-bottom:2px;color:#ccc}
    .ds-think-content{background:#ddd;height:100px}
    ._189b4a0{position:fixed;right:10px;top:80px;isolation:isolate}
    ._6ffc3c9{position:absolute;inset:0;z-index:-1;border-radius:16px;background:#161616;backdrop-filter:blur(8px)}
    ._81e7b5e{padding:12px 8px;background:transparent;border:0}
    .fae5876e{display:block;width:12px;height:3px;background:#6a9eff}
    .toolbar{position:absolute;top:25px;left:198px;display:flex;gap:2px;width:50px;height:16px}
    .iconbtn{width:16px;height:16px;flex:none;display:flex;align-items:center;justify-content:center}
    .iconbtn svg{width:16px;height:16px}
    .new-chat{position:absolute;top:70px;left:12px;width:236px;height:40px;display:flex;align-items:center;gap:8px}
    .new-chat svg{width:16px;height:16px}
    .history{position:absolute;top:130px;left:12px;right:8px;display:flex;flex-direction:column;gap:6px}
    .history a{color:inherit;text-decoration:none;font-size:13px}
    .profile{position:absolute;bottom:10px;left:12px;width:236px;height:44px;display:flex;align-items:center;gap:8px}
    .avatar{width:32px;height:32px;flex:none;display:flex;align-items:center;justify-content:center;background:#888}
    .nickname{flex:1;min-width:0;overflow:hidden;white-space:nowrap;font-size:13px}
    .more{width:16px;height:16px;flex:none}textarea{margin:150px 20px;width:500px;height:60px}
  </style>`
  const composerMarkup = '<div class="_77cefa5"><textarea class="_27c9245" aria-label="Fictional composer"></textarea></div>'
  const historyComposerMarkup = composerMarkup.replace('</textarea>', '</textarea><div class="fixture-actions"><button>Send</button></div>')
  const historyFooterMarkup = `<div class="ds-virtual-list _2bd7b35" tabindex="0">
    <div class="ds-virtual-list-items _6f2c522"><article>
      <div class="_74c0879">
        <div class="_245c867" role="button" aria-expanded="false">
          <div class="_5ab5d64">Thinking complete</div><div class="c99b79f8"></div>
        </div>
        <div class="ds-think-content" hidden>Fixture thinking detail</div>
      </div>
      Fixture reply
      <button class="f93f59e4"><span class="_287b564" aria-hidden="true">◉</span><span class="_669a677">25 web pages</span></button>
    </article></div>
    <div class="_871cbca">
      <div class="d72636e2"></div><div class="aaff8b8f">${historyComposerMarkup}</div>
      <div class="_0fcaa63">Fixture AI disclaimer</div>
    </div></div>`
  const messageRailMarkup = `<div class="_189b4a0">
    <div class="_6ffc3c9"></div>
    <div class="_4ce999d"><button class="_81e7b5e" aria-label="Jump to reply"><span class="fae5876e"></span></button></div>
  </div>`
  const page = ({toolbar = iconButton.repeat(3), newChat = true, profile = true, history = false} = {}) => `<!doctype html><html><head>${style}</head><body>
    <div class="host"><aside>
      <div class="toolbar">${toolbar}</div>
      ${newChat ? '<div class="new-chat" tabindex="0"><div class="ds-icon"><svg width="16" height="16"><path d="M2 2h12"/></svg></div><span>开启新对话</span></div>' : ''}
      <div class="history"><a href="/a/chat/s/abc-123">Fixture conversation</a></div>
      ${profile ? '<div class="profile" tabindex="0"><div class="avatar"></div><div class="nickname">Fixture new account</div><div class="ds-icon more"><svg width="16" height="16"><path d="M1 1L8 8"/></svg></div></div>' : ''}
    </aside><main>${history ? historyFooterMarkup + messageRailMarkup : composerMarkup}</main></div>
  </body></html>`
  const compactPage = `<!doctype html><html><head><style>
    html,body{margin:0;height:100%;font:14px Arial}
    .row{position:absolute;top:20px;left:20px;display:flex;gap:8px;width:96px;height:26px}
    .iconbtn{width:16px;height:16px;flex:none;display:flex;align-items:center;justify-content:center}
    .iconbtn svg{width:16px;height:16px}textarea{margin:200px 20px;width:500px;height:60px}
  </style></head><body>
    <div class="row">${iconButton.repeat(3)}</div>
    <main><textarea aria-label="Fictional composer"></textarea></main>
  </body></html>`
  const setup = (html) => {
    doc.open(); doc.write(html); doc.close()
    doc.documentElement.setAttribute('data-dsh-chat-observing', '')
    doc.documentElement.setAttribute('data-dsh-chat-theme-complete', 'dark')
    doc.documentElement.setAttribute('data-dsh-chat-settings-theme-target', 'dark')
    doc.documentElement.setAttribute('data-dsh-chat-native-collapse-attempt', 'true')
  }
  const run = (command = {type:'snapshot',showOriginal:false}, pathname = '/', backdrop = false, paint = null) => frame.contentWindow.eval(`(()=>{const location={origin:'https://chat.deepseek.com',pathname:${JSON.stringify(pathname)}};return ${websiteCommandScript(command, 14, 'dark', null, backdrop, paint)}})()`)

  setup(page())
  let state = run()
  check('new layout sidebar below the host bar is recognized', state.status === 'ready' && state.authenticated === true)
  check('new layout account name comes from the nickname div', state.accountName === 'Fixture new account')
  check('new layout presents the chat instead of falling back', state.desktopReady === true)
  const aside = doc.querySelector('aside')
  check('recognized new-layout sidebar is taken over by the host layout', getComputedStyle(aside).display === 'none')
  check('new-layout toolbar buttons stay anonymous but three-in-a-row', doc.querySelectorAll('.toolbar [role="button"]').length === 3)

  const snapshot = {type:'snapshot',showOriginal:false}
  const fill = element => getComputedStyle(element).backgroundColor
  const canvas = doc.querySelector('main')
  check('ordinary mode retains the website background', fill(canvas) === 'rgb(255, 255, 255)')
  run(snapshot, '/', true)
  check('wallpaper reveals the host through the guest canvas', [doc.documentElement, doc.body, canvas.parentElement, canvas]
    .every(element => fill(element) === 'rgba(0, 0, 0, 0)'))
  check('wallpaper keeps the website composer surface', fill(doc.querySelector('textarea')) === 'rgb(255, 255, 255)')
  const sample = document.createElement('div')
  sample.style.cssText = 'background:rgba(23,42,67,.7);border:1px solid rgb(140,165,190);border-radius:18px;box-shadow:0 1px 4px black;backdrop-filter:blur(12px)'
  document.body.append(sample)
  const paint = readHostComposerPaint(sample)
  sample.remove()
  const geometry = []
  const guestConsole = frame.contentWindow.console
  const originalInfo = guestConsole.info
  guestConsole.info = message => geometry.push(message)
  run(snapshot, '/', true, paint)
  await new Promise(resolve => frame.contentWindow.requestAnimationFrame(resolve))
  guestConsole.info = originalInfo
  check('guest reports the position of the visible composer',
    geometry.some(message => parseComposerRect(message, 1024, 780) !== null))
  const composer = doc.querySelector('._77cefa5')
  const composerStyle = getComputedStyle(composer)
  check('guest composer adopts host fill, radius, edge and shadow',
    composerStyle.backgroundColor === paint.fill && composerStyle.borderRadius === paint.radius
    && composerStyle.borderTopColor === paint.border && composerStyle.boxShadow === paint.shadow
    && composerStyle.backdropFilter === 'none')
  check('host paint retains the blur for the layer behind the guest', paint.filter === 'blur(12px)')
  check('host accepts bounded composer geometry and rejects spill outside the guest',
    parseComposerRect('dsh-chat-composer-rect:[20,40,100,35]', 120, 80)?.[2] === 100
    && parseComposerRect('dsh-chat-composer-rect:[20,40,110,35]', 120, 80) === null)
  check('guest editor stays transparent over the sampled composer fill', fill(doc.querySelector('textarea')) === 'rgba(0, 0, 0, 0)')
  run(snapshot)
  check('turning off wallpaper restores the website composer paint', fill(composer) === 'rgb(255, 255, 255)')
  check('turning off wallpaper restores the website background', fill(canvas) === 'rgb(255, 255, 255)')
  run(snapshot, '/', true, paint)
  run({type:'restore'}, '/', true, paint)
  check('guest cleanup removes the composer paint', !doc.getElementById('dsh-chat-website-composer-paint'))
  check('guest cleanup restores the website background', fill(canvas) === 'rgb(255, 255, 255)')
  setup(page({history: true}))
  const historyPath = '/a/chat/s/abc-123'
  const footer = doc.querySelector('._871cbca')
  const fade = footer.querySelector('.d72636e2')
  const disclaimer = footer.querySelector('._0fcaa63')
  const railPlate = doc.querySelector('._189b4a0 > ._6ffc3c9')
  const railTick = doc.querySelector('._81e7b5e')
  const tickMark = railTick.querySelector('.fae5876e')
  let railClicks = 0
  railTick.addEventListener('click', () => railClicks++)
  const thinkingTitle = doc.querySelector('._245c867')
  const thinkingDetail = doc.querySelector('.ds-think-content')
  thinkingTitle.addEventListener('click', () => {
    thinkingDetail.hidden = !thinkingDetail.hidden
    thinkingTitle.setAttribute('aria-expanded', String(!thinkingDetail.hidden))
  })
  const originalGradient = getComputedStyle(fade).backgroundImage
  run(snapshot, historyPath)
  check('history footer paints the native dark fill and fade by default',
    fill(footer) === 'rgb(22, 22, 22)' && originalGradient.startsWith('linear-gradient('))
  const list = footer.parentElement
  const reply = list.querySelector('article')
  const editor = footer.querySelector('textarea')
  const historyComposer = footer.querySelector('._77cefa5')
  const waitFrame = () => new Promise(resolve => frame.contentWindow.requestAnimationFrame(resolve))
  const replyPaintsAt = y => doc.elementsFromPoint(list.getBoundingClientRect().left + 10, y).includes(reply)
  const composerTop = () => historyComposer.getBoundingClientRect().top
  const transcriptSize = [list.clientHeight, list.scrollHeight]
  check('fixture reproduces replies behind the editor before adaptation', replyPaintsAt(composerTop() + 5))
  run(snapshot, historyPath, true, paint)
  await waitFrame()
  check('wallpaper removes only the message navigation plate paint',
    fill(railPlate) === 'rgba(0, 0, 0, 0)' && getComputedStyle(railPlate).backdropFilter === 'none'
    && fill(tickMark) === 'rgb(106, 158, 255)')
  const tickBounds = tickMark.getBoundingClientRect()
  doc.elementFromPoint(tickBounds.left + 1, tickBounds.top + 1)?.click()
  check('the navigation tick remains clickable without the plate', railClicks === 1)
  check('wallpaper removes the thinking title backgrounds and keeps its label color',
    [thinkingTitle, ...thinkingTitle.children].every(node => fill(node) === 'rgba(0, 0, 0, 0)')
    && getComputedStyle(thinkingTitle).color === 'rgb(204, 204, 204)')
  thinkingTitle.click()
  check('thinking title still opens the detail with its native styling',
    thinkingTitle.getAttribute('aria-expanded') === 'true' && !thinkingDetail.hidden
    && fill(thinkingDetail) === 'rgb(221, 221, 221)')
  const settle = async () => { await waitFrame(); await waitFrame() }
  const mask = node => getComputedStyle(node).maskImage
  const fadeEdge = node => Number.parseFloat(node.style.getPropertyValue('--dsh-chat-thinking-edge'))
  const second = thinkingDetail.cloneNode(true)
  thinkingDetail.after(second)
  await settle()
  check('opening the detail leaves the first line at full opacity', mask(thinkingDetail) === 'none')
  list.scrollTop = 48
  await settle()
  check('the fade starts at the bottom of the pinned transparent title',
    mask(thinkingDetail).startsWith('linear-gradient(') && fadeEdge(thinkingDetail) === 46
    && mask(thinkingTitle) === 'none' && mask(second) === 'none' && mask(reply) === 'none')
  list.scrollTop = 96
  await settle()
  check('the same 24px fade continues across the fragment boundary',
    fadeEdge(thinkingDetail) === 94 && fadeEdge(second) === -6 && mask(second).startsWith('linear-gradient('))
  run(snapshot, historyPath)
  check('disabling the wallpaper while pinned clears both masks and offsets',
    [thinkingDetail, second].every(node => mask(node) === 'none' && Number.isNaN(fadeEdge(node))))
  run(snapshot, historyPath, true, paint)
  await settle()
  check('enabling wallpaper while pinned restores the fade without scrolling', mask(second) !== 'none')
  doc.documentElement.setAttribute('data-dsh-chat-settings-view', '')
  await settle()
  check('the settings view suspends thinking masks', mask(second) === 'none')
  doc.documentElement.removeAttribute('data-dsh-chat-settings-view')
  await settle()
  check('closing settings restores pinned masks without scrolling', mask(second) !== 'none')
  list.scrollTop = 0
  await settle()
  check('scrolling back restores both fragments', mask(thinkingDetail) === 'none' && mask(second) === 'none')
  second.remove()
  thinkingTitle.click()
  check('thinking title still closes the detail', thinkingDetail.hidden)
  const sources = doc.querySelector('.f93f59e4')
  const sourceStyle = getComputedStyle(sources)
  check('source summary has transparent fill and retains its rounded outline',
    fill(sources) === 'rgba(0, 0, 0, 0)' && sourceStyle.borderTopColor === 'rgb(68, 68, 68)'
    && sourceStyle.borderTopWidth === '1px' && sourceStyle.borderRadius === '999px')
  let sourceClicks = 0
  sources.addEventListener('click', () => sourceClicks++)
  const sourceBounds = sources.getBoundingClientRect()
  doc.elementFromPoint(sourceBounds.left + sourceBounds.width / 2, sourceBounds.top + sourceBounds.height / 2)?.click()
  check('source summary remains clickable with a transparent fill', sourceClicks === 1)
  check('wallpaper reveals the bottom of an existing conversation',
    fill(footer) === 'rgba(0, 0, 0, 0)' && getComputedStyle(fade).backgroundImage === 'none')
  check('wallpaper clears both fade pseudo-elements',
    ['::before', '::after'].every(pseudo => getComputedStyle(fade, pseudo).backgroundColor === 'rgba(0, 0, 0, 0)'))
  check('wallpaper reveals the background behind the history disclaimer',
    fill(disclaimer) === 'rgba(0, 0, 0, 0)' && getComputedStyle(disclaimer).color === 'rgb(170, 170, 170)')
  check('history composer paint, reply surface and disclaimer are retained',
    fill(footer.querySelector('._77cefa5')) === paint.fill && fill(doc.querySelector('article')) === 'rgb(239, 239, 239)'
    && disclaimer.getBoundingClientRect().height > 0)
  check('history replies are clipped at the transparent composer edge',
    replyPaintsAt(composerTop() - 5) && !replyPaintsAt(composerTop() + 5))
  const footerFits = () => {
    const left = list.getBoundingClientRect().left + list.clientLeft
    const right = left + list.clientWidth
    const footerBounds = footer.getBoundingClientRect()
    const composerBounds = historyComposer.getBoundingClientRect()
    const sendBounds = footer.querySelector('button').getBoundingClientRect()
    return footerBounds.left >= left - 1 && footerBounds.right <= right + 1
      && composerBounds.right <= right + 1 && sendBounds.right <= frame.contentWindow.innerWidth
      && Math.abs((composerBounds.left + composerBounds.right) / 2 - (left + right) / 2) <= 1
  }
  check('dock keeps the padded footer and send button within the transcript', footerFits())
  const nativeScrollRange = transcriptSize[1] - transcriptSize[0]
  check('native overflow ends at the composer and preserves the scroll range',
    Math.abs(list.getBoundingClientRect().top + list.clientHeight - composerTop()) <= 1
    && Math.abs(list.scrollHeight - list.clientHeight - nativeScrollRange) <= 1)
  const blockScrollHandlers = event => event.stopImmediatePropagation()
  frame.contentWindow.addEventListener('scroll', blockScrollHandlers, true)
  for (const offset of [420, 15, 610, 70]) {
    list.scrollTop = offset
    check('history clipping is immediate without scroll handlers at ' + offset,
      list.scrollTop === offset && !replyPaintsAt(composerTop() + 5))
    await waitFrame()
    check('history clipping survives scrolling to ' + offset,
      list.scrollTop === offset && replyPaintsAt(composerTop() - 5) && !replyPaintsAt(composerTop() + 5))
  }
  frame.contentWindow.removeEventListener('scroll', blockScrollHandlers, true)
  editor.focus({preventScroll:true})
  const startScroll = list.scrollTop
  for (const char of 'abc') {
    editor.value += char
    editor.setSelectionRange(editor.value.length, editor.value.length)
    editor.dispatchEvent(new InputEvent('input', {data:char, inputType:'insertText', bubbles:true}))
    await waitFrame()
  }
  check('typing leaves the transcript scroll position and editor focus intact',
    doc.activeElement === editor && editor.value === 'abc' && list.scrollTop === startScroll)
  const startTop = composerTop()
  editor.style.height = '120px'
  await waitFrame()
  await waitFrame()
  await waitFrame()
  check('history clipping follows a multi-line composer upward',
    composerTop() < startTop && replyPaintsAt(composerTop() - 5) && !replyPaintsAt(composerTop() + 5))
  for (const width of [760, 1180, 1024]) {
    frame.style.width = width + 'px'
    await waitFrame()
    await waitFrame()
    check('dock remains centered and within the viewport after resize to ' + width, footerFits())
  }
  run(snapshot, historyPath)
  check('turning off wallpaper restores the original scrollport and sticky footer',
    getComputedStyle(footer).position === 'sticky' && list.clientHeight === transcriptSize[0]
    && list.style.getPropertyValue('--dsh-chat-dock-height') === ''
    && !list.parentElement.hasAttribute('data-dsh-chat-transcript-parent'))
  check('turning off wallpaper restores the native message rail plate',
    fill(railPlate) === 'rgb(22, 22, 22)' && getComputedStyle(railPlate).backdropFilter === 'blur(8px)')
  check('turning off wallpaper restores the native thinking title background',
    [thinkingTitle, ...thinkingTitle.children].every(node => fill(node) === 'rgb(22, 22, 22)'))
  check('turning off wallpaper restores the source summary fill', fill(sources) === 'rgb(22, 22, 22)')
  check('turning off wallpaper restores the native history footer',
    fill(footer) === 'rgb(22, 22, 22)' && fill(disclaimer) === 'rgb(22, 22, 22)'
    && getComputedStyle(fade).backgroundImage === originalGradient)

  setup(page())
  run(snapshot, '/sign_in', true)
  check('sign-in keeps the original website background', fill(doc.body) === 'rgb(255, 255, 255)')

  const hostStyle = document.createElement('style')
  hostStyle.textContent = chatStyles
  document.head.append(hostStyle)
  const hostSurface = document.createElement('div')
  hostSurface.className = 'dsh-chat-web-surface'
  document.body.append(hostSurface)
  for (const hook of ['data-we-wallpaper', 'data-dsh-backdrop-active']) {
    document.documentElement.setAttribute(hook, '')
    check(`host surface reveals the active ${hook} background`, fill(hostSurface) === 'rgba(0, 0, 0, 0)')
    document.documentElement.removeAttribute(hook)
  }
  const videoLayer = document.createElement('div')
  videoLayer.setAttribute('data-dsh-skin-layer', 'background')
  document.body.append(videoLayer)
  check('host surface reveals the skin video layer', fill(hostSurface) === 'rgba(0, 0, 0, 0)')
  videoLayer.remove()
  check('host surface restores the default fill', fill(hostSurface) === 'rgb(255, 255, 255)')
  const bloom = document.body
  bloom.setAttribute('data-bloom-variant', 'mist')
  bloom.setAttribute('data-bloom-ambience-light', 'stream')
  bloom.setAttribute('data-bloom-ambience-dark', 'off')
  const checkBackdrop = (name, enabled) => {
    const backgroundColor = enabled ? 'rgba(0, 0, 0, 0)' : 'rgb(255, 255, 255)'
    check(name, document.documentElement.matches(hostBackdropSelector) === enabled && fill(hostSurface) === backgroundColor)
  }
  checkBackdrop('Bloom light ambience reveals the host background', true)
  bloom.setAttribute('data-ds-dark-theme', '')
  checkBackdrop('Bloom dark ambience off uses the default fill', false)
  bloom.setAttribute('data-bloom-ambience-dark', 'corner')
  checkBackdrop('Bloom dark ambience reveals the host background', true)
  bloom.removeAttribute('data-ds-dark-theme')
  bloom.setAttribute('data-bloom-ambience-light', 'off')
  checkBackdrop('Bloom light ambience off uses the default fill', false)
  document.documentElement.setAttribute('data-dsh-backdrop-active', '')
  checkBackdrop('the shared backdrop works with Bloom ambience off', true)
  document.documentElement.removeAttribute('data-dsh-backdrop-active')
  bloom.removeAttribute('data-bloom-variant')
  bloom.removeAttribute('data-bloom-ambience-light')
  bloom.removeAttribute('data-bloom-ambience-dark')
  checkBackdrop('removing Bloom restores the default fill', false)
  hostSurface.remove()
  hostStyle.remove()

  setup(page({toolbar: iconButton.repeat(2)}))
  const two = run()
  check('sidebar proof does not depend on the compact toolbar count', two.status === 'ready' && two.authenticated === true)

  setup(page({newChat: false}))
  const noNew = run()
  check('missing New Chat marker is still rejected', noNew.status !== 'ready' || noNew.authenticated !== true)

  setup(page({profile: false}))
  const noProfile = run()
  check('missing account row never forges identity', noProfile.authenticated !== true)

  setup(compactPage)
  let clicked = 0
  doc.querySelector('.row .iconbtn').addEventListener('click', () => { clicked += 1 })
  state = run()
  check('compact 16px anonymous buttons open the sidebar once', state.status === 'loading' && clicked === 1)
  run()
  check('a repeated compact probe never clicks the toggle twice', clicked === 1)

  window.__results = results
  return results
})()
