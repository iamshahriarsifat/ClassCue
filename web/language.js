const key='classcue.language'
export let language='en'
try { if(globalThis.localStorage?.getItem(key)==='bn') language='bn' } catch {}
export function setLanguage(value) {
  language=value==='bn'?'bn':'en'
  try { globalThis.localStorage?.setItem(key,language) } catch {}
}
export const t=(en,bn)=>language==='bn'?bn:en
export const digits=(n,lang=language)=>lang==='bn'?String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]):String(n)
export const count=(n,one,many,bengali)=>digits(n)+t(' '+(n===1?one:many),bengali)

// Domain errors stay stable across adapters and can be re-rendered in a different language.
const messages={
  'অনুরোধটির উত্তর দেওয়া হয়েছে বা এটি আর নেই।':'This request has already been answered or removed.',
  'এই সময়ের জন্য ইতিমধ্যে অনুরোধ পাঠানো হয়েছে।':'You have already requested this time.',
  'ক্লাসটি বদলেছে। সময়সূচি আবার দেখুন।':'This class changed. Check the schedule again.',
  'ক্লাস শেষ হলে উপস্থিতি দেওয়া যাবে।':'Mark attendance after the class ends.',
  'আগে শিক্ষার্থীকে আর্কাইভ করুন।':'Archive the student before deleting.',
  'শিক্ষার্থীর অ্যাকাউন্টটি এখন সক্রিয় নেই।':'This student account is inactive.',
  'অন্য একটি সময় প্রস্তাব করুন।':'Suggest a different time.',
  'স্লটটি বদলেছে। সময়সূচি আবার দেখুন।':'This time changed. Check the schedule again.',
  'অ্যাকাউন্ট মুছতে সমস্যা হয়েছে। আর্কাইভ থেকে আবার চেষ্টা করুন।':'Deletion was interrupted. Retry from Archived.',
  'উপস্থিতির তথ্য পাওয়া যাচ্ছে না।':'The attendance count is unavailable.',
  'একটি চলমান ক্লাস পরিবর্তন করা যায় না।':'A class in progress cannot be changed.',
  'শূন্য বা ধনাত্মক পূর্ণসংখ্যা লিখুন অথবা খালি রাখুন।':'Enter a non-negative whole number or leave the field blank.',
  'ফাইলটি খালি অথবা ৫ মিবির বেশি।':'Choose a non-empty file up to 5 MiB.',
  'সঠিক পিডিএফ, ডকএক্স, পিএনজি বা জেপিজি ফাইল বেছে নিন।':'Choose a valid PDF, DOCX, PNG or JPEG file.',
  'ফাইলটি আর পাওয়া যাচ্ছে না।':'This document is no longer available.',
  'শিক্ষার্থীর নাম লিখুন (সর্বোচ্চ ৬০ অক্ষর)।':"Enter a student name of up to 60 characters.",
  'আইডিতে ৩–২৪টি ইংরেজি অক্ষর, সংখ্যা, হাইফেন বা আন্ডারস্কোর ব্যবহার করুন। প্রথমে অক্ষর বা সংখ্যা দিন।':"Use 3–24 English letters, numbers, hyphens or underscores. Start with a letter or number and choose an ID other than tutor.",
  'পাসওয়ার্ড ৮–১২৮ অক্ষরের হতে হবে।':"Use a password of 8–128 characters.",
  'আগামী কোনো দিন ও সময় বেছে নিন।':"Choose a date and start time in the future.",
  'শেষের সময় শুরুর পরে হতে হবে। ক্লাস সর্বোচ্চ ৬ ঘণ্টা হতে পারে।':"End time must be later on the same day. A class can last up to six hours.",
  '১ থেকে ২০ জন শিক্ষার্থী বেছে নিন।':"Select 1 to 20 students.",
  '১ থেকে ১২ সপ্তাহ বেছে নিন।':"Select 1 to 12 weeks.",
  'এই সময়ে অন্য একটি ক্লাস আছে। অন্য সময় বেছে নিন।':"This time overlaps another class. Choose a different time.",
  'এই স্লটটি আপনার জন্য উপলব্ধ নয়।':"This slot is unavailable to you.",
  'ক্লাস শুরু হয়ে গেছে।':"This class has started.",
  'এই ক্লাসটি আর নির্ধারিত নেই।':"This class is no longer scheduled.",
  'আপনার এই ক্লাসটি ইতিমধ্যে নিশ্চিত হয়েছে।':"This class is already on your schedule.",
  'সময়টি আর খালি নেই। অন্য সময় বেছে নিন।':"This slot is taken. Choose another time.",
  'মন্তব্য ৪০০ অক্ষরের মধ্যে রাখুন।':"Keep your comment under 401 characters.",
  'এই ডেমোর জন্য আধুনিক ব্রাউজার ও লোকালহোস্ট প্রয়োজন।':"Use a modern browser on localhost for this demo.",
  'অন্য ডিভাইসে লগইন হয়েছে। আবার লগইন করুন।':"Another device signed in. Sign in again.",
  'আইডি বা পাসওয়ার্ড সঠিক নয়।':"Incorrect ID or password.",
  'শুধু শিক্ষক এই কাজটি করতে পারেন।':"Only the tutor can do this.",
  'এই আইডি ব্যবহৃত হয়েছে। অন্য আইডি বেছে নিন।':"That ID is taken. Try a different one.",
  'নিশ্চিত হওয়া বা শুরু হয়ে যাওয়া ক্লাস পরিবর্তন করা যায় না।':"Confirmed classes and classes in progress cannot be changed.",
  'সময় ও শিক্ষার্থী আবার যাচাই করুন।':"Check the time and selected students.",
  'শিক্ষার্থী হিসেবে লগইন করুন।':"Sign in as a student.",
  'ভুল পরীক্ষা প্রকল্প।':"Invalid test project.",
  'অ্যাকাউন্টটি নিবন্ধিত নয়।':"This account has not been registered.",
  'সেশন শেষ হয়েছে। আবার লগইন করুন।':"Your session ended. Sign in again.",
  'একই সময়ে আরেকটি লগইন হয়েছে। আবার চেষ্টা করুন।':"Another sign-in occurred at the same time. Please try again.",
  'এই অ্যাকাউন্টের অনুমতি নেই।':"This account does not have access.",
  'অ্যাকাউন্ট অসম্পূর্ণ। Firebase Authentication-এ আইডিটি যাচাই করুন।':"Account setup is incomplete. Check the ID in Firebase Authentication.",
  'স্লটটি আর নেই।':"This slot has been removed.",
  'আজকের বিনামূল্যের ব্যবহারের সীমা শেষ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন বা শিক্ষককে জানান।':"The free usage limit has been reached. Try later or contact your tutor.",
  'লগইনের সীমা শেষ হয়েছে। পরে আবার চেষ্টা করুন।':"The sign-in quota has been reached. Try later.",
  'আরও শক্তিশালী পাসওয়ার্ড দিন।':"Choose a stronger password.",
  'কিছুক্ষণ পর আবার চেষ্টা করুন।':"Please try again later.",
  'ইন্টারনেট সংযোগ পরীক্ষা করুন।':"Check your internet connection.",
  'অনুমতি নেই অথবা স্লটটি বদলেছে। তথ্য যাচাই করে আবার চেষ্টা করুন।':"Access was denied or the slot changed. Check the details and try again.",
  'ডেটাবেসের ইনডেক্স প্রস্তুত আছে কি না যাচাই করুন।':"Check that the database indexes are ready.",
  'সার্ভারের সঙ্গে সংযোগ নেই। আবার চেষ্টা করুন।':"Unable to reach the server. Please try again.",
  'লগইন তথ্য যাচাই করুন। আইডি বা পাসওয়ার্ড সঠিক নয়।':"Check your sign-in details and try again.",
  'কাজটি সম্পন্ন হয়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।':"Couldn’t complete this action. Check your connection and try again.",
  'সেশন শেষ হয়েছে। অন্য ডিভাইসে লগইন বা লগআউট হয়েছে।':"Your session ended after another sign-in or sign-out.",
  'একটি স্লট বেছে নিন।':"Select a single slot.",
  'সব প্রয়োজনীয় ঘর পূরণ করুন।':'Fill in all required fields.',
  'শেষের সময় শুরুর পরে হতে হবে।':'End time must be later on the same day.',
  'শিক্ষকের সঙ্গে যোগাযোগ করুন বা বার্তা কপি করুন।':'Contact your tutor or copy the request.',
  'বর্তমান পাসওয়ার্ড সঠিক নয়।':'The current password is incorrect.'
}
export const translate=message=>t(messages[message]||message,message)
