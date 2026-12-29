import { icons } from './icons.js'
import { DAY, dateInput, dateText, weekday, dayOf, timeRange, timeText, bn } from './core.js'

export const escape = s => String(s??'').replace(/[&<>"']/g,c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[c]))
export const icon = (name,size=19) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
export const logo = '<div class="logo" lang="en"><img src="mark.svg" width="40" height="40" alt="">ClassCue</div>'
const illustration = '<img class="study" src="study.svg" alt="">'
const btn = (action,label,cls='',attrs='') => `<button type="button" data-act="${action}" class="${cls}" ${attrs}>${label}</button>`
const smallBtn = (action,name,label,attrs='') => btn(action,icon(name),'square',`aria-label="${label}" title="${label}" ${attrs}`)
const badge = () => btn('demo','<i></i>লোকাল ডেমো','tag','title="ডেমো অ্যাকাউন্ট ও রিসেট"')
export const err = '<p class="error" role="alert"></p>'
const passwordInput = (password='',creating=false) => `<label>পাসওয়ার্ড
  <span class="field">${icon('lock-keyhole')}<input name="password" type="password" autocomplete="${creating?'new':'current'}-password" maxlength="128" required placeholder="${creating?'অন্তত ৮ অক্ষর':'পাসওয়ার্ড লিখুন'}" value="${escape(password)}">
  ${smallBtn('eye','eye','পাসওয়ার্ড দেখুন')}</span></label>`
export function loginPage(role,demo) {
  const tutor=role==='tutor'
  return `<header class="plain"><div class="wrap">${logo}${demo?badge():''}</div></header>
    <main class="wrap login">
      <div class="intro"><h1>ক্লাসের সময়সূচি<br><em>হাতের মুঠোয়।</em></h1>
        <p>শিক্ষক সময় ঠিক করেন, শিক্ষার্থী বেছে নেয়<br>নিজের সুবিধামতো ক্লাস।</p>${illustration}</div>
      <section class="panel auth">
        <h2>লগইন করুন</h2><p>আপনার অ্যাকাউন্টের ধরন বেছে নিন</p>
        <div class="switch">${[['student','graduation-cap','শিক্ষার্থী'],['tutor','contact-round','শিক্ষক']].map(([r,i,t])=>btn('role',icon(i,21)+t,'',`aria-pressed="${r===role}" data-role="${r}"`)).join('')}</div>
        <form id="login">
          <label>${tutor?(demo?'শিক্ষক আইডি':'শিক্ষকের ইমেইল'):'শিক্ষার্থী আইডি'}
            <span class="field">${icon('user-round')}<input name="id" required autocapitalize="none" spellcheck="false" autocomplete="username" placeholder="${tutor&&!demo?'ইমেইল লিখুন':'আইডি লিখুন'}" value="${demo ? demo[role] : ''}"></span>
          </label>
          ${passwordInput(demo?.password)}
          ${err}
          <button class="primary wide">লগইন করুন ${icon('arrow-right',21)}</button>
        </form>
        ${demo?`<div class="sample">${icon('info',18)}<div>ডেমো ${tutor?'শিক্ষক':'শিক্ষার্থী'}<span><b>${demo[role]}</b> · <b>${demo.password}</b></span></div></div>`:
          `<p class="hint">${tutor?'নিবন্ধিত ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।':'আইডি বা পাসওয়ার্ডের জন্য শিক্ষকের সঙ্গে যোগাযোগ করুন।'}</p>`}
      </section>
    </main>`
}
export function header(user, view, demo) {
  const staff=user.role==='tutor'
  const pages=[['schedule','calendar-days','সময়সূচি'], ['bookings','calendar-check',staff?'বুকিং':'আমার বুকিং']]
  if(staff) pages.push(['students','users-round','শিক্ষার্থী'])
  return `<header><div class="wrap">${logo}
    <nav>${pages.map(([v,i,text])=>btn('page',icon(i)+text,'',`data-view="${v}" ${view===v?'aria-current="page"':''}`)).join('')}</nav>
    <div class="flex profile">${demo?badge():''}
      ${btn('profile',`<span class="avatar">${escape(user.name.slice(0,1))}</span><span class="account-name">${escape(user.name)}</span>${icon('chevron-down',16)}`,'profile-button','aria-label="অ্যাকাউন্ট ও লগআউট"')}
    </div></div></header>`
}
export const profileView = user => `<div class="identity">${icon(user.role==='tutor'?'contact-round':'graduation-cap',32)}<h3>${escape(user.name)}</h3><p>${user.role==='tutor'?'শিক্ষক':'শিক্ষার্থী'} · ${escape(user.id)}</p></div>
  ${btn('logout',icon('log-out')+'লগআউট করুন','wide danger-outline')}`
export const demoView = demo => `<p>তথ্য শুধু এই ব্রাউজারে থাকে। এখানে আসল পাসওয়ার্ড বা ব্যক্তিগত তথ্য ব্যবহার করবেন না।</p>
  <div class="summary"><p>শিক্ষক</p><b>${demo.tutor}</b><p>শিক্ষার্থী</p><b>arif, mim, nabil, tisha</b>
  <p>সবার পাসওয়ার্ড</p><b>${demo.password}</b></div>
  <p>অন্য অ্যাকাউন্ট দেখতে লগআউট করুন বা নতুন ট্যাবে এই ঠিকানা খুলুন।</p>
  ${btn('reset',icon('rotate-ccw')+'ডেমো রিসেট করুন','wide danger-outline')}`
export function dialogView(title,content) {
  return `<div class="row modal-title"><h2 id="dialog-title">${escape(title)}</h2>${smallBtn('close','x','বন্ধ করুন')}</div>${content}`
}
export const empty = (title, description='') => `<div class="empty"><span>${icon('calendar-clock',27)}</span><h3>${title}</h3><p>${description}</p></div>`
const timeIcon = (slot,booked) => `<span class="slot-icon ${booked?'mint':slot.count?'gray':'purple'}">${icon(booked?'calendar-check':slot.count?'lock-keyhole':'clock',22)}</span>`
const note = b => b?.comment ? `<span class="note">মন্তব্য · ${escape(b.comment)}</span>` : ''
function hero(user,slots,bookings) {
  const tutor = user.role==='tutor'
  return `<section class="hero">
    <div><h1>স্বাগতম, ${escape(tutor?user.name:user.name.split(' ')[0])}!</h1>
    <p>${tutor?'সময় দিন, শিক্ষার্থী বেছে নিন আর বুকিং দেখুন।':'আপনার সুবিধামতো ক্লাসের সময় বেছে নিন।'}</p>
    ${tutor ? btn('new',icon('plus',19)+'নতুন স্লট','primary') :
    `<div class="flex hero-meta">${icon('calendar-check')}এই সপ্তাহে ${bn(bookings.length)}টি বুকিং<span></span>${icon('clock')}ঢাকা সময়</div>`}</div>
    ${illustration}
  </section>`
}
function weekNavigation(week) {
  const end = week+6*DAY
  const sameMonth=dateInput(week).slice(0,7)===dateInput(end).slice(0,7)
  const sameYear=dateInput(week).slice(0,4)===dateInput(end).slice(0,4)
  const label=dateText(week,{day:'numeric',...(!sameMonth && {month:'short'}),...(!sameYear && {year:'numeric'})})
  return `<div class="row week">
    <h2>${label} – ${dateText(end,{day:'numeric',month:'long',year:'numeric'})}</h2>
    <div class="flex controls">${btn('today','আজ','today')}${smallBtn('prev','chevron-left','আগের সপ্তাহ')}${smallBtn('next','chevron-right','পরের সপ্তাহ')}</div>
  </div>`
}
function dayButtons(week,selected,slots) {
  return `<div class="days">${Array.from({length:7},(_,i)=>{
    const day=week+i*DAY
    const has=slots.some(s=>dayOf(s.start)===day)
    const label=weekday(day)+', '+dateText(day)
    return btn('day',`<span>${['শনি','রবি','সোম','মঙ্গল','বুধ','বৃহঃ','শুক্র'][i]}</span><b>${dateText(day,{day:'numeric'})}</b><i></i>`,
      (has?'marked ':'')+(day===dayOf(Date.now())?'current':''),`data-day="${day}" aria-label="${label}" aria-pressed="${day===selected}"`)
  }).join('')}</div>`
}
function slotRow(slot,staff,booked) {
  const closed=slot.start<=Date.now(), full=slot.count===1
  const data=`data-id="${slot.id}"`
  const status=closed ? slot.end<=Date.now()?'সময় শেষ':'চলছে' : full?'বুক হয়েছে':''
  const action=staff ? btn('details','বিস্তারিত'+icon('chevron-right',16),'soft',data) :
    booked ? btn('details',icon('check',17)+'বুক করা','booked',data) :
    status ? `<span class="unavailable">${status}</span>` : btn('book','বুক করুন','primary',data)
  return `<div class="row slot ${closed?'past':''}">
    <div class="flex brief">${timeIcon(slot,booked)}
      <div><h3>${timeRange(slot)}</h3>
      <p>${bn((slot.end-slot.start)/60000)} মিনিট · ${closed?status:booked?(staff?'বুক হয়েছে':'আমার বুকিং'):full?'অনুপলব্ধ':'খালি আছে'}</p></div></div>
    <div class="slot-status">
      ${action}</div></div>`
}
const studentName = (students,uid) => students.find(s=>s.uid===uid)?.name || 'শিক্ষার্থী'
const bookedTime = b => b.bookedAt ? dateText(b.bookedAt)+', '+timeText(b.bookedAt) : 'সংরক্ষণ হচ্ছে…'
function bookingCard(booking,slot,staff,students,compact) {
  if(!slot) return ''
  const person = studentName(students,booking.uid)
  return btn('details',`<span class="date-tile">${dateText(slot.start,{day:'numeric'})}<small>${dateText(slot.start,{month:'short'})}</small></span>
    <span class="booking-content"><strong>${escape(staff?person:timeRange(slot))}</strong>
      <span>${staff?timeRange(slot):weekday(slot.start)}</span>
      ${compact?'':`<small>বুক করেছেন · ${bookedTime(booking)}</small>${note(booking)}`}
    </span>${icon('chevron-right',18)}`,'booking-card',`data-id="${slot.id}"`)
}
function sidebar(staff,slots,bookings,students) {
  const now=Date.now()
  const items=staff ? [...bookings].sort((a,b)=>b.bookedAt-a.bookedAt) : bookings.filter(b=>b.start>now)
  const remaining=slots.filter(s=>s.start>now && s.count===0).length
  return `<aside>
    <section class="panel outline"><h2>সপ্তাহের সারাংশ</h2>
      <div class="stat">${icon('calendar-days')}মোট স্লট<b>${bn(slots.length)}</b></div>
      <div class="stat">${icon('circle-check')}${staff?'মোট বুকিং':'আমার বুকিং'}<b>${bn(bookings.length)}</b></div>
      <div class="stat">${icon('clock')}খালি স্লট<b>${bn(remaining)}</b></div>
    </section>
    <section class="panel upcoming"><div class="row"><h2>${staff?'সাম্প্রতিক বুকিং':'সামনের ক্লাস'}</h2>
      ${btn('page','সব দেখুন','text','data-view="bookings"')}</div>
      ${items.slice(0,3).map(b=>bookingCard(b,slots.find(s=>s.id===b.slotId),staff,students,true)).join('') ||
        '<p class="hint">এই সপ্তাহে আর কোনো বুকিং নেই।</p>'}
    </section>
  </aside>`
}
export function dashboard({user,view,day,week,data,demo,loading,failure}) {
  const staff = user.role==='tutor'
  const {students,bookings,slots}=data
  const daySlots=slots.filter(s=>dayOf(s.start)===day)
  let content
  if(failure) content=`<section class="panel">${empty('তথ্য লোড করা যায়নি',escape(failure))}${btn('retry','আবার চেষ্টা করুন','wide')}</section>`
  else if(view==='students') content=`<section class="panel directory">
    <div class="row"><h2>শিক্ষার্থী (${bn(students.length)})</h2>${btn('add',icon('user-round-plus')+'শিক্ষার্থী যোগ করুন','primary')}</div>
    <label class="field">${icon('search')}<input id="filter" aria-label="শিক্ষার্থী খুঁজুন" placeholder="নাম বা আইডি দিয়ে খুঁজুন"></label>
    <div id="people">${people(students,'',slots,bookings)}</div>
    </section>`
  else if(view==='bookings') content=`<section class="panel booking-list">
    ${weekNavigation(week)}<div class="row subtitle"><h2>${staff?'সব বুকিং':'আমার বুকিং'} (${bn(bookings.length)})</h2><small>ঢাকা সময়</small></div>
    ${loading?'লোড হচ্ছে…':bookings.map(b=>bookingCard(b,slots.find(s=>s.id===b.slotId),staff,students,false)).join('')||
      empty('এই সপ্তাহে কোনো বুকিং নেই','অন্য সপ্তাহ বেছে নিন বা সময়সূচি দেখুন।')}
    </section>`
  else content=`${hero(user,slots,bookings)}
    <div class="board">
      <section class="panel schedule">${weekNavigation(week)}${dayButtons(week,day,slots)}
        <div class="row subtitle"><h2>${weekday(day)}, ${dateText(day)}</h2><small>${bn(daySlots.length)}টি স্লট</small></div>
        ${loading?empty('লোড হচ্ছে…'):daySlots.map(slot=>slotRow(slot,staff,bookings.some(b=>b.slotId===slot.id))).join('')||
          empty('এই দিনে কোনো স্লট নেই', staff?'নতুন স্লট যোগ করে সময় প্রকাশ করুন।':'অন্য দিন বা সপ্তাহ বেছে দেখুন।')}
        ${staff ? btn('new',icon('plus')+'এই দিনে স্লট যোগ করুন','wide outline-button',day<dayOf(Date.now())?'disabled':''):''}
      </section>
      ${sidebar(staff,slots,bookings,students)}
    </div>`
  return header(user,view,demo)+`<main class="wrap workspace">${content}</main>`
}
export function people(students,query,slots,bookings) {
  const list=students.filter(s=>(s.name+' '+s.id).toLowerCase().includes(query.trim().toLowerCase()))
  return list.map(s=>`<div class="row person"><div class="flex"><span class="avatar">${escape(s.name[0])}</span>
    <div><h3>${escape(s.name)}</h3><p>আইডি · ${escape(s.id)}</p></div></div>
    ${btn('new',icon('calendar-plus')+'স্লট দিন','soft',`data-uid="${escape(s.uid)}"`)}</div>`).join('')||
    empty(query?'কাউকে পাওয়া যায়নি':'এখনও শিক্ষার্থী নেই', query?'নাম বা আইডি যাচাই করুন।':'প্রথমে একজন শিক্ষার্থী যোগ করুন।')
}

const submit = (action,text,cls='primary') => `<form id="${action}">${err}<button class="wide ${cls}">${text}</button></form>`
export const confirmReset = () => `<p>এই ব্রাউজারে ডেমোর সব পরিবর্তন মুছে যাবে। আবার নমুনা তথ্য দিয়ে শুরু করবেন?</p>${submit('resetDemo','রিসেট করুন','danger')}`
export function studentForm() {
  return `<form id="addStudent">
    <label>শিক্ষার্থীর নাম<input name="name" autocomplete="off" maxlength="60" placeholder="যেমন, রাইসা খান" required></label>
    <label>শিক্ষার্থী আইডি<input name="id" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="24" placeholder="যেমন, raisa01" required>
      <small>৩–২৪টি ইংরেজি অক্ষর, সংখ্যা, হাইফেন বা আন্ডারস্কোর</small></label>
    ${passwordInput('',true)}
    <p class="hint">আইডি ও পাসওয়ার্ড শিক্ষার্থীকে ব্যক্তিগতভাবে দিন। পরে পাসওয়ার্ড দেখা যাবে না।</p>
    ${err}<button class="primary wide">${icon('user-round-plus')}অ্যাকাউন্ট তৈরি করুন</button>
  </form>`
}
const clockInput = ms => new Date(ms + 21600000).toISOString().slice(11,16)
export function slotForm(students,day,original,uid,slots) {
  const today=dayOf(Date.now())
  let start=Math.max(day,today)+16*3600000
  if(start<=Date.now()) start=dayOf(Date.now())+(Math.floor((Date.now()-today)/3600000)+1)*3600000
  while(slots.some(s=>s.start<start+3600000 && s.end>start)) start+=3600000
  if(dayOf(start)!==dayOf(start+3600000)) start=dayOf(start)+DAY+16*3600000
  const chosen=original?.assigned || (uid?[uid]:[])
  const everyone=original?original.everyone:!uid
  return `<form id="slotForm" data-id="${original?.id||''}">
    <label>তারিখ<input name="date" type="date" required min="${dateInput(today)}" value="${dateInput(original?.start??start)}"></label>
    <div class="fields">
      <label>শুরু (ঢাকা সময়)<input name="from" type="time" required value="${clockInput(original?.start??start)}"></label>
      <label>শেষ<input name="to" type="time" required value="${clockInput(original?.end??start+3600000)}"></label>
    </div>
    <div class="fields">
      <label>কারা দেখবে?<select name="audience"><option value="everyone">সব শিক্ষার্থী</option><option value="selected" ${everyone?'':'selected'}>নির্বাচিত শিক্ষার্থী</option></select></label>
      ${original?'':`<label>কত সপ্তাহ<select name="weeks">${Array.from({length:12},(_,i)=>`<option value="${i+1}">${i?bn(i+1)+' সপ্তাহ':'শুধু এই দিন'}</option>`).join('')}</select></label>`}
    </div>
    <p class="hint">প্রতি স্লটে শুধু একজন বুক করতে পারবে।</p>
    <fieldset ${everyone?'hidden':''}><legend>কারা বুক করতে পারবে?</legend>
      <div class="row pick"><small id="selectedCount">${bn(chosen.length)} জন নির্বাচিত</small>${students.length<=20?btn('all','সবাইকে বাছুন','text'):''}</div>
      <div class="choices">${students.map(s=>`<label><input name="assigned" type="checkbox" value="${escape(s.uid)}" ${chosen.includes(s.uid)?'checked':''}>${escape(s.name)} <small>${escape(s.id)}</small></label>`).join('')||'আগে শিক্ষার্থী যোগ করুন।'}</div>
    </fieldset>
    ${err}<button class="primary wide">${icon('calendar-check')}${original?'পরিবর্তন সংরক্ষণ করুন':'স্লট প্রকাশ করুন'}</button>
  </form>`
}
export function slotView(slot,staff,bookings,students,action) {
  const booked=bookings.filter(b=>b.slotId===slot.id)
  const closed=slot.start<=Date.now()
  const summary=`<div class="summary">
    <p>${icon('calendar-days',17)}${weekday(slot.start)}, ${dateText(slot.start,{day:'numeric',month:'long',year:'numeric'})}</p>
    <p>${icon('clock',17)}${timeRange(slot)} · ঢাকা</p>
    <p>${icon('users-round',17)}${slot.count?'বুক হয়েছে':'খালি আছে'} · ১ জন</p>
  </div>`
  if(action==='remove') return summary+'<p>এই তারিখের স্লটটি মুছে যাবে। অন্য সপ্তাহের স্লট অপরিবর্তিত থাকবে।</p>'+submit('remove','স্লট মুছে ফেলুন','danger')
  if(action==='cancel') return summary+'<p>বুকিং বাতিল করলে অন্য শিক্ষার্থী এই আসনটি বুক করতে পারবে।</p>'+submit('cancel','হ্যাঁ, বুকিং বাতিল করুন','danger')
  if(action==='book') return summary+`<form id="book"><label>মন্তব্য (ঐচ্ছিক)<textarea rows="3" maxlength="400" name="comment" placeholder="শিক্ষককে কিছু জানাতে চাইলে লিখুন…"></textarea></label><small>শুধু আপনি ও শিক্ষক এই মন্তব্য দেখতে পাবেন।</small>${err}<button class="wide primary">${icon('check')}বুকিং নিশ্চিত করুন</button></form>`
  if(!staff) return summary+(booked.length?`<p class="booked-line">${icon('circle-check')}বুক করেছেন · ${bookedTime(booked[0])}</p>${note(booked[0])}`:'')+
    (!closed && booked.length?btn('cancel','বুকিং বাতিল করুন','danger-outline wide',`data-id="${slot.id}"`):'')
  return summary+`<h3>যারা দেখতে পারবে</h3>
    <p>${slot.everyone?'সব শিক্ষার্থী':slot.assigned.map(uid=>escape(studentName(students,uid))).join(', ')}</p>
    <h3 class="section-title">বুকিং (${bn(slot.count)})</h3>
    ${booked.map(b=>`<div class="record"><b>${escape(studentName(students,b.uid))}</b> <small>${escape(students.find(s=>s.uid===b.uid)?.id)}</small><p>বুক করেছেন · ${bookedTime(b)}</p>${note(b)}</div>`).join('')||'<p>এখনও কোনো বুকিং নেই।</p>'}
    ${closed?'':slot.count?'<p class="hint">বুকিং থাকলে সময় পরিবর্তন বা স্লট মুছে ফেলা যায় না।</p>':
      `<div class="row actions">${btn('edit',icon('pencil')+'সম্পাদনা','soft',`data-id="${slot.id}"`)}
      ${btn('remove',icon('trash')+'মুছুন','danger-outline',`data-id="${slot.id}"`)}</div>`}`
}
