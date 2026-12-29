import { dayOf, weekOf, WEEK, studentInfo, schedule, bn, FormError, check } from './core.js'
import * as ui from './views.js'

const app = document.querySelector('#app')
const modal = document.querySelector('#modal')
const toast = document.querySelector('#toast')
const emptyData = () => ({slots:[],bookings:[],students:[]})
const initial = () => ({
  user:null, role:'student', view:'schedule', week:weekOf(Date.now()), day:dayOf(Date.now()),
  data:emptyData(), loading:false, failure:''
})
let store, state=initial(), stop, toastTimer, submitting=false
const errorMessages = {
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
  console.error(e)
  return 'কাজটি সম্পন্ন হয়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।'
}
function inform(message) {
  clearTimeout(toastTimer)
  toast.textContent=message
  toast.classList.add('show')
  toastTimer=setTimeout(()=>toast.classList.remove('show'),3100)
}
function render() {
  const focused = document.activeElement
  const filter = focused?.id==='filter' ? focused.value : ''
  app.innerHTML=state.user ? ui.dashboard(state) : ui.loginPage(state.role,store.demo)
  if(focused?.id==='filter' && document.querySelector('#filter')) {
    const field=document.querySelector('#filter')
    field.value=filter
    field.focus({preventScroll:true})
    field.dispatchEvent(new Event('input',{bubbles:true}))
  }
}
function subscribe() {
  stop?.()
  state.data=emptyData()
  state.failure=''
  state.loading=true
  render()
  stop=store.watch(state.user,state.week, data=>{
    data.slots.sort((a,b)=>a.start-b.start)
    data.bookings.sort((a,b)=>a.start-b.start)
    data.students.sort((a,b)=>a.name.localeCompare(b.name,'bn'))
    state.data=data
    state.loading=false
    render()
  }, e=>{
    state.loading=false
    state.failure=errorText(e)
    render()
  }, ()=>{
    stop?.()
    close()
    signedIn(null)
    inform('সেশন শেষ হয়েছে। অন্য ডিভাইসে লগইন বা লগআউট হয়েছে।')
  })
}
function moveTo(day) {
  state.day=day
  if(state.week!==weekOf(day)) {
    state.week=weekOf(day)
    subscribe()
  } else render()
}
function signedIn(user) {
  state={...initial(),user,demo:store.demo}
  if(user) subscribe()
  else render()
}
function open(title,content,id='') {
  modal.innerHTML=ui.dialogView(title,content)
  modal.setAttribute('aria-labelledby','dialog-title')
  modal.dataset.id=id
  if(!modal.open) modal.showModal()
  modal.scrollTop=0
}
function close() {
  modal.close()
  modal.innerHTML=''
}
const findSlot = id => state.data.slots.find(s=>s.id===id)
function showDetails(id,action) {
  const slot=findSlot(id)
  if(!slot) { close(); inform('স্লটটি আর নেই।'); return }
  const titles={book:'ক্লাস বুক করুন',details:'ক্লাসের বিস্তারিত',cancel:'বুকিং বাতিল করবেন?',remove:'স্লট মুছবেন?'}
  open(titles[action],ui.slotView(slot,state.user.role==='tutor',state.data.bookings,state.data.students,action),id)
}
function selectionCount() {
  const selected=modal.querySelectorAll('[name="assigned"]:checked').length
  modal.querySelector('#selectedCount').textContent=bn(selected)+' জন নির্বাচিত'
  const toggle=modal.querySelector('[data-act=all]')
  if(toggle) toggle.textContent=selected===state.data.students.length?'সব বাদ দিন':'সবাইকে বাছুন'
}
document.addEventListener('change',e=>{
  if(e.target.name==='assigned') selectionCount()
  if(e.target.name==='audience') modal.querySelector('fieldset').hidden=e.target.value==='everyone'
})
document.addEventListener('input',e=>{
  if(e.target.id==='filter') document.querySelector('#people').innerHTML=ui.people(state.data.students,e.target.value)
})
modal.addEventListener('cancel',e=>{ if(submitting) e.preventDefault() })
document.addEventListener('click', async event=>{
  const b=event.target.closest('button[data-act]')
  if(submitting || !b || b.disabled) return
  const {act,id,uid,view,role,day}=b.dataset
  try {
    switch(act) {
      case 'role': state.role=role; render(); break
      case 'eye': {
        const input=b.parentElement.querySelector('input')
        const hidden=input.type==='password'
        input.type=hidden?'text':'password'
        b.innerHTML=ui.icon(hidden?'eye-off':'eye')
        b.title=hidden?'পাসওয়ার্ড লুকান':'পাসওয়ার্ড দেখুন'
        b.setAttribute('aria-label',b.title)
        break
      }
      case 'demo': open('লোকাল ডেমো',ui.demoView(store.demo)); break
      case 'reset': open('ডেমো রিসেট করবেন?',ui.confirmReset()); break
      case 'profile': open('আমার অ্যাকাউন্ট',ui.profileView(state.user)); break
      case 'logout':
        stop?.()
        await store.logout()
        close()
        signedIn(null)
        break
      case 'page': state.view=view; render(); window.scrollTo(0,0); break
      case 'day': moveTo(Number(day)); break
      case 'prev': moveTo(state.day-WEEK); break
      case 'next': moveTo(state.day+WEEK); break
      case 'today': moveTo(dayOf(Date.now())); break
      case 'retry': subscribe(); break
      case 'close': close(); break
      case 'add': open('শিক্ষার্থী যোগ করুন',ui.studentForm()); break
      case 'edit':
      case 'new':
        open(act==='edit'?'স্লট সম্পাদনা':'নতুন স্লট', ui.slotForm(state.data.students,state.day,findSlot(id),uid,state.data.slots))
        if(modal.querySelector('#selectedCount')) selectionCount()
        break
      case 'all': {
        const boxes = [...modal.querySelectorAll('[name="assigned"]')]
        const value = boxes.some(el=>!el.checked)
        boxes.forEach(box=>{box.checked=value})
        selectionCount()
        break
      }
      case 'details': case 'book': case 'remove': case 'cancel': showDetails(id,act); break
    }
  } catch(e) { inform(errorText(e)) }
})
document.addEventListener('submit',async event=>{
  event.preventDefault()
  if(submitting) return
  const form=event.target
  const data=new FormData(form)
  const values=Object.fromEntries(data)
  const submit=form.querySelector('button:not([type=button])')
  const error=form.querySelector('.error')
  error.textContent=''
  const label=submit.innerHTML
  submit.disabled=submitting=true
  submit.textContent='অপেক্ষা করুন…'
  try {
    switch(form.getAttribute('id')) {
      case 'login': {
        const user=await store.login(state.role,values.id,values.password)
        signedIn(user)
        break
      }
      case 'addStudent': {
        const student=studentInfo(values)
        await store.addStudent(student)
        close()
        state.view='students'
        render()
        inform('শিক্ষার্থী যোগ হয়েছে · '+student.id)
        break
      }
      case 'slotForm': {
        const original=form.dataset.id
        const slots=schedule({...values,everyone:values.audience==='everyone',assigned:data.getAll('assigned')})
        check(!original || slots.length===1,'একটি স্লট বেছে নিন।')
        await store.saveSlots(slots,original)
        close()
        state.view='schedule'
        moveTo(dayOf(slots[0].start))
        inform(original?'স্লট পরিবর্তন হয়েছে।':bn(slots.length)+'টি স্লট প্রকাশ হয়েছে।')
        break
      }
      case 'remove':
        await store.saveSlots([],modal.dataset.id)
        close()
        inform('স্লট মুছে ফেলা হয়েছে।')
        break
      case 'book': case 'cancel':
        await store.reserve(modal.dataset.id,form.id==='cancel',values.comment)
        close()
        inform(form.id==='book'?'ক্লাস বুক হয়েছে।':'বুকিং বাতিল হয়েছে।')
        break
      case 'resetDemo':
        stop?.()
        await store.reset()
        close()
        signedIn(null)
        inform('ডেমো রিসেট হয়েছে।')
        break
    }
  } catch(e) {
    error.textContent=errorText(e)
    error.scrollIntoView({block:'nearest'})
  } finally {
    submitting=submit.disabled=false
    submit.innerHTML=label
  }
})
export async function start(adapter) {
  store=adapter
  try { signedIn(await store.resume()) }
  catch(e) { signedIn(null); inform(errorText(e)) }
}
