import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { basename, dirname, join } from 'node:path'
import { homedir, release } from 'node:os'

const backdrops = Object.freeze({solid:1, mica:2, acrylic:3, tabbed:4})
const SYSTEM_BACKDROP = 38
export function supported() {
  return process.platform==='win32' && Boolean(process.versions.electron) && Number(release().split('.')[2])>=22621 && basename(process.execPath).toLowerCase()==='deepseek harness.exe'
}
export function startBridge(mode,expected='') {
  if (!supported() || !['inspect','install','restore'].includes(mode)) throw Error('unsupported')
  const home=process.env.DSH_HOME || join(homedir(),'.dsh')
  const runtime=join(home,'dsh-runtimes','dsh-primary-runtime','dependencies','node','bin','node.exe')
  if (!existsSync(runtime)) throw Error('runtime')
  const script=fileURLToPath(new URL('./bridge-worker.js',import.meta.url))
  const env={}
  for (const name of ['SystemRoot','WINDIR','USERPROFILE','TEMP','TMP','LOCALAPPDATA','APPDATA','Path','PATHEXT','COMSPEC','ProgramFiles','ProgramFiles(x86)','ProgramData','SystemDrive','HOMEDRIVE','HOMEPATH','USERNAME','USERDOMAIN','PUBLIC','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE']) {
    if (process.env[name]) env[name]=process.env[name]
  }
  env.DSH_HOME=home
  env.DSH_PROFILE_DIR=process.env.DSH_PROFILE_DIR || join(home,'profiles','desktop')
  return spawn(runtime,[script,mode,dirname(process.execPath),expected],{
    cwd:dirname(script),env,detached:true,stdio:['ignore','ignore','ignore','ipc'],windowsHide:true
  })
}

export function desktopApi() {
  const require = createRequire(import.meta.url)
  const k = require(join(dirname(process.execPath), 'resources', 'app.asar', 'dsh', 'node_modules', 'koffi'))
  const win = k.load('user32.dll')
  const dwm = k.load('dwmapi.dll')
  const next = win.func('intptr_t FindWindowExW(intptr_t, intptr_t, str16, str16)')
  const getPid = win.func('uint32_t GetWindowThreadProcessId(intptr_t, void *)')
  const visible = win.func('int IsWindowVisible(intptr_t)')
  const owner = win.func('intptr_t GetWindow(intptr_t, uint32_t)')
  const get = dwm.func('long DwmGetWindowAttribute(intptr_t, uint32_t, void *, uint32_t)')
  const set = dwm.func('long DwmSetWindowAttribute(intptr_t, uint32_t, void *, uint32_t)')
  const pid = Buffer.alloc(4)
  const value = Buffer.alloc(4)
  function owns(hwnd) {
    return !!getPid(hwnd, pid) && pid.readUInt32LE() === process.ppid && !owner(hwnd, 4)
  }
  return {
    owns,
    find() {
      let hwnd = 0, found = 0
      for (let i = 0; i < 1024; i++) {
        hwnd = next(0, hwnd, 'Chrome_WidgetWin_1', null)
        if (!hwnd) return found
        if (!owns(hwnd) || !visible(hwnd)) continue
        if (found) return 0 // ambiguous: never guess by title or by executable name
        found = hwnd
      }
      return 0
    },
    read(hwnd) {
      if (!owns(hwnd) || get(hwnd, SYSTEM_BACKDROP, value, 4) !== 0) return null
      return value.readInt32LE()
    },
    write(hwnd, type) {
      value.writeInt32LE(type)
      return owns(hwnd) && set(hwnd, SYSTEM_BACKDROP, value, 4) === 0
    }
  }
}

export function controller(api) {
  let hwnd = 0, previous = null, applied = null
  function releaseWindow() {
    if (hwnd && previous !== null && api.read(hwnd) === applied) api.write(hwnd, previous)
    hwnd = 0
    previous = applied = null
  }
  return {
    sync(material='mica') {
      if (!Object.hasOwn(backdrops, material)) return 'unavailable'
      if (hwnd && !api.owns(hwnd)) { hwnd = 0; previous = applied = null }
      if (!hwnd) hwnd = api.find()
      if (!hwnd) return 'waiting'
      const value = api.read(hwnd)
      if (value === null) return 'unavailable'
      const target = backdrops[material]
      if (value === target) return material
      if (!api.write(hwnd, target)) return 'unavailable'
      previous ??= value
      applied = target
      return api.read(hwnd) === target ? material : 'unavailable'
    },
    dispose: releaseWindow
  }
}
