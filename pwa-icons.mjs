// Export the original ClassCue calendar drawing to the installable icon sizes.
import {chromium} from '@playwright/test'
import {readFile} from 'node:fs/promises'
const mark = await readFile('web/mark.svg','utf8')
const browser = await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage()
  for(const [name,size,mask] of [['icon-192',192,false],['icon-512',512,false],['maskable-512',512,true]]) {
    const svg=mask?mark.replace('viewBox="0 0 44 44"','viewBox="-5 -5 54 54"'):mark
    await page.setViewportSize({width:size,height:size})
    await page.setContent('<style>body{margin:0;background:'+(mask?'#5a4ce4':'transparent')+'}svg{display:block;width:100%}</style>'+svg)
    await page.screenshot({path:'web/'+name+'.png',omitBackground:true})
  }
} finally {await browser.close()}
