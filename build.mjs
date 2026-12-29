import {build} from 'esbuild'
import {copyFile, mkdir, readFile} from 'node:fs/promises'
const assets = ['index.html','base.css','style.css','mark.svg','opekkhok.svg','study.svg','bengali.woff2','latin.woff2','LICENSES.txt',
  'theme.css','app.webmanifest','icon-192.png','icon-512.png','maskable-512.png','sw.js']
await mkdir('dist',{recursive:true})
const result = await build({
  entryPoints:['cloud/main.js'],outfile:'dist/main.js',format:'esm',bundle:true,minify:true,
  target:'es2022',legalComments:'eof',metafile:true
})
if ('web/demo.js' in result.metafile.inputs) throw Error('Demo must never be shipped')
await Promise.all(assets.map(name=>copyFile('web/'+name,'dist/'+name)))
if ((await readFile('dist/main.js','utf8')).includes('demo1234')) throw Error('Demo credentials in build')
console.log('ClassCue production site built in dist/ for classic Firebase Hosting.')
