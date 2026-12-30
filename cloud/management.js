import {collection,query,where,limit,orderBy,getDocsFromServer,getCountFromServer,runTransaction,
  serverTimestamp,writeBatch,setDoc} from 'firebase/firestore'
import {DAY,dayOf,weekOf,check,checkAvailability,checkClass,validMarks,canAccept,
  requestData,requestId,verifyProposal,FormError} from '../web/core.js'
import {CHUNK} from '../web/files.js'

// Tutor changes serialize against the same revision as ordinary slot creation.
// Booking changes still read the original documents inside the transaction.
export function management({db,ref,part,stamp,serialize,slotFrom,auth}){
  const calendar=ref('settings','calendar')
  const by=(path,key,value)=>query(collection(db,path),where(key,'==',value))
  const own=(path,uid)=>by(path,'uid',uid)
  const notify=(tx,uid,kind,fields={})=>tx.set(ref('changes',crypto.randomUUID()),{
    uid,kind,changedAt:serverTimestamp(),...fields
  })
  const bump=(tx,rev)=>tx.set(calendar,{revision:(rev.data()?.revision||0)+1})
  async function daySlots(start,skip){
    const day=dayOf(start)
    const rows=await getDocsFromServer(query(collection(db,'slots'),
      where('start','>=',stamp(day)),where('start','<',stamp(day+DAY))))
    return rows.docs.filter(r=>r.id!==skip).map(slotFrom)
  }
  async function grants(id) {
    return (await getDocsFromServer(by('grants','slotId',id))).docs
  }
  const authorizeReset=uid=>setDoc(ref('resetRequests',uid),{requestedAt:serverTimestamp(),tutor:auth.currentUser.uid})
  async function archiveStudent(uid,archived){
    const profile=ref('students',uid),session=ref('sessions',uid)
    return runTransaction(db,async tx=>{
      const student=await tx.get(profile)
      check(student.exists()&&!student.data().deleting,'অ্যাকাউন্টটি নিবন্ধিত নয়।')
      if(archived){
        const current=await tx.get(session)
        tx.delete(ref('resetRequests',uid))
        if(current.data()?.enabled)tx.update(session,{enabled:false})
      } else notify(tx,uid,'restored')
      tx.update(profile,{archived})
    })
  }
  // A retryable purge. Access is locked before removing any dependent rows.
  // A shared file or time is retained for everyone else.
  async function deleteStudent(uid){
    const profile=ref('students',uid)
    await runTransaction(db,async tx=>{
      const row=await tx.get(profile)
      check(row.data()?.archived,'আগে শিক্ষার্থীকে আর্কাইভ করুন।')
      tx.update(profile,{deleting:true})
    })
    async function drain(path,visit){
      for(;;){
        const rows=await getDocsFromServer(query(own(path,uid),limit(120)))
        if(!rows.size)break
        if(visit){for(const row of rows.docs)await visit(row)}
        else {
          const batch=writeBatch(db)
          rows.docs.forEach(row=>batch.delete(row.ref))
          await batch.commit()
        }
        if(rows.size<120)break
      }
    }
    try{
      await drain('bookings',row=>runTransaction(db,async tx=>{
        const rev=await tx.get(calendar),book=await tx.get(row.ref)
        if(book.data()?.uid!==uid)return
        const slot=await tx.get(ref('slots',row.id))
        tx.delete(row.ref)
        if(slot.exists())tx.update(slot.ref,{count:0})
        bump(tx,rev)
      }))
      await drain('grants',row=>runTransaction(db,async tx=>{
        const rev=await tx.get(calendar),grant=await tx.get(row.ref)
        if(!grant.exists())return
        const {slotId,edition}=grant.data()
        const slot=await tx.get(ref('slots',slotId))
        if(slot.exists()&&!slot.data().everyone&&!slot.data().count&&slot.data().edition===edition){
          const all=await grants(slotId)
          if(!all.some(d=>d.id!==row.id&&d.data().edition===edition))tx.delete(slot.ref)
        }
        tx.delete(row.ref)
        bump(tx,rev)
      }))
      await drain('fileGrants',row=>runTransaction(db,async tx=>{
        const grant=await tx.get(row.ref)
        if(!grant.exists())return
        const id=grant.data().fileId,material=await tx.get(ref('materials',id))
        if(material.exists()&&!material.data().everyone){
          const access=await getDocsFromServer(by('fileGrants','fileId',id))
          if(!access.docs.some(g=>g.id!==row.id)){
            for(let i=0;i*CHUNK<material.data().size;i++)tx.delete(part(id,i))
            tx.delete(material.ref)
          }
        }
        tx.delete(row.ref)
      }))
      for(const name of ['alerts','attendance','requests','changes'])await drain(name)
      const batch=writeBatch(db)
      batch.delete(ref('receipts',uid))
      batch.delete(ref('sessions',uid))
      batch.delete(profile)
      await batch.commit()
    }catch{throw new FormError('অ্যাকাউন্ট মুছতে সমস্যা হয়েছে। আর্কাইভ থেকে আবার চেষ্টা করুন।')}
  }
  async function manageClass(id,action,expected,target){
    // A commit can reach Firestore even if its acknowledgement is lost. Match
    // only this invocation's receipt. A later edit must pass checkClass again.
    const operationId=crypto.randomUUID()
    let receipt
    return runTransaction(db,async tx=>{
      if(receipt&&(await tx.get(receipt)).data()?.operationId===operationId)return
      const rev=await tx.get(calendar)
      const doc=await tx.get(ref('slots',id)),entry=await tx.get(ref('bookings',id))
      const slot=doc.exists()&&slotFrom(doc),book=entry.exists()&&slotFrom(entry)
      checkClass(slot,book,expected)
      const {uid,bookedAt,comment}=entry.data()
      const student=await tx.get(ref('students',uid))
      check(student.exists()&&!student.data().deleting,'শিক্ষার্থীর অ্যাকাউন্টটি এখন সক্রিয় নেই।')
      const oldGrants=slot.everyone?[]:await grants(id)
      const oldAlert=ref('alerts',id+'_'+uid)
      if(action==='edit'){
        checkAvailability([target],await daySlots(target.start,id))
        const moved=target.id!==id
        if(moved){
          const next=await tx.get(ref('slots',target.id))
          check(!next.exists(),'এই সময়ে অন্য একটি ক্লাস আছে। অন্য সময় বেছে নিন।')
          tx.delete(doc.ref)
          tx.delete(entry.ref)
          tx.delete(oldAlert)
        }
        const value={...serialize({...target,everyone:slot.everyone}),count:1}
        tx.set(ref('slots',target.id),value)
        if(moved)tx.set(ref('bookings',target.id),{uid,bookedAt,comment,start:value.start})
        for(const g of oldGrants){
          if(moved)tx.delete(g.ref)
          if(g.data().edition===slot.edition)tx.set(ref('grants',target.id+'_'+g.data().uid),{
            uid:g.data().uid,slotId:target.id,start:value.start,edition:value.edition
          })
        }
        receipt=ref('alerts',target.id+'_'+uid)
        tx.set(receipt,{operationId,slotId:target.id,uid,kind:'moved',previous:stamp(slot.start),
          start:value.start,end:value.end,changedAt:serverTimestamp()})
      }else{
        check(['delete','cancel'].includes(action),'ক্লাসটি বদলেছে। সময়সূচি আবার দেখুন।')
        if(action==='delete'){
          oldGrants.forEach(g=>tx.delete(g.ref))
          tx.delete(doc.ref)
        }else tx.update(doc.ref,{count:0})
        tx.delete(entry.ref)
        receipt=oldAlert
        tx.set(receipt,{operationId,slotId:id,uid,kind:'cancelled',start:stamp(slot.start),end:stamp(slot.end),
          bookedAt,changedAt:serverTimestamp()})
      }
      bump(tx,rev)
    })
  }
  async function propose(slot,note){
    const uid=auth.currentUser.uid,row=requestData(uid,slot,note)
    const dest=ref('requests',requestId(uid,slot.start))
    try{
      await setDoc(dest,{...row,start:stamp(row.start),end:stamp(row.end),createdAt:serverTimestamp(),changedAt:serverTimestamp()})
    }catch(e){
      if(e.code==='permission-denied')throw new FormError('এই সময়ের জন্য ইতিমধ্যে অনুরোধ পাঠানো হয়েছে।')
      throw e
    }
  }
  async function respond(id,action,target){
    const location=ref('requests',id)
    return runTransaction(db,async tx=>{
      const record=await tx.get(location)
      const row=record.exists()&&slotFrom(record)
      verifyProposal(row,action==='resubmit'?'suggested':'pending')
      const {uid,start,end,note}=row
      const patch={state:action,changedAt:serverTimestamp()}
      if(action==='resubmit'){
        check(uid===auth.currentUser.uid&&start>Date.now(),'অনুরোধটির উত্তর দেওয়া হয়েছে বা এটি আর নেই।')
        tx.update(location,{...patch,state:'pending'})
        return
      }
      const student=await tx.get(ref('students',uid))
      check(student.exists()&&!student.data().archived,'শিক্ষার্থীর অ্যাকাউন্টটি এখন সক্রিয় নেই।')
      if(action==='declined'){tx.update(location,patch);return}
      check(['suggested','accepted'].includes(action),'অনুরোধটির উত্তর দেওয়া হয়েছে বা এটি আর নেই।')
      const offered=action==='suggested'?target:{start,end}
      requestData(uid,offered,note)
      const rev=await tx.get(calendar)
      const rows=await daySlots(offered.start)
      const dest=ref('slots',String(offered.start))
      const current=await tx.get(dest)
      if(current.exists()&&!current.data().everyone){
        const access=await tx.get(ref('grants',current.id+'_'+uid))
        const item=rows.find(r=>r.id===current.id)
        if(item)item.assigned=access.data()?.edition===current.data().edition?[uid]:[]
      }
      const match=canAccept({...offered,uid},rows)
      if(!match)checkAvailability([offered],rows)
      if(action==='suggested'){
        check(start!==target.start||end!==target.end,'অন্য একটি সময় প্রস্তাব করুন।')
        tx.update(location,{...patch,start:stamp(target.start),end:stamp(target.end)})
        return
      }
      const key=dest.id+'_'+uid
      if(current.exists()){
        check(match&&!current.data().count,'সময়টি আর খালি নেই। অন্য সময় বেছে নিন।')
        tx.update(dest,{count:1})
      }else{
        const value={...serialize({start,end,everyone:false}),count:1}
        tx.set(dest,value)
        tx.set(ref('grants',key),{uid,slotId:dest.id,start:value.start,edition:value.edition})
      }
      tx.set(ref('bookings',dest.id),{uid,start:stamp(start),comment:note,bookedAt:serverTimestamp()})
      tx.set(ref('alerts',key),{uid,slotId:dest.id,start:stamp(start),kind:'booked',changedAt:serverTimestamp()})
      tx.update(location,patch)
      bump(tx,rev)
    })
  }
  async function markAttendance(slotId,mark){
    return runTransaction(db,async tx=>{
      const doc=await tx.get(ref('slots',slotId)),booking=await tx.get(ref('bookings',slotId))
      check(doc.exists()&&booking.exists()&&doc.data().end.toMillis()<=Date.now()&&validMarks.includes(mark),'ক্লাস শেষ হলে উপস্থিতি দেওয়া যাবে।')
      const {start,end}=doc.data(),uid=booking.data().uid
      const student=await tx.get(ref('students',uid))
      check(student.exists()&&!student.data().deleting,'শিক্ষার্থীর অ্যাকাউন্টটি এখন সক্রিয় নেই।')
      tx.set(ref('attendance',slotId),{uid,start,end,slotId,mark,changedAt:serverTimestamp()})
      notify(tx,uid,'attendance',{start,end,mark})
    })
  }
  async function attendedCount(uid){
    return (await getCountFromServer(query(own('attendance',uid),where('mark','==','attended')))).data().count
  }
  async function latestArchive(){
    const past=await getDocsFromServer(query(collection(db,'bookings'),where('start','<',stamp(weekOf(Date.now()))),orderBy('start','desc'),limit(1)))
    return past.docs[0]?.data().start.toMillis()||0
  }
  return {notify,authorizeReset,archiveStudent,deleteStudent,manageClass,propose,respond,markAttendance,attendedCount,latestArchive}
}
