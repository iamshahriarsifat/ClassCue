import { start } from '../web/app.js'
import { firebaseStore } from './firebase.js'

async function boot() {
  // Firebase Hosting provides this file for its own project. No demo fallback.
  const response=await fetch('/__/firebase/init.json',{cache:'no-store'})
  if(!response.ok) throw Error('Firebase configuration unavailable')
  const config=await response.json()
  if(!config.apiKey || !config.projectId || !config.appId) throw Error('Invalid web configuration')
  await start(firebaseStore(config))
}
boot().catch(()=>{
  document.querySelector('#app').innerHTML='<main class="wrap workspace"><section class="panel"><h1>ClassCue</h1><p>Firebase সংযোগ পাওয়া যায়নি। হোস্টিং সেটআপ ও ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।</p></section></main>'
})
