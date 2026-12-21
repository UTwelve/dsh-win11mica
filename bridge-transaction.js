import { join, dirname, basename } from 'node:path'
import { randomUUID, createHash } from 'node:crypto'
import { fs, sha, check, plan, applyPlan } from './bridge-engine.js'

const legacy = {
  patched:'b36b8c8739b30957299089d982b9dcfdcbb94eb412fb88149e17a38d9f59c78a',
  original:'a9d03513bcd6028132cb9e8061715a0ffb42267d027aff42a4a87f4d1b38ced1'
}
function regular(file) {
  const st=fs.lstatSync(file)
  check(st.isFile() && !st.isSymbolicLink() && st.nlink===1 && st.size>0 && st.size<=512*1024*1024,'不是受支持的本地普通文件：'+basename(file))
}
export function digest(file) {
  regular(file)
  const h=createHash('sha256'), b=Buffer.allocUnsafe(1024*1024), fd=fs.openSync(file,'r')
  try { for (let n;(n=fs.readSync(fd,b))>0;) h.update(b.subarray(0,n)) }
  finally { fs.closeSync(fd) }
  return h.digest('hex')
}
function read(file) { regular(file); return fs.readFileSync(file) }
function target(root) {
  const resources=join(root,'resources')
  for (const dir of [root,resources]) check(fs.lstatSync(dir).isDirectory() && !fs.lstatSync(dir).isSymbolicLink(),'拒绝链接安装目录')
  return join(resources,'app.asar')
}
function backupOf(archive,patched) {
  return archive+(patched===legacy.patched ? '.material-030rc1.bak' : `.win11mica-${patched}.bak`)
}
// A restore must reproduce the *entire* installed archive, not just its version or main.js.
function validateBackup(backup,patched) {
  const bytes=read(backup), original=sha(bytes)
  if (patched===legacy.patched) check(original===legacy.original,'旧版备份不匹配')
  else {
    const patch=plan(bytes)
    check(patch.state==='available' && sha(applyPlan(bytes,patch))===patched,'备份不能还原当前构建')
  }
  return original
}
export function inspect(root) {
  const archive=target(root), bytes=read(archive), current=sha(bytes)
  const patch=plan(bytes), {version,state}=patch
  const patched=state==='available' ? sha(applyPlan(bytes,patch)) : current
  const backup=backupOf(archive,patched)
  const exists=fs.lstatSync(backup,{throwIfNoEntry:false})!==undefined
  let original=current
  if (state==='installed') {
    try { original=validateBackup(backup,patched) }
    catch { return {state:'unrestorable',version,current} }
  } else if (exists && digest(backup)!==current) return {state:'conflict',version,current}
  return {state,version,archive,backup,exists,original,patched,current}
}
function exclusiveWrite(path,data) {
  const fd=fs.openSync(path,'wx',0o600)
  try { fs.writeFileSync(fd,data); fs.fsyncSync(fd) } finally { fs.closeSync(fd) }
}
export function commit(root,mode,before,replace,verify=digest) {
  check(mode==='install' || mode==='restore','未知操作')
  const install=mode==='install', now=inspect(root)
  check(now.state===(install?'available':'installed'),'当前窗口状态不允许该操作')
  check(['current','original','patched','backup','exists','version'].every(k=>before[k]===now[k]),'等待期间程序或备份已变化，请重新确认')
  const {archive,backup,original,patched,current}=now
  check(dirname(archive)===dirname(backup) && backup===backupOf(archive,patched),'备份位置无效')
  const wanted=install ? patched : original
  const id=randomUUID(), stage=`${archive}.${id}.tmp`, previous=`${archive}.${id}.previous`
  let staged=false, replacing=false
  try {
    const data=read(install ? archive : backup)
    check(sha(data)===original,'原始文件已变化')
    if (install && !now.exists) {
      // Publish the verified backup without ever overwriting a previous backup.
      exclusiveWrite(stage,data); staged=true
      check(digest(stage)===original,'新备份校验失败')
      fs.copyFileSync(stage,backup,fs.constants.COPYFILE_EXCL)
      fs.unlinkSync(stage); staged=false
    }
    check(digest(backup)===original,'备份无效')
    if (install) applyPlan(data,plan(data))
    check(sha(data)===wanted,'预览结果与写入候选不同')
    exclusiveWrite(stage,data); staged=true
    check(digest(stage)===wanted && digest(archive)===current,'替换前文件已变化')
    replacing=true
    replace(archive,stage,previous)
    staged=false
    check(verify(archive)===wanted && digest(previous)===current,'替换后完整性检查失败')
  } catch (err) {
    if (replacing && fs.existsSync(previous)) {
      try {
        if (fs.existsSync(archive)) replace(archive,previous,null)
        else fs.renameSync(previous,archive)
        check(digest(archive)===current,'回滚摘要不匹配')
      } catch { throw Error('无法验证回滚。请保留备份和 .previous 文件，用官方安装包修复 DSH。') }
    }
    throw err
  } finally { if (staged && fs.existsSync(stage)) fs.unlinkSync(stage) }
  try { fs.unlinkSync(previous) }
  catch { return {hash:wanted,warning:`归档已验证，但未能清理临时副本：${previous}`} }
  return {hash:wanted}
}
