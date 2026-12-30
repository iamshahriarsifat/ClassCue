import {icons} from './icons.js'
import {DAY,WEEK,dateInput,dateText,weekday,dayOf,weekOf,timeRange,timeText,upcoming,classRows,validMarks,REMINDER_MINUTES} from './core.js'
import {t,language,digits,count} from './language.js'
import {isInstalled} from './install.js'
import {themeControl} from './theme.js'

export const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[c]))
export const icon=(name,size=19)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
const btn=(action,label,cls='',attrs='')=>`<button type="button" data-act="${action}" class="${cls}" ${attrs}>${label}</button>`
const smallBtn=(action,name,label,attrs='')=>btn(action,icon(name),'square',`aria-label="${label}" title="${label}" ${attrs}`)
const logo=()=>`<a href="/" class="logo" rel="noopener noreferrer" aria-label="ClassCue"
  title="${t('Click to refresh. Double-click to open in a new window.','রিফ্রেশ করতে একবার চাপুন। নতুন উইন্ডোতে খুলতে দুবার চাপুন।')}"><img src="mark.svg" width="40" height="40" alt=""><span lang="en">ClassCue</span></a>`
const initiative='<a class="initiative" href="https://opekkhok.netlify.app/" target="_blank" rel="noopener noreferrer"><img width="47" height="43" src="opekkhok.svg" alt=""><span lang="en">An initiative by Opekkhok</span></a>'
const badge=()=>btn('demo','<i></i>'+t('Local demo','লোকাল ডেমো'),'tag')
const toggle=()=>`<div class="preferences">${themeControl()}${btn('language',icon('globe',16)+t('বাংলা','EN'),'language',`aria-label="${t('Switch to Bengali','ইংরেজিতে দেখুন')}"`)}</div>`
const download=()=>isInstalled()?'':btn('install',icon('download',17)+t('Download for Android','অ্যান্ড্রয়েডের জন্য ডাউনলোড করুন'),'install')
const utilities=()=>`<div class="portal-tools">${download()}${btn('newWindow',icon('external-link',16)+t('Open new window','নতুন উইন্ডো খুলুন'),'install')}</div>`
const err='<p class="error" role="alert"></p>'
const passwordInput=(password='',creating=false)=>`<label>${t('Password','পাসওয়ার্ড')}
  <span class="field">${icon('lock-keyhole')}<input name="password" type="password" autocomplete="${creating?'new':'current'}-password" maxlength="128" required placeholder="${creating?t('At least 8 characters','অন্তত ৮ অক্ষর'):t('Enter your password','পাসওয়ার্ড লিখুন')}" value="${escape(password)}">
  ${smallBtn('eye','eye',t('Show password','পাসওয়ার্ড দেখুন'))}</span></label>`
const roleText=tutor=>tutor?t('Tutor','শিক্ষক'):t('Student','শিক্ষার্থী')
const studentID=()=>t('Student ID','শিক্ষার্থী আইডি')
const dhaka=()=>'GMT+6'
const mine=()=>t('My Classes','আমার ক্লাস')
const all=()=>t('All students','সব শিক্ষার্থী')
const bookedLabel=()=>t('Scheduled','নির্ধারিত')
const openLabel=()=>t('Available','খালি আছে')
const critical=()=>t('Request a Session','বিশেষ ক্লাসের অনুরোধ')
const loadingText=()=>t('Loading…','লোড হচ্ছে…')
export const portalTitle=role=>role==='tutor'?t('Tutor Portal','শিক্ষক পোর্টাল'):t('Student Portal','শিক্ষার্থী পোর্টাল')
export function loginPage(role,demo) {
  const tutor=role==='tutor'
  return `<header class="plain"><div class="wrap">${logo()}${toggle()}${initiative}</div></header>
    <main class="wrap login">
      <section class="panel auth">
        <div class="portal-heading">
          <div class="portal-mark">${icon(tutor?'notebook':'graduation-cap',28)}</div>
          <div><h1>${portalTitle(role)}</h1>
            <p>${tutor?t('Manage students, class times and materials.','শিক্ষার্থী, ক্লাসের সময় ও ডকুমেন্ট পরিচালনা করুন।'):t('Your class schedule, notes and reminders.','আপনার ক্লাসের সময়সূচি, নোট ও রিমাইন্ডার।')}</p></div>
        </div>
        <div class="switch">${[['student','user-round'],['tutor','contact-round']].map(([r,i])=>btn('role',icon(i,19)+roleText(r==='tutor'),'',`aria-pressed="${r===role}" data-role="${r}"`)).join('')}</div>
        <form id="login" novalidate>
          <label>${tutor?(demo?t('Tutor ID','শিক্ষক আইডি'):t('Tutor email','শিক্ষকের ইমেইল')):studentID()}
            <span class="field">${icon('user-round')}<input name="id" required autocapitalize="none" spellcheck="false" autocomplete="username" placeholder="${tutor&&!demo?t('Enter email','ইমেইল লিখুন'):t('Enter your ID','আইডি লিখুন')}" value="${demo?demo[role]:''}"></span>
          </label>
          ${passwordInput(demo?.password)}
          ${err}<button class="primary wide">${t('Sign in','লগইন করুন')} ${icon('arrow-right',21)}</button>
        </form>
        ${demo?`<div class="sample">${badge()}<span><b>${demo[role]}</b> · <b>${demo.password}</b></span></div>`:
          `<p class="hint">${tutor?t('Use your registered email and password.','নিবন্ধিত ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।'):t('Ask your tutor for your ID and password.','আইডি বা পাসওয়ার্ডের জন্য শিক্ষকের সঙ্গে যোগাযোগ করুন।')}</p>`}
        ${utilities()}
      </section>
    </main>`
}
export function header(user,view,unread) {
  const staff=user.role==='tutor'
  const pages=[['schedule','calendar-days',t('Schedule','সময়সূচি')],['bookings','calendar-check',staff?t('Classes','ক্লাস'):mine()]]
  pages.push(['documents','notebook',t('Documents','ডকুমেন্ট')])
  if(staff) pages.push(['students','users-round',t('Students','শিক্ষার্থী')],['archive','archive',t('Archive','আর্কাইভ')])
  else pages.push(['status','graduation-cap',t('Status','স্ট্যাটাস')])
  const alerts=t('Notifications','বিজ্ঞপ্তি')+(unread?t(' · Unread',' · অপঠিত'):'')
  return `<header><div class="wrap">${logo()}
    <nav>${pages.map(([v,i,text])=>btn('page',icon(i)+text,'',`data-view="${v}" ${view===v?'aria-current="page"':''}`)).join('')}</nav>
    <div class="flex profile">${toggle()}
      ${btn('alerts',icon('bell',21)+(unread?'<i></i>':''),'bell',`aria-label="${alerts}" title="${alerts}"`)}
      ${btn('profile',`<span class="avatar">${escape(user.name.slice(0,1))}</span><span class="account-name">${escape(user.name)}</span>${icon('chevron-down',16)}`,'profile-button',`aria-label="${t('Account and sign out','অ্যাকাউন্ট ও লগআউট')}"`)}
    </div>${initiative}</div></header>`
}
export const profileView=user=>`<div class="identity">${icon(user.role==='tutor'?'contact-round':'graduation-cap',32)}<h3>${escape(user.name)}</h3><p>${roleText(user.role==='tutor')} · ${escape(user.id)}</p></div>
  ${utilities()}${btn('logout',icon('log-out')+t('Sign out','লগআউট করুন'),'wide danger-outline')}`
export const demoView=(demo,user)=>`<p>${t('Sample data stays in this browser. Never enter personal data or real passwords.','তথ্য শুধু এই ব্রাউজারে থাকে। এখানে আসল পাসওয়ার্ড বা ব্যক্তিগত তথ্য ব্যবহার করবেন না।')}</p>
  ${user?.role==='student'?'':`<div class="summary"><p>${roleText(true)}</p><b>${demo.tutor}</b><p>${roleText(false)}</p><b>arif, mim, nabil, tisha</b>
  <p>${t('Demo password','ডেমোর পাসওয়ার্ড')}</p><b>${demo.password}</b></div>
  ${btn('reset',icon('rotate-ccw')+t('Reset demo','ডেমো রিসেট করুন'),'wide danger-outline')}`}`
export function dialogView(title,content) {
  return `<div class="row modal-title"><h2 id="dialog-title">${escape(title)}</h2>${toggle()}${smallBtn('close','x',t('Close','বন্ধ করুন'))}</div>${content}`
}
export const empty=(title,description='')=>`<div class="empty"><span>${icon('calendar-clock',27)}</span><h3>${title}</h3><p>${description}</p></div>`
const note=b=>b?.comment?`<span class="note">${t('Comment','মন্তব্য')} · ${escape(b.comment)}</span>`:''
const studentName=(students,uid)=>students.find(s=>s.uid===uid)?.name||roleText(false)
const bookedTime=b=>b.bookedAt?dateText(b.bookedAt)+', '+timeText(b.bookedAt):t('Saving…','সংরক্ষণ হচ্ছে…')
const when=ms=>weekday(ms)+', '+dateText(ms)
function hero(user,slots,day,alerts,demo) {
  const tutor=user.role==='tutor'
  const next=alerts.find(e=>upcoming(e)&&e.start>Date.now())
  const soon=slots.find(s=>s.start>Date.now()&&!s.count)
  const agenda=weekOf(day)===weekOf(Date.now())?dayOf(Date.now()):day
  const date=tutor?agenda:next?.start??day
  const today=slots.filter(s=>dayOf(s.start)===agenda)
  const occupied=today.filter(s=>s.count).length
  const free=today.filter(s=>!s.count && s.start>Date.now()).length
  const title=tutor?(agenda===dayOf(Date.now())?t('Today’s agenda','আজকের সময়সূচি'):when(day)):next?t('Next class','পরবর্তী ক্লাস'):t('Class schedule','ক্লাসের সময়সূচি')
  const segments=tutor?[count(occupied,'class','classes','টি ক্লাস'),count(free,'open slot','open slots','টি খালি স্লট')]:
    next?[timeText(next.start),countdown(next.start)]:[]
  const line=segments.length?segments.map(part=>`<span class="summary-part">${part}</span>`).join(' · '):
    t('Select an available time below.','খালি স্লট থেকে আপনার সময় বেছে নিন।')
  return `<section class="hero">
    <div><div class="hero-kicker">${demo?badge():''}${icon('clock',15)} ${dhaka()}</div>
    <h1>${title}</h1><p>${line}</p>
    <div class="hero-actions">${tutor?btn('new',icon('plus',19)+t('Add time','নতুন স্লট'),'primary'):
      (next?btn('jump',icon('calendar-check')+t('View class','সময় দেখুন'),'soft',`data-day="${dayOf(next.start)}"`):'')+
      (soon?btn('available',t('Next available','পরের খালি সময়'),'primary',`data-id="${soon.id}"`):'')+
      btn('whatsapp',icon('message-circle-text',19)+t('Contact on WhatsApp','হোয়াটসঅ্যাপে যোগাযোগ'),'whatsapp')}</div></div>
    <time class="agenda-date" datetime="${dateInput(date)}">
      <span>${dateText(date,{month:'short'})}</span>
      <b>${dateText(date,{day:'numeric'})}</b>
      <small>${weekday(date)}</small>
    </time>
  </section>`
}
function weekNavigation(week,archive=false) {
  const end=week+6*DAY
  const sameMonth=dateInput(week).slice(0,7)===dateInput(end).slice(0,7)
  const sameYear=dateInput(week).slice(0,4)===dateInput(end).slice(0,4)
  const label=dateText(week,{day:'numeric',...(!sameMonth&&{month:'short'}),...(!sameYear&&{year:'numeric'})})
  const current=weekOf(Date.now())
  return `<div class="row week">
    <h2>${label} – ${dateText(end,{day:'numeric',month:'short',year:'numeric'})}</h2>
    <div class="flex controls">${archive?'':btn('today',t('Today','আজ'),'today')}${smallBtn('prev','chevron-left',t('Previous week','আগের সপ্তাহ'),!archive&&week<=current?'disabled':'')}${smallBtn('next','chevron-right',t('Next week','পরের সপ্তাহ'),archive&&week+WEEK>=current?'disabled':'')}</div>
  </div>`
}
function dayButtons(week,selected,slots) {
  const names=t(['Sat','Sun','Mon','Tue','Wed','Thu','Fri'],['শনি','রবি','সোম','মঙ্গল','বুধ','বৃহঃ','শুক্র'])
  return `<div class="days">${Array.from({length:7},(_,i)=>{
    const day=week+i*DAY
    const has=slots.some(s=>dayOf(s.start)===day)
    return btn('day',`<span>${names[i]}</span><b>${dateText(day,{day:'numeric'})}</b><i></i>`,
      (has?'marked ':'')+(day===dayOf(Date.now())?'current':''),`data-day="${day}" aria-label="${when(day)}" aria-pressed="${day===selected}"`)
  }).join('')}</div>`
}
function slotRow(slot,staff,booked) {
  const closed=slot.start<=Date.now(), full=slot.count===1
  const attrs=`data-id="${slot.id}"`
  const status=closed?(slot.end<=Date.now()?t('Ended','সময় শেষ'):t('In progress','চলছে')):full?t('Unavailable','অনুপলব্ধ'):''
  const action=staff?btn('details',t('Details','বিস্তারিত')+icon('chevron-right',16),'soft',attrs):
    booked?btn('details',icon('check',17)+t('Scheduled','নির্ধারিত'),'booked',attrs):
    status?`<span class="unavailable">${status}</span>`:btn('book',t('Choose time','সময় বাছুন'),'primary',attrs)
  const label=closed?status:booked?(staff?bookedLabel():t('My class','আমার ক্লাস')):full?t('Unavailable','অনুপলব্ধ'):openLabel()
  return `<div ${staff?'data-select-slot':''} class="row slot ${closed?'past':''}">
    <div class="flex brief"><span class="slot-icon ${booked?'mint':full?'gray':'purple'}">${icon(booked?'calendar-check':full?'lock-keyhole':'clock',22)}</span>
      <div><h3>${timeRange(slot)}</h3>
      <p>${digits((slot.end-slot.start)/60000)} ${t('min','মিনিট')}${!staff&&!booked&&status?'':' · '+label}</p></div></div>
    <div class="slot-status">${action}</div></div>`
}
function bookingCard(booking,slot,staff,students,compact) {
  if(!slot) return ''
  return btn('details',`<span class="date-tile">${dateText(slot.start,{day:'numeric'})}<small>${dateText(slot.start,{month:'short'})}</small></span>
    <span class="booking-content"><strong>${escape(staff?studentName(students,booking.uid):timeRange(slot))}</strong>
      <span>${staff?timeRange(slot):weekday(slot.start)}</span>
      ${compact?'':`<small>${t('Confirmed on','নিশ্চিত করেছেন')} · ${bookedTime(booking)}</small>${note(booking)}`}
    </span>${icon('chevron-right',18)}`,'booking-card',`data-id="${slot.id}"`)
}
function sidebar(staff,slots,bookings,students) {
  const now=Date.now()
  const items=staff?[...bookings].sort((a,b)=>b.bookedAt-a.bookedAt):bookings.filter(b=>b.start>now)
  const remaining=slots.filter(s=>s.start>now&&s.count===0).length
  return `<aside>
    <section class="panel outline"><h2>${t('Week at a glance','সপ্তাহের সারাংশ')}</h2>
      <div class="stat">${icon('calendar-days')}${t('Total slots','মোট স্লট')}<b>${digits(slots.length)}</b></div>
      <div class="stat">${icon('circle-check')}${staff?t('Scheduled classes','নির্ধারিত ক্লাস'):mine()}<b>${digits(bookings.length)}</b></div>
      <div class="stat">${icon('clock')}${t('Open slots','খালি স্লট')}<b>${digits(remaining)}</b></div>
    </section>
    <section class="panel upcoming"><div class="row"><h2>${staff?t('Latest classes','সাম্প্রতিক ক্লাস'):t('Coming up','সামনের ক্লাস')}</h2>
      ${btn('page',t('View all','সব দেখুন'),'text','data-view="bookings"')}</div>
      ${items.slice(0,3).map(b=>bookingCard(b,slots.find(s=>s.id===b.slotId),staff,students,true)).join('')||
        `<p class="hint">${t('No more classes this week.','এই সপ্তাহে আর কোনো ক্লাস নেই।')}</p>`}
    </section>${download()}
  </aside>`
}
export function dashboard({user,view,day,week,data,demo,loading,failure,archived=false}) {
  const staff=user.role==='tutor',archive=view==='archive'&&staff
  const {students,bookings,slots,alerts,seenAt}=data
  const daySlots=slots.filter(s=>dayOf(s.start)===day)
  let content
  if(failure) content=`<section class="panel">${empty(t('Could not load your schedule','তথ্য লোড করা যায়নি'),escape(failure))}${btn('retry',t('Try again','আবার চেষ্টা করুন'),'wide')}</section>`
  else if(view==='status'&&!staff) content=`<section class="panel directory lecture-status">
    <h2>${t('Status','স্ট্যাটাস')}</h2><p>${t('Updated by your tutor','আপনার শিক্ষক তথ্যগুলো হালনাগাদ করেন')}</p>
    ${loading?loadingText():statusCards(data.status)}
  </section>`
  else if(view==='documents') content=`<section class="panel directory">
    <div class="row"><h2>${t('Documents','ডকুমেন্ট')}</h2>${staff?btn('upload',icon('plus')+t('Upload','আপলোড'),'primary'):''}</div>
    <label class="field">${icon('search')}<input id="fileFilter" placeholder="${t('Search by title or filename','শিরোনাম বা ফাইলের নাম খুঁজুন')}" aria-label="${t('Search documents','ডকুমেন্ট খুঁজুন')}"></label>
    <div id="fileList">${fileList(data.documents,staff)}</div></section>`
  else if(view==='students'&&staff) content=`<section class="panel directory">
    <div class="row"><h2>${t('Students','শিক্ষার্থী')} (${digits(students.filter(s=>!!s.archived===archived).length)})</h2>${btn('add',icon('user-round-plus')+t('Add student','শিক্ষার্থী যোগ করুন'),'primary')}</div>
    <div class="list-tabs">${[false,true].map(value=>btn('listStudents',value?t('Archived','আর্কাইভ করা'):t('Active','সক্রিয়'),'',`data-archived="${value}" aria-pressed="${value===archived}"`)).join('')}</div>
    <label class="field">${icon('search')}<input id="filter" aria-label="${t('Find a student','শিক্ষার্থী খুঁজুন')}" placeholder="${t('Search by name or ID','নাম বা আইডি দিয়ে খুঁজুন')}"></label>
    <div id="people">${loading?loadingText():people(students,'',archived)}</div>
    </section>`
  else if(view==='bookings'||archive) content=classList(data,week,staff,archive,loading)
  else content=`${hero(user,slots,day,alerts,demo)}
    ${requestsPanel(data,staff)}
    <div class="board">
      <section class="panel schedule">${weekNavigation(week)}${dayButtons(week,day,slots)}
        <div class="row subtitle"><h2>${when(day)}</h2><small>${count(daySlots.length,'slot','slots','টি স্লট')}</small></div>
        ${loading?empty(loadingText()):daySlots.map(s=>slotRow(s,staff,bookings.some(b=>b.slotId===s.id))).join('')||
          empty(t('No slots on this day','এই দিনে কোনো স্লট নেই'),staff?t('Add a time to share your availability.','নতুন স্লট যোগ করে সময় প্রকাশ করুন।'):t('Try another day or week.','অন্য দিন বা সপ্তাহ বেছে দেখুন।'))}
        ${staff?btn('new',icon('plus')+t('Add a time on this day','এই দিনে স্লট যোগ করুন'),'wide outline-button',day<dayOf(Date.now())?'disabled':''):''}
      </section>
      ${staff?'':`<section class="request-section" aria-labelledby="request-title">
        <span class="request-art">${icon('calendar-plus',29)}</span>
        <div><h2 id="request-title">${critical()}</h2>
        <p>${t('Can’t find a suitable time? Suggest a different date and time to your tutor.','সুবিধামতো সময় পাচ্ছেন না? শিক্ষককে অন্য দিন ও সময়ের প্রস্তাব দিন।')}</p></div>
        ${btn('critical',t('Propose a time','সময় প্রস্তাব করুন')+icon('arrow-right',20),'primary')}</section>`}
      ${sidebar(staff,slots,bookings,students)}
    </div>`
  const due=alerts.find(a=>a.kind==='reminder'&&a.changedAt>seenAt)
  return header(user,view,alerts.some(a=>a.changedAt>seenAt))+`<main class="wrap workspace">${due?`<div role="status" class="row request-help">${t('Class starts','ক্লাস শুরু')} ${countdown(due.start)} ${btn('alerts',icon('bell')+t('View','দেখুন'),'text')}</div>`:''}${content}</main>`
}
function countdown(ms) {
  const m=Math.max(1,Math.ceil((ms-Date.now())/60000))
  const time=[m>=60?digits(Math.floor(m/60))+t('h',' ঘণ্টা'):'',m%60?digits(m%60)+t(' min',' মিনিট'):''].filter(Boolean).join(' ')
  return t('in '+time,time+' পরে')
}
export const sizeText=n=>n>=1048576?digits((n/1048576).toFixed(1))+' MiB':digits(Math.ceil(n/1024))+' KiB'
export function fileList(files=[],staff,query='') {
  return files.filter(f=>(f.title+' '+f.name).toLowerCase().includes(query.trim().toLowerCase())).map(f=>{
    const attr=`data-file="${escape(f.id)}"`
    return `<div class="row person material"><div><h3>${escape(f.title||f.name)}</h3><p>${f.title?escape(f.name)+' · ':''}${sizeText(f.size)} · ${dateText(f.createdAt)}${staff?' · '+(f.everyone?all():t('Selected students','নির্বাচিত শিক্ষার্থী')):''}</p></div>
      <div class="flex">${smallBtn('downloadFile','download',t('Download','ডাউনলোড'),attr)}${staff?smallBtn('deleteFile','trash',t('Remove','মুছুন'),attr):''}</div></div>`
  }).join('')||empty(query?t('No matches','কিছু পাওয়া যায়নি'):t('No documents yet','এখনও কোনো ডকুমেন্ট নেই'),
    query?'':staff?t('Upload your first file to share materials with your students.','শিক্ষার্থীদের জন্য প্রথম ডকুমেন্টটি আপলোড করুন।'):t('After class, notes and slides will appear here once your tutor uploads them.','ক্লাসের পর শিক্ষক নোট ও স্লাইড আপলোড করলে এখানে দেখতে পাবেন।'))
}
export function uploadForm(students) {
  return `<form id="upload" novalidate>
    <label>${t('Choose a file','ফাইল বাছুন')}<input type="file" name="file" accept=".pdf,.docx,.png,.jpg,.jpeg"></label>
    <small>PDF · DOCX · PNG · JPEG · ${t('up to 5 MiB','সর্বোচ্চ ৫ মিবি')}</small><small id="fileSize"></small>
    <label>${t('Title (optional)','শিরোনাম (ঐচ্ছিক)')}<input name="title" maxlength="100"></label>
    <label>${t('Share with','যারা দেখবে')}<select name="audience"><option value="selected">${t('Selected students','নির্বাচিত শিক্ষার্থী')}</option><option value="everyone">${all()}</option></select></label>
    <fieldset><legend id="selectedCount"></legend><div class="choices">${students.map(s=>`<label><input type="checkbox" name="assigned" value="${escape(s.uid)}">${escape(s.name)} <small>${escape(s.id)}</small></label>`).join('')||t('Add a student first.','আগে শিক্ষার্থী যোগ করুন।')}</div></fieldset>
    ${err}<button class="primary wide">${t('Share document','ডকুমেন্ট শেয়ার করুন')}</button></form>`
}
export const deleteFileView=file=>`<p>${escape(file.name)}</p>${submit('deleteFile',t('Remove for everyone','সবার জন্য মুছুন'),'danger')}`
const metrics=()=>[['total',t('Total Lectures','মোট লেকচার')],['completed',t('Completed','সম্পন্ন')],['remaining',t('Remaining','বাকি')]]
const statusFields=(status={})=>`<p class="hint">${t('Set each value separately or leave it blank. Class times never change these values.','প্রতিটি মান আলাদাভাবে দিন অথবা খালি রাখুন। সময়সূচি বদলালেও এগুলো বদলাবে না।')}</p>
  <div class="metrics">${metrics().map(([key,label])=>`<label>${label}<input inputmode="numeric" name="${key}" placeholder="—" value="${escape(status[key]??'')}"></label>`).join('')}</div>`
const metric=(status,key)=>status?.[key]==null?key==='completed'?digits(0):t('Not set','অনির্ধারিত'):digits(status[key])
function statusCards(status) {
  const {total,completed}=status||{}
  const progress=total==null?t('Your tutor hasn’t started tracking your total yet.','শিক্ষক এখনও মোট লেকচারের সংখ্যা দেননি।'):
    t(digits(completed||0)+' of '+digits(total)+' lectures',digits(total)+'টি লেকচারের মধ্যে '+digits(completed||0)+'টি সম্পন্ন')
  return `<dl>${metrics().map(([key,name])=>`<div><dt>${name}</dt><dd data-value="${key}">${metric(status,key)}</dd></div>`).join('')}</dl>
    <div class="progress-label">${progress}</div><progress value="${Math.min(completed||0,total||0)}" max="${total||1}" aria-label="${progress}"></progress>`
}
export function statusForm(student,attended) {
  return `<form id="statusForm" data-uid="${escape(student.uid)}"><h3>${escape(student.name)}</h3><small>${escape(student.id)}</small>
    ${statusFields(student.status)}
    <div class="suggest-count">${attended===undefined?loadingText():attended===null?t('Attendance count unavailable. Enter a value manually.','উপস্থিতির হিসাব পাওয়া যায়নি। নিজে লিখুন।'):
      t('Marked attended','উপস্থিত হিসেবে চিহ্নিত')+' · '+digits(attended)+' '+btn('useCount',t('Use for Completed','সম্পন্ন ঘরে বসান'),'text')}</div>
    ${err}<button class="wide primary">${t('Save status','স্ট্যাটাস সংরক্ষণ করুন')}</button></form>`
}
export function people(students,query,archived=false) {
  const list=students.filter(s=>!!s.archived===archived&&(s.name+' '+s.id).toLowerCase().includes(query.trim().toLowerCase()))
  return list.map(s=>{
    const attr=`data-uid="${escape(s.uid)}"`
    const actions=archived?
      (s.deleting?'':btn('restoreStudent',icon('rotate-ccw')+t('Restore','ফিরিয়ে আনুন'),'soft',attr))+
      btn('deleteStudent',icon('trash')+(s.deleting?t('Retry deletion','আবার মুছুন'):t('Delete student','শিক্ষার্থী মুছুন')),'danger-outline',attr):
      btn('statusForm',t('Status','স্ট্যাটাস'),'soft',attr)+btn('new',icon('calendar-plus')+t('Add time','স্লট দিন'),'soft',attr)+
      btn('resetPassword',t('Reset password','পাসওয়ার্ড রিসেট'),'',attr)+btn('archiveStudent',icon('archive',16)+t('Archive student','আর্কাইভ করুন'),'',attr)
    return `<article class="person learner"><div class="flex"><span class="avatar">${escape(s.name[0])}</span>
      <div><h3>${escape(s.name)}</h3><p>${t('ID','আইডি')} · ${escape(s.id)}</p></div></div>
      <dl class="row-metrics">${metrics().map(([key,label])=>`<div><dt>${label}</dt><dd>${metric(s.status,key)}</dd></div>`).join('')}</dl>
      <div class="person-actions">${actions}</div></article>`
  }).join('')||empty(query?t('No matches','কাউকে পাওয়া যায়নি'):archived?t('No archived students','আর্কাইভে কেউ নেই'):t('No students yet','এখনও শিক্ষার্থী নেই'),
    query?t('Check the name or ID.','নাম বা আইডি যাচাই করুন।'):archived?'':t('Add your first student.','প্রথমে একজন শিক্ষার্থী যোগ করুন।'))
}
export function studentAction(student,action,demo){
  const who=`<h3>${escape(student.name)}</h3><small>${escape(student.id)}</small>`
  if(action==='archiveStudent')return who+`<p>${t('This signs the student out and blocks access until you restore them. Their data will stay saved.','এতে শিক্ষার্থী লগআউট হবে। ফিরিয়ে না আনা পর্যন্ত অ্যাকাউন্ট বন্ধ থাকবে। সব তথ্য সংরক্ষিত থাকবে।')}</p>`+submit(action,t('Archive student','আর্কাইভ করুন'))
  if(action==='deleteStudent')return who+`<p>${t('Permanently delete this student, their classes, attendance, requests, status and private documents? Files shared with others will stay. This cannot be undone.','এই শিক্ষার্থী, তার ক্লাস, উপস্থিতি, অনুরোধ, স্ট্যাটাস ও ব্যক্তিগত ডকুমেন্ট চিরতরে মুছবেন? অন্যদের সঙ্গে শেয়ার করা ফাইল থাকবে। এটি ফেরানো যাবে না।')}</p>
    ${demo?'':`<small>${t('Access is blocked. Remove the separate sign-in account in Firebase Authentication before reusing the ID.','প্রবেশ বন্ধ থাকবে। আইডিটি আবার ব্যবহার করতে আগে Firebase Authentication থেকে লগইন অ্যাকাউন্ট মুছুন।')}</small>`}`+submit(action,t('Delete permanently','স্থায়ীভাবে মুছুন'),'danger')
  return who+`<p>${t('Existing passwords are private. A reset signs the student out and keeps their data.','বর্তমান পাসওয়ার্ড দেখা যায় না। রিসেট করলে শিক্ষার্থী লগআউট হবে, তথ্য থাকবে।')}</p>`+
    (demo?`<form id="resetPassword">${passwordInput('',true)}${err}<button class="primary wide">${t('Set new password','নতুন পাসওয়ার্ড সেট করুন')}</button></form>`:
    `<p>${t('Authorize a reset, then run the following on the authorized project computer within 10 minutes. Enter the ID and new password privately in the terminal.','অনুমতি দিয়ে ১০ মিনিটের মধ্যে অনুমোদিত কম্পিউটারে নিচের কমান্ড চালান। টার্মিনালে গোপনে আইডি ও নতুন পাসওয়ার্ড দিন।')}</p><code>npm run reset:student</code>`+
      submit(action,t('Authorize reset','রিসেটের অনুমতি দিন')))
}
const submit=(action,text,cls='primary')=>`<form id="${action}">${err}<button class="wide ${cls}">${text}</button></form>`
export const confirmReset=()=>`<p>${t('Clear all demo changes in this browser and start over with sample data?','এই ব্রাউজারে ডেমোর সব পরিবর্তন মুছে যাবে। আবার নমুনা তথ্য দিয়ে শুরু করবেন?')}</p>${submit('resetDemo',t('Reset','রিসেট করুন'),'danger')}`
export function studentForm() {
  return `<form id="addStudent" novalidate>
    <label>${t('Student name','শিক্ষার্থীর নাম')}<input name="name" autocomplete="off" maxlength="60" placeholder="${t('Full name','পুরো নাম')}" required></label>
    <label>${studentID()}<input name="id" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="24" placeholder="${t('For example, raisa01','যেমন, raisa01')}" required>
      <small>${t('3–24 English letters, numbers, hyphens or underscores','৩–২৪টি ইংরেজি অক্ষর, সংখ্যা, হাইফেন বা আন্ডারস্কোর')}</small></label>
    ${passwordInput('',true)}
    ${statusFields()}
    <p class="hint">${t('Share the ID and password privately. You can’t view the password later.','আইডি ও পাসওয়ার্ড শিক্ষার্থীকে ব্যক্তিগতভাবে দিন। পরে পাসওয়ার্ড দেখা যাবে না।')}</p>
    ${err}<button class="primary wide">${icon('user-round-plus')}${t('Create account','অ্যাকাউন্ট তৈরি করুন')}</button>
  </form>`
}
const clockInput=ms=>new Date(ms+21600000).toISOString().slice(11,16)
function dateFields(day,original,slots=[]) {
  const today=dayOf(Date.now())
  let start=Math.max(day,today)+16*3600000
  if(start<=Date.now()) start=today+(Math.floor((Date.now()-today)/3600000)+1)*3600000
  while(slots.some(s=>s.start<start+3600000&&s.end>start)) start+=3600000
  if(dayOf(start)!==dayOf(start+3600000)) start=dayOf(start)+DAY+16*3600000
  return `<label>${t('Date','তারিখ')}<input name="date" type="date" required min="${dateInput(today)}" value="${dateInput(original?.start??start)}"></label>
    <div class="fields">
      <label>${t('Start (GMT+6)','শুরু (GMT+6)')}<input name="from" type="time" required value="${clockInput(original?.start??start)}"></label>
      <label>${t('End','শেষ')}<input name="to" type="time" required value="${clockInput(original?.end??start+3600000)}"></label>
    </div><small class="date-preview"></small>`
}
export function slotForm(students,day,original,uid,slots,confirmed=false) {
  if(confirmed)return `<form id="slotForm" novalidate data-id="${original.id}">${dateFields(day,original)}
    <p class="hint">${t('The student will be notified of the new time.','শিক্ষার্থী নতুন সময়ের বিজ্ঞপ্তি পাবে।')}</p>
    ${err}<button class="primary wide">${t('Save changes','পরিবর্তন সংরক্ষণ করুন')}</button></form>`
  const chosen=original?.assigned||(uid?[uid]:[])
  const everyone=original?original.everyone:!uid
  return `<form id="slotForm" novalidate data-id="${original?.id||''}">${dateFields(day,original,slots)}
    <div class="fields">
      <label>${t('Visible to','কারা দেখবে?')}<select name="audience"><option value="everyone">${all()}</option><option value="selected" ${everyone?'':'selected'}>${t('Selected students','নির্বাচিত শিক্ষার্থী')}</option></select></label>
      ${original?'':`<label>${t('Repeat weekly','কত সপ্তাহ')}<select name="weeks">${Array.from({length:12},(_,i)=>`<option value="${i+1}">${i?digits(i+1)+t(' weeks',' সপ্তাহ'):t('Once','শুধু এই দিন')}</option>`).join('')}</select></label>`}
    </div>
    <p class="hint">${t('Each time is for one student.','প্রতিটি সময় একজন শিক্ষার্থীর জন্য।')}</p>
    <fieldset ${everyone?'hidden':''}><legend>${t('Who can choose this time?','কারা সময়টি বেছে নিতে পারবে?')}</legend>
      <div class="row pick"><small id="selectedCount"></small>${students.length<=20?btn('all',t('Select all','সবাইকে বাছুন'),'text'):''}</div>
      <div class="choices">${students.map(s=>`<label><input name="assigned" type="checkbox" value="${escape(s.uid)}" ${chosen.includes(s.uid)?'checked':''}>${escape(s.name)} <small>${escape(s.id)}</small></label>`).join('')||t('Add a student first.','আগে শিক্ষার্থী যোগ করুন।')}</div>
    </fieldset>
    ${err}<button class="primary wide">${icon('calendar-check')}${original?t('Save changes','পরিবর্তন সংরক্ষণ করুন'):t('Publish time','স্লট প্রকাশ করুন')}</button>
  </form>`
}
export function slotView(slot,staff,bookings,students,action,mark) {
  const booked=bookings.filter(b=>b.slotId===slot.id)
  const closed=slot.start<=Date.now()
  const summary=`<div class="summary">
    <p>${icon('calendar-days',17)}${weekday(slot.start)}, ${dateText(slot.start,{day:'numeric',month:'long',year:'numeric'})}</p>
    <p>${icon('clock',17)}${timeRange(slot)} · ${dhaka()}</p>
    <p>${icon('users-round',17)}${slot.count?bookedLabel():openLabel()} · ${t('1 seat','১ জন')}</p>
  </div>`
  if(staff&&booked.length&&['remove','cancel'].includes(action)){
    const detail=action==='remove'?t('This will remove the slot and cancel the class.','স্লটটি মুছে যাবে ও ক্লাস বাতিল হবে।'):t('This time will become available again.','সময়টি আবার খালি হবে।')
    return summary+`<h3>${escape(studentName(students,booked[0].uid))}</h3><p>${detail} ${t('The student will be notified.','শিক্ষার্থী বিজ্ঞপ্তি পাবে।')}</p>`+
      submit(action,action==='remove'?t('Delete slot','স্লট মুছে ফেলুন'):t('Yes, cancel class','হ্যাঁ, ক্লাস বাতিল করুন'),'danger')
  }
  if(action==='book') return summary+`<form id="book"><label>${t('Comment (optional)','মন্তব্য (ঐচ্ছিক)')}<textarea rows="3" maxlength="400" name="comment" placeholder="${t('Leave a note for your tutor…','শিক্ষককে কিছু জানাতে চাইলে লিখুন…')}"></textarea></label><small>${t('Only you and your tutor can see this comment.','শুধু আপনি ও শিক্ষক এই মন্তব্য দেখতে পাবেন।')}</small>${err}<button class="wide primary">${icon('check')}${t('Confirm class','ক্লাস নিশ্চিত করুন')}</button></form>`
  const attrs=`data-id="${slot.id}"`
  if(!staff) return summary+(booked.length?`<p class="booked-line">${icon('circle-check')}${t('Confirmed on','নিশ্চিত করেছেন')} · ${bookedTime(booked[0])}</p>${note(booked[0])}`:'')+
    (!closed&&booked.length?btn('calendar',icon('download')+t('Add to calendar (.ics)','ক্যালেন্ডারে যোগ করুন (.ics)'),'soft wide',attrs)+`<p class="hint">${t('Need a change? Only your tutor can cancel or move this class.','সময় বদলাতে চান? শুধু শিক্ষক ক্লাস বাতিল বা সময় পরিবর্তন করতে পারেন।')}</p>`+btn('contactClass',icon('message-circle-text')+t('Contact your tutor','শিক্ষকের সঙ্গে যোগাযোগ করুন'),'wide outline-button'):'')
  return summary+`<h3>${t('Visible to','যারা দেখতে পারবে')}</h3>
    <p>${slot.everyone?all():slot.assigned.map(uid=>escape(studentName(students,uid))).join(', ')}</p>
    <h3 class="section-title">${t('Classes','ক্লাস')} (${digits(slot.count)})</h3>
    ${booked.map(b=>`<div class="record"><b>${escape(studentName(students,b.uid))}</b> <small>${escape(students.find(s=>s.uid===b.uid)?.id)}</small><p>${t('Confirmed on','নিশ্চিত করেছেন')} · ${bookedTime(b)}</p>${note(b)}</div>`).join('')||`<p>${t('No student has chosen this time yet.','এখনও কেউ এই সময়টি বেছে নেয়নি।')}</p>`}
    ${closed?(booked.length&&slot.end<=Date.now()?markControls(slot.id,mark):''):
      `<div class="class-actions">${btn('edit',icon('pencil')+t('Edit time','সময় পরিবর্তন'),'soft',attrs)}
      ${slot.count?btn('cancel',t('Cancel class','ক্লাস বাতিল করুন'),'danger-outline',attrs):''}
      ${btn('remove',icon('trash')+t('Delete slot','স্লট মুছুন'),'danger-outline',attrs)}</div>`}`
}
export const chatView=()=>`<p>${t('Open your tutor’s chat in WhatsApp. No message will be sent automatically.','হোয়াটসঅ্যাপে শিক্ষকের চ্যাট খুলুন। কোনো বার্তা নিজে থেকে পাঠানো হবে না।')}</p>
  ${btn('openChat',icon('message-circle-text')+t('Open WhatsApp','হোয়াটসঅ্যাপ খুলুন'),'primary wide')}`
export function criticalView(day) {
  return `<p class="request-help">${t('Send a request in ClassCue. Your tutor must confirm it.','ClassCue-তে অনুরোধ পাঠান। শিক্ষক সম্মতি দিলে তবেই সময় নিশ্চিত হবে।')}</p>
    <form id="critical" novalidate>${dateFields(day)}
    <label class="reason">${t('Reason or message (optional)','কারণ বা বার্তা (ঐচ্ছিক)')}<textarea name="reason" maxlength="400" rows="2" placeholder="${t('Never include passwords or codes','পাসওয়ার্ড বা গোপন কোড লিখবেন না')}"></textarea></label>
    ${btn('propose',t('Send request','অনুরোধ পাঠান'),'native-request wide')}
    <div class="preview-message"><div class="row"><b>${t('Application in Bengali','বাংলা আবেদনপত্র')}</b>${btn('copy',t('Copy','কপি করুন'),'text')}</div>
      <textarea readonly rows="4" aria-label="${t('Application text','আবেদনপত্র')}"></textarea></div>
    <small class="contact-state" role="status"></small>${err}
    <button class="primary wide">${t('Apply via WhatsApp','হোয়াটসঅ্যাপে আবেদন করুন')}${icon('arrow-up-right')}</button>
    <small>${t('This also records your request in ClassCue. Review the message and tap Send in WhatsApp yourself.','এতেও ClassCue-তে অনুরোধ জমা হয়। হোয়াটসঅ্যাপে বার্তাটি দেখে নিজে পাঠান।')}</small></form>`
}
const markName=key=>({attended:t('Attended','উপস্থিত'),missed:t('Missed','অনুপস্থিত'),cancelled:t('Cancelled','বাতিল')})[key]
const markControls=(id,mark)=>`<div class="mark-controls" role="group" aria-label="${t('Attendance','উপস্থিতি')}">
  <small>${t('Attendance','উপস্থিতি')}</small>${validMarks.map(value=>btn('mark',markName(value),'',`data-id="${escape(id)}" data-mark="${value}" aria-pressed="${value===mark}"`)).join('')}</div>`
export const confirmMark=(slot,mark)=>`<p>${when(slot.start)} · ${timeRange(slot)} GMT+6</p><p>${t('Update attendance and notify the student?','উপস্থিতি পরিবর্তন করে শিক্ষার্থীকে জানাবেন?')}</p>`+submit('confirmMark',markName(mark))
const stateBadge=key=>`<span class="class-badge ${key}">${({confirmed:t('Confirmed','নিশ্চিত'),completed:t('Completed','সম্পন্ন'),pending:t('Pending','অপেক্ষমাণ'),cancelled:markName('cancelled')})[key]}</span>`
function classList(data,week,staff,archive,loading){
  const rows=classRows(data,week)
  const history=staff?[]:data.attendance.filter(item=>item.start<weekOf(Date.now()))
  const list=rows.map(r=>{
    const actual=!r.proposal&&!r.closed
    const title=staff?escape(studentName(data.students,r.uid)):r.end?timeRange(r):timeText(r.start)
    const details=`<span class="date-tile">${dateText(r.start,{day:'numeric'})}<small>${dateText(r.start,{month:'short'})}</small></span>
      <span class="booking-content">
        <span class="badge-line"><strong>${title}</strong>${stateBadge(r.state)}</span>
        <span>${staff?(r.end?timeRange(r):timeText(r.start)):weekday(r.start)}${r.state==='confirmed'&&r.start>Date.now()?' · '+countdown(r.start):''}</span>
        ${r.bookedAt?`<small>${t('Confirmed on','নিশ্চিত হয়েছে')} · ${bookedTime(r)}</small>`:''}
        ${r.proposal?`<small>${requestLabel(r.proposal.state,staff)}</small>`:note(r)}
        ${!staff&&r.mark?`<b>${markName(r.mark)}</b>`:''}
      </span>`
    return `<div class="class-entry">${actual?btn('details',details+icon('chevron-right',18),'booking-card',`data-id="${escape(r.slotId)}"`):`<div class="booking-card inactive">${details}</div>`}
      ${staff&&actual&&r.end<=Date.now()?markControls(r.slotId,r.mark):''}</div>`
  }).join('')
  const more=data.attendance.length>=data.historyLimit
  return `<section class="panel booking-list">
    ${weekNavigation(week,archive)}<div class="row subtitle"><h2>${archive?t('Past classes','আগের ক্লাস'):staff?t('All classes','সব ক্লাস'):mine()} (${digits(rows.length)})</h2><small>GMT+6</small></div>
    ${loading?loadingText():list||empty(t('No classes this week','এই সপ্তাহে কোনো ক্লাস নেই'),t('Try another week or view your schedule.','অন্য সপ্তাহ বেছে নিন বা সময়সূচি দেখুন।'))+
      (archive?btn('latestArchive',t('Go to latest week with classes','ক্লাস ছিল এমন সর্বশেষ সপ্তাহে যান'),'soft wide'):'')}
    ${!staff&&(history.length||more)?`<section class="attendance-history"><h2>${t('Attendance history','উপস্থিতির ইতিহাস')}</h2>${history.map(r=>`<div class="row"><span>${dateText(r.start,{year:'numeric',month:'short',day:'numeric'})} · ${timeText(r.start)}</span><b>${markName(r.mark)}</b></div>`).join('')}
      ${more?btn('moreHistory',t('Show earlier marks','আগের উপস্থিতি দেখুন'),'text'):''}</section>`:''}</section>`
}
const requestLabel=(key,staff)=>({
  pending:staff?t('New session request','নতুন ক্লাসের অনুরোধ'):t('Awaiting tutor response','শিক্ষকের উত্তরের অপেক্ষায়'),
  suggested:t('Alternative time suggested','অন্য সময়ের প্রস্তাব'),
  declined:t('Request declined','অনুরোধ গ্রহণ করা হয়নি'),
  accepted:t('Request accepted','অনুরোধ গৃহীত')
})[key]
function requestsPanel(data,staff){
  const rows=data.requests.filter(r=>r.start>Date.now()&&['pending','suggested'].includes(r.state)&&
    (!staff||data.students.some(s=>s.uid===r.uid&&!s.archived))).sort((a,b)=>a.start-b.start)
  if(!rows.length)return ''
  return `<section class="panel proposals"><h2>${t('Requests','অনুরোধ')} · ${digits(rows.length)}</h2>
    ${rows.map(r=>{
      const attr=`data-request="${escape(r.id)}"`
      const actions=staff&&r.state==='pending'?btn('accepted',t('Accept','গ্রহণ করুন'),'primary',attr)+btn('suggested',t('Suggest another time','অন্য সময় প্রস্তাব করুন'),'soft',attr)+btn('declined',t('Decline','প্রত্যাখ্যান করুন'),'danger-outline',attr):
        !staff&&r.state==='suggested'?btn('resubmit',t('Request this time','এই সময়ের জন্য অনুরোধ করুন'),'soft',attr):''
      return `<article><div><div class="badge-line"><b>${staff?escape(studentName(data.students,r.uid)):requestLabel(r.state,false)}</b>${stateBadge('pending')}</div>
        <p>${when(r.start)} · ${timeRange(r)} GMT+6</p>${staff&&r.state==='suggested'?`<small>${requestLabel(r.state,true)}</small>`:''}
        ${r.note?`<span class="note">${escape(r.note)}</span>`:''}</div><div class="class-actions">${actions}</div></article>`
    }).join('')}</section>`
}
export function responseForm(r,action,students){
  const info=`<h3>${escape(studentName(students,r.uid))}</h3><p>${when(r.start)} · ${timeRange(r)} GMT+6</p>`
  return info+(action==='suggested'?`<form id="suggested" novalidate>${dateFields(r.start,r)}${err}<button class="primary wide">${t('Send suggestion','প্রস্তাব পাঠান')}</button></form>`:
    submit('declined',t('Decline and notify','প্রত্যাখ্যান করে জানান'),'danger'))
}
export function alertView({alerts,seenAt,students},staff,sound) {
  const rows=[...alerts].sort((a,b)=>b.changedAt-a.changedAt)
  const toggle=btn('sound',t('Sound','শব্দ')+' · '+(sound?t('On','চালু'):t('Off','বন্ধ')),'sound-control',`aria-pressed="${sound}"`)
  const hint=`<p class="hint">${t('Keep ClassCue open for a reminder '+REMINDER_MINUTES+' minutes before class.','ক্লাসের '+digits(REMINDER_MINUTES)+' মিনিট আগে রিমাইন্ডার পেতে ClassCue খোলা রাখুন।')}</p>`
  if(!rows.length) return toggle+hint+empty(t('No notifications yet','কোনো বিজ্ঞপ্তি নেই'),t('Class updates will appear here.','ক্লাসের খবর এখানে দেখবেন।'))
  const unread=rows.filter(a=>a.changedAt>seenAt).length
  return `<div class="row notice-head">${toggle}<small>${digits(unread)} ${t('unread','অপঠিত')}</small>${unread?btn('read',t('Mark all as read','সব পড়া হয়েছে'),'text'):''}</div>${hint}`+
    rows.map(a=>{
      if(a.kind==='document')return `<div class="notice ${a.changedAt>seenAt?'fresh':''}">${icon('notebook')}<div><b>${t('New document','নতুন ডকুমেন্ট')}</b><p>${escape(a.name)}</p>${btn('page',t('Open documents','ডকুমেন্ট দেখুন'),'text','data-view="documents"')}</div></div>`
      const label=({password:t('Password changed','পাসওয়ার্ড বদলেছে'),status:t('Status updated','স্ট্যাটাস হালনাগাদ হয়েছে'),restored:t('Access restored','অ্যাকাউন্ট আবার সক্রিয় হয়েছে'),
        moved:t('Class time changed','ক্লাসের সময় পরিবর্তন হয়েছে'),cancelled:t('Class cancelled','ক্লাস বাতিল হয়েছে'),
        attendance:t('Attendance','উপস্থিতি')+' · '+markName(a.mark),request:requestLabel(a.state,staff),
        reminder:t('Class starts ','ক্লাস শুরু ')+(a.start?countdown(a.start):'')})[a.kind]||
        (a.start>Date.now()?t('Upcoming class','সামনের ক্লাস'):t('Past class','আগের ক্লাস'))
      const jumping=a.start>=weekOf(Date.now())&&!['cancelled','attendance','request'].includes(a.kind)
      return `<div class="notice ${a.changedAt>seenAt?'fresh':''}">${icon(a.kind==='cancelled'?'x':'calendar-check',21)}<div>
        <b>${label}</b>${staff?`<p>${escape(studentName(students,a.uid))}</p>`:''}
        ${a.start?`<p>${a.previous?when(a.previous)+' · '+timeText(a.previous)+' → ':''}${when(a.start)} · ${a.end?timeRange(a):timeText(a.start)} GMT+6</p>`:''}
        ${jumping?btn('jump',t('View schedule','সময়সূচি দেখুন'),'text',`data-day="${dayOf(a.start)}"`):
          a.kind==='request'?btn('page',t('View schedule','সময়সূচি দেখুন'),'text','data-view="schedule"'):''}</div></div>`
    }).join('')
}
export const installView=()=>`<div class="identity"><img src="/mark.svg" width="60" height="60" alt=""><h3>ClassCue</h3></div>
  <ol class="install-guide"><li>${t('Open ClassCue in Chrome on Android.','অ্যান্ড্রয়েডে ক্রোম দিয়ে ClassCue খুলুন।')}</li>
  <li>${t('Open the ⋮ menu and choose Add to Home screen.','⋮ মেনু থেকে হোম স্ক্রিনে যোগ করুন বেছে নিন।')}</li>
  <li>${t('Tap Install or Create shortcut, then confirm.','ইনস্টল অথবা শর্টকাট তৈরি করুন চাপুন ও নিশ্চিত করুন।')}</li></ol>
  <p class="hint">${t('Use the secure HTTPS site on your phone. This computer’s local preview works only on this computer. A connection is required to view or choose class times.','ফোনে নিরাপদ HTTPS সাইটটি ব্যবহার করুন। এই কম্পিউটারের লোকাল ডেমো শুধু এখানেই চলে। ক্লাস দেখতে বা সময় বাছতে ইন্টারনেট প্রয়োজন।')}</p>`
export const titles=()=>({
  confirmMark:t('Change attendance?','উপস্থিতি পরিবর্তন করবেন?'),suggested:t('Suggest another time','অন্য সময়ের প্রস্তাব'),declined:t('Decline request?','অনুরোধ প্রত্যাখ্যান করবেন?'),
  archiveStudent:t('Archive student?','আর্কাইভ করবেন?'),deleteStudent:t('Delete student?','শিক্ষার্থী মুছবেন?'),resetPassword:t('Reset password','পাসওয়ার্ড রিসেট'),
  chat:t('Contact on WhatsApp','হোয়াটসঅ্যাপে যোগাযোগ'),
  statusForm:t('Edit status','স্ট্যাটাস পরিবর্তন'),
  upload:t('Share document','ডকুমেন্ট শেয়ার করুন'),deleteFile:t('Remove document?','ডকুমেন্ট মুছবেন?'),
  critical:critical(),alerts:t('Notifications','বিজ্ঞপ্তি'),install:t('Download for Android','অ্যান্ড্রয়েডের জন্য ডাউনলোড করুন'),
  book:t('Choose a time','সময় বাছুন'),details:t('Class details','ক্লাসের বিস্তারিত'),cancel:t('Cancel class?','ক্লাস বাতিল করবেন?'),remove:t('Delete slot?','স্লট মুছবেন?'),
  demo:t('Local demo','লোকাল ডেমো'),reset:t('Reset demo?','ডেমো রিসেট করবেন?'),profile:t('My account','আমার অ্যাকাউন্ট'),
  add:t('Add student','শিক্ষার্থী যোগ করুন'),edit:t('Edit time','স্লট সম্পাদনা'),new:t('Add time','নতুন স্লট')
})
export const startupError=()=>`<header class="plain"><div class="wrap">${logo()}${toggle()}${initiative}</div></header><main class="wrap workspace"><section class="panel">${empty(t('Could not connect to Firebase','Firebase সংযোগ পাওয়া যায়নি'),t('Check Hosting setup and your connection.','হোস্টিং সেটআপ ও ইন্টারনেট সংযোগ পরীক্ষা করুন।'))}${btn('reload',t('Retry','আবার চেষ্টা করুন'),'wide primary')}</section></main>`
