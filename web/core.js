// All wall-clock inputs and week boundaries are in Bangladesh (UTC+06:00).
export const HOUR = 3600000, DAY = 24 * HOUR, WEEK = 7 * DAY
const offset = 6 * HOUR
export const dayOf = ms => Math.floor((ms + offset) / DAY) * DAY - offset
export const weekOf = ms => dayOf(ms) - ((new Date(ms + offset).getUTCDay() + 1) % 7) * DAY
export const dateInput = ms => new Date(ms + offset).toISOString().slice(0, 10)
export const bn = number => String(number).replace(/\d/g, digit => '০১২৩৪৫৬৭৮৯'[digit])
export const dateText = (ms, opts = {day:'numeric',month:'long'}) =>
  new Intl.DateTimeFormat('bn-BD', {timeZone:'Asia/Dhaka', ...opts}).format(ms)
export const weekday = ms => dateText(ms, {weekday:'long'})
export function timeParts(ms) {
  const d = new Date(ms + offset), h = d.getUTCHours()
  const period = h < 5 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' :
    h < 18 ? 'বিকেল' : h < 20 ? 'সন্ধ্যা' : 'রাত'
  return [period, bn((h % 12 || 12) + ':' + String(d.getUTCMinutes()).padStart(2,'0'))]
}
export const timeText = ms => timeParts(ms).join(' ')
export const timeRange = ({start, end}) => {
  const [p, from] = timeParts(start), [q, to] = timeParts(end)
  return p+' '+from+' – '+(p===q ? '' : q+' ')+to
}
export const normalize = id => id.trim().toLowerCase()
export class FormError extends Error {}
export function check(ok, error) {
  if (!ok) throw new FormError(error)
}
export function studentInfo({name, id, password}) {
  name = name.trim()
  id = normalize(id)
  check(name && name.length <= 60, 'শিক্ষার্থীর নাম লিখুন (সর্বোচ্চ ৬০ অক্ষর)।')
  check(/^[a-z0-9][a-z0-9_-]{2,23}$/.test(id) && id !== 'tutor',
    'আইডিতে ৩–২৪টি ইংরেজি অক্ষর, সংখ্যা, হাইফেন বা আন্ডারস্কোর ব্যবহার করুন। প্রথমে অক্ষর বা সংখ্যা দিন।')
  check(password.length >= 8 && password.length <= 128 && password.trim(), 'পাসওয়ার্ড ৮–১২৮ অক্ষরের হতে হবে।')
  return {name, id, password}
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
  for (const slot of slots) {
    check(!existing.some(s => s.start < slot.end && slot.start < s.end),
      dateText(slot.start)+' এই সময়ে অন্য একটি ক্লাস আছে। অন্য সময় বেছে নিন।')
  }
}
export function checkBooking(slot, uid, hasBooking, cancel, now=Date.now()) {
  check(slot && (slot.everyone || slot.assigned.includes(uid)), 'এই স্লটটি আপনার জন্য উপলব্ধ নয়।')
  check(slot.start > now, 'ক্লাস শুরু হয়ে গেছে।')
  if (cancel) check(hasBooking, 'এই বুকিংটি আর নেই।')
  else {
    check(!hasBooking, 'আপনি ইতিমধ্যে এই ক্লাসটি বুক করেছেন।')
    check(slot.count === 0, 'স্লটটি বুক হয়ে গেছে। অন্য সময় বেছে নিন।')
  }
}
export function cleanComment(comment='') {
  const text=comment.trim()
  check(text.length<=400,'মন্তব্য ৪০০ অক্ষরের মধ্যে রাখুন।')
  return text
}
