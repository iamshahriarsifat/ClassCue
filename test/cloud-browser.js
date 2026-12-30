import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {browserTest,click,submit,fill,tab,login,closed,openBell,bell,readAll} from './browser.js'
import {config} from './support.js'
import {weekOf} from '../web/core.js'

// Same entry points and Firebase SDK as Hosting, with an isolated test-only
// bootstrap. No real credentials or network destinations are used.
export async function cloudBrowser(t,email,password,shared) {
  const entry=`import {start} from './web/app.js'
    import {firebaseStore} from './cloud/firebase.js'
    const store=firebaseStore(${JSON.stringify(config)},true)
    start(store)`
  const result=await build({stdin:{contents:entry,resolveDir:process.cwd()},format:'esm',bundle:true,write:false})
  const {page}=await browserTest(t,result.outputFiles[0].text)
  const a=await page(390,844),b=await page(),tutor=await page()
  await login(a,'alice',password)
  await login(b,'bob',password)
  await login(tutor,email,password,true)
  for(const p of [a,b,tutor]) {
    await p.locator('.schedule .empty h3').filter({hasText:/Loading/}).waitFor({state:'hidden'})
    await readAll(p)
  }
  await a.reload()
  await a.locator('.days').waitFor()
  await a.locator('.schedule .empty h3').filter({hasText:/Loading/}).waitFor({state:'hidden'})
  assert.equal(await bell(a).count(),0)
  await tab(a,'status')
  await a.locator('.lecture-status dd').first().waitFor()
  assert.deepEqual(await a.locator('dd').allTextContents(),['37','4','89'])
  await tab(a,'schedule')
  if(weekOf(shared.start)>weekOf(Date.now())) {
    for(const p of [a,b,tutor])await click(p,'next')
  }
  await click(a,'available')
  await fill(a,'comment','Cloud test private comment')
  await submit(a,'book')
  await closed(a)
  await bell(a).waitFor()
  await bell(tutor).waitFor()
  await tab(tutor,'bookings')
  await tutor.getByText(/Cloud test private comment/).waitFor()
  await tab(b,'bookings')
  assert.doesNotMatch(await b.locator('main').innerText(),/Cloud test private comment|alice/)
  assert.equal(await bell(b).count(),0)
  await tab(a,'bookings')
  await a.locator('.booking-card').filter({hasText:'Cloud test private comment'}).click()
  assert.equal(await a.locator('dialog [data-act=cancel]').count(),0)
  await click(a,'close')
  await tutor.locator('.booking-card').filter({hasText:'Cloud test private comment'}).click()
  await click(tutor,'cancel')
  await submit(tutor,'cancel')
  await closed(tutor)
  await tutor.getByText(/Cloud test private comment/).waitFor({state:'hidden'})
  await readAll(a)
  await tab(tutor,'documents')
  await click(tutor,'upload')
  const sample=await readFile('web/icon-192.png')
  await tutor.setInputFiles('input[type=file]',{name:'study.png',mimeType:'image/png',buffer:sample})
  await tutor.locator('.choices label').filter({hasText:'alice'}).locator('input').check()
  await submit(tutor,'upload')
  await closed(tutor)
  await bell(a).waitFor()
  await openBell(a)
  await a.getByText('study.png',{exact:true}).waitFor()
  await a.locator('dialog [data-view=documents]').click()
  const [download]=await Promise.all([a.waitForEvent('download'),click(a,'downloadFile')])
  assert.deepEqual(await readFile(await download.path()),sample)
  await tab(b,'documents')
  assert.doesNotMatch(await b.locator('main').innerText(),/study\.png/)
  assert.equal(await bell(b).count(),0)
  await click(tutor,'deleteFile')
  await submit(tutor,'deleteFile')
  await closed(tutor)
  await a.locator('.material').waitFor({state:'hidden'})
  const latest=await page()
  await login(latest,'alice',password)
  await a.waitForSelector('#login')
  assert.equal(await a.locator('.material,.slot').count(),0)
}
