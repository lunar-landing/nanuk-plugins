// Run from the repository root. Without --publish, no network or GitHub access.
const fs = require('node:fs')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const assert = require('node:assert/strict')
const { zipSync } = require('fflate')
const repo = process.env.GITHUB_REPOSITORY || 'lunar-landing/nanuk-resources'
const publish = process.argv.includes('--publish')
const gh = (...args) => execFileSync('gh', args, {encoding:'utf8'})
const index = { schemaVersion:1, updatedAt:new Date().toISOString(), plugins:[], pets:[], themes:[] }
const artifacts = []
const valid = s => typeof s === 'string' && /^[a-z0-9-]{1,64}$/.test(s) && !/^(con|prn|aux|nul|com\d|lpt\d)$/.test(s)
const sha = data => createHash('sha256').update(data).digest('hex')
fs.mkdirSync('dist',{recursive:true})

function filesIn(dir, {packageRoot=false}={}, prefix='', result=Object.create(null)) {
  for (const name of fs.readdirSync(dir).sort()) {
    const path = dir+'/'+name
    const stat = fs.lstatSync(path)
    assert(!stat.isSymbolicLink() && name !== '__proto__' && !name.includes('\\'),path)
    if (packageRoot && name === 'listing' && stat.isDirectory()) continue
    if (stat.isDirectory()) filesIn(path,{},prefix+name+'/',result)
    else result[prefix+name] = fs.readFileSync(path)
  }
  return result
}
function checkPet(p, files) {
  assert(p.specVersion===1 && !['bear','niumou'].includes(p.id))
  assert(['author','license','source'].every(k=>typeof p[k]==='string' && p[k].trim()))
  assert(p.source.startsWith('https://'))
  assert(Object.keys(p).every(k=>['id','name','author','version','specVersion','license','source','description','attribution','preview','animations','extras'].includes(k)))
  assert.deepEqual(Object.keys(p.animations).sort(),['ans','done','fail','greet','idle','think'])
  assert(!p.extras || (Array.isArray(p.extras) && p.extras.length<=32))
  const images = new Set([...Object.values(p.animations),...(p.extras||[]),p.preview??p.animations.idle])
  assert.equal(Object.keys(files).length,images.size+1)
  assert(files['pet.json'].length<=65536 && Object.values(files).reduce((n,b)=>n+b.length,0)<=24*1024*1024)
  for(const f of images) {
    assert(f.endsWith('.webp') && valid(f.slice(0,-5)),f)
    const b=files[f]
    assert(b && b.length>=20 && b.toString('ascii',0,4)==='RIFF' && b.readUInt32LE(4)===b.length-8 && /^WEBPVP8[X L]$/.test(b.toString('ascii',8,16)),f)
  }
}
function checkPlugin(p) {
  assert(p.ui || p.mcp)
  if(p.ui) assert(typeof p.ui.entry==='string' && p.ui.entry && !/(^\/|\\|:|(^|\/)\.\.(\/|$))/.test(p.ui.entry))
  if(p.mcp) {
    const m=p.mcp
    assert(m.transport==='stdio' ? m.command : ['streamable-http','http-sse'].includes(m.transport) && m.url)
  }
}
// Listing metadata is independent of the immutable release ZIP.
function addListing(type, row) {
  const dir = type + 's/' + row.id + '/listing'
  if (!fs.existsSync(dir)) return
  assert(!fs.lstatSync(dir).isSymbolicLink())
  const files = filesIn(dir)
  const info = JSON.parse(files['listing.json'])
  const allowed = ['description', 'title', 'usage', 'caption', 'paragraphs', 'preview', 'nightPreview']
  assert(Object.keys(info).every(key => allowed.includes(key)), dir)
  const text = s => typeof s === 'string' && s.trim() && s.length <= 1000
  for (const key of ['description', 'title', 'usage', 'caption']) {
    if (key in info) { assert(text(info[key]), dir); row[key] = info[key] }
  }
  if ('paragraphs' in info) {
    assert(Array.isArray(info.paragraphs) && info.paragraphs.length <= 10 && info.paragraphs.every(text))
    row.paragraphs = info.paragraphs
  }
  for (const key of ['preview', 'nightPreview']) {
    if (!(key in info)) continue
    const name = info[key]
    assert(type === 'plugin' && info.preview && /^[a-z0-9-]+\.(png|webp|jpg)$/.test(name), dir)
    const bytes = files[name]
    assert(bytes && bytes.length > 0 && bytes.length <= 5 * 1024 * 1024, dir)
    row[key+'Url'] = 'https://raw.githubusercontent.com/'+repo+'/main/'+dir+'/'+name+'?v='+sha(bytes).slice(0,16)
  }
}

for (const type of ['plugin','pet']) {
  for (const id of fs.readdirSync(type+'s').sort()) {
    assert(valid(id),id)
    const files=filesIn(type+'s/'+id, {packageRoot:true})
    const p=JSON.parse(files[type+'.json'])
    assert(p.id===id && typeof p.name==='string' && p.name.trim())
    assert(typeof p.version==='string' && /^(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}$/.test(p.version) && p.version.split('.').every(n=>Number(n)<=4294967295))
    const pet=type==='pet'
    if(pet) checkPet(p,files)
    else checkPlugin(p)
    const filename=type+'-'+id+'-'+p.version+'.zip'
    const bytes=zipSync(files,{level:0,mtime:new Date(2000,0,1)})
    if(pet) assert(bytes.length<=24*1024*1024)
    fs.writeFileSync('dist/'+filename,bytes)
    const row={id,name:p.name,author:p.author||'',description:p.description||'',version:p.version,
      downloadUrl:'https://github.com/'+repo+'/releases/download/market/'+filename,sha256:sha(bytes),downloads:0}
    if(pet) Object.assign(row,{license:p.license,source:p.source,
      previewUrl:'https://raw.githubusercontent.com/'+repo+'/main/pets/'+id+'/'+(p.preview??p.animations.idle)})
    else row.types=[...(p.mcp?['tool']:[]),...(p.ui?['view']:[])]
    addListing(type, row)
    index[type+'s'].push(row)
    artifacts.push({filename,row})
  }
}

// Themes are published as signed manifest packages. Their assets stay in the
// repository and the generated catalog exposes stable raw URLs for the client.
if (fs.existsSync('themes')) {
  for (const id of fs.readdirSync('themes').sort()) {
    assert(valid(id), id)
    const dir = 'themes/' + id
    const files = filesIn(dir, { packageRoot: true })
    const theme = JSON.parse(files['theme.json'])
    assert(theme.id === id && theme.type === 'theme')
    assert(typeof theme.name === 'string' && theme.name.trim())
    assert(typeof theme.version === 'string' && /^(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}$/.test(theme.version))
    assert(theme.assets && typeof theme.assets.preview === 'string' && typeof theme.assets.background === 'string')
    assert(files[theme.assets.preview] && files[theme.assets.background])
    index.themes.push({
      id, name: theme.name, version: theme.version,
      description: theme.description || '', author: theme.author || '',
      license: theme.license || '', minNanukVersion: theme.minNanukVersion || '',
      path: dir,
      previewUrl: 'https://raw.githubusercontent.com/' + repo + '/main/' + dir + '/' + theme.assets.preview,
      downloadUrl: 'https://raw.githubusercontent.com/' + repo + '/main/' + dir + '/theme.json'
    })
  }
}
if(publish) {
  const assets=JSON.parse(gh('api','repos/'+repo+'/releases/tags/market')).assets
  for(const {filename,row} of artifacts) {
    const existing=assets.find(a=>a.name===filename)
    if(existing) {
      assert.equal(existing.digest,'sha256:'+row.sha256,'Changed package, bump version: '+filename)
      row.downloads=existing.download_count
    } else gh('release','upload','market','dist/'+filename,'-R',repo)
  }
}
fs.writeFileSync('index.json',JSON.stringify(index,null,2)+'\n')
console.log(artifacts.map(a=>a.filename))
