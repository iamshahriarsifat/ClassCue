import {test} from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
import {assertFails} from '@firebase/rules-unit-testing'
import {doc,collection,query,where,setDoc,getDocFromServer,getDocsFromServer,updateDoc,deleteDoc,writeBatch,Timestamp,serverTimestamp,setLogLevel,getFirestore} from 'firebase/firestore'
import {getApps,deleteApp,getApp} from 'firebase/app'
import {getAuth} from 'firebase/auth'
import {schedule,weekOf,dateInput,DAY,WEEK} from '../web/core.js'
import {firebaseStore} from '../cloud/firebase.js'
import {config,setup} from './support.js'
import {cloudBrowser} from './cloud-browser.js'

setLogLevel('silent')
async function until(fn,what) {
  for(let n=0;n<110;n++){
    if(fn()) return
    await sleep(60)
  }
  assert.fail('Timed out waiting for '+what)
}
test('ClassCue • isolated Auth + Firestore emulators', {timeout:110000}, async t=>{
  const {env,uid,email,password}=await setup()
  const stops=[]
  t.after(async()=>{
    stops.forEach(fn=>fn())
    await env.cleanup()
    await Promise.all(getApps().map(a=>deleteApp(a)))
  })
  const dbFor=name=>getFirestore(getApp('ClassCue'+name))
  const store=name=>firebaseStore(config,true,name)
  const teacher=store('Teacher'), a=store('First'), b=store('Second')
  const teacherUser=await teacher.login('tutor',email,password)
  assert.equal(teacherUser.uid,uid)
  const newStudent=id=>teacher.addStudent({id,name:'Test '+id,password})
  await newStudent('alice')
  await newStudent('bob')
  const first=await a.login('student','ALICE',password), second=await b.login('student','bob',password)
  const dbA=dbFor('First'), dbB=dbFor('Second'), dbT=dbFor('Teacher')
  const unregistered=env.authenticatedContext('stranger',{auth_time:Math.floor(Date.now()/1000),
    email:'unknown@students.classcue.invalid',firebase:{sign_in_provider:'password'}}).firestore()
  const pub=env.unauthenticatedContext().firestore()
  const read=(db,path)=>getDocFromServer(doc(db,path))
  const list=(db,path)=>getDocsFromServer(collection(db,path))
  const day=dateInput(Date.now()+2*DAY)
  const make=(from,to,extra={})=>schedule({date:day,from,to,...extra})
  const [shared]=make('10:00','11:00')
  const [restricted]=make('11:00','12:00',{everyone:false,assigned:[first.uid]})
  const path='slots/'+shared.id, book='bookings/'+shared.id
  const alert=(uid,kind='booked')=>({uid,kind,slotId:shared.id,start:Timestamp.fromMillis(shared.start),changedAt:serverTimestamp()})
  const alertPath=uid=>'alerts/'+shared.id+'_'+uid
  const week=weekOf(shared.start)
  const views={}, errors=[],expired=new Set()
  function watch(name,adapter,user) {
    stops.push(adapter.watch(user,week,d=>views[name]=d,e=>errors.push(e.code||e.message),()=>expired.add(name)))
  }
  watch('a',a,first);watch('b',b,second);watch('t',teacher,teacherUser)
  const visible=(name,slot)=>views[name]?.slots.find(s=>s.id===slot.id)
  const manual={total:37,completed:4,remaining:89}
  await t.test('lecture status is private, tutor-only, independent and nullable',async()=>{
    await teacher.setStatus(first.uid,manual)
    await until(()=>views.a?.status?.remaining===89&&views.b?.status,'status visible')
    assert.deepEqual(views.a.status,manual)
    assert.deepEqual(views.b.status,{total:null,completed:null,remaining:null})
    await assertFails(a.setStatus(first.uid,{...manual,total:1}))
    await assertFails(b.setStatus(first.uid,manual))
    await assertFails(read(dbB,'students/'+first.uid))
    await assertFails(teacher.setStatus(first.uid,{...manual,completed:-1}))
    await assertFails(teacher.setStatus(first.uid,{...manual,remaining:2.5}))
    await assertFails(teacher.setStatus(first.uid,{...manual,extra:true}))
    await assertFails(updateDoc(doc(dbT,'students/'+first.uid),{id:'newid',status:manual}))
    await teacher.setStatus(second.uid,{total:0,completed:null,remaining:15})
    await until(()=>views.b.status.remaining===15,'partially set student')
    assert.equal(views.b.status.completed,null)
    assert.equal(views.b.status.total,0)
  })
  await t.test('server validates membership, login role, and denies public or unsolicited accounts',async()=>{
    await assertFails(list(pub,'slots'))
    await assertFails(read(pub,'settings/tutor'))
    await assertFails(read(pub,'settings/contact'))
    await assertFails(read(unregistered,'settings/contact'))
    await assertFails(setDoc(doc(dbB,'settings/contact'),{whatsapp:'test'}))
    assert.equal(await a.contact(),'')
    await assertFails(list(unregistered,'students'))
    await assertFails(setDoc(doc(unregistered,'sessions/stranger'),{
      authTime:Math.floor(Date.now()/1000),enabled:true,role:'tutor',key:crypto.randomUUID()}))
    await assertFails(setDoc(doc(dbB,'settings/tutor'),{uid:second.uid,name:'Other'}))
    await assertFails(updateDoc(doc(dbA,'students/'+first.uid),{role:'tutor'}))
    await assertFails(setDoc(doc(dbB,'students/other'),{name:'Other',id:'other',createdAt:serverTimestamp()}))
    await assertFails(list(dbA,'students'))
    await assertFails(read(dbA,'students/'+second.uid))
    await assertFails(read(dbB,'sessions/'+first.uid))
    await assertFails(list(dbA,'sessions'))
    assert.equal((await read(dbA,'students/'+first.uid)).data().id,'alice')
    assert.equal((await list(dbT,'students')).size,2)
    await assert.rejects(newStudent('alice'))
  })
  await t.test('shared and restricted scheduling, overlap rejection, live updates and hidden rosters',async()=>{
    await teacher.saveSlots([shared])
    await teacher.saveSlots([restricted])
    await until(()=>visible('a',restricted) && visible('b',shared) && visible('t',restricted),'time visibility '+errors)
    assert.equal(visible('b',restricted),undefined)
    assert.deepEqual(views.a.students,[])
    assert.deepEqual(visible('t',restricted).assigned,[first.uid])
    await assertFails(read(dbB,'slots/'+restricted.id))
    await assertFails(read(dbB,'grants/'+restricted.id+'_'+first.uid))
    await assertFails(list(dbA,'grants'))
    await assertFails(list(dbB,'slots'))
    for(const id of [shared.id,restricted.id]){
      const value=(await read(dbA,'slots/'+id)).data()
      assert.deepEqual(Object.keys(value).sort(),['count','edition','end','everyone','start'])
    }
    await assert.rejects(teacher.saveSlots(make('10:30','11:30')))
    await assertFails(updateDoc(doc(dbB,path),{everyone:false}))
    await assertFails(deleteDoc(doc(dbB,path)))
    await assertFails(updateDoc(doc(dbT,path),{extra:'x'.repeat(65536)}))
    await assertFails(updateDoc(doc(dbT,path),{count:2}))
    await assertFails(updateDoc(doc(dbT,path),{end:'invalid'}))
    await assertFails(updateDoc(doc(dbT,path),{start:Timestamp.fromMillis(1)}))
    await assertFails(updateDoc(doc(dbT,path),{end:Timestamp.fromMillis(shared.start-1000)}))
    const [toChange]=make('12:00','13:00')
    await teacher.saveSlots([toChange])
    await teacher.saveSlots(make('12:00','12:30',{everyone:false,assigned:[second.uid]}),toChange.id)
    await until(()=>visible('b',toChange)?.end===toChange.end-1800000 && !visible('a',toChange),'edited grant')
    await teacher.saveSlots([],toChange.id)
    await until(()=>!visible('b',toChange),'removed time')
    const repeat=make('13:00','14:00',{weeks:12,everyone:false,assigned:[first.uid,second.uid]})
    await teacher.saveSlots(repeat)
    assert.equal((await read(dbB,'slots/'+(repeat[0].start+11*WEEK))).data().count,0)
  })
  await t.test('standalone writes, fabricated owner and oversized or backdated comments rejected',async()=>{
    await assertFails(updateDoc(doc(dbA,path),{count:1}))
    const entry={uid:first.uid,comment:'',bookedAt:serverTimestamp(),start:Timestamp.fromMillis(shared.start)}
    await assertFails(setDoc(doc(dbA,book),entry))
    for(const change of [{uid:second.uid},{comment:'x'.repeat(401)},{comment:4},{extra:true},{bookedAt:Timestamp.fromMillis(0)},{start:Timestamp.now()}]){
      const batch=writeBatch(dbA)
      batch.update(doc(dbA,path),{count:1})
      batch.set(doc(dbA,book),{...entry,...change})
      batch.set(doc(dbA,alertPath(first.uid)),alert(first.uid))
      await assertFails(batch.commit())
    }
    await assert.rejects(b.reserve(restricted.id,false,'private'))
    await a.reserve(restricted.id,false,'only me')
    await assertFails(read(dbB,'bookings/'+restricted.id))
    await a.reserve(restricted.id,true)
  })
  await t.test('concurrent students, one winner, private comments, protected slot and owner cancellation',async()=>{
    const race=await Promise.allSettled([a.reserve(shared.id,false,'A secret'),b.reserve(shared.id,false,'B secret')])
    assert.equal(race.filter(x=>x.status==='fulfilled').length,1,JSON.stringify(race))
    const wonA=race[0].status==='fulfilled'
    const [winner,loser,other,own]=wonA?[a,b,dbB,dbA]:[b,a,dbA,dbB]
    const owner=wonA?first.uid:second.uid
    await until(()=>views.t.bookings.some(b=>b.slotId===shared.id) && visible('a',shared)?.count===1 && visible('b',shared)?.count===1,'synchronized booking')
    const winnerRecord=(await read(dbT,book)).data()
    assert.equal(winnerRecord.uid,owner)
    assert.equal(winnerRecord.comment,wonA?'A secret':'B secret')
    assert.equal((await read(own,book)).data().comment,winnerRecord.comment)
    assert.equal(winnerRecord.bookedAt instanceof Timestamp,true)
    assert.ok(!JSON.stringify(views[wonA?'b':'a']).includes(owner))
    assert.equal((await read(own,alertPath(owner))).data().kind,'booked')
    await assertFails(read(other,alertPath(owner)))
    await assertFails(list(other,'alerts'))
    await assertFails(setDoc(doc(own,alertPath(owner)),alert(owner,'cancelled')))
    await winner.markRead()
    await until(()=>views[wonA?'a':'b'].seenAt>0,'notification read time')
    await assertFails(read(other,'receipts/'+owner))
    await assertFails(setDoc(doc(other,'receipts/'+owner),{seenAt:serverTimestamp()}))
    await assertFails(read(other,book))
    await assertFails(list(other,'bookings'))
    await assertFails(updateDoc(doc(own,book),{uid:second.uid}))
    await assertFails(deleteDoc(doc(own,book)))
    const attack=writeBatch(other)
    attack.update(doc(other,path),{count:0});attack.delete(doc(other,book))
    const loserUid=wonA?second.uid:first.uid
    attack.set(doc(other,alertPath(loserUid)),alert(loserUid,'cancelled'))
    await assertFails(attack.commit())
    await assert.rejects(loser.reserve(shared.id,true))
    await assert.rejects(winner.reserve(shared.id,false))
    await assertFails(deleteDoc(doc(dbT,path)))
    await assertFails(updateDoc(doc(dbT,path),{end:Timestamp.fromMillis(shared.end+60000)}))
    await assert.rejects(teacher.saveSlots([],shared.id))
    await winner.reserve(shared.id,true)
    await until(()=>views.t.alerts.some(row=>row.uid===owner&&row.slotId===shared.id&&row.kind==='cancelled'),'live cancellation alert')
    assert.equal((await read(own,alertPath(owner))).data().kind,'cancelled')
    await assertFails(read(other,alertPath(owner)))
    await until(()=>visible('a',shared)?.count===0 && visible('b',shared)?.count===0,'reopened time')
    await loser.reserve(shared.id,false)
    assert.equal((await read(dbT,book)).data().comment,'')
    await loser.reserve(shared.id,true)
    assert.deepEqual((await read(dbA,'students/'+first.uid)).data().status,manual)
  })
  await t.test('documents enforce size, role, individual access, integrity, deletion and shared access',async()=>{
    const bytes=new Uint8Array(786432+123).fill(7)
    bytes.set([37,80,68,70,45])
    const file={title:'Practice',name:'example.pdf',bytes,size:bytes.length,everyone:false,assigned:[first.uid]}
    await teacher.upload(file)
    await until(()=>views.a?.documents?.length&&views.t?.documents?.length,'file visible to one learner')
    const id=views.a.documents[0].id,meta='materials/'+id,part=meta+'/parts/0'
    assert.equal(views.b.documents.length,0)
    assert.ok(!JSON.stringify(views.a.documents).includes(first.uid))
    assert.deepEqual(await a.download(id),bytes)
    await assertFails(read(pub,part))
    await assertFails(read(dbB,meta))
    await assertFails(read(dbB,part))
    await assertFails(read(dbB,'fileGrants/'+id+'_'+first.uid))
    await assertFails(list(dbA,'fileGrants'))
    await assertFails(list(dbB,'materials'))
    await assertFails(list(dbA,meta+'/parts'))
    await assertFails(deleteDoc(doc(dbA,meta)))
    await assertFails(deleteDoc(doc(dbA,part)))
    await assertFails(setDoc(doc(dbA,'fileGrants/'+id+'_'+second.uid),{uid:second.uid,fileId:id,createdAt:serverTimestamp()}))
    await assertFails(a.upload({...file,assigned:[],everyone:true}))
    await assertFails(teacher.upload({...file,size:5242881}))
    await assertFails(teacher.upload({...file,size:bytes.length-1}))
    await assertFails(teacher.upload({...file,name:'active.html'}))
    await teacher.removeDocument(id)
    await until(()=>!views.a.documents.length,'removed document hidden')
    await assertFails(read(dbA,part))
    assert.equal((await read(dbT,part)).exists(),false)
    await teacher.upload({...file,assigned:[],everyone:true})
    await until(()=>views.b.documents.length&&views.a.documents.length,'both students receive document')
    const publicId=views.b.documents[0].id
    await assertFails(read(pub,'materials/'+publicId))
    assert.deepEqual(await b.download(publicId),bytes)
    await teacher.removeDocument(publicId)
    await until(()=>!views.b.documents.length,'all-student document removed')
  })
  await t.test('new sign-in displaces old session, server rejects stale access, logout keeps a tombstone',async()=>{
    assert.deepEqual(errors,[])
    const oldAuth=getAuth(getApp('ClassCueFirst'))
    const oldTime=(await oldAuth.currentUser.getIdTokenResult()).claims.auth_time
    const old=env.authenticatedContext(first.uid,{auth_time:oldTime,email:'alice@students.classcue.invalid',firebase:{sign_in_provider:'password'}}).firestore()
    assert.equal((await read(old,path)).data().count,0)
    const latest=store('Latest')
    await latest.login('student','alice',password)
    await until(()=>expired.has('a'),'old UI signed out')
    await assertFails(read(old,path))
    await assertFails(read(old,'students/'+first.uid))
    await assertFails(read(old,'settings/contact'))
    await assertFails(read(old,alertPath(first.uid)))
    await assertFails(setDoc(doc(old,'sessions/'+first.uid),{role:'student',authTime:oldTime,key:crypto.randomUUID(),enabled:true}))
    await assertFails(updateDoc(doc(old,path),{count:1}))
    const stale=writeBatch(old)
    stale.update(doc(old,path),{count:1})
    stale.set(doc(old,book),{uid:first.uid,start:Timestamp.fromMillis(shared.start),bookedAt:serverTimestamp(),comment:''})
    stale.set(doc(old,alertPath(first.uid)),alert(first.uid))
    await assertFails(stale.commit())
    assert.equal((await latest.resume()).uid,first.uid)
    await latest.reserve(shared.id,false,'recent')
    await assertFails(read(old,book))
    await latest.reserve(shared.id,true)
    await latest.logout()
    await assertFails(read(old,path))
    assert.equal((await read(dbB,path)).data().count,0)
    assert.equal((await list(dbT,'bookings')).size,0)
  })
  await t.test('Saturday midnight Dhaka cuts off all old student reads while tutor retains the archive',async()=>{
    const floor=weekOf(Date.now())
    assert.equal(weekOf(floor-1),floor-WEEK)
    assert.equal(new Date(floor).getUTCDay(),5)
    assert.equal(new Date(floor).getUTCHours(),18)
    const uid=second.uid
    const start=Timestamp.fromMillis(floor-60000),id=String(floor-60000),edition=crypto.randomUUID()
    const past={
      ['slots/'+id]:{start,end:Timestamp.fromMillis(floor),edition,everyone:true,count:1},
      ['grants/'+id+'_'+uid]:{start,uid,slotId:id,edition},
      ['alerts/'+id+'_'+uid]:{start,uid,slotId:id,kind:'booked',changedAt:start},
      ['bookings/'+id]:{start,uid,bookedAt:start,comment:'previous week only'}
    }
    await env.withSecurityRulesDisabled(async ctx=>{
      const db=ctx.firestore(),batch=writeBatch(db)
      for(const [key,value] of Object.entries(past))batch.set(doc(db,key),value)
      batch.set(doc(db,'slots/'+floor),{start:Timestamp.fromMillis(floor),end:Timestamp.fromMillis(floor+60000),edition,everyone:true,count:0})
      await batch.commit()
    })
    for(const key of Object.keys(past)){
      await assertFails(read(dbB,key))
      assert.equal((await read(dbT,key)).exists(),true)
      const name=key.split('/')[0]
      const match=name==='slots'?where('everyone','==',true):where('uid','==',uid)
      await assertFails(getDocsFromServer(query(collection(dbB,name),match,where('start','>=',start),where('start','<',Timestamp.fromMillis(floor)))))
    }
    assert.equal((await read(dbB,'slots/'+floor)).exists(),true)
    let archive
    stops.push(teacher.watch(teacherUser,floor-WEEK,d=>archive=d,e=>errors.push(e.code),()=>{}))
    await until(()=>archive?.bookings.some(b=>b.comment==='previous week only'),'tutor archive')
    assert.ok(!views.b.alerts.some(a=>a.slotId===id))
    assert.deepEqual(errors,[])
  })
  await t.test('browser against Auth + Firestore: login, private class, file and session replacement',async t=>{
    stops.forEach(stop=>stop())
    await cloudBrowser(t,email,password,shared)
  })
})
