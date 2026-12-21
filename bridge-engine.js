import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { join, dirname } from 'node:path'
import { homedir } from 'node:os'

export const sha = bytes => createHash('sha256').update(bytes).digest('hex')
export const check = (ok, reason) => { if (!ok) throw new Error(reason) }
export const home = process.env.DSH_HOME || join(homedir(), '.dsh')
export const profile = process.env.DSH_PROFILE_DIR || join(home, 'profiles', 'desktop')
const local = createRequire(import.meta.url)
export const fs = process.versions.electron ? local('original-fs') : local('node:fs')
let parser
function parse(source) {
  if (!parser) {
    const paths = [dirname(import.meta.filename),profile]
    if (process.versions.electron) paths.push(join(dirname(process.execPath),'resources','app.asar','dsh'))
    parser = local(local.resolve('acorn',{paths}))
  }
  return parser.parse(source,{ecmaVersion:'latest',sourceType:'module'})
}
const utf8 = bytes => new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)
function one(list, label) {
  check(list.length === 1, `${label}：期望唯一匹配，实际 ${list.length}`)
  return list[0]
}
function declaration(body, name) {
  return one(body.flatMap(n=>n.type === 'VariableDeclaration' ? n.declarations : []).filter(d=>d.id.name === name),name).init
}
const lit = (node,value) => node?.type === 'Literal' && node.value === value
const ident = (n,key) => n?.type === 'Identifier' && n.name === key
const member = (n,obj,key) => n?.type === 'MemberExpression' && !n.computed && ident(n.object,obj) && ident(n.property,key)
const windows = n => n?.type === 'BinaryExpression' && n.operator === '===' && member(n.left,'process','platform') && lit(n.right,'win32')
const primary = n => n?.type === 'LogicalExpression' && n.operator === '&&' && windows(n.left) && ident(n.right,'primary')
const keyOf = p => p.type === 'Property' && !p.computed && p.kind === 'init' ? p.key.name : null
const setter = node => node?.type === 'ExpressionStatement' && node.expression.type === 'CallExpression' && member(node.expression.callee,'window','setBackgroundColor') && node.expression.arguments.length === 1
const transparent = '#00000000'

// Only change the primary Windows constructor and the two writes that would paint over it.
// Match nodes, not text: comments, other windows and the macOS backdrop are never anchors.
function locate(program) {
  const fn = name => one(program.body.filter(n=>n.type==='FunctionDeclaration' && n.id.name===name),name).body.body
  const create=fn('createWindow'), main=fn('main')
  const ctor=declaration(create,'window')
  check(ctor?.type==='NewExpression' && ident(ctor.callee,'BrowserWindow') && ctor.arguments.length===1 && ctor.arguments[0].type==='ObjectExpression','主窗口构造函数已变化')
  const opts=ctor.arguments[0].properties
  check(program.body.some(n=>n.type==='ImportDeclaration' && n.source.value==='electron' && n.specifiers.some(s=>ident(s.local,'BrowserWindow') && ident(s.imported,'BrowserWindow'))),'未识别 Electron 窗口导入')
  check(!opts.some(p=>['backgroundColor','backgroundMaterial','transparent'].includes(keyOf(p))),'窗口已有其他底色覆盖')
  const branch=one(opts.filter(p=>p.type==='SpreadElement' && p.argument.type==='ConditionalExpression' && primary(p.argument.test)), 'Windows 主窗口选项').argument
  check(branch.alternate.type==='ObjectExpression' && !branch.alternate.properties.length && branch.consequent.type==='ObjectExpression','窗口分支已变化')
  const props=branch.consequent.properties
  check(props.every(p=>keyOf(p)) && lit(props.find(p=>keyOf(p)==='titleBarStyle')?.value,'hidden'),'窗口选项已变化')
  const color=one(props.filter(p=>keyOf(p)==='backgroundColor'),'底色')
  const material=props.filter(p=>keyOf(p)==='backgroundMaterial')
  const updateBlock=one(create.filter(n=>n.type==='IfStatement' && primary(n.test)),'主题回调').consequent.body
  const onChange=declaration(updateBlock,'updateBackground')
  const guard=one(onChange.body.body.filter(n=>n.type==='IfStatement' && setter(n.consequent)),'主题底色')
  check(guard.test.operator==='!' && member(guard.test.argument?.callee,'window','isDestroyed') && !guard.alternate,'主题回调保护已变化')
  const primaryWindow=declaration(declaration(main,'createMainWindow').body.body,'window')
  check(ident(primaryWindow.callee,'createWindow') && lit(primaryWindow.arguments[2],true),'无法确定工作区窗口归属')
  const enter=declaration(main,'enterWorkspace').body.body
  const target=declaration(enter,'window')
  check(target.operator==='??' && ident(target.left,'mainWindow') && ident(target.right?.callee,'createMainWindow'),'工作区窗口已变化')
  const workspace=one(enter.filter(n=>n.type==='IfStatement' && windows(n.test) && !n.alternate && setter(n.consequent)), '工作区底色')
  const values=[color.value,guard.consequent.expression.arguments[0],workspace.consequent.expression.arguments[0]]
  if (material.length===1 && lit(material[0].value,'acrylic') && values.every(v=>lit(v,transparent))) return {state:'installed'}
  check(!material.length && values.every(v=>v.type==='CallExpression' && ident(v.callee,'chromeFallbackFill') && v.arguments.length===0),'底色状态未知或仅部分修改')
  return {state:'available',values,props,color,ctor,guard,workspace}
}

// Use bytes recovered from formatting *within these statements* only. Compare the
// parsed result with the expected tree; no executable text elsewhere can change.
export function transform(source) {
  const tree=parse(source)
  const pos=locate(tree)
  if (pos.state==='installed') return {state:pos.state,source}
  const {values,props,color,ctor,guard,workspace}=pos
  const ranges=[[ctor.start,color.end],[guard.start,guard.end],[workspace.start,workspace.end]]
  const edits = values.map((v,i)=>[v.start,v.end,`"${transparent}"${i===0?',backgroundMaterial:"acrylic"':''}`])
  const updated=ranges.map(([start,end],i)=>{
    const [a,b,repl]=edits[i]
    const piece=source.slice(start,a)+repl+source.slice(b,end)
    // Acorn tokenizer preserves strings and punctuators. Only the known simple prefix and guards may be compacted.
    const tokens=parser.tokenizer(piece,{ecmaVersion:'latest'})
    let out='', last=0
    for (const t of tokens) {
      check(/^\s*$/.test(piece.slice(last,t.start)),'修改范围含非常规注释')
      const token=piece.slice(t.start,t.end)
      if (/[\w$]$/.test(out) && /^[\w$]/.test(token)) out+=' '
      out+=token
      last=t.end
    }
    check(/^\s*$/.test(piece.slice(last)),'修改范围含注释')
    return out
  })
  const count = ranges.reduce((n,[a,b],i)=>n+Buffer.byteLength(source.slice(a,b))-Buffer.byteLength(updated[i]),0)
  check(count>=0 && count<4096,'没有足够的等长替换空间')
  updated[2]+=' '.repeat(count)
  let result=source
  for(let i=2;i>=0;i--)result=result.slice(0,ranges[i][0])+updated[i]+result.slice(ranges[i][1])
  check(Buffer.byteLength(result)===Buffer.byteLength(source),'主程序长度变化')
  const parsed=parse(result)
  check(locate(parsed).state==='installed','桥接语义验证失败')
  const expected=parse('({backgroundColor:"#00000000",backgroundMaterial:"acrylic"})').body[0].expression.properties
  for(const v of values) {for(const key of Object.keys(v)) delete v[key]; Object.assign(v,expected[0].value)}
  props.splice(props.indexOf(color)+1,0,expected[1])
  const canonical=t=>JSON.stringify(t,(key,v)=>key==='start'||key==='end'?undefined:typeof v==='bigint'?String(v):v)
  check(canonical(tree)===canonical(parsed),'除目标窗口外出现代码变化')
  return {state:'available',source:result}
}

function integrity(data,entry) {
  const info=entry.integrity
  check(info?.algorithm==='SHA256' && Number.isSafeInteger(info.blockSize) && info.blockSize>=1024,'无法确认 ASAR 校验格式')
  const blocks=[]
  for(let i=0;i<data.length;i+=info.blockSize) blocks.push(sha(data.subarray(i,i+info.blockSize)))
  return {hash:sha(data),blocks}
}
export function plan(archive) {
  check(archive.length>=16 && archive.readUInt32LE(0)===4,'不是有效的 ASAR')
  const start=8+archive.readUInt32LE(4), length=archive.readUInt32LE(12)
  check(length<32*1024*1024 && start===16+Math.ceil(length/4)*4 && start<=archive.length && archive.readUInt32LE(8)===start-12,'归档边界异常')
  const header=utf8(archive.subarray(16,16+length)), root=JSON.parse(header)
  check(JSON.stringify(root)===header,'不支持的归档头布局或重复键')
  const entry=(row,max)=>{
    check(row && !row.unpacked && !row.link && Number.isSafeInteger(row.size) && row.size>0 && row.size<=max && /^\d+$/.test(row.offset),'归档条目不合法')
    const offset=start+Number(row.offset)
    check(Number.isSafeInteger(offset) && offset>=start && offset+row.size<=archive.length,'归档条目越界')
    const data=archive.subarray(offset,offset+row.size), info=integrity(data,row)
    check(info.hash===row.integrity.hash && JSON.stringify(info.blocks)===JSON.stringify(row.integrity.blocks),'归档文件或分块摘要不符')
    return {offset,data}
  }
  const pkg=JSON.parse(utf8(entry(root.files['package.json'],1024*1024).data))
  check(pkg.name==='@deepseek-ai/dsh-desktop' && pkg.main==='lib/main.js' && /^0\.3\.\d+(?:-[\w.-]+)?$/.test(pkg.version),'不是受支持的 DSH Desktop 0.3.x')
  const row=root.files.lib.files['main.js'], {offset,data}=entry(row,4*1024*1024)
  // No other entry may share bytes with the main process, even if the header parses.
  function verifyRanges(files) {
    for (const item of Object.values(files)) {
      if (item.files) { verifyRanges(item.files); continue }
      if (item===row || item.unpacked || item.link || item.size===0) continue
      const at=start+Number(item.offset), end=at+item.size
      check(Number.isSafeInteger(at) && Number.isSafeInteger(end) && at>=start && end<=archive.length && end>at && (end<=offset || at>=offset+row.size),'归档条目越界或与主程序重叠')
    }
  }
  verifyRanges(root.files)
  const source=utf8(data), result=transform(source)
  const report={state:result.state,version:pkg.version,mainHash:sha(data)}
  if(result.state==='installed') return report
  const newMain=Buffer.from(result.source)
  Object.assign(row.integrity,integrity(newMain,row))
  const newHeader=Buffer.from(JSON.stringify(root))
  check(newHeader.length===length && newMain.length===data.length,'ASAR 尺寸改变')
  return {...report,offset,newMain,newHeader}
}
export function applyPlan(archive,patch) {
  check(patch.state==='available','不能重复安装桥接')
  patch.newHeader.copy(archive,16)
  patch.newMain.copy(archive,patch.offset)
  check(plan(archive).state==='installed','桥接复核失败')
  return archive
}
