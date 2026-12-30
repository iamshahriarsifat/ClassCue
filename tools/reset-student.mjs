// Only on the trusted administrator computer. Not included in Hosting.
import {applicationDefault,initializeApp,deleteApp} from 'firebase-admin/app'
import {getAuth} from 'firebase-admin/auth'
import {getFirestore,FieldValue} from 'firebase-admin/firestore'
import {confirm,input,password as promptPassword} from '@inquirer/prompts'
import {randomUUID} from 'node:crypto'

const ensure=ok=>{if(!ok)throw new Error('Reset not authorized / রিসেটের অনুমতি নেই')}
export async function resetStudent(app,id,password){
  ensure(/^[a-z0-9][a-z0-9_-]{2,23}$/.test(id)&&id!=='tutor')
  ensure(password.length>=8&&password.length<=128&&password.trim())
  const auth=getAuth(app),db=getFirestore(app)
  const {uid,disabled}=await auth.getUserByEmail(id+'@students.classcue.invalid')
  ensure(!disabled)
  const profile=db.doc('students/'+uid),ticket=db.doc('resetRequests/'+uid),session=db.doc('sessions/'+uid)
  const tutor=db.doc('settings/tutor')
  const disable=()=>({authTime:Math.floor(Date.now()/1000),key:randomUUID(),enabled:false,role:'student'})
  const resetId=randomUUID()
  // Consume a recent, tutor-approved ticket before any Auth update. Lock access
  // until both password replacement and token revocation have succeeded.
  await db.runTransaction(async tx=>{
    const [student,approval,owner]=await tx.getAll(profile,ticket,tutor)
    const age=approval.readTime.toMillis()-approval.get('requestedAt')?.toMillis()
    ensure(student.get('id')===id&&!student.get('archived')&&!student.get('deleting'))
    ensure(approval.exists&&owner.exists&&approval.get('tutor')===owner.get('uid')&&owner.get('uid')!==uid&&age>=0&&age<600000)
    ensure(!student.get('resetting')||student.readTime.toMillis()-student.updateTime.toMillis()>600000)
    tx.update(profile,{resetting:true,resetId})
    tx.delete(ticket)
    tx.set(session,disable())
  })
  await auth.updateUser(uid,{password})
  await auth.revokeRefreshTokens(uid)
  await db.runTransaction(async tx=>{
    const student=await tx.get(profile)
    ensure(student.get('resetId')===resetId)
    const marker=disable()
    marker.authTime=Math.max(marker.authTime,student.readTime.seconds)
    tx.set(session,marker)
    tx.update(profile,{resetting:FieldValue.delete(),resetId:FieldValue.delete()})
    tx.set(db.collection('changes').doc(),{kind:'password',uid,changedAt:FieldValue.serverTimestamp()})
  })
}
async function run(){
  ensure(process.stdin.isTTY&&process.stdout.isTTY)
  ensure(!process.env.GOOGLE_APPLICATION_CREDENTIALS&&!process.env.FIREBASE_AUTH_EMULATOR_HOST&&!process.env.FIRESTORE_EMULATOR_HOST)
  const projectId=(await input({message:'Firebase project ID / প্রজেক্ট আইডি'})).trim()
  ensure(/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId))
  const id=(await input({message:'Student ID / শিক্ষার্থী আইডি'})).trim().toLowerCase()
  const pass=await promptPassword({message:'New password (8–128) / নতুন পাসওয়ার্ড',mask:true})
  ensure(pass===await promptPassword({message:'Repeat / আবার লিখুন',mask:true}))
  ensure(await confirm({message:'Change password and sign this student out? / পাসওয়ার্ড বদলে শিক্ষার্থীকে লগআউট করবেন?',default:false}))
  const app=initializeApp({projectId,credential:applicationDefault()})
  try{
    await resetStudent(app,id,pass)
    console.log('Password changed / পাসওয়ার্ড বদলেছে')
    if(await confirm({message:'Privately show NEW password for 10 seconds? / নতুন পাসওয়ার্ড ১০ সেকেন্ড দেখবেন?',default:false})){
      // Use the alternate screen, never stdout redirected to a file.
      ensure(!/[\x00-\x1f\x7f-\x9f]/.test(pass))
      try{
        process.stdout.write('\x1b[?1049h\x1b[2J\x1b[H'+pass)
        await new Promise(resolve=>setTimeout(resolve,10000))
      }finally{process.stdout.write('\x1b[2J\x1b[?1049l')}
    }
  }finally{await deleteApp(app)}
}
if(import.meta.main)run().catch(()=>{
  // SDK errors may contain request data. Never dump them.
  console.error('Reset incomplete. Check administrator access and the ID. Reauthorize and retry after 10 minutes. / অনুমতি ও আইডি যাচাই করুন। ১০ মিনিট পরে আবার অনুমতি দিয়ে চেষ্টা করুন।')
  process.exitCode=1
})
