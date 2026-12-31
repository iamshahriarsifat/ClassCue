<p align="center">
  <a href="https://classcue.web.app/"><img src="web/mark.svg" width="72" alt="ClassCue"></a>
</p>
<h1 align="center">ClassCue</h1>
<p align="center">
  <strong>A bilingual portal for one-to-one tutoring</strong><br>
  A tutor shares available times. Each student chooses a class and gets a private reminder.
</p>
<p align="center">
  <a href="https://classcue.web.app/"><strong>Open ClassCue</strong></a> ·
  <a href="#on-a-phone">Mobile previews</a> ·
  <a href="#try-it-locally">Try the demo</a> ·
  <a href="SETUP.bn.md">বাংলায় সেটআপ</a> ·
  <a href="LICENSE">MIT license</a>
</p>

## Why I built ClassCue

I tutor students one at a time, and I’m a student too. Just because I could teach at 5 on Tuesday didn’t mean I’d be free at 5 the following Tuesday. Every week I had to fit tutoring around my own studies, check when each student was free and keep track of the times I’d already promised someone.

I built ClassCue to solve that problem for myself. Now I put up the times I can teach that week. Each student picks a time that works for them, and it immediately shows up on my schedule. If none of the times work, they can suggest another one.

### যেভাবে শুরু

আমি টিউশন পড়াই, পাশাপাশি আমার নিজেরও পড়াশোনা আছে। এই মঙ্গলবার বিকেল পাঁচটায় পড়াতে পারছি বলে পরের মঙ্গলবারও যে ওই সময়ে পারব, এমন তো না। নিজের পড়ার ফাঁকে কখন সময় পাব, সেই সময়ে কোন শিক্ষার্থী পড়তে পারবে, আবার কাকে কোন সময়টা দিয়ে রেখেছি, সব মিলিয়ে রাখতেই ঝামেলা হতো।

নিজের এই সমস্যাটা মেটাতেই ClassCue বানিয়েছি। এখন সপ্তাহের শুরুতে কখন পড়াতে পারব, সময়গুলো দিয়ে রাখি। শিক্ষার্থীরা যার যার সুবিধামতো সময় বেছে নেয়। আমি আমার সময়সূচি খুললেই দেখি কাকে কখন পড়াব। কারও সময় না মিললে সে নিজেই অন্য একটা সময় প্রস্তাব করতে পারে।

[![Student portal with a weekly schedule, the next class and available times](docs/images/student.png)](docs/images/student.png)

*All screenshots come from the local demo with fictional accounts. The [live portal](https://classcue.web.app/) requires an account from the tutor.*

## A week in ClassCue

| | Student | Tutor |
| --- | --- | --- |
| **Schedule** | Choose an available time and leave an optional note. | Share times with everyone or selected students. Repeat weekly for up to 12 weeks. |
| **Requests** | Suggest another date and time. Follow the reply in the bell. | Accept, suggest a different time or decline. |
| **Classes** | Check the countdown, confirmation and attendance history. | Move or cancel a confirmed class. Mark past classes as attended, missed or cancelled. |
| **Documents** | Search shared files by title or filename. | Share PDF, DOCX, PNG or JPEG files up to 5 MiB with selected students or the whole class. |
| **Progress** | See personal totals, completed lectures and remaining lectures. | Set each count independently. Use the attendance count as a suggestion or enter your own. |

**One time, one student.** When two students choose the same time, a Firestore transaction confirms only one. Other students see the time as unavailable. Only the tutor can move or cancel a confirmed class.

<details>
<summary><strong>শিক্ষক পোর্টাল দেখুন · বাংলা ও ডার্ক মোড</strong></summary>

[![শিক্ষক পোর্টালে আজকের ক্লাস, খালি সময় আর সপ্তাহের সারাংশ](docs/images/tutor-bn.png)](docs/images/tutor-bn.png)

- **সময়সূচি** থেকে সবার জন্য অথবা নির্দিষ্ট শিক্ষার্থীদের জন্য সময় দিন। ভুল করে খালি স্লট মুছলে **Undo** চাপুন।
- **শিক্ষার্থী** থেকে আইডি তৈরি করুন ও অগ্রগতি লিখুন। আর্কাইভ করলে লগইন বন্ধ হয়, পুরোনো তথ্য থাকে। **Archived → Restore** থেকে আবার চালু করতে পারবেন। আগের নিশ্চিত ক্লাস প্রয়োজনে আলাদাভাবে বাতিল করুন।
- **আর্কাইভ** থেকে উপস্থিতি দিন। শনিবার রাত ১২টায় (GMT+6) আগের সপ্তাহের ক্লাস ও মন্তব্য শিক্ষার্থীর তালিকা থেকে সরে যায়। নিজের উপস্থিতির ইতিহাস দেখা যায়।

</details>

## On a phone

| Class reminder | Tutor response | লেকচারের অগ্রগতি |
| :---: | :---: | :---: |
| [![Student reminder ten minutes before class](docs/images/reminder.png)](docs/images/reminder.png) | [![Tutor reviewing a time request in dark mode](docs/images/requests.png)](docs/images/requests.png) | [![শিক্ষার্থীর মোট ১২টি লেকচারের ৭টি সম্পন্ন, বাকি ৫টি](docs/images/progress.png)](docs/images/progress.png) |

- **Reminders.** Keep ClassCue open for a reminder **10 minutes before class**. Turn on **Sound** in the bell for a short chime. To use your phone's calendar, import the `.ics` file and check its alert settings. Update that copy yourself if the class changes.
- **Contact.** WhatsApp opens a chat or a prepared request. The student reviews the message and taps **Send**.
- **Android.** Open the live portal in Chrome and select **Download for Android**. Follow the install prompt or use **Add to Home screen**. ClassCue needs an internet connection.

**বাংলায় ব্যবহার** · বাংলা বা EN দিয়ে ভাষা বদলান। চাঁদ বা সূর্য চেপে থিম বেছে নিন। সময় দেখানো হয় GMT+6 অনুযায়ী। ক্লাসের ১০ মিনিট আগে রিমাইন্ডার পেতে অ্যাপ খোলা রাখুন। শব্দের জন্য ঘণ্টা থেকে **শব্দ** চালু করুন।

## Try it locally

Use Node.js 24 and a modern browser. The local demo runs without a Firebase account.

```sh
git clone https://github.com/iamshahriarsifat/ClassCue.git
cd ClassCue
npm start
```

Open [the demo](http://127.0.0.1:5173/) in two tabs of the same browser. Choose **Tutor** in one and **Student** in the other. The demo fills in fictional credentials. Publish a time in the first tab, choose it in the second and watch the tutor's bell. Try a third tab with the sample student ID `mim` to check what another student sees.

The demo keeps data in this browser profile. Anyone using the profile can inspect demo data. Use fictional names, notes and files only.

## How it works

| Area | Implementation |
| --- | --- |
| [Interface](web/) | HTML, CSS and JavaScript modules. Local fonts, bilingual labels, light and dark themes, Android web app manifest. |
| [Live data](cloud/) | Firebase Authentication and Cloud Firestore. Listeners update schedules, documents and notifications. Transactions protect class changes. |
| [Access rules](firestore.rules) | A new sign-in replaces the earlier session. Access to comments, documents and attendance depends on the signed-in account. |
| [Build](build.mjs) | esbuild bundles the cloud entry point for classic Firebase Hosting. The production build excludes the local demo. |
| [Tests](test/) | Playwright exercises mobile and desktop layouts. The Firebase emulators test concurrent bookings, permissions, session changes and account management. |

### Test and deploy

For a quick check, run `npm run test:unit` with Node.js 24. These [tests](test/unit/) run offline with sample data. They cover weekly schedules, private slots, lecture counts, document sharing and calendar reminders.

**দ্রুত পরীক্ষা** · প্রজেক্ট ফোল্ডারে `npm run test:unit` চালান। এই পরীক্ষার জন্য Firebase অ্যাকাউন্ট বা কোনো শিক্ষার্থীর তথ্য লাগবে না।

For the full suite, install Chrome and JDK 21 or newer, then run these commands from the project directory. The suite includes the quick checks, a production build, browser tests and Firebase emulator tests.

```sh
npm ci
npm run check
npm test
```

For a separate deployment, follow the [Firebase setup guide in Bangla](SETUP.bn.md). Create your own Firebase project, set up the tutor, publish the Firestore rules and indexes, and wait until the indexes are ready. Run `npm run build` to prepare `dist/` for Hosting. The app is designed for the Spark plan. Database, storage and transfer quotas apply.

### Private data

Keep student records, contact numbers, credentials, exports and backups outside the repository. The tutor sets the initial student password. Existing passwords cannot be displayed. A live reset requires tutor approval and the [administrator tool](tools/reset-student.mjs) on an authorized computer.

## Credits

An initiative by [Opekkhok · অপেক্ষক](https://opekkhok.netlify.app/) · [MIT](LICENSE) © 2026 [iamshahriarsifat](https://github.com/iamshahriarsifat)

[Third-party notices](web/LICENSES.txt) cover Lucide, Manrope and Noto Sans Bengali.
