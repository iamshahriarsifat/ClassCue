import { management } from './management.js'
import { initializeApp } from 'firebase/app'
import {CHUNK} from '../web/files.js'
import {
  initializeAuth, browserSessionPersistence, inMemoryPersistence, connectAuthEmulator,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, deleteUser
} from 'firebase/auth'
import {
  getFirestore, connectFirestoreEmulator, doc, collection, query, where, limit, orderBy, getDocFromServer,
  getDocsFromServer, onSnapshot, runTransaction, setDoc, Timestamp, serverTimestamp, Bytes, writeBatch
} from 'firebase/firestore'
import { DAY, WEEK, dayOf, weekOf, check, normalize, lectureStatus, checkBooking, checkAvailability, cleanComment, FormError } from '../web/core.js'

const studentEmail = id => normalize(id)+'@students.classcue.invalid'
const stamp = ms => Timestamp.fromMillis(ms)
const decode = snap => {
  const value = snap.data({serverTimestamps:'estimate'})
  for(const key of ['start','end','bookedAt','changedAt','createdAt','previous']) {
    if (value[key]) value[key] = value[key].toMillis()
  }
  return value
}
const slotFrom = snap => ({id:snap.id,...decode(snap)})
const serialize = ({start,end,everyone}) => ({
  start:stamp(start),end:stamp(end),everyone,count:0,edition:crypto.randomUUID()
})

// A second in-memory Auth client provisions students without replacing the tutor's session.
export function firebaseStore(config, localTest=false, suffix='') {
  const app=initializeApp(config,'ClassCue'+suffix)
  const auth=initializeAuth(app,{persistence:typeof window==='undefined'?inMemoryPersistence:browserSessionPersistence})
  const provision=initializeAuth(initializeApp(config,'Provision'+suffix),{persistence:inMemoryPersistence})
  const db=getFirestore(app)
  if(localTest) {
    check(config.projectId==='demo-classcue','ভুল পরীক্ষা প্রকল্প।')
    for(const client of [auth,provision]) connectAuthEmulator(client,'http://127.0.0.1:9099',{disableWarnings:true})
    connectFirestoreEmulator(db,'127.0.0.1',8080)
  }
  const ref=(path,id)=>doc(db,path,id)
  // Only explicit password logins may acquire a marker. A reload can resume
  // its own session but must never evict a more recent sign-in.
  const storageKey = 'classcue.'+config.projectId+'.session'+suffix
  const memory = typeof window==='undefined' ? null : window.sessionStorage
  let marker = null
  function remember(value) {
    marker=value
    if(value) memory?.setItem(storageKey,JSON.stringify(value))
    else memory?.removeItem(storageKey)
  }
  function sameSession(value,expected=marker) {
    return !!expected && value?.enabled && value.key===expected.key &&
      value.authTime===expected.authTime && value.role===expected.role
  }
  async function forget() {
    remember(null)
    await signOut(auth)
  }
  async function verify(account,session) {
    if(session.role==='student') {
      const student = await getDocFromServer(ref('students',account.uid))
      check(student.exists(),'অ্যাকাউন্টটি নিবন্ধিত নয়।')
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
    try {
      const account=auth.currentUser
      const current=JSON.parse(memory?.getItem(storageKey)||'null') || marker
      const server=await getDocFromServer(ref('sessions',account.uid))
      check(sameSession(server.data(),current),'সেশন শেষ হয়েছে। আবার লগইন করুন।')
      remember(current)
      return await verify(account,current)
    } catch(e) {await forget(); throw e}
  }
  async function login(role,id,password) {
    const email = role==='tutor'?id.trim():studentEmail(id)
    try {
      for(let attempt=0;attempt<2;attempt++) {
        const {user}=await signInWithEmailAndPassword(auth,email,password)
        const authTime=(await user.getIdTokenResult()).claims.auth_time
        const session={authTime,enabled:true,key:crypto.randomUUID(),role}
        const location=ref('sessions',user.uid)
        const acquired=await runTransaction(db,async tx=>{
          const existing=await tx.get(location)
          if(existing.exists() && existing.data().authTime>=authTime) return false
          tx.set(location,session)
          return true
        })
        if(acquired) {
          remember(session)
          return await verify(user,session)
        }
        // Firebase auth_time has second precision. Never share a marker.
        if(attempt===0) await new Promise(resolve=>setTimeout(resolve,1100))
      }
      throw new FormError('একই সময়ে আরেকটি লগইন হয়েছে। আবার চেষ্টা করুন।')
    } catch(e) {
      await forget()
      if(e.code==='permission-denied') throw new FormError('এই অ্যাকাউন্টের অনুমতি নেই।')
      throw e
    }
  }
  async function logout() {
    const user=auth.currentUser
    try {
      if(user && marker) {
        const location=ref('sessions',user.uid)
        await runTransaction(db,async tx=>{
          const current=await tx.get(location)
          if(sameSession(current.data())) tx.update(location,{enabled:false})
        })
      }
    } finally {await forget()}
  }
  async function addStudent({id,name,password,status=lectureStatus()}) {
    const {user}=await createUserWithEmailAndPassword(provision,studentEmail(id),password)
    try {
      await setDoc(ref('students',user.uid),{id,name,status,createdAt:serverTimestamp()})
    } catch(e) {
      // Only roll back an account just created here. Never adopt an existing Auth UID.
      try { await deleteUser(user) }
      catch { throw new FormError('অ্যাকাউন্ট অসম্পূর্ণ। Firebase Authentication-এ আইডিটি যাচাই করুন।') }
      throw e
    } finally { await signOut(provision) }
  }
  const actions=management({db,ref,part:(id,i)=>part(id,i),stamp,serialize,slotFrom,auth})
  const setStatus=(uid,status)=>runTransaction(db,async tx=>{
    tx.update(ref('students',uid),{status})
    actions.notify(tx,uid,'status')
  })
  function watch(user,week,receive,fail,expired,historyLimit=24) {
    const teacher=user.role==='tutor'
    const bounds=[where('start','>=',stamp(week)),where('start','<',stamp(week+WEEK))]
    const mine=teacher?[]:[where('uid','==',user.uid)]
    const floor=stamp(weekOf(Date.now()))
    const sources={
      requests:query(collection(db,'requests'),...mine,where('start','>=',floor),orderBy('start')),
      weekAlerts:query(collection(db,'alerts'),...bounds,...mine),
      changes:query(collection(db,'changes'),...mine,where('changedAt','>=',floor),orderBy('changedAt','desc'),limit(80)),
      attendance:teacher?query(collection(db,'attendance'),...bounds):
        query(collection(db,'attendance'),...mine,orderBy('start','desc'),limit(historyLimit)),
      slots:query(collection(db,'slots'),...bounds,...(teacher?[]:[where('everyone','==',true)])),
      grants:query(collection(db,'grants'),...bounds,...mine),
      bookings:query(collection(db,'bookings'),...bounds,...mine)
    }
    if(teacher) sources.students=collection(db,'students')
    let active=true
    const results={students:[],alerts:[],seenAt:0}, ready=new Set(), expected=marker, restricted=new Map()
    const sharedFiles=new Map()
    let publicFiles=[]
    const pending=new Set(['alerts','seenAt','files',...(teacher?[]:['fileGrants','status'])])
    function publish() {
      if(!active || pending.size || ready.size!==Object.keys(sources).length) return
      const slots=results.slots.map(s=>({...s,assigned:teacher?results.grants
        .filter(g=>g.slotId===s.id && g.edition===s.edition).map(g=>g.uid):[]}))
      for(const entry of restricted.values()) {
        if(entry.slot && !slots.some(s=>s.id===entry.slot.id)) slots.push(entry.slot)
      }
      const documents=publicFiles.concat([...sharedFiles.values()].map(i=>i.file).filter(Boolean)).sort((a,b)=>b.createdAt-a.createdAt)
      receive({requests:results.requests,changes:results.changes,attendance:results.attendance,historyLimit,
        weekAlerts:results.weekAlerts,status:results.status||{},students:results.students,slots,bookings:results.bookings,alerts:results.alerts,seenAt:results.seenAt,documents})
    }
    // One document listener per restricted time in this week. The browser
    // never receives another student's grant, even for the same time.
    function listenGranted(grants) {
      for(const [id,entry] of restricted) {
        if(!grants.some(g=>g.slotId===id && g.edition===entry.edition)) {
          entry.stop()
          restricted.delete(id)
        }
      }
      for(const {slotId,edition} of grants) {
        if(restricted.has(slotId)) continue
        const entry={edition}
        restricted.set(slotId,entry)
        entry.stop=onSnapshot(ref('slots',slotId),{includeMetadataChanges:true},snap=>{
          if(snap.metadata.fromCache || snap.metadata.hasPendingWrites || !active) return
          entry.slot=snap.data()?.edition===edition?{...slotFrom(snap),assigned:[user.uid]}:null
          publish()
        },e=>{
          // A removed grant can invalidate its slot listener before the grant query fires.
          if(e.code!=='permission-denied') return onError(e)
          entry.slot=null
          publish()
        })
      }
    }
    const terminate=()=>{
      if(!active || marker!==expected) return
      active=false
      void forget().catch(()=>{})
      expired()
    }
    const onError=e=>{
      if(!active) return
      if(e.code==='permission-denied' || e.code==='unauthenticated') return terminate()
      active=false
      fail(e)
    }
    const subscriptions=Object.entries(sources).map(([key,source])=>onSnapshot(source,{includeMetadataChanges:true},snapshot=>{
      // Do not expose a previous student's in-memory cache on account changes.
      if(!active || snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return
      results[key]=snapshot.docs.map(d=>key==='slots'||key==='requests'?slotFrom(d):
        key==='students'?{uid:d.id,...decode(d)}:{slotId:d.id,...decode(d)})
      ready.add(key)
      if(key==='grants' && !teacher) listenGranted(results.grants)
      publish()
    },onError))
    subscriptions.push(onSnapshot(ref('sessions',user.uid),{includeMetadataChanges:true},snapshot=>{
      if(!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites && !sameSession(snapshot.data(),expected)) terminate()
    },onError))
    const alertQuery=query(collection(db,'alerts'),...mine,where('start','>=',stamp(weekOf(Date.now()))),
      orderBy('start'),limit(80))
    subscriptions.push(onSnapshot(alertQuery,{includeMetadataChanges:true},snapshot=>{
      if(snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return
      results.alerts=snapshot.docs.map(decode)
      pending.delete('alerts')
      publish()
    },onError))
    subscriptions.push(onSnapshot(ref('receipts',user.uid),{includeMetadataChanges:true},snapshot=>{
      if(snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return
      results.seenAt=snapshot.data()?.seenAt?.toMillis()||0
      pending.delete('seenAt')
      publish()
    },onError))
    // No content listeners. A restricted student receives only their own access rows.
    const files=query(collection(db,'materials'),...(teacher?[]:[where('everyone','==',true)]),orderBy('createdAt','desc'),limit(100))
    subscriptions.push(onSnapshot(files,{includeMetadataChanges:true},snap=>{
      if(!active||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return
      publicFiles=snap.docs.map(slotFrom)
      pending.delete('files')
      publish()
    },onError))
    if(!teacher) {
      subscriptions.push(onSnapshot(ref('students',user.uid),{includeMetadataChanges:true},snap=>{
        if(!active||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return
        results.status=snap.data()?.status||{}
        pending.delete('status')
        publish()
      },onError))
      const access=query(collection(db,'fileGrants'),where('uid','==',user.uid),orderBy('createdAt','desc'),limit(100))
      subscriptions.push(onSnapshot(access,{includeMetadataChanges:true},snap=>{
        if(!active||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return
        const ids=new Set(snap.docs.map(row=>row.data().fileId))
        pending.delete('fileGrants')
        for(const [id,entry] of sharedFiles) {
          if(!ids.has(id)){entry.stop();sharedFiles.delete(id)}
        }
        for(const id of ids) {
          if(sharedFiles.has(id))continue
          const entry={}
          sharedFiles.set(id,entry)
          entry.stop=onSnapshot(ref('materials',id),{includeMetadataChanges:true},file=>{
            if(file.metadata.fromCache||file.metadata.hasPendingWrites||!active)return
            entry.file=file.exists()?slotFrom(file):null
            publish()
          },e=>{
            if(e.code!=='permission-denied')return onError(e)
            entry.file=null
            publish()
          })
        }
        publish()
      },onError))
    }
    return ()=>{
      active=false
      subscriptions.forEach(unsubscribe=>unsubscribe())
      for(const entry of restricted.values()) entry.stop()
      for(const entry of sharedFiles.values()) entry.stop()
    }
  }
  async function saveSlots(slots,originalId,edition) {
    // All tutor clients touch this document. On a concurrent edit the transaction
    // retries, re-reading the affected days before checking for time conflicts.
    const version=ref('settings','calendar')
    await runTransaction(db,async tx=>{
      const rev=await tx.get(version)
      let oldGrants=[]
      if(originalId) {
        const old=await tx.get(ref('slots',originalId))
        check(!edition||old.data()?.edition===edition,'স্লটটি বদলেছে। সময়সূচি আবার দেখুন।')
        check(old.exists() && !old.data().count && old.data().start.toMillis()>Date.now(),
          'নিশ্চিত হওয়া বা শুরু হয়ে যাওয়া ক্লাস পরিবর্তন করা যায় না।')
        if(!old.data().everyone) {
          oldGrants=(await getDocsFromServer(query(collection(db,'grants'),where('slotId','==',originalId)))).docs
        }
      }
      for(const uid of new Set(slots.flatMap(s=>s.assigned))){
        const entry=await tx.get(ref('students',uid))
        check(entry.exists()&&!entry.data().archived,'শিক্ষার্থীর অ্যাকাউন্টটি এখন সক্রিয় নেই।')
      }
      const days=await Promise.all(slots.map(s=>{
        const day=dayOf(s.start)
        return getDocsFromServer(query(collection(db,'slots'),where('start','>=',stamp(day)),where('start','<',stamp(day+DAY))))
      }))
      checkAvailability(slots,days.flatMap(day=>day.docs.filter(d=>d.id!==originalId).map(slotFrom)))
      if(originalId && originalId!==slots[0]?.id) tx.delete(ref('slots',originalId))
      const kept=new Set()
      for(const slot of slots) {
        const value=serialize(slot)
        tx.set(ref('slots',slot.id),value)
        for(const uid of slot.assigned) {
          const key=slot.id+'_'+uid
          kept.add(key)
          tx.set(ref('grants',key),{uid,slotId:slot.id,start:value.start,edition:value.edition})
        }
      }
      for(const grant of oldGrants) if(!kept.has(grant.id)) tx.delete(grant.ref)
      tx.set(version,{revision:(rev.data()?.revision||0)+1})
    })
  }
  async function reserve(slotId,cancel,comment='') {
    // A stale student client must never start a cancellation transaction.
    check(!cancel,'শুধু শিক্ষক এই কাজটি করতে পারেন।')
    const uid=auth.currentUser.uid
    const slotRef=ref('slots',slotId), bookingRef=ref('bookings',slotId)
    await runTransaction(db,async tx=>{
      const current=await tx.get(slotRef)
      check(current.exists(),'স্লটটি আর নেই।')
      // A successful server read already established this user's grant.
      const slot={...slotFrom(current),assigned:[uid]}
      checkBooking(slot,uid,false,cancel)
      tx.update(slotRef,{count:1})
      tx.set(bookingRef,{uid,start:stamp(slot.start),bookedAt:serverTimestamp(),comment:cleanComment(comment)})
      tx.set(ref('alerts',slotId+'_'+uid),{
        uid,slotId,start:stamp(slot.start),kind:'booked',changedAt:serverTimestamp()
      })
    })
  }
  async function markRead() {
    const target=ref('receipts',auth.currentUser.uid)
    await runTransaction(db,async tx=>{
      tx.set(target,{seenAt:serverTimestamp()})
    })
    return (await getDocFromServer(target)).data().seenAt.toMillis()
  }
  const contact=async()=> (await getDocFromServer(ref('settings','contact'))).data()?.whatsapp||''
  const part=(id,i)=>doc(db,'materials',id,'parts',String(i))
  async function upload({assigned,bytes,...meta}) {
    const id=crypto.randomUUID(),batch=writeBatch(db)
    batch.set(ref('materials',id),{...meta,createdAt:serverTimestamp()})
    for(const uid of assigned) batch.set(ref('fileGrants',id+'_'+uid),{uid,fileId:id,createdAt:serverTimestamp()})
    for(let i=0;i*CHUNK<bytes.length;i++) {
      batch.set(part(id,i),{index:i,content:Bytes.fromUint8Array(bytes.subarray(i*CHUNK,(i+1)*CHUNK))})
    }
    await batch.commit()
  }
  async function download(id) {
    const file=await getDocFromServer(ref('materials',id))
    check(file.exists(),'ফাইলটি আর পাওয়া যাচ্ছে না।')
    const {size}=file.data()
    const bytes=new Uint8Array(size)
    await Promise.all(Array.from({length:Math.ceil(size/CHUNK)},async(_,i)=>{
      const chunk=await getDocFromServer(part(id,i))
      check(chunk.exists(),'ফাইলটি আর পাওয়া যাচ্ছে না।')
      bytes.set(chunk.data().content.toUint8Array(),i*CHUNK)
    }))
    return bytes
  }
  async function removeDocument(id) {
    const file=await getDocFromServer(ref('materials',id))
    check(file.exists(),'ফাইলটি আর পাওয়া যাচ্ছে না।')
    const batch=writeBatch(db)
    const grants=await getDocsFromServer(query(collection(db,'fileGrants'),where('fileId','==',id)))
    for(const grant of grants.docs)batch.delete(grant.ref)
    for(let i=0;i*CHUNK<file.data().size;i++)batch.delete(part(id,i))
    batch.delete(file.ref)
    await batch.commit()
  }
  const {notify,...controls}=actions
  return {resume,login,logout,addStudent,setStatus,watch,saveSlots,reserve,markRead,contact,upload,download,removeDocument,...controls}
}
