import { initializeApp } from 'firebase/app'
import {
  initializeAuth, browserSessionPersistence, inMemoryPersistence, connectAuthEmulator,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, deleteUser
} from 'firebase/auth'
import {
  getFirestore, connectFirestoreEmulator, doc, collection, query, where, or, getDocFromServer,
  getDocsFromServer, onSnapshot, runTransaction, setDoc, Timestamp, serverTimestamp
} from 'firebase/firestore'
import { DAY, WEEK, dayOf, check, normalize, checkBooking, checkAvailability, FormError } from '../web/core.js'

const studentEmail = id => normalize(id)+'@students.classcue.invalid'
const stamp = ms => Timestamp.fromMillis(ms)
const decode = snap => {
  const value = snap.data({serverTimestamps:'estimate'})
  for(const key of ['start','end','bookedAt']) {
    if (value[key]) value[key] = value[key].toMillis()
  }
  return value
}
const slotFrom = snap => ({id:snap.id,...decode(snap)})
const serialize = ({id,start,end,...other}) => ({...other,start:stamp(start),end:stamp(end)})

// A second in-memory Auth client provisions students without replacing the tutor's session.
export function firebaseStore(config, localTest=false, suffix='') {
  const app=initializeApp(config,'ClassCue'+suffix)
  const auth=initializeAuth(app,{persistence:localTest?inMemoryPersistence:browserSessionPersistence})
  const provision=initializeAuth(initializeApp(config,'Provision'+suffix),{persistence:inMemoryPersistence})
  const db=getFirestore(app)
  if(localTest) {
    check(config.projectId==='demo-classcue','ভুল পরীক্ষা প্রকল্প।')
    for(const client of [auth,provision]) connectAuthEmulator(client,'http://127.0.0.1:9099',{disableWarnings:true})
    connectFirestoreEmulator(db,'127.0.0.1',8080)
  }
  const ref=(path,id)=>doc(db,path,id)
  const verify = async account => {
    const student = await getDocFromServer(ref('students',account.uid))
    if(student.exists()) {
      const {name,id}=student.data()
      return {uid:account.uid,name,id,role:'student'}
    }
    const tutor = await getDocFromServer(ref('settings','tutor'))
    check(tutor.exists() && tutor.data().uid===account.uid,'অ্যাকাউন্টটি নিবন্ধিত নয়।')
    return {uid:account.uid,name:tutor.data().name,id:account.email,role:'tutor'}
  }
  async function resume() {
    await auth.authStateReady()
    if(!auth.currentUser) return null
    try {return await verify(auth.currentUser)}
    catch(e) {await signOut(auth); throw e}
  }
  async function login(role,id,password) {
    const email = role==='tutor'?id.trim():studentEmail(id)
    const {user}=await signInWithEmailAndPassword(auth,email,password)
    try {
      const profile=await verify(user)
      check(profile.role===role,'সঠিক অ্যাকাউন্টের ধরন বেছে নিন।')
      return profile
    } catch(e) {
      await signOut(auth)
      if(e.code==='permission-denied') throw new FormError('এই অ্যাকাউন্টের অনুমতি নেই।')
      throw e
    }
  }
  async function addStudent({id,name,password}) {
    const {user}=await createUserWithEmailAndPassword(provision,studentEmail(id),password)
    try {
      await setDoc(ref('students',user.uid),{id,name,createdAt:serverTimestamp()})
    } catch(e) {
      // Only roll back an account just created here. Never adopt an existing Auth UID.
      try { await deleteUser(user) }
      catch { throw new FormError('অ্যাকাউন্ট অসম্পূর্ণ। Firebase Authentication-এ আইডিটি যাচাই করুন।') }
      throw e
    } finally { await signOut(provision) }
  }
  function watch(user,week,receive,fail) {
    const teacher=user.role==='tutor'
    const bounds=[where('start','>=',stamp(week)),where('start','<',stamp(week+WEEK))]
    const sources={
      slots:query(collection(db,'slots'),...bounds,...(teacher?[]:[
        or(where('everyone','==',true),where('assigned','array-contains',user.uid))
      ])),
      bookings:query(collection(db,'bookings'),...bounds,...(teacher?[]:[where('uid','==',user.uid)]))
    }
    if(teacher) sources.students=collection(db,'students')
    let active=true
    const results={students:[]}, ready=new Set()
    const subscriptions=Object.entries(sources).map(([key,source])=>onSnapshot(source,snapshot=>{
      if(!active) return
      results[key]=snapshot.docs.map(d=>key==='slots'?slotFrom(d):
        key==='students'?{uid:d.id,...decode(d)}:{slotId:d.id,...decode(d)})
      ready.add(key)
      if(ready.size===Object.keys(sources).length) receive({...results})
    },e=>{if(active){active=false;fail(e)}}))
    return ()=>{active=false;subscriptions.forEach(unsubscribe=>unsubscribe())}
  }
  async function saveSlots(slots,originalId) {
    // All tutor clients touch this document. On a concurrent edit the transaction
    // retries, re-reading the affected days before checking for time conflicts.
    const version=ref('settings','calendar')
    await runTransaction(db,async tx=>{
      const rev=await tx.get(version)
      if(originalId) {
        const old=await tx.get(ref('slots',originalId))
        check(old.exists() && !old.data().count && old.data().start.toMillis()>Date.now(),
          'বুক করা বা শুরু হওয়া স্লট পরিবর্তন করা যায় না।')
      }
      const days=await Promise.all(slots.map(s=>{
        const day=dayOf(s.start)
        return getDocsFromServer(query(collection(db,'slots'),where('start','>=',stamp(day)),where('start','<',stamp(day+DAY))))
      }))
      checkAvailability(slots,days.flatMap(day=>day.docs.filter(d=>d.id!==originalId).map(slotFrom)))
      if(originalId && originalId!==slots[0]?.id) tx.delete(ref('slots',originalId))
      for(const slot of slots) tx.set(ref('slots',slot.id),serialize(slot))
      tx.set(version,{revision:(rev.data()?.revision||0)+1})
    })
  }
  async function reserve(slotId,cancel) {
    const uid=auth.currentUser.uid
    const slotRef=ref('slots',slotId), bookingRef=ref('bookings',slotId)
    await runTransaction(db,async tx=>{
      const current=await tx.get(slotRef)
      check(current.exists(),'স্লটটি আর নেই।')
      const slot=slotFrom(current)
      const mine=cancel && (await tx.get(bookingRef)).data()?.uid===uid
      checkBooking(slot,uid,mine,cancel)
      tx.update(slotRef,{count:cancel?0:1})
      if(cancel) tx.delete(bookingRef)
      else tx.set(bookingRef,{uid,start:stamp(slot.start),bookedAt:serverTimestamp()})
    })
  }
  return {resume,login,logout:()=>signOut(auth),addStudent,watch,saveSlots,reserve}
}
