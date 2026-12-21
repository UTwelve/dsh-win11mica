import { createRequire } from 'node:module'
import { join } from 'node:path'
import { check } from './bridge-engine.js'

export function windows(root) {
  const k=createRequire(import.meta.url)(join(root,'resources','app.asar.unpacked','dsh','node_modules','koffi'))
  const kernel=k.load('kernel32.dll'), user=k.load('user32.dll')
  const close=kernel.func('int CloseHandle(intptr_t)')
  const create=kernel.func('intptr_t CreateFileW(str16, uint32_t, uint32_t, void *, uint32_t, uint32_t, intptr_t)')
  const swap=kernel.func('int ReplaceFileW(str16, str16, str16, uint32_t, void *, void *)')
  const mutex=kernel.func('intptr_t CreateMutexW(void *, int, str16)')
  const release=kernel.func('int ReleaseMutex(intptr_t)')
  const acquire=kernel.func('uint32_t WaitForSingleObject(intptr_t, uint32_t)')
  const snapshot=kernel.func('intptr_t CreateToolhelp32Snapshot(uint32_t, uint32_t)')
  const first=kernel.func('int Process32FirstW(intptr_t, void *)'), next=kernel.func('int Process32NextW(intptr_t, void *)')
  const message=user.func('int MessageBoxTimeoutW(intptr_t, str16, str16, uint32_t, uint16_t, uint32_t)')
  const valid=h=>Boolean(h) && Number(h)!==-1
  return {
    confirm: text=>message(0,text,'Win11Mica · 窗口桥接',0x50134,0,120000)===6,
    report: text=>message(0,text,'Win11Mica · 窗口桥接',0x50010,0,90000),
    exclusive() {
      const handle=mutex(null,0,'Global\\dsh-win11mica-bridge-v2')
      check(valid(handle),'无法锁定操作')
      if (![0,128].includes(acquire(handle,0))) { close(handle); throw Error('已有窗口桥接助手正在运行') }
      return ()=>{ release(handle); close(handle) }
    },
    running() {
      // PROCESSENTRY32W.szExeFile follows the pointer-sized heap field. Conservatively wait for all DSH instances.
      const x86=process.arch==='ia32', row=Buffer.alloc(x86?556:568), at=x86?36:44
      row.writeUInt32LE(row.length)
      const h=snapshot(2,0)
      check(valid(h),'无法核对 DSH 进程')
      try {
        check(first(h,row),'无法枚举桌面进程')
        do {
          const name=row.toString('utf16le',at,at+520).split('\0',1)[0]
          if (name.toLowerCase()==='deepseek harness.exe') return true
        } while(next(h,row))
        return false
      } finally { close(h) }
    },
    lockExe(exe) {
      // No sharing: prevent a second launch during the verified replacement.
      const handle=create(exe,0x80000000,0,null,3,0x80,0)
      check(valid(handle),'无法独占桌面程序，请完全退出后重试')
      return ()=>close(handle)
    },
    replace(target,stage,previous) {
      check(swap(target,stage,previous,0,null,null),'Windows 无法替换文件，请确认目录可写且程序已退出')
    }
  }
}
