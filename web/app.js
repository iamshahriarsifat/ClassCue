import {dayOf,weekOf,DAY,WEEK,studentInfo,lectureStatus,schedule,FormError,check,dateText,timeRange} from './core.js'
import {language,t,digits,translate,setLanguage} from './language.js'
import {application,parseRequest,requestURL,destination,downloadCalendar} from './extras.js'
import {install} from './install.js'
import {switchTheme} from './theme.js'
import {prepareFile,saveDownload} from './files.js'
import * as ui from './views.js'

const app=document.querySelector('#app')
const modal=document.querySelector('#modal')
const toast=document.querySelector('#toast')
const emptyData=()=>({slots:[],bookings:[],students:[],documents:[],alerts:[],seenAt:0})
const initial=()=>({
  user:null,role:'student',view:'schedule',week:weekOf(Date.now()),day:dayOf(Date.now()),
  data:emptyData(),loading:false,failure:''
})
let store,state=initial(),stop,toastTimer,submitting=false,dialog=null,dayTimer
let lastDay=dayOf(Date.now()),generation=0
let refreshPending,contactPending=false
// Keep all login state in the originating tab. Only the bare site URL is shared.
function openPortal() {
  window.open(new URL('/',location.origin).href,'_blank','popup,noopener,noreferrer')
}
function brandClick(event) {
  const secondClick=refreshPending!==undefined
  clearTimeout(refreshPending)
  refreshPending=undefined
  // Let the browser handle modifier-clicks, context menus and middle clicks as a link.
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return
  event.preventDefault()
  if(submitting||event.detail>2)return
  if(event.detail===0) return location.reload() // Enter
  if(secondClick||event.detail===2)return openPortal()
  refreshPending=setTimeout(()=>{
    refreshPending=undefined
    if(!submitting)location.reload()
  },500)
}
async function contactTutor(button) {
  if(!activeStudent()||contactPending)return
  const version=generation
  contactPending=true
  button.setAttribute('aria-busy','true')
  try {
    // Look up the authenticated setting only on demand. Never attach a message.
    const phone=destination(await store.contact())
    if(version!==generation||!activeStudent()||state.view!=='schedule'||modal.open)return
    if(!phone) return inform(t('Your tutor hasn’t set up WhatsApp yet.','শিক্ষক এখনও হোয়াটসঅ্যাপ সেট করেননি।'))
    if(navigator.userActivation?.isActive===false) {
      open('chat')
      dialog.phone=phone
    } else window.open('https://wa.me/'+phone,'_blank','noopener,noreferrer')
  } finally {
    contactPending=false
    button.removeAttribute('aria-busy')
  }
}
const errorMessages = {
  'resource-exhausted':'আজকের বিনামূল্যের ব্যবহারের সীমা শেষ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন বা শিক্ষককে জানান।',
  'auth/quota-exceeded':'লগইনের সীমা শেষ হয়েছে। পরে আবার চেষ্টা করুন।',
  'auth/email-already-in-use':'এই আইডি ব্যবহৃত হয়েছে। অন্য আইডি বেছে নিন।',
  'auth/weak-password':'আরও শক্তিশালী পাসওয়ার্ড দিন।',
  'auth/password-does-not-meet-requirements':'আরও শক্তিশালী পাসওয়ার্ড দিন।',
  'auth/too-many-requests':'কিছুক্ষণ পর আবার চেষ্টা করুন।',
  'auth/network-request-failed':'ইন্টারনেট সংযোগ পরীক্ষা করুন।',
  'permission-denied':'অনুমতি নেই অথবা স্লটটি বদলেছে। তথ্য যাচাই করে আবার চেষ্টা করুন।',
  'failed-precondition':'ডেটাবেসের ইনডেক্স প্রস্তুত আছে কি না যাচাই করুন।',
  'unavailable':'সার্ভারের সঙ্গে সংযোগ নেই। আবার চেষ্টা করুন।'
}
function errorText(e) {
  if(e instanceof FormError) return e.message
  if(errorMessages[e.code]) return errorMessages[e.code]
  if(e.code?.startsWith('auth/')) return 'লগইন তথ্য যাচাই করুন। আইডি বা পাসওয়ার্ড সঠিক নয়।'
  return 'কাজটি সম্পন্ন হয়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।'
}
function inform(message) {
  clearTimeout(toastTimer)
  toast.textContent=message
  toast.classList.add('show')
  toastTimer=setTimeout(()=>{toast.classList.remove('show');toast.textContent=''},3300)
}
const findSlot=id=>state.data.slots.find(s=>s.id===id)
const formData=form=>Object.fromEntries(new FormData(form))
const activeStudent=()=>state.user?.role==='student'
function fields(root) {
  return [...root.querySelectorAll('input,textarea[name],select')]
}
// Keep drafts only in memory for the immediate render. No input is saved to locale storage.
function remember(root) {
  const values=fields(root).map(el=>({name:el.name||el.id,value:el.value,files:el.files,checked:el.checked,focused:el===document.activeElement,visible:el.name==='password'&&el.type==='text'}))
  const error=root.querySelector('.error')?.dataset.message
  return ()=>{
    fields(root).forEach((el,i)=>{
      const prev=values[i]
      if(!prev || prev.name!==(el.name||el.id)) return
      if(el.type==='file') el.files=prev.files
      else if(el.type==='checkbox') {
        el.checked=values.some(v=>v.name===el.name&&v.value===el.value&&v.checked)
      } else el.value=prev.value
      if(prev.visible) passwordVisibility(el,true)
      if(prev.focused) el.focus({preventScroll:true})
    })
    if(error&&root.querySelector('.error')) showError(root,error)
  }
}
function showError(form,message) {
  const el=form.querySelector('.error')
  if(!el) return
  el.dataset.message=message
  el.textContent=translate(message)
}
function withNotices(data) {
  const now=Date.now()
  const docs=data.documents.filter(f=>f.createdAt>=weekOf(now)).map(f=>({kind:'document',name:f.name,changedAt:f.createdAt}))
  const reminders=data.alerts.filter(a=>a.kind==='booked'&&a.start>now&&a.start-now<=900000)
    .map(a=>({...a,kind:'reminder',changedAt:Math.max(a.changedAt,a.start-900000)}))
  return {...data,alerts:[...data.alerts,...docs,...reminders]}
}
function updateSearch() {
  const search=app.querySelector('#fileFilter')
  if(search) app.querySelector('#fileList').innerHTML=ui.fileList(state.data.documents,!activeStudent(),search.value)
}
function render(preserve=false) {
  const restore=preserve||app.querySelector('#filter,#fileFilter')?remember(app):null
  document.documentElement.lang=language
  document.title='ClassCue | '+(state.user?t('Class schedule','ক্লাসের সময়সূচি'):ui.portalTitle(state.role))
  app.innerHTML=!store?ui.startupError():state.user?ui.dashboard({...state,data:withNotices(state.data),failure:translate(state.failure)}):ui.loginPage(state.role,store.demo)
  restore?.()
  updateSearch()
  const filter=app.querySelector('#filter')
  if(filter?.value) app.querySelector('#people').innerHTML=ui.people(state.data.students,filter.value)
}
function close() {
  dialog=null
  modal.close()
  modal.replaceChildren()
}
function dismiss() {
  generation++
  clearTimeout(refreshPending)
  refreshPending=undefined
  stop?.()
  stop=null
  close()
  toast.classList.remove('show')
  toast.textContent=''
}
function signedIn(user) {
  dismiss()
  state={...initial(),user,demo:store.demo}
  if(user) subscribe()
  else render()
}
function subscribe() {
  const version=++generation
  stop?.()
  state.data=emptyData()
  state.failure=''
  state.loading=true
  render()
  stop=store.watch(state.user,state.week,data=>{
    if(version!==generation) return
    data.slots.sort((a,b)=>a.start-b.start)
    data.bookings.sort((a,b)=>a.start-b.start)
    data.students.sort((a,b)=>a.name.localeCompare(b.name,language))
    state.data=data
    state.loading=false
    render()
    if(!dialog||submitting) return
    if(dialog.action==='alerts'||dialog.action==='details') paintDialog(true)
    if(dialog?.id) {
      const slot=findSlot(dialog.id)
      if(!slot||(['book','remove','edit'].includes(dialog.action)&&slot.count)||
         (dialog.action==='cancel'&&!data.bookings.some(b=>b.slotId===dialog.id))) {
        close()
        inform(t('This time changed. Check the schedule.','সময় বদলেছে। সময়সূচি দেখুন।'))
      }
    }
  },e=>{
    if(version!==generation) return
    close()
    state.loading=false
    state.data=emptyData()
    state.failure=errorText(e)
    render()
  },()=>{
    if(version!==generation) return
    signedIn(null)
    inform(translate('সেশন শেষ হয়েছে। অন্য ডিভাইসে লগইন বা লগআউট হয়েছে।'))
  })
}
function moveTo(day) {
  const week=weekOf(day),floor=weekOf(Date.now())
  if(state.view==='archive'?(activeStudent()||week>=floor):week<floor) return
  state.day=day
  if(state.week!==week) {
    state.week=week
    subscribe()
  } else render()
}
function refreshClock() {
  clearTimeout(dayTimer)
  const now=Date.now(),today=dayOf(now),old=lastDay
  lastDay=today
  if(state.user && weekOf(today)!==weekOf(old)) {
    close()
    toast.textContent=''
    state.view='schedule'
    state.day=today
    state.week=weekOf(today)
    subscribe()
  } else if(state.user&&!submitting) {
    if(state.day===old && today!==old) state.day=today
    if(state.view!=='students') render()
    if(dialog?.action==='details'||dialog?.action==='alerts') paintDialog(true)
  }
  dayTimer=setTimeout(refreshClock,Math.max(25,Math.min(today+DAY-now+10,60010-now%60000)))
}
window.addEventListener('pageshow',refreshClock)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshClock()})
function selectionCount() {
  const fieldset=modal.querySelector('fieldset')
  if(!fieldset) return
  fieldset.hidden=modal.querySelector('[name=audience]').value==='everyone'
  const selected=modal.querySelectorAll('[name=assigned]:checked').length
  modal.querySelector('#selectedCount').textContent=digits(selected)+t(' selected',' জন নির্বাচিত')
  const toggle=modal.querySelector('[data-act=all]')
  if(toggle) toggle.textContent=selected===state.data.students.length?t('Clear all','সব বাদ দিন'):t('Select all','সবাইকে বাছুন')
}
function updatePreview() {
  const form=modal.querySelector('#critical,#slotForm')
  if(!form) return
  const values=formData(form),preview=form.querySelector('.date-preview')
  const output=form.querySelector('[readonly]')
  try {
    const slot=parseRequest(values)
    preview.textContent=dateText(slot.start,{weekday:'short',day:'numeric',month:'short',year:'numeric'})+' · '+timeRange(slot)
    if(output) output.value=application(state.user.name,values)
  } catch {
    preview.textContent=''
    if(output) output.value=''
  }
  if(output) {
    const stateEl=form.querySelector('.contact-state')
    const pending=dialog.phone===undefined
    stateEl.textContent=pending?t('Checking contact…','যোগাযোগের তথ্য খোঁজা হচ্ছে…'):dialog.phone?'':t('WhatsApp is not configured. Copy the request and share it with your tutor.','হোয়াটসঅ্যাপ সেট করা হয়নি। আবেদনটি কপি করে শিক্ষককে দিন।')
    form.querySelector('button:not([type=button])').disabled=!dialog.phone
  }
}
function paintDialog(preserve=false) {
  if(!dialog) return
  const {action,id,uid}=dialog
  const slot=findSlot(id)
  const {students,slots,bookings}=state.data
  const staff=state.user?.role==='tutor'
  const restore=preserve?remember(modal):null
  const top=preserve?modal.scrollTop:0
  if(id&&!slot){close();return}
  let content
  switch(action) {
    case 'alerts':content=ui.alertView(withNotices(state.data),staff);break
    case 'upload':content=ui.uploadForm(students);break
    case 'deleteFile':content=ui.deleteFileView(dialog.file);break
    case 'profile':content=ui.profileView(state.user);break
    case 'demo':content=ui.demoView(store.demo,state.user);break
    case 'install':content=ui.installView();break
    case 'critical':content=ui.criticalView(state.day);break
    case 'chat':content=ui.chatView();break
    case 'reset':content=ui.confirmReset();break
    case 'add':content=ui.studentForm();break
    case 'statusForm':content=ui.statusForm(students.find(s=>s.uid===uid));break
    case 'new':case 'edit':content=ui.slotForm(students,state.day,slot,uid,slots);break
    default:content=ui.slotView(slot,staff,bookings,students,action)
  }
  modal.innerHTML=ui.dialogView(ui.titles()[action],content)
  modal.setAttribute('aria-labelledby','dialog-title')
  modal.dataset.id=id||''
  if(!modal.open)modal.showModal()
  restore?.()
  selectionCount()
  showFileSize()
  updatePreview()
  modal.scrollTop=top
}
function open(action,id,uid,file) {
  const current=dialog={action,id,uid,file}
  paintDialog()
  if(action==='critical') {
    store.contact().catch(()=>null).then(phone=>{
      if(current!==dialog) return
      current.phone=destination(phone)
      updatePreview()
    })
  }
}
function passwordVisibility(input,visible) {
  const b=input.parentElement.querySelector('button')
  input.type=visible?'text':'password'
  b.innerHTML=ui.icon(visible?'eye-off':'eye')
  b.title=visible?t('Hide password','পাসওয়ার্ড লুকান'):t('Show password','পাসওয়ার্ড দেখুন')
  b.setAttribute('aria-label',b.title)
}
function showFileSize() {
  const file=modal.querySelector('[name=file]')?.files[0]
  if(file)modal.querySelector('#fileSize').textContent=file.name+' · '+ui.sizeText(file.size)
}
document.addEventListener('change',e=>{
  if(e.target.name==='file')showFileSize()
  if(['assigned','audience'].includes(e.target.name)) selectionCount()
})
document.addEventListener('input',e=>{
  if(e.target.id==='fileFilter')updateSearch()
  if(e.target.id==='filter') app.querySelector('#people').innerHTML=ui.people(state.data.students,e.target.value)
  if(e.target.form) showError(e.target.form,'')
  if(modal.open) updatePreview()
})
modal.addEventListener('cancel',e=>{e.preventDefault();if(!submitting)close()})
document.addEventListener('click',async event=>{
  if(event.target.closest('a.logo'))return brandClick(event)
  clearTimeout(refreshPending)
  refreshPending=undefined
  const b=event.target.closest('button[data-act]')
  if(submitting||!b||b.disabled) return
  const {act,id,uid,view,role,day}=b.dataset
  try {
    switch(act) {
      case 'newWindow':openPortal();break
      case 'whatsapp':await contactTutor(b);break
      case 'openChat': {
        if(activeStudent()&&dialog?.action==='chat'&&destination(dialog.phone)){
          window.open('https://wa.me/'+dialog.phone,'_blank','noopener,noreferrer')
          close()
        }
        break
      }
      case 'theme':switchTheme();break
      case 'language':
        setLanguage(language==='bn'?'en':'bn')
        toast.textContent=''
        toast.classList.remove('show')
        render(true)
        paintDialog(true)
        ;(modal.open?modal:app).querySelector('[data-act=language]')?.focus({preventScroll:true})
        break
      case 'install':
        if(!await install()) open('install')
        break
      case 'role':state.role=role;render();break
      case 'eye': {
        const input=b.parentElement.querySelector('input')
        passwordVisibility(input,input.type==='password')
        break
      }
      case 'logout':
        dismiss()
        try {await store.logout()}
        finally {signedIn(null)}
        break
      case 'page':
        if(activeStudent()&&!['schedule','bookings','documents','status'].includes(view))break
        if(modal.open)close()
        state.view=view
        if(view==='archive') moveTo(weekOf(Date.now())-WEEK)
        else if(state.week<weekOf(Date.now())) moveTo(dayOf(Date.now()))
        else render()
        window.scrollTo(0,0)
        break
      case 'jump':
        close()
        state.view='schedule'
        moveTo(Number(day))
        app.querySelector('.schedule')?.scrollIntoView({block:'start'})
        break
      case 'day':moveTo(Number(day));break
      case 'available': {
        const slot=findSlot(id)
        if(slot&&!slot.count&&slot.start>Date.now()){
          moveTo(dayOf(slot.start))
          app.querySelector('[data-act=book][data-id="'+slot.id+'"]')?.focus()
          open('book',id)
        }
        break
      }
      case 'upload':if(state.user?.role==='tutor')open('upload');break
      case 'deleteFile':case 'downloadFile': {
        const file=state.data.documents.find(f=>f.id===b.dataset.file)
        if(!file)break
        if(act==='deleteFile') {
          if(state.user.role==='tutor')open('deleteFile',null,null,file)
          break
        }
        const version=generation
        b.disabled=true
        try {
          const bytes=await store.download(file.id)
          if(version===generation&&state.data.documents.some(f=>f.id===file.id))saveDownload(file,bytes)
        } finally {b.disabled=false}
        break
      }
      case 'prev':moveTo(state.day-WEEK);break
      case 'next':moveTo(state.day+WEEK);break
      case 'today':moveTo(dayOf(Date.now()));break
      case 'retry':subscribe();break
      case 'close':close();break
      case 'read': {
        const version=generation
        b.disabled=true
        try {
          const stamp=await store.markRead()
          if(version===generation&&Number.isFinite(stamp)){
            state.data.seenAt=Math.max(state.data.seenAt,stamp)
            render()
            if(dialog?.action==='alerts')paintDialog(true)
          }
        } finally {b.disabled=false}
        break
      }
      case 'calendar': {
        const slot=findSlot(id)
        if(activeStudent() && slot?.start>Date.now() && state.data.bookings.some(r=>r.uid===state.user.uid&&r.slotId===id)) downloadCalendar(slot)
        break
      }
      case 'copy': {
        const form=modal.querySelector('#critical')
        const message=application(state.user.name,formData(form))
        const status=form.querySelector('.contact-state')
        try {
          await navigator.clipboard.writeText(message)
          status.textContent=t('Copied. Share it with your tutor.','কপি হয়েছে। শিক্ষককে পাঠান।')
        } catch {
          form.querySelector('[readonly]').select()
          status.textContent=t('Select Copy from your browser menu.','ব্রাউজারের মেনু থেকে কপি করুন।')
        }
        break
      }
      case 'all': {
        const boxes=[...modal.querySelectorAll('[name=assigned]')]
        const value=boxes.some(el=>!el.checked)
        boxes.forEach(box=>{box.checked=value})
        selectionCount()
        break
      }
      case 'critical':if(activeStudent())open(act);break
      case 'statusForm':case 'add':case 'edit':case 'new':case 'remove':
        if(state.user?.role==='tutor')open(act,id,uid)
        break
      case 'demo':case 'reset':case 'profile':case 'alerts':
      case 'details':case 'book':case 'cancel':open(act,id,uid);break
    }
  } catch(e) {
    if(modal.querySelector('.error')) showError(modal,errorText(e))
    else if(modal.open) {
      const p=document.createElement('p')
      p.className='error'
      p.textContent=translate(errorText(e))
      modal.prepend(p)
    } else inform(translate(errorText(e)))
  }
})
document.addEventListener('submit',async event=>{
  event.preventDefault()
  if(submitting)return
  const form=event.target
  const data=new FormData(form)
  const values=Object.fromEntries(data)
  const submit=form.querySelector('button:not([type=button])')
  if(submit.disabled)return
  const version=generation
  showError(form,'')
  const label=submit.innerHTML
  submit.disabled=submitting=true
  submit.textContent=t('Please wait…','অপেক্ষা করুন…')
  try {
    check([...form.querySelectorAll('[required]')].every(el=>el.value.trim()),'সব প্রয়োজনীয় ঘর পূরণ করুন।')
    switch(form.getAttribute('id')) {
      case 'login': {
        const user=await store.login(state.role,values.id,values.password)
        signedIn(user)
        break
      }
      case 'critical': {
        if(!activeStudent()) break
        const link=requestURL(dialog.phone,application(state.user.name,values))
        window.open(link,'_blank','noopener,noreferrer')
        form.querySelector('.contact-state').textContent=t('If WhatsApp didn’t open, copy the message and share it manually.','হোয়াটসঅ্যাপ না খুললে বার্তাটি কপি করে নিজে পাঠান।')
        break
      }
      case 'upload': {
        const file=await prepareFile(values.file,values.title,values.audience==='everyone',data.getAll('assigned'))
        if(version!==generation)break
        await store.upload(file)
        if(version!==generation)break
        close()
        inform(t('Document shared.','ডকুমেন্ট শেয়ার হয়েছে।'))
        break
      }
      case 'deleteFile':
        await store.removeDocument(dialog.file.id)
        if(version!==generation)break
        close()
        inform(t('Document removed.','ডকুমেন্ট মুছে ফেলা হয়েছে।'))
        break
      case 'statusForm':
        await store.setStatus(form.dataset.uid,lectureStatus(values))
        if(version!==generation)break
        close()
        inform(t('Status updated.','স্ট্যাটাস হালনাগাদ হয়েছে।'))
        break
      case 'addStudent': {
        const student=studentInfo(values)
        await store.addStudent(student)
        if(version!==generation)break
        close()
        state.view='students'
        render()
        inform(t('Student added','শিক্ষার্থী যোগ হয়েছে')+' · '+student.id)
        break
      }
      case 'slotForm': {
        const original=form.dataset.id
        const slots=schedule({...values,everyone:values.audience==='everyone',assigned:data.getAll('assigned')})
        check(!original||slots.length===1,'একটি স্লট বেছে নিন।')
        await store.saveSlots(slots,original)
        if(version!==generation)break
        close()
        state.view='schedule'
        moveTo(dayOf(slots[0].start))
        inform(original?t('Time updated.','স্লট পরিবর্তন হয়েছে।'):t('Slots published · ','প্রকাশিত স্লট · ')+digits(slots.length))
        break
      }
      case 'remove':
        await store.saveSlots([],modal.dataset.id)
        if(version!==generation)break
        close()
        inform(t('Slot deleted.','স্লট মুছে ফেলা হয়েছে।'))
        break
      case 'book':case 'cancel':
        await store.reserve(modal.dataset.id,form.id==='cancel',values.comment)
        if(version!==generation)break
        close()
        inform(form.id==='book'?t('Class confirmed.','ক্লাস নিশ্চিত হয়েছে।'):t('Class cancelled.','ক্লাস বাতিল হয়েছে।'))
        break
      case 'resetDemo':
        dismiss()
        await store.reset()
        signedIn(null)
        inform(t('Demo reset.','ডেমো রিসেট হয়েছে।'))
        break
    }
  } catch(e) {
    showError(form,errorText(e))
    form.querySelector('.error')?.scrollIntoView({block:'nearest'})
  } finally {
    submitting=submit.disabled=false
    submit.innerHTML=label
  }
})
export async function start(adapter) {
  store=adapter
  if(!adapter) {render();return}
  try {signedIn(await store.resume())}
  catch(e) {signedIn(null);inform(translate(errorText(e)))}
  refreshClock()
}
