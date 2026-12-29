import {chromium} from '@playwright/test'
import {mkdir} from 'node:fs/promises'
import {once} from 'node:events'
import {preview} from '../preview.mjs'
import assert from 'node:assert/strict'

export async function browserTest(t,script) {
  await mkdir('test-results',{recursive:true})
  // Never read the machine's real destination in a browser test.
  process.env.CLASSCUE_WHATSAPP=''
  const server=preview().listen(0,'127.0.0.1')
  await once(server,'listening')
  const baseURL='http://127.0.0.1:'+server.address().port
  t.after(()=>server.close())
  const browser=await chromium.launch({channel:process.env.CLASSCUE_BROWSER||'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
  const errors=[]
  t.after(async()=>{
    await browser.close()
    assert.deepEqual(errors,[])
  })
  const context=await browser.newContext({baseURL,viewport:{width:1440,height:960},timezoneId:'America/New_York',locale:'en-US',reducedMotion:'reduce'})
  context.setDefaultTimeout(7000)
  // Let the Firestore WebChannel stream normally. Intercepting every request
  // can buffer streaming responses until the server closes the connection.
  if(script)await context.route(baseURL+'/main.js',r=>r.fulfill({contentType:'text/javascript',body:script}))
  await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/,route=>{
    errors.push('Unexpected external request to '+new URL(route.request().url()).hostname)
    return route.abort()
  })
  context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
  if(!script) await context.clock.install({time:new Date('2026-12-29T03:30:00Z')})
  const page=async (width=1440,height=960)=>{
    const p=await context.newPage()
    await p.setViewportSize({width,height})
    await p.goto('/')
    await p.waitForSelector('#login')
    return p
  }
  return {context,page,baseURL}
}
export const click=(p,act)=>p.locator('[data-act="'+act+'"]').first().click()
export const tab=(p,view)=>p.locator('nav [data-view="'+view+'"]').click()
export const toggle=(p,modal=false)=>p.locator((modal?'dialog':'header')+' [data-act=language]').click()
export const submit=(p,id)=>p.locator('#'+id+' button:not([type=button])').click()
export const fill=(p,field,value)=>p.locator('[name="'+field+'"]').fill(value)
export const closed=p=>p.locator('dialog').waitFor({state:'hidden'})
export const bell=p=>p.locator('[data-act=alerts] i')
export const openBell=async p=>{
  await click(p,'alerts')
  await p.locator('dialog[open]').waitFor()
}
export async function readAll(p) {
  await openBell(p)
  if(await p.locator('[data-act=read]').count())await click(p,'read')
  await bell(p).waitFor({state:'hidden'})
  await click(p,'close')
}
export async function login(p,id,password,tutor=false) {
  if(tutor)await p.locator('[data-role=tutor]').click()
  if(id)await fill(p,'id',id)
  if(password)await fill(p,'password',password)
  await submit(p,'login')
  await p.locator('.days').waitFor()
}
export async function checkWidth(p,width) {
  const size=await p.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth))
  assert.ok(size<=width,'page overflow at '+width+'px (actual '+size+')')
  const overflow=await p.locator('.days,header .wrap,nav,.slot,.slot .brief,.request-section,.modal-title,dialog[open],.panel').evaluateAll(els=>els.filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.scrollWidth,el.clientWidth]))
  assert.deepEqual(overflow,[],'component overflow at '+width+': '+JSON.stringify(overflow))
}
export async function shot(p,name) {
  await p.evaluate(()=>document.fonts.ready)
  await p.screenshot({path:'test-results/'+name+'.png',fullPage:true,animations:'disabled'})
}
