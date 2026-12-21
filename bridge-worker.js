import { spawn } from 'node:child_process'
import { join, isAbsolute } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { check } from './bridge-engine.js'
import { digest, inspect, commit } from './bridge-transaction.js'
import { windows } from './bridge-win.js'

const [mode,root,expected] = process.argv.slice(2)
const tell = result => process.send?.(result)
let api, release, cancelled=false
process.on('message',msg=>{ if(msg==='cancel') cancelled=true })
async function run() {
  check(process.platform==='win32' && isAbsolute(root) && ['inspect','install','restore'].includes(mode),'调用参数无效')
  const exe=join(root,'DeepSeek Harness.exe')
  if (mode==='inspect') {
    const {state,version,current}=inspect(root)
    windows(root) // Fail closed if the native helper cannot be loaded.
    tell({state,version,current})
    return 0
  }
  api=windows(root)
  release=api.exclusive()
  const before=inspect(root), exeHash=digest(exe)
  check(before.current===expected && before.state===(mode==='install'?'available':'installed'),'预览后构建已变化，请重启后重新检测')
  check(api.running(),'请从正在运行的 DSH 桌面版发起操作')
  const verb=mode==='install'?'备份并安装透明窗口桥接':'从已验证的备份还原窗口程序'
  const confirmed=api.confirm(`是否${verb}？\n\nDSH ${before.version}\n目标：${before.archive}\n备份：${before.backup}\n\n此操作修改本机该安装目录的程序归档，影响该安装下的所有用户。\n请保存工作，确认后在 3 分钟内从托盘正常退出所有 DSH 实例。\n成功后自动重新打开 DSH。选“否”或超时不作更改。`)
  if (!confirmed) return 2
  tell({waiting:true})
  const end=Date.now()+180000
  while (api.running()) {
    if (cancelled || Date.now()>=end) return 2
    await pause(500)
  }
  if (cancelled || Date.now()>=end) return 2
  check(digest(exe)===exeHash,'等待期间程序已更新，未修改归档')
  let result
  const unlock=api.lockExe(exe)
  try {
    check(!api.running(),'桌面正在重新启动，已停止')
    result=commit(root,mode,before,api.replace)
  } finally { unlock() }
  try {
    if (!api.running() && digest(exe)===exeHash) {
      const env={...process.env}
      for (const key of ['ELECTRON_RUN_AS_NODE','ELECTRON_NO_ASAR','NODE_CHANNEL_FD','NODE_OPTIONS']) delete env[key]
      const child=spawn(exe,[],{cwd:root,env,detached:true,stdio:'ignore'})
      await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject)})
      child.unref()
    }
  } catch { throw Error('文件已验证，自动启动失败。请从开始菜单重新打开 DSH。') }
  if (result.warning) api.report(result.warning)
  return 0
}
try { process.exitCode=await run() }
catch (err) {
  process.exitCode=1
  const reason=String(err.message).slice(0,350)
  if (process.connected) tell({state:'unknown',reason})
  if (mode!=='inspect') api?.report(reason)
} finally {
  release?.()
  if (process.connected) process.disconnect()
}
