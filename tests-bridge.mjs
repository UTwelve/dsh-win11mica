import assert from 'node:assert/strict'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fs, plan, sha, transform, applyPlan } from './bridge-engine.js'
import { inspect, commit, digest } from './bridge-transaction.js'
import { windows } from './bridge-win.js'

// No production operation is invoked. The only writable target is this test's unique copy.
const root=dirname(process.env.DSH_NODE_EXECUTABLE)
const real=join(root,'resources','app.asar'), before=digest(real)
const lab=fs.mkdtempSync(join(tmpdir(),'win11mica-lab-'))
const resources=join(lab,'resources'), test=join(resources,'app.asar')
const api=windows(root)
const replace=(target,file,rollback)=>{
  assert.equal(target,test)
  assert.equal(dirname(file),resources)
  if (rollback) assert.equal(dirname(rollback),resources)
  api.replace(target,file,rollback)
}
try {
  fs.mkdirSync(resources)
  fs.copyFileSync(real,test,fs.constants.COPYFILE_EXCL)
  const lock=api.lockExe(test)
  try { assert.throws(()=>fs.openSync(test,'r')) } finally { lock() }
  assert.equal(api.running(),true)
  const prepared=inspect(lab)
  assert.equal(prepared.state,'available')
  assert.equal(prepared.current,before)
  console.log('Preflight',prepared.version,prepared.state,prepared.current)
  {
    const archive=fs.readFileSync(test),patch=plan(archive)
    const src=archive.subarray(patch.offset,patch.offset+patch.newMain.length).toString('utf8')
    const changed='// Layout changed in a later build.\n'+src.replace('width: 1280,','width: 1320,')
    const out=transform(changed)
    assert.equal(out.state,'available')
    assert.equal(Buffer.byteLength(changed),Buffer.byteLength(out.source))
    assert.equal(transform(out.source).state,'installed')
    assert.throws(()=>transform(src.replace('const enterWorkspace = async','const alternateWorkspace = async')))
    assert.throws(()=>transform(src.replace('backgroundColor: chromeFallbackFill(),','backgroundColor: otherFill(),')))
    const paint='if (process.platform === "win32") window.setBackgroundColor(chromeFallbackFill());'
    assert.ok(src.includes(paint))
    assert.throws(()=>transform(src.replace(paint,paint+'\n'+paint)))
    const tamper=patch.offset+16
    archive[tamper]^=1
    assert.throws(()=>plan(archive),/摘要/)
    archive[tamper]^=1
    assert.equal(sha(applyPlan(archive,patch)),prepared.patched)
    assert.equal(archive.length,fs.statSync(test).size)
    console.log('PASS changed layout, nonmatching/ambiguous code, corrupted source and patched integrity')
  }
  // A leftover rc.1 backup must neither block nor get used for this installation.
  const old=test+'.material-030rc1.bak'
  fs.writeFileSync(old,'old build',{flag:'wx'})
  const oldHash=digest(old)
  assert.throws(()=>commit(lab,'install',{...prepared,current:'stale'},replace),/变化/)
  assert.equal(digest(test),before)
  assert.equal(commit(lab,'install',prepared,replace).hash,prepared.patched)
  const installed=inspect(lab)
  assert.equal(installed.state,'installed')
  assert.equal(digest(installed.backup),before)
  assert.throws(()=>commit(lab,'install',installed,replace),/不允许/)
  assert.throws(()=>commit(lab,'restore',installed,replace,()=> 'fault'),/完整性/)
  assert.equal(digest(test),installed.patched)
  assert.equal(commit(lab,'restore',installed,replace).hash,before)
  assert.equal(digest(test),before)
  assert.equal(digest(old),oldHash)
  console.log('PASS native ReplaceFileW, backup, repeat rejection, failed verification rollback and exact restore')
  const again=inspect(lab)
  commit(lab,'install',again,replace)
  fs.appendFileSync(again.backup,'damaged')
  assert.equal(inspect(lab).state,'unrestorable')
  assert.throws(()=>commit(lab,'restore',installed,replace))
  assert.equal(digest(test),installed.patched)
  assert.equal(digest(real),before)
  console.log('PASS mismatched backup rejected; live application unchanged')
} finally {
  assert.equal(resolve(dirname(lab)),resolve(tmpdir()))
  assert.ok(basename(lab).startsWith('win11mica-lab-'))
  assert.equal(fs.lstatSync(lab).isSymbolicLink(),false)
  fs.rmSync(lab,{recursive:true,force:true})
}
