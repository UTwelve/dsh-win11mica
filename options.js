export const entry = 'ui-win11mica'
export const defaults = Object.freeze({material:'mica', opacity:32, surfaceOpacity:62, blur:18, frost:45, brightness:50, radius:16, gap:12})
export const limits = Object.freeze({opacity:[0,100], surfaceOpacity:[0,100], blur:[0,40], frost:[0,100], brightness:[0,100], radius:[0,28], gap:[0,20]})
export const materials = Object.freeze(['solid','mica','acrylic','tabbed'])
export function normalize(settings) {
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
export function operations(patch, reset=false) {
  const data = normalize(patch)
  return Object.keys(reset ? defaults : patch).map(key => {
    if (reset) return {op:'unset',path:[key]}
    if (!Object.hasOwn(defaults,key) || data[key] !== patch[key]) throw Error('Invalid Win11Mica option: '+key)
    return {op:'set',path:[key],value:data[key]}
  })
}
