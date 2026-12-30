// A short, damped noise pulse. No media files, autoplay or background permissions.
const key='classcue.sound'
let audio,enabled=false,seen=null,startedAt=0
try{enabled=localStorage.getItem(key)==='on'}catch{}
export const soundOn=()=>enabled
export function clearSounds(){seen=null;startedAt=0}
export async function unlockSound(){
  if(!enabled||!window.AudioContext)return
  try{
    audio??=new AudioContext()
    if(audio.state==='suspended')await audio.resume()
  }catch{}
}
function pop(){
  if(!enabled||audio?.state!=='running')return false
  try{
    const rate=audio.sampleRate,buffer=audio.createBuffer(1,Math.ceil(rate*.105),rate)
    const wave=buffer.getChannelData(0)
    let last=0
    for(let i=0;i<wave.length;i++){
      const t=i/rate
      last=last*.78+(Math.random()-.5)*.22
      wave[i]=(.11*Math.sin(2*Math.PI*(360*t+11*(1-Math.exp(-t*45))))+.12*last)*Math.min(1,t*550)*Math.exp(-t*46)
    }
    const source=audio.createBufferSource()
    source.buffer=buffer
    source.connect(audio.destination)
    source.start()
    return true
  }catch{return false}
}
export async function toggleSound(){
  enabled=!enabled
  if(enabled){
    await unlockSound()
    if(!pop())enabled=false
  }
  try{localStorage.setItem(key,enabled?'on':'off')}catch{}
  return enabled
}
export function alertSound(rows,readAt){
  const current=new Set()
  let fresh=false
  for(const n of rows){
    const id=[n.kind,n.id||n.slotId,n.uid,n.start,n.state,n.changedAt].join('/')
    current.add(id)
    if(seen&&!seen.has(id)&&n.changedAt>=startedAt&&n.changedAt>readAt)fresh=true
  }
  if(!seen)startedAt=Date.now()
  seen=current
  if(fresh)pop()
}
