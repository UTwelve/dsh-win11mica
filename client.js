window.__ModuleLoader__.load({
  id: 'dsh-win11mica',
  factory(require) {
    const React = require('react')
    // DSH selects one side of each pair, including when Appearance is set to System.
    const pairs = {
      'alias-bg-base': ['#eff1f5', '#1e1e2e'],
      'alias-bg-layer-1': ['#fafbfe', '#252537'],
      'alias-bg-layer-2': ['#ffffff', '#2b2b40'],
      'alias-bg-layer-3': ['#ffffff', '#313244'],
      'alias-bg-module-platform': ['#e6e9ef', '#181825'],
      'alias-bg-overlay': ['#dce0e8', '#45475a'],
      'alias-label-primary': ['#414458', '#cdd6f4'],
      'alias-label-primary-dimmed': ['#4c4f69', '#cdd6f4'],
      'alias-label-secondary': ['#555972', '#bac2de'],
      'alias-label-tertiary': ['#575b72', '#a6adc8'],
      'alias-label-caption': ['#5b6077', '#a6adc8'],
      'alias-link': ['#2456bb', '#89b4fa'],
      'alias-brand-primary': ['#404459', '#cdd6f4'],
      'alias-state-business-primary': ['#315dcc', '#89b4fa'],
      'alias-trajectory-accent': ['#6455cf', '#b4befe'],
      'alias-appearance-selected-fill': ['#e2e8ff', '#363956'],
      'alias-appearance-selected-border': ['#4666cd', '#b4befe'],
      'alias-interactive-bg-hover': ['#5762a114', '#b4befe1c'],
      'alias-border-l1': ['#4c4f6912', '#cdd6f416'],
      'alias-border-l2': ['#4c4f6921', '#cdd6f425'],
      'alias-border-l3': ['#4c4f6933', '#cdd6f438'],
      'alias-card-fill': ['#f6f7fb', '#292a3e'],
      'alias-card-fill-hover': ['#e8ecf8', '#31334a'],
      'alias-markdown-code-block-banner': ['#e1e5ef', '#181825'],
      'alias-markdown-code-block': ['#e9edf5', '#191a2a'],
      'alias-markdown-inline-code': ['#dfe5f2', '#34354b'],
      'specific-sidebar-fill': ['#e6e9ef', '#181825'],
      'specific-sidebar-nav-item-active': ['#d3ddf7', '#393e59'],
      'specific-sidebar-nav-item-active-accent': ['#c5d7ff', '#454c70'],
      'specific-input-major': ['#ffffff', '#303146'],
      'specific-bubble': ['#dfe8ff', '#343b58'],
      'specific-bubble-highlight': ['#cadaff', '#454e70']
    }
    const tokens = Object.fromEntries(Object.entries(pairs).map(([key,[light,dark]]) => ['--dsw-'+key,{light,dark}]))
    for (const [key, light, dark] of [['constant','#095d96','#fab387'],['string','#2e6d36','#a6e3a1'],['comment','#5b6077','#a6adc8'],['keyword','#8429a0','#cba6f7'],['parameter','#994226','#eba0ac'],['function','#3156a6','#89b4fa'],['string-expression','#286832','#94e2d5'],['punctuation','#414458','#bac2de'],['link','#2456bb','#89dceb']]) tokens['--shiki-token-'+key] = {light,dark}
const entry = 'ui-win11mica'
const defaults = Object.freeze({material:'mica', opacity:32, surfaceOpacity:62, blur:18, frost:45, brightness:50, radius:16, gap:12})
const limits = Object.freeze({opacity:[0,100], surfaceOpacity:[0,100], blur:[0,40], frost:[0,100], brightness:[0,100], radius:[0,28], gap:[0,20]})
const materials = Object.freeze(['solid','mica','acrylic','tabbed'])
function normalize(settings) {
  const next = {...defaults}
  for (const key of Object.keys(defaults)) {
    const value = settings?.[key]
    if (key === 'material') { if (materials.includes(value)) next[key] = value }
    else if (limits[key]) {
      if (Number.isFinite(value)) next[key] = Math.min(limits[key][1],Math.max(limits[key][0],Math.round(value)))
    }
  }
  return next
}
function operations(patch, reset=false) {
  const data = normalize(patch)
  return Object.keys(reset ? defaults : patch).map(key => {
    if (reset) return {op:'unset',path:[key]}
    if (!Object.hasOwn(defaults,key) || data[key] !== patch[key]) throw Error('Invalid Win11Mica option: '+key)
    return {op:'set',path:[key],value:data[key]}
  })
}

function glassCSS(s, native) {
  const app = 'div:has(> [data-shell-overlay]):has(> [data-rightbar-col])'
  const centerCol = `${app} > :is([class$="_centerCol"],[class*="_centerCol "])`
  const main = `${centerCol} [data-phase]:is([data-phase="hero"],[data-phase="settling"],[data-phase="active"]):has([data-conversation-variant="main"])`
  const center = `${centerCol}:has([data-phase] [data-conversation-variant="main"])`
  const content = `${main} [data-conversation-content][data-conversation-variant="main"]`
  const viewport = `${content}[data-content-phase="active"] [data-conversation-scroll]:not([data-conversation-content] [data-conversation-content] *):not(:has([data-conversation-composer-overlay]:not([data-conversation-content] [data-conversation-content] *)))`
  const seat = `${viewport} > [data-composer-seat]`
  const token = name => `var(--dsw-${name})`
  const base = token('alias-bg-base')
  const layer = token('alias-bg-layer-1')
  const accent = token('alias-trajectory-accent')
  const blue = token('alias-state-business-primary')
  const alpha = (color, percent) => percent === 0 ? 'transparent' : `color-mix(in srgb, ${color} ${percent}%, transparent)`
  const tint = name => alpha(token(name), s.frost)
  const ground = s.brightness === 50 ? base : `color-mix(in srgb, ${base}, ${s.brightness < 50 ? 'black' : 'white'} ${Math.abs(s.brightness - 50) * 0.6}%)`
  const radius = `${s.radius}px`
  const smallRadius = `${Math.min(s.radius, 12)}px`
  const line = `inset 0 0 0 1px ${token('alias-border-l2')}`
  const raised = `${line}, 0 4px 14px ${alpha(token('alias-label-primary'), 9)}`
  const frost = s.blur ? `blur(${s.blur}px) saturate(125%)` : 'none'
  const nativeRoot = 'html[data-windows-titlebar]:not([data-fullscreen])'
  const nativeScope = `${nativeRoot} body`

  // Only Windows with a confirmed bridge clears the outer canvas; every other window has an opaque base.
  const material = native ? `
    ${nativeRoot}, ${nativeScope}, ${nativeScope} #root { background-color: transparent !important; }
    ${nativeScope} ${app} { --win11mica-ground: ${alpha(ground, s.opacity)}; background-color: var(--win11mica-ground); ${s.opacity === 0 ? 'background-image: none;' : ''} }
    ${nativeScope} ${app}::before { background-color: transparent; }
    /* Feed transparent pixels to the existing Windows caption-color bridge. */
    ${nativeScope} > span[style*="visibility: hidden"][style*="background-color: var(--dsw-specific-sidebar-fill)"] { background-color: transparent !important; }
    ${nativeScope} ${center}, ${nativeScope} ${main} { background-color: transparent; }
  ` : ''

  const sidebar = `${app}:not([data-sidebar-drawer]) > :is([class$="_sidebarCol"],[class*="_sidebarCol "])`
  const menu = 'body [data-menu-material="translucent"]'
  const settings = 'body [data-shortcut-modal="settings"][role="dialog"]'
  const scroll = `${content} [data-conversation-scroll]`
  const code = `${scroll} .md-code-block`
  const header = `${main} header[data-window-drag]:has(> [data-conversation-header-leading])`
  const right = `${app}:not([data-rightbar-fullscreen]) [data-sidebar-right-panel="push"][data-sidebar-right-open]`
  const pane = tint('alias-bg-layer-1')
  // A small, static grain tile is shared by the two cards. No filter on the text or the scroll container.
  const grain = s.frost ? 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><filter id="n" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".86" numOctaves="2" seed="31"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0" intercept="' + (s.frost / 1000) + '"/></feComponentTransfer></filter><rect width="96" height="96" filter="url(#n)"/></svg>') + '")' : 'none'
  const acrylic = s.blur ? `blur(${s.blur}px) saturate(165%) contrast(104%)` : 'none'
  const sheen = s.frost ? `${grain}, linear-gradient(120deg, light-dark(rgb(255 255 255 / ${s.frost/225}), rgb(207 220 255 / ${s.frost/600})), transparent 46%, ${alpha(accent,s.frost/9)})` : 'none'
  const rim = `inset 0 1px 0 light-dark(rgb(255 255 255 / .74), rgb(255 255 255 / .17)), inset 0 0 0 1px ${alpha(token('alias-label-primary'),9)}`
  const inputCard = `${content} :not([data-conversation-content] [data-conversation-content] *)[data-composer-card]`
  const inputFill = tint('specific-input-major')
  const floatingButtons = 'body :is(button[class$="_toBottom"],button[class*="_toBottom "],[class*="_sidebarCol"] button[class$="_newSession"],[class*="_sidebarCol"] button[class*="_newSession "])'
  const surfaceAlpha = s.surfaceOpacity
  const surface = alpha(base, surfaceAlpha)
  const surfaceHover = alpha(base, Math.min(100,surfaceAlpha*1.2))
  const inner = alpha(token('specific-input-major'),Math.round(surfaceAlpha * .66))
  const surfaceBlur = s.blur ? `blur(${s.blur}px) saturate(155%)` : 'none'
  const surfaceSheen = surfaceAlpha && s.frost ? `${grain}, linear-gradient(120deg, ${alpha(layer,s.frost*.23*surfaceAlpha/100)}, transparent 54%, ${alpha(accent,s.frost*.085*surfaceAlpha/100)})` : grain
  const wash = (color, intensity) => alpha(color, native ? intensity * s.opacity / 100 : intensity)
  const skin = `
    ${app} {
      --win11mica-gap: ${s.gap}px;
      --win11mica-ground: ${ground};
      background: ${base};
      background:
        radial-gradient(ellipse 66% 80% at 8% 0%, ${wash(accent, 7)}, transparent 80%),
        radial-gradient(ellipse 58% 76% at 94% 95%, ${wash(blue, 6)}, transparent 85%),
        linear-gradient(155deg, ${wash(layer, 48)}, transparent 55%, ${wash(accent, 9)}),
        var(--win11mica-ground);
    }
    ${center} { background-color: transparent; }
    ${main} { position: relative; background: transparent; }
    /* Only fade transcript pixels. The native backdrop and sticky controls stay unmasked.
       The mask travels the exact scroll range: transcript minus its visible height. */
    ${viewport} {
      --mica-edge: 28px;
      scroll-padding-top: var(--mica-edge);
    }
    @supports (animation-timeline: scroll(nearest block)) {
      @keyframes win11mica-reading-window {
        from { mask-position: 0 0%; }
        to { mask-position: 0 100%; }
      }
      ${viewport} > [data-slot="conversation.session"] > [class$="_viewArea"],
      ${viewport} > [data-slot-factory-children="conversation.content:views"] > [data-slot="conversation.session"] > [class$="_viewArea"] {
        --mica-readable: calc(var(--dsh-conversation-viewport-height, 100vh) - var(--dsh-composer-height, 152px));
        box-sizing: border-box; padding-block: var(--mica-edge);
        mask-image: linear-gradient(to bottom, transparent, black min(8%, var(--mica-edge)), black max(92%, calc(100% - var(--mica-edge))), transparent);
        mask-size: 100% max(1px, var(--mica-readable));
        mask-repeat: no-repeat;
        animation-name: win11mica-reading-window;
        animation-duration: auto;
        animation-fill-mode: both;
        animation-timing-function: linear;
        animation-timeline: scroll(nearest block);
      }
      /* Keep the host's original sticky positioning. Clear its paint only when
         the transcript is masked; older engines retain the native fallback. */
      ${seat} { background: transparent; }
    }
    ${header} {
      box-sizing: border-box;
      width: min(var(--win11mica-composer-width, 912px), calc(100% - 2 * var(--win11mica-gap)));
      margin: var(--win11mica-gap) auto 0;
      position: relative;
      z-index: 10;
      border: 0;
      border-radius: ${radius};
      background: ${pane};
      box-shadow: ${rim}, 0 4px 14px ${alpha('black',8)};
    }
    ${header}, ${inputCard} {
      background-image: ${sheen};
      background-clip: padding-box;
      backdrop-filter: ${acrylic};
    }
    ${header}::after { display: none; }
    ${sidebar} {
      margin-block: var(--win11mica-gap);
      margin-inline-start: var(--win11mica-gap);
      border: 0; border-radius: ${radius};
      position: relative; isolation: isolate;
      background: transparent; box-shadow: ${raised};
    }
    ${sidebar}::before, ${right}::before {
      content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
      background: ${s.frost ? `linear-gradient(145deg, ${alpha(layer,s.frost*.4)}, transparent 55%, ${alpha(accent,s.frost/7)}), ${pane}` : 'transparent'};
    }
    ${sidebar}::before { z-index: -1; }
    ${sidebar} :is([class$="_root"],[class*="_root "]):has([data-sidebar-scrollport], [data-sidebar-toggle]) {
      position: relative; max-width: 100%; background: transparent;
    }
    ${sidebar} :is([class$="_root"],[class*="_root "]):has([data-sidebar-scrollport]) { width: 100% !important; }
    ${sidebar} :is([class$="_scrollFade"],[class*="_scrollFade "]) { display: none; }
    ${sidebar} [class*="_footArea"] {
      position: relative; z-index: 1; color: ${token('alias-label-primary')};
    }
    ${sidebar} [class*="_footerActions"] button:not(:disabled) {
      color: ${token('alias-label-primary')} !important; text-shadow: none;
    }
    /* Keep the dock's left resize handle on its original grid boundary. */
    ${right} {
      top: var(--win11mica-gap); bottom: var(--win11mica-gap); right: var(--win11mica-gap);
      width: calc(var(--dsh-sidebar-right-panel-width) - var(--win11mica-gap));
      box-sizing: border-box; border-radius: ${radius}; overflow: clip;
      box-shadow: ${raised};
    }
    ${right}::before { z-index: 9; }
    ${right} :is([data-dockkit-host="dock"] > [data-dockkit-pane], [data-dockkit-host="dock"] > section, [data-dockkit-empty]) {
      background: transparent; border-inline-start: 0;
    }
    ${inputCard} {
      background-color: ${inputFill};
      border-radius: ${radius};
      box-shadow: ${rim}, ${token('elevation-soft')};
    }
    ${content} [data-composer-dock]:not(:empty) {
      padding-inline: min(var(--win11mica-gap), 9px);
      margin-top: min(var(--win11mica-gap), 4px);
      border-radius: ${smallRadius};
      background: ${tint('alias-bg-layer-1')};
      box-shadow: ${line};
    }
    ${content} [data-message-bubble] {
      border-radius: ${radius};
      background: ${tint('specific-bubble')};
      backdrop-filter: ${frost};
      box-shadow: ${line};
    }
    /* Keep the hit target for click-outside dismissal, but don't tint the desktop. */
    body [aria-hidden="true"][class*="_mask"]:has(+ [role="dialog"][data-shortcut-modal="settings"]) {
      background: transparent !important; backdrop-filter: none !important;
    }
    ${settings}, body [role="presentation"] > [role="dialog"][aria-modal="true"]:not([data-shortcut-modal="sidebar"]),
    body .st-api-diagnostic-overlay[role="dialog"],
    body [data-slot="conversation.input.overlay"] [role="dialog"]:not([aria-modal="true"]),
    body [popover]:popover-open:not(:has([data-menu-material])),
    body [role="menu"]:not([data-menu-material]):not([data-menu-material] *):not([role="menu"] *),
    body [role="listbox"]:not([data-menu-material]):not([data-menu-material] *):not([role="dialog"] *),
    body [data-trigger-menu]:not([data-menu-material]):not(:has([data-menu-material])) {
      background: ${surface}; background-image: ${surfaceSheen};
      backdrop-filter: ${surfaceBlur};
      box-shadow: ${rim}, 0 12px 36px ${alpha('black',16)};
    }
    /* Use the source filter only for a measured portal outside the application. */
    ${s.blur ? `
    body:has(#win11mica-local-blur) #root { filter: url("#win11mica-local-blur"); }
    body:has(#win11mica-local-blur) [data-win11mica-sampled] { backdrop-filter: none; }
    ` : ''}
    ${settings} {
      --dsw-alias-bg-layer-1: ${inner}; --dsw-alias-bg-module-platform: ${inner};
      --dsw-alias-bg-layer-3: ${inner}; --dsw-alias-bg-layer-2: ${inner};
      --dsw-settings-card-fill: ${inner};
    }
    ${settings} .win11mica-card { background: ${inner}; }
    ${inputCard}:has(.st-api-diagnostic-overlay) { backdrop-filter: none; }
    /* Reserve the visible diagnostic height in the existing transcript mask. */
    @supports (animation-timeline: scroll(nearest block)) {
      ${viewport}:has(.st-api-diagnostic-overlay) [data-slot="conversation.session"] > [class$="_viewArea"] {
        --mica-cut: max(0px, calc(100% - var(--win11mica-diagnostic, 0px)));
        mask-image: linear-gradient(transparent, black min(8%, var(--mica-edge)), black max(0px, calc(var(--mica-cut) - 16px)), transparent var(--mica-cut));
      }
    }
    body .st-api-diagnostic-overlay[role="dialog"] {
      --st-bg: transparent; --st-card: ${inner}; --st-layer: ${inner};
      bottom: calc(100% + 8px + var(--win11mica-extra, 0px));
      max-height: max(180px, min(65vh, calc(100vh - var(--win11mica-seat, 180px) - 165px))); border-radius: ${radius};
    }
    body .st-api-diagnostic-overlay[role="dialog"] .st-api-diagnostic-head { background: transparent; }
    ${menu} {
      --dsw-menu-surface-fill: ${surface}; --dsw-menu-backdrop-filter: ${surfaceBlur};
      background: transparent; border-radius: ${smallRadius}; box-shadow: ${raised};
      backdrop-filter: ${surfaceBlur};
    }
    ${menu} > [aria-hidden="true"][class$="_material"] {
      background: ${surface}; background-image: ${surfaceSheen};
      backdrop-filter: none; border-radius: inherit;
    }
    ${floatingButtons} {
      background: ${surface}; background-image: ${surfaceSheen};
      backdrop-filter: ${surfaceBlur}; box-shadow: ${rim}, 0 2px 8px ${alpha('black',8)};
    }
    ${floatingButtons}:hover { background-color: ${surfaceHover}; }
    @media (min-width: 768px) {
      ${settings} { border-radius: ${radius}; }
    }
    ${code}, ${code} > div:has(> [data-code-block-banner]) {
      --dsw-alias-markdown-code-block: ${tint('alias-bg-layer-2')};
      --dsl-code-block-background: var(--dsw-alias-markdown-code-block);
      --dsw-alias-markdown-code-block-banner: transparent;
      --shiki-background: transparent;
      border-radius: ${smallRadius};
    }
    ${code} [data-code-block-banner] { background: transparent; }
    @media (max-width: 767px) {
      ${app} { --win11mica-gap: ${Math.min(s.gap, 6)}px; }
    }
  `

  // This Chromium shell supports the accessibility media features; skip all glass when they ask for solid, high-contrast chrome.
  return `@supports (color: color-mix(in srgb, black, white)) {
    @media not ((forced-colors: active) or (prefers-reduced-transparency: reduce) or (prefers-contrast: more)) {
      ${skin}${material}
    }
  }`
}

    const h = React.createElement
    const formState = form => React.useSyncExternalStore(fn=>form.subscribe(fn),()=>form.getSnapshot())
    function previewStore(form) {
      let snapshot = {draft:{},feedback:''}, timer
      const listeners = new Set()
      const publish = (draft,feedback) => { snapshot = {draft,feedback}; listeners.forEach(listener => listener()) }
      async function flush() {
        const batch = snapshot.draft
        let accepted = false
        try { accepted = await form.mutate(operations(batch)) }
        catch { /* The settings form retains the last accepted values. */ }
        if (snapshot.draft === batch) publish({},accepted?'saved':'failed')
      }
      return {
        get: () => snapshot,
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
        set(key,value) {
          publish({...snapshot.draft,[key]:value},'saving')
          clearTimeout(timer)
          timer = setTimeout(flush, 180)
        },
        dismiss() { if (!Object.keys(snapshot.draft).length) publish({},'') },
        clear() { clearTimeout(timer); publish({},'') },
      }
    }
    function statusStore() {
      let snapshot = {bridge:'loading',status:'solid'}, timer, closed = false, pending = false, generation=0
      const listeners = new Set()
      async function update(force=false) {
        if (closed || (pending && !force)) return
        const seq=++generation
        pending = true
        let next
        try {
          const res = await fetch('/win11mica/status',{cache:'no-store',signal:AbortSignal.timeout(4500)})
          if (!res.ok) throw Error('status')
          next = await res.json()
        } catch { next = {bridge:'unreachable',status:'solid'} }
        if (closed || seq!==generation) return
        pending=false
        if (JSON.stringify(next)!==JSON.stringify(snapshot)) {
          snapshot=next
          listeners.forEach(fn=>fn())
        }
        return snapshot
      }
      return {
        get:()=>snapshot,
        subscribe(fn) { listeners.add(fn); return ()=>listeners.delete(fn) },
        start() {
          closed = false
          void update(); timer = setInterval(update,2600)
          return ()=>{closed=true;clearInterval(timer);listeners.clear()}
        },
        update,
      }
    }
    const copy = {
      zh: {
        window:'窗口材质', solid:'纯色', mica:'云母', acrylic:'亚克力', tabbed:'云母 Alt',
        install:'安装窗口桥接', restore:'还原窗口桥接',
        installHint:'安装需手动重启 DSH', restoreHint:'还原需手动重启 DSH',
        pending:'等待确认', quit:'等待 DSH 重启', cancel:'取消等待', cancelling:'正在取消…',
        cancelFailed:'取消失败，请暂勿退出 DSH', bridgeFailed:'操作失败，请重试',
        unknown:'当前版本暂不支持窗口桥接', runtime:'桥接助手不可用', conflict:'备份不匹配，无法安装',
        unrestorable:'缺少匹配的备份，无法还原', unavailable:'系统材质暂不可用', unreachable:'无法连接桥接助手',
        surfaceOpacity:'弹层与按钮不透明度', switching:'切换中…', switchFailed:'材质未生效，点击重试',
        appearance:'玻璃质感', opacity:'原生背景不透明度', blur:'模糊程度', frost:'磨砂程度', brightness:'背景亮度', radius:'圆角', gap:'卡片间距',
        reset:'恢复默认设置', saving:'正在保存…', saved:'已保存', failed:'保存失败，已恢复已保存的设置。', readOnly:'当前配置不可写。'
      },
      en: {
        window:'Window material', solid:'Solid', mica:'Mica', acrylic:'Acrylic', tabbed:'Mica Alt',
        install:'Install window bridge', restore:'Restore original window',
        installHint:'Installation requires a manual DSH restart.', restoreHint:'Restoring requires a manual DSH restart.',
        pending:'Waiting for confirmation', quit:'Waiting for DSH to restart', cancel:'Cancel', cancelling:'Cancelling…',
        cancelFailed:'Could not cancel. Keep DSH open.', bridgeFailed:'Operation failed. Please retry.',
        unknown:'Bridge not supported on this build.', runtime:'Bridge helper unavailable.', conflict:'Backup mismatch. Installation blocked.',
        unrestorable:'No matching backup to restore.', unavailable:'System material unavailable.', unreachable:'Cannot reach the bridge helper.',
        surfaceOpacity:'Popup and button opacity', switching:'Switching…', switchFailed:'Material unavailable. Select to retry.',
        appearance:'Glass appearance', opacity:'Native background opacity', blur:'Blur', frost:'Frost', brightness:'Background brightness', radius:'Corner radius', gap:'Card spacing',
        reset:'Restore default settings', saving:'Saving…', saved:'Saved', failed:'Could not save. Showing saved settings.', readOnly:'These settings are read-only.'
      }
    }
    const controls = `.win11mica-section{display:grid;gap:16px;color:var(--dsw-alias-label-primary);font-size:14px}.win11mica-section h2,.win11mica-section h3,.win11mica-section p{margin:0}.win11mica-section h2{font-size:18px}.win11mica-section h3{font-size:14px}.win11mica-section p,.win11mica-section small{color:var(--dsw-alias-label-secondary);line-height:1.5}.win11mica-card{display:grid;gap:11px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);padding:14px}.win11mica-line{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.win11mica-section input{accent-color:var(--dsw-alias-state-business-primary)}.win11mica-range{display:flex;gap:8px;align-items:center}.win11mica-range input{width:clamp(105px,22vw,220px)}.win11mica-range output{font-variant-numeric:tabular-nums;text-align:right;min-width:3em}.win11mica-bridge{display:grid;justify-items:start;gap:5px;border-top:1px solid var(--dsw-alias-border-l1);padding-top:12px}.win11mica-bridge .win11mica-line{width:100%}.win11mica-bridge small{font-size:12px}.win11mica-choices{display:flex;flex-wrap:wrap;gap:6px}.win11mica-section button{font:inherit;color:inherit;cursor:pointer;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);padding:6px 12px;background:var(--dsw-alias-bg-layer-2)}.win11mica-section button:hover{background:var(--dsw-alias-interactive-bg-hover)}.win11mica-section button[aria-pressed=true]{border-color:var(--dsw-alias-appearance-selected-border);background:var(--dsw-alias-appearance-selected-fill)}.win11mica-section button:disabled,.win11mica-section input:disabled{opacity:.52;cursor:default}`
    function bridgeView(state,local,launching,cancelRequested,failed) {
      if (!local) return null
      if (state.waiting) {
        if (state.error==='cancelFailed' || failed) return {notice:'cancelFailed',action:'cancel'}
        if (cancelRequested || state.error==='cancelling') return {notice:'cancelling'}
        return {notice:'quit',action:'cancel'}
      }
      if (state.pending || launching) return {notice:'pending'}
      const action = state.bridge==='available' ? 'install' : state.bridge==='installed' ? 'restore' : null
      if (!action) return ['unknown','runtime','conflict','unrestorable','unreachable'].includes(state.bridge) ? {notice:state.bridge} : null
      const error = failed || state.error==='failed' || state.error===true
      return {action,hint:error?'bridgeFailed':action+'Hint'}
    }
    function makeSection(form, store, preview) {
      return function Section({t}) {
        const {value,writable,status:formStatus} = formState(form)
        const {draft,feedback: previewFeedback} = React.useSyncExternalStore(preview.subscribe,preview.get)
        const s = normalize({...value,...draft})
        const state = React.useSyncExternalStore(store.subscribe,store.get)
        const [feedback,setFeedback] = React.useState('')
        const [launching,setLaunching] = React.useState(false)
        const request = React.useRef(0)
        const disabled = formStatus !== 'ready' || !writable
        const local = typeof window.dshDesktop?.protocolVersion === 'number' && document.documentElement.hasAttribute('data-windows-titlebar')
        const [switching,setSwitching] = React.useState(null)
        const [lastTarget,setLastTarget] = React.useState(null)
        async function commit(key,val) {
          if (switching) return
          preview.dismiss()
          const id = ++request.current
          const target = key==='material' ? val : defaults.material
          setSwitching(target); setLastTarget(null); setFeedback('')
          try {
            const accepted = key ? await form.set(key,val) : await form.mutate(operations({},true))
            if (!accepted) throw Error('refused')
            const applied = await store.update(true)
            if (id !== request.current) return
            if (local && ['installed','unrestorable'].includes(state.bridge) && applied?.status!==target) setLastTarget(target)
            else setFeedback('saved')
          } catch { if (id === request.current) setFeedback('failed') }
          finally { if (id===request.current) setSwitching(null) }
        }
        const [cancelRequested,setCancelRequested] = React.useState(false)
        React.useEffect(()=>{if(!state.pending) setCancelRequested(false)},[state.pending])
        const bridge = bridgeView(state,local,launching,cancelRequested,feedback==='bridgeFailed')
        async function bridgeAction() {
          if (!bridge?.action || launching) return
          preview.dismiss()
          if (bridge.action==='cancel') setCancelRequested(true)
          setLaunching(true); setFeedback('')
          try {
            const res=await fetch('/win11mica/'+bridge.action,{method:'POST',headers:{'X-Win11Mica-Action':'desktop'}})
            if (!res.ok) throw Error('bridge')
            await store.update()
          } catch { setFeedback('bridgeFailed') }
          finally { setLaunching(false) }
        }
        const bridgeButton = bridge?.action && h('button',{type:'button',disabled:launching,onClick:bridgeAction},t(bridge.action))
        const bridgeRow = bridge && h('div',{className:'win11mica-bridge','aria-live':'polite'},
          bridge.notice ? h('div',{className:'win11mica-line'},h('span',null,t(bridge.notice)),bridgeButton) : bridgeButton,
          bridge.hint && h('small',null,t(bridge.hint)))
        const card=(name,...children)=>h('section',{className:'win11mica-card'},h('h3',null,t(name)),...children)
        function range(key,unit) {
          const current=s[key], [min,max]=limits[key]
          return h('label',{className:'win11mica-line',key},t(key),h('span',{className:'win11mica-range'},
            h('input',{type:'range',min,max,step:1,disabled,value:current,onChange:e=>preview.set(key,e.currentTarget.valueAsNumber)}),
            h('output',null,current+unit)))
        }
        return h('div',{className:'win11mica-section','data-win11mica-settings':''},
          h('style',null,controls),h('h2',null,'Win11Mica'),
          card('window',h('div',{className:'win11mica-choices',role:'group','aria-label':t('window'),'aria-busy':Boolean(switching)},...materials.map(key=>h('button',{key,type:'button',disabled:disabled||Boolean(switching),'aria-pressed':(switching??s.material)===key,onClick:()=>commit('material',key)},t(key))),
            h('small',{role:'status',style:{alignSelf:'center'}},switching?t('switching'):lastTarget && lastTarget===s.material && state.status!==lastTarget?t('switchFailed'):'')),
            range('opacity','%'),bridgeRow),
          card('appearance',range('surfaceOpacity','%'),range('blur','px'),range('frost','%'),range('brightness','%'),range('radius','px'),range('gap','px')),
          h('div',{className:'win11mica-line'},h('button',{type:'button',disabled:disabled||Boolean(switching),onClick:()=>{preview.clear();void commit()}},t('reset')),h('small',{role:'status'},disabled&&formStatus!=='loading'?t('readOnly'):(previewFeedback==='saving'?t('saving'):previewFeedback==='failed'?t('failed'):feedback&&feedback!=='bridgeFailed'?t(feedback):previewFeedback==='saved'?t('saved'):''))))
      }
    }
    function alignConversationCards() {
      const root = document.getElementById('root')
      if (!root) return
      const selector = '[data-conversation-content][data-conversation-variant="main"]'
      let scope, content, frame, diagnostic, input, seat
      const resize = new ResizeObserver(update)
      const clearDiagnostic = () => {
        diagnosticResize.disconnect()
        for (const key of ['--win11mica-extra','--win11mica-seat','--win11mica-diagnostic']) scope?.style.removeProperty(key)
        diagnostic=input=seat=null
      }
      const diagnosticResize = new ResizeObserver(()=>{
        if (!diagnostic?.isConnected || !scope || !seat || !input) return
        let offset=0, el=input
        while(el && el!==seat) { offset+=el.offsetTop; el=el.offsetParent }
        const extra=el===seat ? Math.max(0,offset) : 0
        const height=diagnostic.offsetHeight, currentSeat=seat.offsetHeight
        scope.style.setProperty('--win11mica-extra',extra+'px')
        scope.style.setProperty('--win11mica-seat',currentSeat+'px')
        scope.style.setProperty('--win11mica-diagnostic',(height+8)+'px')
      })
      function bindDiagnostic() {
        const next=content?.querySelector('[data-composer-seat] .st-api-diagnostic-overlay')
        if(next===diagnostic)return
        clearDiagnostic()
        if(!next)return
        diagnostic=next
        input=next.closest('[data-composer-card]')
        seat=next.closest('[data-composer-seat]')
        for (const element of [diagnostic,input,seat]) if(element) diagnosticResize.observe(element)
      }
      function update() {
        if (!content?.isConnected || !scope) return
        const width = getComputedStyle(content).getPropertyValue('--dsh-composer-card-max-width').trim()
        if (width && scope.style.getPropertyValue('--win11mica-composer-width') !== width) {
          scope.style.setProperty('--win11mica-composer-width', width)
        }
      }
      const widthChanges = new MutationObserver(update)
      function attach() {
        frame = undefined
        const next = root.querySelector(selector)
        if (content !== next) {
          clearDiagnostic()
          resize.disconnect()
          widthChanges.disconnect()
          scope?.style.removeProperty('--win11mica-composer-width')
          content = next
          scope = content?.closest('[data-phase]')
          if (content) {
            resize.observe(content)
            widthChanges.observe(content,{attributes:true,attributeFilter:['style']})
          }
        }
        bindDiagnostic()
        const anchor=content?.querySelector('[data-composer-overlay]')
        if(anchor!==observedAnchor) {
          overlayChanges.disconnect()
          observedAnchor=anchor
          if(anchor) overlayChanges.observe(anchor,{childList:true,subtree:true})
        }
        update()
      }
      let observedAnchor
      const overlayChanges=new MutationObserver(()=>{ if(!diagnostic?.isConnected) bindDiagnostic() })
      const changes = new MutationObserver(()=>{
        if ((!content?.isConnected || !observedAnchor?.isConnected) && frame === undefined) frame = requestAnimationFrame(attach)
      })
      attach()
      changes.observe(root,{subtree:true,childList:true})
      return ()=>{
        overlayChanges.disconnect()
        clearDiagnostic()
        resize.disconnect()
        widthChanges.disconnect()
        changes.disconnect()
        if (frame !== undefined) cancelAnimationFrame(frame)
        scope?.style.removeProperty('--win11mica-composer-width')
      }
    }
    function portalBounds(panel,root) {
      const x = Math.max(0, panel.left - root.left), y = Math.max(0, panel.top - root.top)
      const width = Math.min(panel.right, root.right) - root.left - x
      const height = Math.min(panel.bottom, root.bottom) - root.top - y
      return width > 1 && height > 1 ? {x,y,width,height} : null
    }
    function PortalBlur({blur}) {
      const [area,setArea] = React.useState(null)
      React.useLayoutEffect(()=>{
        const root=document.getElementById('root')
        if (!root) return
        const selector='[data-shortcut-modal="settings"][role="dialog"], [data-menu-material="translucent"]'
        let panel, frame
        const measure=()=>{
          frame=undefined
          const portals=[...document.querySelectorAll(selector)].filter(n=>!root.contains(n) && n.getClientRects().length && getComputedStyle(n).visibility!=='hidden')
          const next=portals.find(n=>n.matches('[data-shortcut-modal="settings"]')) || portals[0]
          if(next!==panel) {
            panel?.removeAttribute('data-win11mica-sampled')
            resize.disconnect(); panel=next
            if(panel) { resize.observe(panel); resize.observe(root) }
          }
          if(!panel){setArea(null);return}
          const box=portalBounds(panel.getBoundingClientRect(),root.getBoundingClientRect())
          if(!box){panel.removeAttribute('data-win11mica-sampled');setArea(null);return}
          panel.setAttribute('data-win11mica-sampled','')
          const radius=Math.min(parseFloat(getComputedStyle(panel).borderTopLeftRadius)||0,box.width/2,box.height/2)
          setArea(prev=>prev && prev.radius===radius && Object.keys(box).every(k=>box[k]===prev[k]) ? prev : {...box,radius})
        }
        const schedule=()=>{if(frame===undefined) frame=requestAnimationFrame(measure)}
        const resize=new ResizeObserver(schedule)
        const mutations=new MutationObserver(records=>{
          if(panel && !panel.isConnected) return schedule()
          if(records.some(r=>!root.contains(r.target) && (r.type==='attributes' ? r.target.matches(selector) || r.target===panel?.parentElement : [...r.addedNodes].some(n=>n.nodeType===1 && (n.matches(selector)||n.querySelector(selector)))))) schedule()
        })
        mutations.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','aria-hidden','data-menu-phase']})
        const settled=e=>{ if(panel && (e.target===panel || e.target===panel.parentElement)) schedule() }
        document.addEventListener('animationend',settled,true)
        document.addEventListener('transitionend',settled,true)
        window.addEventListener('resize',schedule)
        measure()
        return ()=>{
          panel?.removeAttribute('data-win11mica-sampled')
          mutations.disconnect(); resize.disconnect()
          document.removeEventListener('animationend',settled,true)
          document.removeEventListener('transitionend',settled,true)
          window.removeEventListener('resize',schedule)
          if(frame!==undefined) cancelAnimationFrame(frame)
        }
      },[])
      if(!area) return null
      const {x,y,width,height,radius}=area
      const edge=radius/2
      // For translucent pixels, drawing the blur on top leaves sharp text behind.
      // Split the source, then add complementary premultiplied pixels only once.
      return h('svg',{width:0,height:0,'aria-hidden':true,style:{position:'absolute',pointerEvents:'none'}},
        h('defs',null,h('filter',{id:'win11mica-local-blur',filterUnits:'objectBoundingBox',primitiveUnits:'userSpaceOnUse',x:'0%',y:'0%',width:'100%',height:'100%',colorInterpolationFilters:'sRGB'},
          h('feFlood',{x,y,width,height,floodColor:'white',result:'box'}),
          h('feGaussianBlur',{in:'box',stdDeviation:edge,result:'feather'}),
          h('feComponentTransfer',{in:'feather',result:'area'},h('feFuncA',{type:'linear',slope:16,intercept:-7.5})),
          h('feGaussianBlur',{in:'SourceGraphic',stdDeviation:blur,edgeMode:'duplicate',result:'soft'}),
          h('feComposite',{in:'SourceGraphic',in2:'area',operator:'out',result:'outside'}),
          h('feComposite',{in:'soft',in2:'area',operator:'in',result:'inside'}),
          h('feComposite',{in:'inside',in2:'outside',operator:'arithmetic',k2:1,k3:1}))))
    }
    function makeSurface(form,store,preview) {
      return function Surface() {
        const {value} = formState(form)
        const env = React.useSyncExternalStore(store.subscribe,store.get)
        const {draft} = React.useSyncExternalStore(preview.subscribe,preview.get)
        const s = normalize({...value,...draft})
        const native = Boolean(window.dshDesktop && ['installed','unrestorable'].includes(env.bridge) && materials.includes(env.status) && env.status!=='solid')
        const css = glassCSS(s,native)
        const style = React.useRef(null)
        React.useLayoutEffect(()=>{
          const element = document.createElement('style')
          element.dataset.win11mica = 'surface'
          document.head.append(element)
          style.current = element
          return ()=>{ element.remove(); style.current = null }
        },[])
        React.useLayoutEffect(()=>{ style.current.textContent = css },[css])
        return s.blur > 0 ? h(PortalBlur,{blur:s.blur,key:s.radius}) : null
      }
    }
    return {
      inject: ['theme','slots','locale','configForms'],
      apply(ctx) {
        const form = ctx.configForms.get(entry), store = statusStore(), preview = previewStore(form)
        ctx.effect(()=>ctx.locale.register('win11mica',copy),'Win11Mica: locale')
        ctx.effect(()=>ctx.theme.overrideTokens('dsh-win11mica',tokens),'Win11Mica: palette')
        ctx.effect(()=>store.start(),'Win11Mica: bridge observation')
        ctx.effect(alignConversationCards,'Win11Mica: conversation width')
        ctx.effect(()=>()=>preview.clear(),'Win11Mica: preview lifecycle')
        ctx.slots.inject('shell.overlay',()=>ctx.slots.register({name:'shell.overlay',id:'win11mica-surface',order:35},makeSurface(form,store,preview)))
        ctx.slots.inject('settings.section',()=>ctx.slots.register({name:'settings.section',id:'win11mica',order:35,label:()=> 'Win11Mica',locale:'win11mica'},makeSection(form,store,preview)))
      }
    }
  }
})
