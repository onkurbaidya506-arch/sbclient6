# 🌍 ISP Mapper (Fiber planning & Client mapper)
একটি পেশাদার ফাইবার অপটিক নেটওয়ার্ক এবং ক্লায়েন্ট ম্যাপিং সিস্টেম। এটি GitHub এবং Render দিয়ে সহজে হোস্ট ও ম্যানেজ করার জন্য ডিজাইন করা হয়েছে।

This is a professional Fiber Optic Network & Client mapping system, fully optimized for easy deployment using **GitHub** and **Render**.

---

## 🇧🇩 বাংলা নির্দেশিকা (Bengali Guide)

### ১. GitHub-এ আপলোড বা ইম্পোর্ট করার নিয়ম
1. **GitHub**-এ একটি নতুন পাবলিক বা প্রাইভেট রিপোজিটরি তৈরি করুন।
2. আপনার এই আপ্লেটের কোডগুলো আপনার লোকাল কম্পিউটারে ডাউনলোড করে বা AI Studio settings থেকে জিপ (ZIP) আকারে ডাউনলোড করে নিন।
3. কোডগুলো আনজিপ করে আপনার তৈরি করা GitHub রিপোজিটরিতে পুশ (Push) করে দিন।

### ২. Render-এ হোস্ট বা ডিপ্লয় করার নিয়ম
1. [Render](https://render.com) এ লগইন বা সাইন-আপ করুন।
2. Render ড্যাশবোর্ডে গিয়ে **New +** এ ক্লিক করে **Web Service** সিলেক্ট করুন।
3. আপনার **GitHub Account** কানেক্ট করুন এবং এই রিপোজিটরি সিলেক্ট করুন।
4. নিচের এই কনফিগারেশনগুলো সেট করুন:
   - **Name**: `isp-network-mapper` (অথবা আপনার পছন্দমতো)
   - **Language/Environment**: `Node`
   - **Branch**: `main` (বা আপনার গিট হাবের যেকোনো ব্রাঞ্চ)
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
5. **Advanced Settings**-এ ক্লিক করে নিচের এনভায়রনমেন্ট ভেরিয়েবল সেট করুন (ঐচ্ছিক কিন্তু সাজেস্টেড):
   - `NODE_ENV` = `production`
   - `DATABASE_PATH` = `/data/database.db` (যদি পারসিস্টেন্ট ডিস্ক মাউন্ট করেন)

### ৩. ম্যাপ ডিজাইন সুরক্ষিত রাখার নিয়ম (Render Persistent Storage)
Render-এর ফ্রি টিয়ারে কন্টেইনার স্লিপ মোডে গেলে ডেটা হারিয়ে যাওয়া এড়াতে আমরা **Dual-Backup** সিস্টেম ডেভেলপ করেছি:
1. **স্বয়ংক্রিয় ব্রাউজার ক্যাশে**: ব্যাকআপ ডেটা সরাসরি আপনার ব্রাউজার লোকাল স্টোরেজেও সংরক্ষিত থাকে।
2. **ডাউনলোড ব্যাকআপ ফাইল (ম্যানুয়াল)**: ম্যাপের উপরে বাম কোণের মেনু থেকে **"Export Backup File"** এ ক্লিক করে পুরো ডিজাইনের একটি `.json` ব্যাকআপ ফাইল আপনার কম্পিউটারে ডাউনলোড করে রাখতে পারেন। যেকোনো সময় **"Import Backup File"** দিয়ে যেকোনো সার্ভারে এটি সাথে সাথে রিস্টোর করতে পারবেন।
3. **Render Persistent Disk (প্রফেশনাল)**: Render-এর পেইড টিয়ার ব্যবহার করলে, Web Service সেটিংসে গিয়ে **Disk Mount** অপশন যুক্ত করুন:
   - **Mount Path**: `/data`
   - **Size**: `1 GiB`
   - **Environment Variable**: `DATABASE_PATH` মান দিন `/data/database.db`
   এর ফলে আপনার ডাটাবেজRender এর রিস্টার্ট এর পরেও আজীবন অক্ষত থাকবে।

---

## 🇺🇸 English Guide (Deployment on Render & GitHub)

### 1. Push to GitHub
1. Create a new repository on your **GitHub** account.
2. Download this applet as a ZIP from the settings menu or export it.
3. Push the extracted code files straight to your GitHub repository.

### 2. Host on Render
1. Go to [Render.com](https://render.com) and create an account.
2. Click **New +** -> **Web Service**.
3. Link your GitHub account and select this repository.
4. Set the following build options:
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
5. Click **Advanced** and configure:
   - `NODE_ENV` = `production`

### 3. Data Persistence (Never lose your Fiber Plans)
Since Render's free tier runs on ephemeral disks, we implemented a robust **Dual-Saving engine**:
1. **Auto LocalStorage**: Your data is backed up to your browser cache instantly.
2. **JSON Export & Import**: You can manually click **Export Backup File** from the control panel to save your network drawing configuration locally on your computer. If Render redeploys, just click **Import Backup File** to restore everything instantly!
3. **Render Persistent Volume (Best Option)**: To keep SQLite persistent permanently without losing files on container sleep/deployments:
   - Mount a Disk in Render settings: **Mount Path** = `/data`
   - Add Environment Variable: `DATABASE_PATH` = `/data/database.db`

---

## 🛠️ Customization (সিস্টেম কাস্টমাইজেশন)

### How to run locally (লোকালি চালু করার নিয়ম):
১. কোডটি ডাউনলোড করে আপনার টার্মিনালে প্রবেশ করুন (Open your terminal in the workspace root):
```bash
npm install
```
২. লোকাল ডেভেলপমেন্ট সার্ভার চালু করতে (To start local development server):
```bash
npm run dev
```
এটি লোকালহোস্ট `http://localhost:3000` এ রিয়েল-টাইম ডাটাবেজসহ রান হবে।
