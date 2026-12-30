// All wall-clock inputs and week boundaries are in Bangladesh (UTC+06:00).
import {language,digits} from './language.js'
export const HOUR = 3600000, DAY = 24 * HOUR, WEEK = 7 * DAY
const offset = 6 * HOUR
export const dayOf = ms => Math.floor((ms + offset) / DAY) * DAY - offset
export const weekOf = ms => dayOf(ms) - ((new Date(ms + offset).getUTCDay() + 1) % 7) * DAY
export const dateInput = ms => new Date(ms + offset).toISOString().slice(0, 10)
export const bn = digits
export const dateText = (ms, opts = {day:'numeric',month:'long'},lang=language) =>
  new Intl.DateTimeFormat(lang==='bn'?'bn-BD':'en-GB', {timeZone:'Asia/Dhaka', ...opts}).format(ms)
export const weekday = ms => dateText(ms, {weekday:'long'})
export function timeParts(ms,lang=language) {
  const d = new Date(ms + offset), h = d.getUTCHours()
  const period = h < 5 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' :
    h < 18 ? 'বিকেল' : h < 20 ? 'সন্ধ্যা' : 'রাত'
  return [lang==='bn'?period:h<12?'AM':'PM', digits((h % 12 || 12) + ':' + String(d.getUTCMinutes()).padStart(2,'0'),lang)]
}
export const timeText = ms => language==='bn'?timeParts(ms).join(' '):timeParts(ms).reverse().join(' ')
export const timeRange = ({start, end},lang=language) => {
  const [p, from] = timeParts(start,lang), [q, to] = timeParts(end,lang)
  if(lang==='en') return from+(p===q?'':' '+p)+' – '+to+' '+q
  return p+' '+from+' – '+(p===q ? '' : q+' ')+to
}
export const normalize = id => id.trim().toLowerCase()
export class FormError extends Error {}
export function check(ok, error) {
  if (!ok) throw new FormError(error)
}
export function lectureStatus(values={}) {
  const status={}
  for(const key of ['total','completed','remaining']) {
    const value=String(values[key]??'').trim().replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d))
    check(!value||(/^\d+$/.test(value)&&Number.isSafeInteger(Number(value))),'শূন্য বা ধনাত্মক পূর্ণসংখ্যা লিখুন অথবা খালি রাখুন।')
    status[key]=value===''?null:Number(value)
  }
  return status
}
export function studentInfo({name, id, password,...values}) {
  name = name.trim()
  id = normalize(id)
  check(name && name.length <= 60, 'শিক্ষার্থীর নাম লিখুন (সর্বোচ্চ ৬০ অক্ষর)।')
  check(/^[a-z0-9][a-z0-9_-]{2,23}$/.test(id) && id !== 'tutor',
    'আইডিতে ৩–২৪টি ইংরেজি অক্ষর, সংখ্যা, হাইফেন বা আন্ডারস্কোর ব্যবহার করুন। প্রথমে অক্ষর বা সংখ্যা দিন।')
  check(password.length >= 8 && password.length <= 128 && password.trim(), 'পাসওয়ার্ড ৮–১২৮ অক্ষরের হতে হবে।')
  return {name, id, password,status:lectureStatus(values)}
}
export function schedule({date, from, to, assigned=[], everyone=true, weeks=1}, now = Date.now()) {
  const start = Date.parse(date+'T'+from+':00+06:00')
  const end = Date.parse(date+'T'+to+':00+06:00')
  weeks = Number(weeks)
  check(Number.isFinite(start) && dateInput(start) === date && start > now, 'আগামী কোনো দিন ও সময় বেছে নিন।')
  check(end > start && end - start <= 6 * HOUR && dayOf(end) === dayOf(start), 'শেষের সময় শুরুর পরে হতে হবে। ক্লাস সর্বোচ্চ ৬ ঘণ্টা হতে পারে।')
  if (everyone) assigned = []
  else check(assigned.length && assigned.length <= 20 && new Set(assigned).size === assigned.length, '১ থেকে ২০ জন শিক্ষার্থী বেছে নিন।')
  check(Number.isInteger(weeks) && weeks >= 1 && weeks <= 12, '১ থেকে ১২ সপ্তাহ বেছে নিন।')
  return Array.from({length: weeks}, (_,i) => ({
    id:String(start+i*WEEK), start:start+i*WEEK, end:end+i*WEEK, everyone, assigned, count:0
  }))
}
export function checkAvailability(slots, existing) {
  for (const [index,slot] of slots.entries()) {
    check(!existing.concat(slots.slice(0,index)).some(s => s.start < slot.end && slot.start < s.end),
      'এই সময়ে অন্য একটি ক্লাস আছে। অন্য সময় বেছে নিন।')
  }
}
export function checkBooking(slot, uid, hasBooking, cancel, now=Date.now()) {
  check(slot && (slot.everyone || slot.assigned.includes(uid)), 'এই স্লটটি আপনার জন্য উপলব্ধ নয়।')
  check(slot.start > now, 'ক্লাস শুরু হয়ে গেছে।')
  check(!cancel,'শুধু শিক্ষক এই কাজটি করতে পারেন।')
  check(!hasBooking, 'আপনার এই ক্লাসটি ইতিমধ্যে নিশ্চিত হয়েছে।')
  check(slot.count === 0, 'সময়টি আর খালি নেই। অন্য সময় বেছে নিন।')
}
export function cleanComment(comment='') {
  const text=comment.trim()
  check(text.length<=400,'মন্তব্য ৪০০ অক্ষরের মধ্যে রাখুন।')
  return text
}

export const activeLearners=students=>students.filter(s=>!s.archived&&!s.deleting)
export const upcoming=a=>['booked','moved'].includes(a.kind)
export const REMINDER_MINUTES=10
export function classReminders(alerts,now=Date.now()){
  const lead=REMINDER_MINUTES*60000
  return alerts.filter(a=>upcoming(a)&&now>=a.start-lead&&now<a.start)
    .map(a=>({...a,kind:'reminder',changedAt:Math.max(a.changedAt,a.start-lead)}))
}
export const requestId=(uid,start)=>String(start)+'_'+uid
export const inWeek=(time,week)=>time>=week && time<week+WEEK
export const validMarks=['attended','missed','cancelled']
export function requestData(uid,{start,end},note) {
  check(Number.isFinite(start)&&start>Date.now()&&start%60000===0,'আগামী কোনো দিন ও সময় বেছে নিন।')
  check(end>start&&end%60000===0&&end-start<=6*HOUR&&dayOf(end)===dayOf(start),'শেষের সময় শুরুর পরে হতে হবে। ক্লাস সর্বোচ্চ ৬ ঘণ্টা হতে পারে।')
  return {uid,start,end,note:cleanComment(note),state:'pending'}
}
export function verifyProposal(proposal,expectedState='pending'){
  check(proposal?.state===expectedState,'অনুরোধটির উত্তর দেওয়া হয়েছে বা এটি আর নেই।')
}
export function checkClass(slot,booking,expected){
  check(slot?.count===1&&booking&&booking.uid===expected.uid&&Math.abs(booking.bookedAt-expected.bookedAt)<1&&
    (!expected.edition||expected.edition===slot.edition),'ক্লাসটি বদলেছে। সময়সূচি আবার দেখুন।')
  check(slot.start>Date.now(),'ক্লাস শুরু হয়ে গেছে।')
}
export function canAccept(request,existing){
  const slot=existing.find(s=>s.start===request.start)
  if(!slot)return null
  check(slot.end===request.end&&!slot.count&&(slot.everyone||slot.assigned?.includes(request.uid)),
    'এই সময়ে অন্য একটি ক্লাস আছে। অন্য সময় বেছে নিন।')
  return slot
}
// The timetable never supplies the tutor's manually entered lecture totals.
export function classRows(data,week,now=Date.now()) {
  const marks=new Map(data.attendance.map(a=>[a.slotId,a.mark]))
  const entries=data.bookings.flatMap(b=>{
    const slot=data.slots.find(s=>s.id===b.slotId)
    if(!slot)return []
    const mark=marks.get(b.slotId)
    return [{...b,end:slot.end,mark,state:mark==='cancelled'?'cancelled':slot.end<=now?'completed':'confirmed'}]
  })
  for(const a of data.weekAlerts)if(a.kind==='cancelled'&&inWeek(a.start,week)){
    entries.push({...a,state:'cancelled',closed:true})
  }
  for(const r of data.requests)if(inWeek(r.start,week)&&['pending','suggested','declined'].includes(r.state)){
    if(r.state!=='declined'&&r.start<=now)continue
    entries.push({...r,state:r.state==='declined'?'cancelled':'pending',proposal:r})
  }
  return entries.sort((a,b)=>a.start-b.start)
}
