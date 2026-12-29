<p align="center">
  <img src="web/study.svg" alt="ClassCue calendar, books and clock" width="320">
</p>

<h1 align="center">ClassCue</h1>
<p align="center"><strong>ClassCue by অপেক্ষক</strong><br>One-to-one tuition scheduling in Bengali<br>বাংলায় প্রাইভেট টিউশনের সময় বেছে নেওয়া ও বুকিং</p>
<p align="center"><a href="#run-the-demo">Run locally</a> · <a href="#শিক্ষকের-জন্য">শিক্ষকের জন্য</a> · <a href="#project-status">Project status</a> · <a href="LICENSE">MIT license</a></p>

Tutors publish available times. Students choose a slot, leave an optional note and can cancel before class. The weekly calendar uses Dhaka time and runs from Saturday to Friday.

শিক্ষক কখন পড়াতে পারবেন তা জানিয়ে দেন। শিক্ষার্থী পছন্দের সময় বুক করতে পারেন, চাইলে মন্তব্য লিখতে পারেন। প্রতি স্লটে একজনই বুক করতে পারেন। ক্লাস শুরুর আগে বুকিং বাতিল করা যায়।

> **Local demo · লোকাল ডেমো**  
> The Firebase version is incomplete. Use fictional data only.  
> Firebase সংস্করণটি এখনও অসম্পূর্ণ। ডেমোতে আসল তথ্য বা পাসওয়ার্ড দেবেন না।

## Run the demo

Use Node.js 22 or newer and a modern browser. The demo includes its fonts and icons and runs without installing packages or supplying cloud credentials.

```sh
git clone https://github.com/iamshahriarsifat/ClassCue.git
cd ClassCue
npm start
```

Open [127.0.0.1:5173](http://127.0.0.1:5173/). Choose a role and sign in with the prefilled fictional account. Select **লোকাল ডেমো** to see all sample logins or reset the demo.

**ডেমো চালাতে** Node.js ২২ বা পরের সংস্করণ ইনস্টল করে ওপরের কমান্ডগুলো চালান। তারপর [লোকাল ডেমো খুলুন](http://127.0.0.1:5173/)। **শিক্ষক** বা **শিক্ষার্থী** বেছে **লগইন করুন** চাপুন। একই ব্রাউজারের দুটি ট্যাবে দুই ভূমিকায় ডেমো দেখতে পারবেন।

| Role | Demo IDs | Try it |
| --- | --- | --- |
| Tutor · শিক্ষক | `tutor` | Add a student, publish a time, review bookings |
| Student · শিক্ষার্থী | `arif`, `mim`, `nabil`, `tisha` | Book an available time, add a note, cancel before the start |

All sample accounts use the local-only password `demo1234`. Open two tabs in the same browser profile with different accounts to try both roles. The demo stores changes on that browser only.

### Keep student data private

The demo password is intentionally public and works only with the fictional local accounts. The separate cloud client uses Firebase Authentication. Keep real credentials, keys and student records **outside the project folder**, even in local development. Review `git diff --cached` before pushing, even with the exclusions in [`.gitignore`](.gitignore).

আসল পাসওয়ার্ড, ব্যক্তিগত চাবি ও শিক্ষার্থীর তথ্য কখনও প্রজেক্ট ফোল্ডারে রাখবেন না। ডেমোর তথ্য শুধু এই ব্রাউজারে থাকে।

## শিক্ষকের জন্য

১. **শিক্ষক** বেছে লগইন করুন। নতুন আইডি দিতে **শিক্ষার্থী → শিক্ষার্থী যোগ করুন** চাপুন।

২. **সময়সূচি → নতুন স্লট** থেকে তারিখ, শুরুর সময় ও শেষের সময় দিন। একই দিনে একাধিক সময় দিতে প্রতিবার আলাদা স্লট তৈরি করুন।

৩. শুরুতে **সব শিক্ষার্থী** বাছাই করা থাকে। চাইলে **নির্বাচিত শিক্ষার্থী** বেছে নির্দিষ্ট শিক্ষার্থীদের নাম টিক দিন। **কত সপ্তাহ** থেকে প্রয়োজনে একই সময়ের পুনরাবৃত্তি বেছে **স্লট প্রকাশ করুন** চাপুন।

৪. খালি স্লটের **বিস্তারিত** থেকে সময় বদলান বা স্লট মুছুন। বুকিং থাকলে স্লটটি লক থাকে। **বুকিং** পাতায় শিক্ষার্থীর নাম, ক্লাসের সময় ও বুক করার সময় দেখা যায়।

## Project status

**বর্তমান অবস্থা** · লোকাল ডেমো চালানো যায়। Firestore-এর নিরাপত্তা বিধি এখনও লেখা হয়নি। একাধিক ডিভাইসে বুকিং ও ব্যক্তিগত তথ্যের সুরক্ষা যাচাই বাকি আছে। এই সংস্করণটি বাস্তব ক্লাসের জন্য ব্যবহার করবেন না।

| Area | Current scope |
| --- | --- |
| Local demo | Responsive Bengali interface, student IDs, date and time selection, weekly repeats, single-seat booking and cancellation |
| Local limits | Web Locks coordinate writes across tabs. Anyone with access to this browser profile can inspect demo storage, including notes. Session changes stay within that browser. |
| Firebase draft | Separate web entry point, Authentication, Firestore listeners and transactions, index definitions and classic Hosting configuration |
| Before any deployment | Add and validate Firestore rules. Finish cloud comments and single-device enforcement. Test concurrent bookings, cancellation, privacy and session replacement across devices. |

**Do not deploy this snapshot.** The rules file referenced by `firebase.json` is absent. No backend or hosted site is included. The cloud build targets Firebase Spark and has not been verified against a live project.

## Development

- [web/](web/) contains the app, styles, local data adapter and bundled assets.
- [cloud/](cloud/) contains the experimental Firebase client. The local preview never loads it.
- `npm run check` checks JavaScript syntax. Automated end-to-end and security tests are pending.
- `npm ci` installs the locked development dependencies. `npm run build` bundles the experimental cloud client into `dist/` without publishing it.

## License and credits

ClassCue is available under the [MIT license](LICENSE) © 2026 [iamshahriarsifat](https://github.com/iamshahriarsifat).

The bundled Lucide icons, Manrope and Noto Sans Bengali retain their [third-party notices](web/LICENSES.txt).
