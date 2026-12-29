import {check} from './core.js'
export const CHUNK=768*1024, MAX_FILE=5*1024*1024
const signatures={
  pdf:[37,80,68,70,45],docx:[80,75,3,4],jpg:[255,216,255],jpeg:[255,216,255],
  png:[137,80,78,71,13,10,26,10]
}
export function validateFile(name,bytes) {
  const format=name.split('.').pop().toLowerCase()
  check(bytes.length>0&&bytes.length<=MAX_FILE,'ফাইলটি খালি অথবা ৫ মিবির বেশি।')
  check(name.length<=128&&!/[\\/\u0000-\u001f\u202a-\u202e\u2066-\u2069]/u.test(name)&&
    /\.(pdf|docx|png|jpe?g)$/i.test(name)&&signatures[format]?.every((b,i)=>bytes[i]===b),
    'সঠিক পিডিএফ, ডকএক্স, পিএনজি বা জেপিজি ফাইল বেছে নিন।')
}
export async function prepareFile(file,title,everyone,assigned) {
  check(file?.size>0&&file.size<=MAX_FILE,'ফাইলটি খালি অথবা ৫ মিবির বেশি।')
  if(everyone)assigned=[]
  else check(assigned.length>0&&assigned.length<=20,'১ থেকে ২০ জন শিক্ষার্থী বেছে নিন।')
  const name=file.name
  const bytes=new Uint8Array(await file.arrayBuffer())
  validateFile(name,bytes)
  return {name,title:title.trim().slice(0,100),size:bytes.length,everyone,assigned,bytes}
}
export function saveDownload(meta,bytes) {
  check(bytes.length===meta.size,'ফাইলটি আর পাওয়া যাচ্ছে না।')
  validateFile(meta.name,bytes)
  const link=document.createElement('a')
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}))
  link.href=url
  link.download=meta.name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),5000)
}
