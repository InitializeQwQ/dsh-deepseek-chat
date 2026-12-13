import React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { DshChatBrandControl, DshChatBrandName, retainConversation } from '../../src/ui.tsx'
import { CHAT_PANEL, ModeController } from '../../src/core/mode.ts'

// Production component/CSS with the public 0.2.2 sidebar geometry; fictional state.
window.fixtureDone = (async () => {
  const results = []
  const check = (name, passed) => results.push({ name, passed: Boolean(passed) })
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  const listeners = new Set()
  const state = {
    mode: 'harness', modeEnabled: true, authorizationStatus: 'authorized', availabilityMessage: '', error: null,
    language: 'zh-CN', sidebarAdapted: true,
    switchPreferences: { switchStyle: 'icon', chatLabel: 'CHAT', harnessLabel: 'HARNESS' },
  }
  const bridge = {
    getSnapshot: () => state,
    subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener) },
    selectMode: () => {}, refreshAuthorization: () => {},
  }
  const root = createRoot(document.querySelector('#control'))
  flushSync(() => root.render(React.createElement(DshChatBrandControl, { bridge })))
  await frame(); await frame()
  const rect = el => el.getBoundingClientRect()
  const modes = () => document.querySelector('#control .dsh-chat-modes')
  const newSession = () => document.querySelector('#native-new-session')
  const right = el => Math.round(rect(el).right * 2) / 2
  const left = el => Math.round(rect(el).left * 2) / 2
  check('the switcher renders inside the native brand row', Boolean(modes()) && document.querySelector('.native-logo-row').contains(modes()))
  check('switcher right edge matches the native new-session button', Math.abs(right(modes()) - right(newSession())) <= 0.5)
  check('matching right edge does not move the switcher over the brand area', left(modes()) > rect(document.querySelector('.native-brand')).right)
  check('native new-session button keeps its own width and padding', Math.abs(rect(newSession()).width - (280 - 16 - 4 * 2)) <= 1)
  document.documentElement.setAttribute('data-windows-titlebar', '')
  await frame()
  check('Windows titlebar geometry keeps the same right alignment', Math.abs(right(modes()) - right(newSession())) <= 0.5)
  document.documentElement.removeAttribute('data-windows-titlebar')
  document.querySelector('.native-root').style.width = '360px'
  await frame(); await frame()
  check('a widened sidebar still aligns both right edges', Math.abs(right(modes()) - right(newSession())) <= 0.5)
  flushSync(() => root.unmount())
  const row = document.querySelector('.native-logo-row')
  row.innerHTML = '<span class="native-brand" style="display:flex;overflow:hidden"><span aria-hidden="true" style="display:flex;gap:5px"><i style="flex:none;width:24px"></i><span style="display:flex"><span data-slot="sidebar.brand.name"></span></span></span></span>'
  const brandRoot = createRoot(row.querySelector('[data-slot]'))
  state.switchPreferences.switchStyle = 'text'
  flushSync(() => brandRoot.render(React.createElement(DshChatBrandName, { bridge: {...bridge, attachSidebar() {}} })))
  const fits = async width => {
    row.style.width = width + 'px'
    await frame(); await frame()
    const svg = row.querySelector('.dsh-chat-brand-wordmark')
    return rect(svg).width > 30 && right(svg) <= right(row.firstChild) + 0.5 && right(svg) < left(row.querySelector('fieldset'))
  }
  check('full wordmark fits narrow, normal and wide rows', await fits(192) && await fits(256) && await fits(360))
  const theme = document.createElement('style')
  theme.textContent = '.native-brand svg {filter:drop-shadow(0 0 6px blue);background:navy}'
  document.head.append(theme)
  const mark = row.querySelector('.dsh-chat-brand-wordmark')
  const inner = getComputedStyle(mark.querySelector('svg'))
  check('transparent wordmark keeps a single theme glow', getComputedStyle(mark).filter.includes('drop-shadow') && inner.filter === 'none' && [inner, getComputedStyle(mark)].every(s => s.backgroundColor === 'rgba(0, 0, 0, 0)'))
  theme.remove()
  const panel = document.createElement('div')
  panel.innerHTML = '<div data-slot="main" style="display:contents"><input></div>'
  document.body.append(panel)
  const input = panel.querySelector('input')
  input.value = 'draft'
  let selects = 0, active = null, bindings = 0
  const navigate = id => { active = id; mode.observePanel(id) }
  const mode = new ModeController({ readPanel: () => active, selectPanel: id => { selects++; navigate(id) },
    mountChatNavigation: () => () => {}, retainConversation: invalidated => retainConversation({
      attachViewport(el) { if (el) bindings++ }, updateViewport() {} }, invalidated) }, true)
  panel.style.cssText = 'height:320px;overflow:auto'
  const log = document.createElement('div')
  log.innerHTML = '<p>synthetic message</p>'.repeat(2000)
  panel.firstChild.append(log)
  panel.scrollTop = 300
  mode.select('chat')
  input.focus()
  check('background conversation cannot take input', document.activeElement !== input && getComputedStyle(panel).opacity === '0')
  const samples = []
  for (let i=0; i<20; i++) {
    log.lastChild.textContent += ' stream'
    await frame()
    const start = performance.now()
    mode.select('harness')
    input.getBoundingClientRect()
    samples.push(performance.now() - start)
    mode.select('chat')
  }
  mode.select('harness')
  check('long conversation keeps scroll and binds once per entry', panel.scrollTop === 300 && bindings === 21)
  check('rapid switches avoid remounts and restore interactivity', !selects && !panel.firstChild.inert && input.isConnected && input.value === 'draft' && getComputedStyle(panel).opacity === '1')
  panel.firstChild.inert = true
  mode.select('chat'); mode.select('harness')
  check('existing host lock survives', panel.firstChild.inert)
  panel.firstChild.inert = false
  mode.select('chat'); panel.firstChild.inert = true; mode.select('harness')
  check('lock acquired during chat survives', panel.firstChild.inert)
  panel.firstChild.inert = false
  mode.select('chat'); navigate(CHAT_PANEL); mode.select('harness')
  check('explicit CHAT navigation restores original panel', active === null && mode.getSnapshot().mode === 'harness')
  mode.select('chat')
  const replacement = panel.cloneNode(true)
  replacement.removeAttribute('data-dsh-chat-retained')
  panel.replaceWith(replacement); await frame()
  check('rebinds replacement panel', !panel.hasAttribute('data-dsh-chat-retained') && replacement.hasAttribute('data-dsh-chat-retained'))
  replacement.remove(); await frame()
  check('missing conversation uses registered panel', active === CHAT_PANEL && !replacement.hasAttribute('data-dsh-chat-retained'))
  navigate('other'); mode.dispose()
  check('external navigation wins', active === 'other' && mode.getSnapshot().mode === 'harness')
  const mutations = new MutationObserver(() => {})
  mutations.observe(row, {subtree:true, attributes:true, attributeFilter:['data-dsh-chat-brand-fill']})
  row.append(document.createElement('i')); await Promise.resolve()
  check('unchanged brand is not rewritten', mutations.takeRecords().length === 0)
  mutations.disconnect()
  flushSync(() => brandRoot.unmount())
  check('cleanup releases every fixture subscription', listeners.size === 0)
  return { results, medianRestoreMs: samples.sort((a,b)=>a-b)[10], limits: 'Synthetic 2000-row DOM, synchronous restore through layout; not a native frame benchmark.' }
})()
