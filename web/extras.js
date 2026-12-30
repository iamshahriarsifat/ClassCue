import {check,dayOf,dateInput,dateText,timeRange,cleanComment,REMINDER_MINUTES} from './core.js'

export function parseRequest({date,from,to},now=Date.now()) {
  const start=Date.parse(date+'T'+from+':00+06:00')
  const end=Date.parse(date+'T'+to+':00+06:00')
  check(Number.isFinite(start)&&dateInput(start)===date&&start>now,'আগামী কোনো দিন ও সময় বেছে নিন।')
  check(end>start&&dayOf(end)===dayOf(start),'শেষের সময় শুরুর পরে হতে হবে।')
  return {start,end}
}
// Only the display name and explicit request fields are included. No account ID or booking record.
export function application(name,values,now=Date.now()) {
  const slot=parseRequest(values,now)
  const date=dateText(slot.start,{weekday:'long',day:'numeric',month:'long',year:'numeric'},'bn')
  const reason=cleanComment(values.reason)
  return ['আসসালামু আলাইকুম। আমি '+name+'।',
    'নিচের সময়ে একটি বিশেষ ক্লাসের জন্য আবেদন করছি।',
    'তারিখ — '+date,
    'সময় — '+timeRange(slot,'bn')+' (GMT+6)',
    reason?'কারণ — '+reason:'',
    'সময়টি সম্ভব হলে দয়া করে জানাবেন। ধন্যবাদ।'].filter(Boolean).join('\n')
}
export function destination(number='') {
  const normalized=String(number).trim().replace(/^\+/,'').replace(/^01/,'8801')
  return /^8801[3-9]\d{8}$/.test(normalized)?normalized:''
}
export function requestURL(number,message) {
  const phone=destination(number)
  check(phone,'শিক্ষকের সঙ্গে যোগাযোগ করুন বা বার্তা কপি করুন।')
  return 'https://wa.me/'+phone+'?text='+encodeURIComponent(message)
}
const utc=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z')
export function calendar({start,end},now=Date.now()) {
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ClassCue//Class schedule//EN','CALSCALE:GREGORIAN',
    'BEGIN:VEVENT','UID:'+utc(start)+'-'+utc(end)+'@classcue.invalid','DTSTAMP:'+utc(now),
    'DTSTART:'+utc(start),'DTEND:'+utc(end),'SUMMARY:ClassCue (GMT+6)','CLASS:PRIVATE','STATUS:CONFIRMED',
    'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT'+REMINDER_MINUTES+'M','DESCRIPTION:ClassCue','END:VALARM',
    'END:VEVENT','END:VCALENDAR',''].join('\r\n')
}
export function downloadCalendar(slot) {
  const url=URL.createObjectURL(new Blob([calendar(slot)],{type:'text/calendar;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url
  a.download='ClassCue-'+dateInput(slot.start)+'.ics'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
}
