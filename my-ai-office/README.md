# My AI Office

মোবাইল-উপযোগী YouTube ও Facebook কনটেন্ট প্রোডাকশন ওয়ার্কস্পেস।

## চালু করা
```bash
npm install
npm start
```
Codespaces-এ চালু হলে PORT 3000-এর জন্য **Open in Browser** নির্বাচন করো।

## বর্তমান সংস্করণে যা আছে
- ৮টি বিশেষজ্ঞ Agent-এর তালিকা ও দায়িত্ব
- Dashboard ও Task Board
- কাজ তৈরি এবং status পরিবর্তন
- FFmpeg availability check
- YouTube/Facebook production workflow এবং manager approval gate-এর UI

## গুরুত্বপূর্ণ সীমাবদ্ধতা
এটি প্রথম MVP scaffold। Agent-দের প্রকৃত AI-উৎপাদিত কাজ চালাতে একটি AI model/API integration এবং প্রতিটি agent-এর execution logic যুক্ত করতে হবে। YouTube ও Facebook-এ সরাসরি upload করতে official API/OAuth credentials, app configuration এবং user authorization লাগবে। এই সংস্করণ নিজে থেকে ভিডিও আপলোড করে না।

## নিরাপত্তা
- API key কখনো source code-এ লিখবে না।
- `.env` GitHub-এ commit করবে না।
- Production-এ login/authentication ও access control যোগ করতে হবে।
- প্রকাশের আগে মানব অনুমোদন বাধ্যতামূলক রাখো।
