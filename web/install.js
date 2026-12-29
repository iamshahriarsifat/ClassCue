const standalone = matchMedia('(display-mode: standalone)')
let promptEvent, installed = standalone.matches || navigator.standalone===true
export const isInstalled=()=>installed || standalone.matches
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  promptEvent=event
})
window.addEventListener('appinstalled',()=>{
  installed=true
  promptEvent=null
  document.querySelectorAll('[data-act=install]').forEach(el=>el.remove())
})
export async function install() {
  if (!promptEvent || isInstalled()) return false
  const current=promptEvent
  promptEvent=null
  try {
    await current.prompt()
    await current.userChoice
    return true
  } catch {return false}
}
if ('serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{})
}
