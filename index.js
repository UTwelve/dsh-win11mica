import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { supported, startBridge, controller, desktopApi } from './native.js'
import { entry, defaults, limits, materials, operations } from './options.js'

const hostDir = process.versions.electron
  ? join(dirname(process.execPath),'resources','app.asar','dsh')
  : process.env.DSH_INSTALL_DIR || (process.argv[1] && dirname(process.argv[1]))
const hostRequire = hostDir ? createRequire(join(hostDir,'package.json')) : createRequire(import.meta.url)
const Schema = hostRequire('@deepseek-ai/schemastery')
export const name = entry
export const Config = Schema.object(Object.fromEntries(Object.entries(defaults).map(([key,value]) => {
  const schema = key === 'material' ? Schema.union([...materials])
    : limits[key] ? Schema.number().min(limits[key][0]).max(limits[key][1]).step(1) : Schema.boolean()
  return [key,schema.default(value).volatile()]
})))

export function apply(ctx, config) {
  let bridge = 'unsupported', status = 'solid', helper, native, timer, error = false
  const sync = () => {
    if (!native) return
    try { status = native.sync(config.material.get()) }
    catch { status = 'unavailable' }
  }
  let current, version, waiting=false
  ctx.effect(() => {
    if (!supported()) return
    let probe,closed=false
    bridge='loading'
    try {
      probe=startBridge('inspect')
      probe.once('message',result=>{
        if (closed) return
        bridge=result.state
        version=result.version
        current=result.current
        if (result.reason) console.warn('[Win11Mica] inspect:',result.reason)
        if (bridge==='installed' || bridge==='unrestorable') {
          try {
            native=controller(desktopApi())
            sync()
            timer=setInterval(sync,2500)
            timer.unref?.()
          } catch { status='unavailable' }
        }
      })
      probe.once('error',()=>{bridge='runtime'})
      probe.once('exit',()=>{if(bridge==='loading') bridge='unknown'})
    } catch (err) { bridge=err.message==='runtime'?'runtime':'unknown' }
    return () => { closed=true; clearInterval(timer); native?.dispose() }
  }, 'Win11Mica: verified desktop bridge')
  ctx.on('settings/document-updated', namespace => {
    if (namespace === entry) sync()
  })
  ctx.inject(['settings'], child => child.effect(() => child.settings.configure({auto:false},ctx.fiber)))
  ctx.inject(['settings','tools'], child => child.effect(() => {
    const { defineTool } = hostRequire('@deepseek-ai/dsh-tools')
    return child.tools.register(defineTool({
      name: 'win11mica_appearance',
      description: 'Read Win11Mica appearance, set one field, or reset defaults. Cannot install or remove the Windows bridge.',
      parameters: { field:{type:'string',description:Object.keys(defaults).join(', ')}, value:{type:'json'}, reset:{type:'boolean'} },
      output: { schema:{type:'string'}, render:(_args,value)=>[{type:'text',text:value}] },
      async execute({field,value,reset}) {
        const ops = reset ? operations({},true) : field !== undefined ? operations({[field]:value}) : []
        if (ops.length) { await child.settings.mutate(entry,ops); sync() }
        return JSON.stringify({bridge,status,options:Object.fromEntries(Object.keys(defaults).map(key=>[key,config[key].get()]))})
      }
    }))
  }))
  ctx.inject(['webServer'], web => web.effect(() => web.get('webServer').register({
    kind:'prefix', path:'/win11mica', auth:'required',
    async handler(req,res) {
      function reply(code,body) { res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(JSON.stringify(body)) }
      const path = new URL(req.url ?? '/', 'http://localhost').pathname
      if (path === '/win11mica/status' && req.method === 'GET') {
        if (native && status!==config.material.get()) sync()
        return reply(200,{bridge,version,status,pending:Boolean(helper),waiting,error})
      }
      const mode = path==='/win11mica/install'?'install':path==='/win11mica/restore'?'restore':path==='/win11mica/cancel'?'cancel':null
      if (!mode || req.method !== 'POST') return reply(404,{error:'not-found'})
      if (req.headers['x-win11mica-action'] !== 'desktop' || (req.headers.origin && req.headers.origin !== 'dsh-app://app') || req.headers['sec-fetch-site'] === 'cross-site') return reply(403,{error:'desktop-only'})
      if (mode==='cancel') {
        if (!waiting || !helper?.connected || error==='cancelling') return reply(409,{error:'not-waiting'})
        const task=helper
        error='cancelling'
        task.send('cancel',err=>{if(err && helper===task) error='cancelFailed'})
        return reply(202,{pending:true})
      }
      if (helper) return reply(409,{error:'pending'})
      if (!current || (mode==='install' ? bridge!=='available' : bridge!=='installed')) return reply(409,{error:'unsupported'})
      try {
        const child=startBridge(mode,current)
        helper=child
        waiting=error=false
        child.on('message',msg=>{ if (helper===child && msg.waiting) waiting=true })
        child.once('exit',code=>{ if (helper === child) { helper = undefined; waiting=false; error = code === 2 ? 'cancelled' : code !== 0 ? 'failed' : false } })
        await new Promise((resolve,reject)=>{child.once('spawn',resolve); child.once('error',reject)})
        child.unref()
        child.channel?.unref()
        return reply(202,{pending:true})
      } catch (err) {
        helper = undefined
        error = true
        console.warn('[Win11Mica] Cannot open bridge helper:',err.message)
        return reply(500,{error:'helper'})
      }
    }
  }), 'Win11Mica: desktop bridge status and confirmation'))
}
