import {t} from './language.js'

const preference=matchMedia('(prefers-color-scheme: dark)')
const key='classcue.theme'
const root=document.documentElement
const color=document.querySelector('meta[name=theme-color]')
let manual
try {manual=localStorage.getItem(key)}catch{}
function apply() {
  const dark=manual?manual==='dark':preference.matches
  root.dataset.theme=dark?'dark':'light'
  color.content=dark?'#141827':'#f5f6fa'
  for(const el of document.querySelectorAll('[data-act=theme]')) {
    el.setAttribute('aria-label',label())
    el.title=label()
  }
}
const label=()=>root.dataset.theme==='dark'?t('Switch to light mode','হালকা থিম চালু করুন'):t('Switch to dark mode','গাঢ় থিম চালু করুন')
export function switchTheme() {
  manual=root.dataset.theme==='dark'?'light':'dark'
  try {localStorage.setItem(key,manual)}catch{}
  apply()
}
export const themeControl=()=>`<button class="theme-toggle" type="button" data-act="theme" aria-label="${label()}" title="${label()}">
  <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.9">
    <path class="moon" d="M21 13A9 9 0 0 1 11 3A9 9 0 1 0 21 13Z"/>
    <g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>
  </svg></button>`
preference.addEventListener('change',apply)
window.addEventListener('storage',e=>{if(e.key===key){manual=e.newValue;apply()}})
apply()
