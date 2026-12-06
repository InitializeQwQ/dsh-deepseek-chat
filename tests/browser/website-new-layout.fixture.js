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
  const page = ({toolbar = iconButton.repeat(3), newChat = true, profile = true} = {}) => `<!doctype html><html><head>${style}</head><body>
    <div class="host"><aside>
      <div class="toolbar">${toolbar}</div>
      ${newChat ? '<div class="new-chat" tabindex="0"><div class="ds-icon"><svg width="16" height="16"><path d="M2 2h12"/></svg></div><span>开启新对话</span></div>' : ''}
      <div class="history"><a href="/a/chat/s/abc-123">Fixture conversation</a></div>
      ${profile ? '<div class="profile" tabindex="0"><div class="avatar"></div><div class="nickname">Fixture new account</div><div class="ds-icon more"><svg width="16" height="16"><path d="M1 1L8 8"/></svg></div></div>' : ''}
    </aside><main><div class="_77cefa5"><textarea class="_27c9245" aria-label="Fictional composer"></textarea></div></main></div>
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
