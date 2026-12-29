import { DAY, HOUR, WEEK, weekOf, normalize, check, checkBooking, checkAvailability, cleanComment } from './core.js'

const dbKey = 'classcue.demo.v3', userKey = dbKey+'.session'
const tutor = {uid:'teacher', id:'tutor', name:'সাদিয়া রহমান', role:'tutor'}
const profiles = [['arif','আরিফ হাসান'], ['mim','মেহরিন মীম'], ['nabil','নাবিল আহমেদ'], ['tisha','তিশা আক্তার']]
export const demo = {tutor:tutor.id, student:profiles[0][0], password:'demo1234'}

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
  return {students,slots,bookings,sessions:{}}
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
  return {uid,id,name,role}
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
  await mutate(data => Object.assign(data,seed()),true)
  await logout()
}
export function watch(user, week, receive, fail, expired) {
  const notify = () => {
    try {
      const data = read()
      if(active(data)!==user.uid) {expired();return}
      const staff = user.role==='tutor'
      const inWeek = item => item.start>=week && item.start<week+WEEK
      receive({
        students: staff ? data.students.map(s => profile(data,s.uid)) : [],
        slots: data.slots.filter(s => inWeek(s) && (staff || s.everyone || s.assigned.includes(user.uid))),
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
export async function addStudent({id,name,password}) {
  requireTutor()
  const uid = crypto.randomUUID()
  const hash = await digest(password,uid)
  await mutate(data=>{
    check(!data.students.some(s=>s.id===id),'এই আইডি ব্যবহৃত হয়েছে। অন্য আইডি বেছে নিন।')
    data.students.push({uid,id,name,role:'student',hash})
  })
}
export async function saveSlots(slots,originalId) {
  requireTutor()
  await mutate(data=>{
    if(originalId) {
      const old = data.slots.find(s=>s.id===originalId)
      check(old && old.count===0 && old.start>Date.now(),'বুক করা বা শুরু হওয়া স্লট পরিবর্তন করা যায় না।')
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
    if(cancel) { data.bookings.splice(idx,1); slot.count-- }
    else { data.bookings.push({slotId,start:slot.start,uid,comment:cleanComment(comment),bookedAt:Date.now()}); slot.count++ }
  })
}
