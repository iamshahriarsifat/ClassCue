import {initializeTestEnvironment} from '@firebase/rules-unit-testing'
import {readFile} from 'node:fs/promises'
import {doc,setDoc} from 'firebase/firestore'
export const config={projectId:'demo-classcue',apiKey:'demo-emulator-only',appId:'demo-classcue-local'}
export const authHost='http://127.0.0.1:9099'
export async function setup() {
  const env=await initializeTestEnvironment({
    projectId:config.projectId,
    firestore:{host:'127.0.0.1',port:8080,rules:await readFile('firestore.rules','utf8')}
  })
  // This fixture only targets the isolated, local demo-classcue emulator namespace.
  await env.clearFirestore()
  const reset=await fetch(authHost+'/emulator/v1/projects/demo-classcue/accounts',{method:'DELETE'})
  if(!reset.ok) throw Error('Start the Auth emulator before testing.')
  const password=crypto.randomUUID(),email='teacher@example.test'
  const response=await fetch(authHost+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-emulator-only',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})
  })
  const uid=(await response.json()).localId
  if(!uid) throw Error('Tutor fixture failed')
  await env.withSecurityRulesDisabled(async ctx=>{
    await setDoc(doc(ctx.firestore(),'settings/tutor'),{uid,name:'সাদিয়া রহমান'})
  })
  return {env,uid,email,password}
}
