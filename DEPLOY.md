# 🔮 DM DnD Dashboard — Deploy Guide

แอพนี้เป็น Node.js + Express + Socket.io (real-time) ต้องรันเป็น **long-running server**
(ไม่ใช่ serverless function) ดังนั้น**ห้ามใช้ Vercel/Netlify** — ใช้ Railway หรือ Render แทน
ทั้งสองเจ้ารองรับ WebSocket และมี free tier พอสำหรับใช้ในกลุ่มเพื่อน

---

## ⚠️ ก่อนเริ่ม: เรื่องความปลอดภัยที่ต้องรู้

1. **`.env` ห้าม commit ขึ้น GitHub** — มี `DDB_COOKIE` ซึ่งเทียบเท่ารหัสผ่านบัญชี D&D Beyond ของคุณ
   ไฟล์ `.gitignore` ที่แนบมาได้กัน `.env` ไว้ให้แล้ว ให้เช็คด้วยคำสั่ง `git status` ก่อน push ทุกครั้งว่า
   ไม่มี `.env` โผล่มาในรายการไฟล์ที่จะ commit
2. **เว็บนี้ไม่มีระบบ login** — ใครมีลิงก์ก็เข้าดูข้อมูล Party ได้ ถ้าจะแชร์ให้กลุ่มเพื่อนเล่นด้วยกัน
   ก็โอเค แต่อย่าโพสต์ลิงก์ hosting สาธารณะ (เช่นในกลุ่ม Discord ใหญ่ หรือ Twitter) เพราะใครก็เปิดดู
   HP/ไอเทมของตัวละครในแคมเปญคุณได้
3. **Cookie DDB มีวันหมดอายุ** — ถ้าผ่านไปสักพักแล้ว sync หยุดทำงาน/error 401 ให้ไปเอา cookie
   ใหม่จาก D&D Beyond มาอัปเดตใน environment variables ของ hosting (วิธีดูอยู่ใน `.env.example`)
4. **ปุ่ม "API setup ⚙️" ในแอพใช้ต่างจากตอนรันในเครื่อง** — ปุ่มนี้เขียน cookie ใหม่ลงไฟล์ `.env`
   บน disk โดยตรง ซึ่งบน Railway/Render (และ hosting ส่วนใหญ่) **disk เป็นแบบ ephemeral** —
   พอ redeploy หรือ restart ค่าที่เขียนผ่านปุ่มนี้จะหายและกลับไปใช้ค่าจาก environment variables
   เดิมที่ตั้งไว้ในหน้า dashboard ของ hosting แทน ดังนั้นถ้าอยากอัปเดต cookie แบบถาวร
   ต้องไปแก้ที่ environment variables ของ Railway/Render โดยตรง (ปุ่มในแอพใช้ได้แค่ "แก้ชั่วคราว
   จนกว่าจะ restart รอบหน้า" เท่านั้นตอน host จริง)

---

## วิธีเตรียมโค้ดก่อน push ขึ้น GitHub

```bash
# อยู่ในโฟลเดอร์โปรเจกต์
git init
git add .
git status   # เช็คให้แน่ใจว่าไม่มี .env และ node_modules โผล่มา
git commit -m "Initial commit"
git branch -M main
git remote add origin <URL ของ repo ที่สร้างบน GitHub>
git push -u origin main
```

ถ้ายังไม่เคยสร้าง repo: ไปที่ https://github.com/new → ตั้งชื่อ (private repo แนะนำ เพราะมีข้อมูล
แคมเปญ D&D ของคุณ) → อย่าติ๊ก "Add README" (จะได้ไม่ conflict) → สร้างแล้วใช้คำสั่งด้านบน

---

## ตัวเลือกที่ 1: Railway (ง่ายและเร็วที่สุด)

1. เข้า https://railway.app → Sign in ด้วย GitHub
2. **New Project → Deploy from GitHub repo** → เลือก repo ของคุณ
3. Railway จะ detect Node.js เองและรัน `npm install && npm start` อัตโนมัติ
   (อ่านจาก `package.json` ที่มี `"start": "node server.js"` อยู่แล้ว)
4. ไปที่แท็บ **Variables** ของ service แล้วใส่ตัวแปรตาม `.env.example`:
   - `CAMPAIGN_ID`
   - `CHARACTER_IDS`
   - `DDB_COOKIE`
   - `DDB_AUTH` (ใส่หรือเว้นว่างก็ได้ ระบบ auto-refresh เอง)
   - `POLLING_INTERVAL_MS` (แนะนำ 10000 ขึ้นไปถ้ามีคนใช้พร้อมกันหลายคน)
   - **ไม่ต้องใส่ `PORT`** — Railway กำหนดให้เองอัตโนมัติ และโค้ดรองรับอยู่แล้ว
     (`process.env.PORT || 3001`)
5. ไปที่แท็บ **Settings → Networking → Generate Domain** จะได้ URL แบบ
   `https://your-app.up.railway.app` เอาไปแชร์ให้ปาร์ตี้ได้เลย
6. ทุกครั้งที่ push โค้ดใหม่ขึ้น `main` branch Railway จะ deploy ให้อัตโนมัติ

---

## ตัวเลือกที่ 2: Render

1. เข้า https://render.com → Sign in ด้วย GitHub
2. **New → Web Service** → เลือก repo ของคุณ
3. ตั้งค่า:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free (พอสำหรับใช้ในกลุ่มเพื่อน; free tier จะ sleep ถ้าไม่มีคนเข้าเกิน 15 นาที
     แล้วต้องรอ ~30 วิ ตอนมีคนเข้าครั้งแรกให้ตื่น)
4. ในหน้า **Environment** ใส่ตัวแปรตาม `.env.example` เหมือนข้อ Railway ด้านบน
   (ไม่ต้องใส่ `PORT` เช่นกัน — Render กำหนดให้เอง)
5. กด **Create Web Service** รอ build เสร็จ จะได้ URL แบบ `https://your-app.onrender.com`

---

## หลัง deploy แล้ว

- เปิด URL ที่ได้ → ใส่ Campaign ID (ถ้ายังไม่ได้ตั้งผ่าน env) → กด **Sync now**
- ถ้า sync ไม่ขึ้น/error ให้เช็ค **Logs** ของ service บน Railway/Render ก่อน — ส่วนใหญ่เป็นเพราะ
  `DDB_COOKIE` หมดอายุหรือพิมพ์ตกหล่น
- แนะนำตั้ง `POLLING_INTERVAL_MS` ไม่ต่ำกว่า 8000-10000ms กัน request ถี่เกินไปจนโดน D&D Beyond
  บล็อกชั่วคราว
