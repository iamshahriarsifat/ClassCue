import { DAY, HOUR, WEEK, weekOf, normalize, check, checkBooking, checkAvailability, cleanComment } from './core.js'

const dbKey = 'classcue.demo.v3', userKey = dbKey+'.session'
const tutor = {uid:'teacher', id:'tutor', name:'সাদিয়া রহমান', role:'tutor'}
const profiles = [['arif','আরিফ হাসান'], ['mim','মেহরিন মীম'], ['nabil','নাবিল আহমেদ'], ['tisha','তিশা আক্তার']]
export const demo = {tutor:tutor.id, student:profiles[0][0], password:'demo1234'}
export async function contact() {
  const response=await fetch('/contact',{cache:'no-store'})
  return response.ok ? (await response.json()).whatsapp : ''
}

export function seed(now=Date.now()) {
  const students = profiles.map(([id,name]) => ({uid:id, id, name, role:'student'}))
  const slots = [], bookings = []
  const first = weekOf(now) - WEEK
  for(let d=0; d<28; d++) {
    const day = first + d * DAY
    const add = (hour, uid, assigned=[]) => {
      const start = day + hour * HOUR
      const slot = {id:String(start), start, end:start+HOUR, assigned, everyone:!assigned.length, count:uid?1:0}
      slots.push(slot)
      if(uid) bookings.push({
        uid, slotId:slot.id, start, comment:uid==='arif'?'একটু আগে আসতে পারি কি?':'', bookedAt:Math.min(now, start) - (d%4+1)*HOUR - (d+hour)*60000
      })
    }
    add(16)
    add(17.5,'arif')
    add(19,'mim')
    add(20.5)
    add(14,d%2?'tisha':null,['nabil','tisha'])
  }
  return {students,slots,bookings,sessions:{},receipts:{},alerts:[],documents:[]}
}
function read() {
  const raw = localStorage.getItem(dbKey)
  if (raw) return JSON.parse(raw)
  const initial = seed()
  localStorage.setItem(dbKey, JSON.stringify(initial))
  return initial
}
let refresh
function active(data) {
  const uid=sessionStorage.getItem(userKey)
  return uid && data.sessions[uid]===sessionStorage.getItem(userKey+'.key')?uid:null
}
async function mutate(fn,publicAction=false) {
  check(navigator.locks, 'এই ডেমোর জন্য আধুনিক ব্রাউজার ও লোকালহোস্ট প্রয়োজন।')
  await navigator.locks.request(dbKey, () => {
    const data = read()
    if(!publicAction) check(active(data),'অন্য ডিভাইসে লগইন হয়েছে। আবার লগইন করুন।')
    fn(data)
    localStorage.setItem(dbKey, JSON.stringify(data))
  })
  refresh?.()
}
function profile(data,uid) {
  if(uid===tutor.uid) return tutor
  const account = data.students.find(s=>s.uid===uid)
  if(!account) return null
  const {id,name,role} = account
  return {uid,id,name,role,status:account.status||{}}
}
// Demo accounts stay in this browser. Never enter a real password here.
async function digest(password,salt) {
  const encode = s => new TextEncoder().encode(s)
  const key = await crypto.subtle.importKey('raw',encode(password),'PBKDF2',false,['deriveBits'])
  const bytes = await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encode(salt),iterations:150000},key,256)
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
}
export async function resume() {
  const data=read()
  return profile(data,active(data))
}
export async function login(role,id,password) {
  const data = read()
  const account = role==='tutor' ? tutor : data.students.find(s=>s.id===normalize(id))
  check(account && account.id===normalize(id) && (account.hash ?
    account.hash===await digest(password,account.uid) : password===demo.password), 'আইডি বা পাসওয়ার্ড সঠিক নয়।')
  const key=crypto.randomUUID()
  await mutate(db=>{db.sessions[account.uid]=key},true)
  sessionStorage.setItem(userKey,account.uid)
  sessionStorage.setItem(userKey+'.key',key)
  return profile(data,account.uid)
}
export async function logout() {
  await mutate(db=>{const uid=active(db); if(uid) delete db.sessions[uid]},true)
  sessionStorage.removeItem(userKey)
  sessionStorage.removeItem(userKey+'.key')
}
export async function reset() {
  await files('clear')
  await mutate(data => Object.assign(data,seed()),true)
  await logout()
}
export function watch(user, week, receive, fail, expired) {
  const notify = () => {
    try {
      const data = read()
      if(active(data)!==user.uid) {expired();return}
      const staff = user.role==='tutor'
      const floor=weekOf(Date.now())
      const inWeek = item => item.start>=week && item.start<week+WEEK && (staff || item.start>=floor)
      const personal = item => staff || item.uid===user.uid
      const alerts=data.bookings.map(b=>({uid:b.uid,slotId:b.slotId,start:b.start,kind:'booked',changedAt:b.bookedAt}))
        .concat(data.alerts||[]).filter(a=>personal(a)&&a.start>=floor)
        .sort((a,b)=>a.start-b.start).slice(0,80)
      receive({
        status:staff?{}:profile(data,user.uid).status,
        documents:(data.documents||[]).filter(f=>staff||f.everyone||f.assigned.includes(user.uid))
          .map(({assigned,...meta})=>meta).sort((a,b)=>b.createdAt-a.createdAt),
        alerts,seenAt:data.receipts?.[user.uid]||0,
        students: staff ? data.students.map(s => profile(data,s.uid)) : [],
        slots: data.slots.filter(s => inWeek(s) && (staff || s.everyone || s.assigned.includes(user.uid)))
          .map(s=>staff?s:{...s,assigned:s.everyone?[]:[user.uid]}),
        bookings: data.bookings.filter(b => inWeek(b) && (staff || b.uid===user.uid))
      })
    } catch (e) { fail(e) }
  }
  const changed = e => { if(e.key===dbKey) notify() }
  window.addEventListener('storage',changed)
  refresh = notify
  notify()
  return () => { refresh=null; window.removeEventListener('storage',changed) }
}
function requireTutor() {
  check(sessionStorage.getItem(userKey)===tutor.uid, 'শুধু শিক্ষক এই কাজটি করতে পারেন।')
}
export async function addStudent({id,name,password,status}) {
  requireTutor()
  const uid = crypto.randomUUID()
  const hash = await digest(password,uid)
  await mutate(data=>{
    check(!data.students.some(s=>s.id===id),'এই আইডি ব্যবহৃত হয়েছে। অন্য আইডি বেছে নিন।')
    data.students.push({uid,id,name,role:'student',hash,status})
  })
}
export async function setStatus(uid,status) {
  requireTutor()
  await mutate(data=>{
    const student=data.students.find(s=>s.uid===uid)
    check(student,'অ্যাকাউন্টটি নিবন্ধিত নয়।')
    student.status=status
  })
}
export async function saveSlots(slots,originalId) {
  requireTutor()
  await mutate(data=>{
    if(originalId) {
      const old = data.slots.find(s=>s.id===originalId)
      check(old && old.count===0 && old.start>Date.now(),'নিশ্চিত হওয়া বা শুরু হয়ে যাওয়া ক্লাস পরিবর্তন করা যায় না।')
      data.slots = data.slots.filter(s=>s.id!==originalId)
    }
    checkAvailability(slots,data.slots)
    for(const slot of slots) {
      check(slot.start>Date.now() && slot.assigned.every(uid=>data.students.some(s=>s.uid===uid)), 'সময় ও শিক্ষার্থী আবার যাচাই করুন।')
      data.slots.push(slot)
    }
  })
}
export async function reserve(slotId,cancel,comment='') {
  const uid = sessionStorage.getItem(userKey)
  await mutate(data=>{
    check(data.students.some(s=>s.uid===uid),'শিক্ষার্থী হিসেবে লগইন করুন।')
    const slot = data.slots.find(s=>s.id===slotId)
    const idx = data.bookings.findIndex(b=>b.uid===uid && b.slotId===slotId)
    checkBooking(slot,uid,idx!==-1,cancel)
    data.alerts=(data.alerts||[]).filter(a=>a.slotId!==slotId || a.uid!==uid)
    if(cancel) {
      data.bookings.splice(idx,1)
      slot.count--
      data.alerts.push({slotId,start:slot.start,uid,kind:'cancelled',changedAt:Date.now()})
    }
    else { data.bookings.push({slotId,start:slot.start,uid,comment:cleanComment(comment),bookedAt:Date.now()}); slot.count++ }
  })
}
export const markRead=()=>mutate(data=>{
  data.receipts??={}
  data.receipts[active(data)]=Date.now()
})

// Files are stored independently of the demo feed and read only on download.
function files(operation,id,bytes) {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(dbKey+'.documents',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('files')
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      const db=req.result
      const txn=db.transaction('files',operation==='get'?'readonly':'readwrite')
      const bucket=txn.objectStore('files')
      const action=operation==='put'?bucket.put(bytes,id):operation==='clear'?bucket.clear():bucket[operation](id)
      txn.oncomplete=()=>{db.close();resolve(action.result)}
      txn.onabort=()=>{db.close();reject(txn.error)}
    }
  })
}
export async function upload({bytes,...meta}) {
  requireTutor()
  const id=crypto.randomUUID()
  await files('put',id,bytes)
  try {
    await mutate(data=>{
      requireTutor()
      ;(data.documents??=[]).unshift({...meta,id,createdAt:Date.now()})
    })
  } catch(e) {await files('delete',id);throw e}
}
export async function download(id) {
  const data=read(),uid=active(data)
  check(uid&&data.documents?.some(f=>f.id===id&&(uid===tutor.uid||f.everyone||f.assigned.includes(uid))),'ফাইলটি আর পাওয়া যাচ্ছে না।')
  const bytes=await files('get',id)
  check(bytes&&active(read())===uid,'ফাইলটি আর পাওয়া যাচ্ছে না।')
  return bytes
}
export async function removeDocument(id) {
  requireTutor()
  await mutate(data=>{data.documents=data.documents.filter(f=>f.id!==id)})
  await files('delete',id)
}
