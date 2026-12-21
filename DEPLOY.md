# ⚔️ DM DnD Dashboard — Free Deploy Guide

แอพนี้เป็น **Node.js + Express + Socket.IO** (real-time WebSocket) พร้อมระบบ **Smart Polling** (หยุดยิง D&D Beyond อัตโนมัติเมื่อไม่มีคนเปิดเว็บ) และ health check ที่ `/health`

> ⚠️ **ห้าม commit ไฟล์ `.env` ขึ้น GitHub** — ค่า `DDB_COOKIE` เทียบเท่ารหัสผ่านบัญชี D&D Beyond ของคุณ ให้ใส่ในหน้า **Environment Variables / Secrets** ของ Hosting แทน

---

## ตัวเลือกที่ 1: Render Free Tier (ง่ายที่สุด — รองรับ Blueprint `render.yaml`)

1. เข้า https://dashboard.render.com → Sign in ด้วย GitHub
2. กด **New + → Blueprint** (หรือ **Web Service**) → เลือก repo `SinghLemonH/DnD-Dm-DashBoard`
   - ถ้าเลือก **Blueprint** ระบบจะอ่านไฟล์ `render.yaml` ให้อัตโนมัติ (ตั้ง `npm install`, `npm start`, `/health`, และ Free plan ให้ครบ)
3. ใส่ Environment Variables ตาม `.env.example`:
   - `CAMPAIGN_ID`
   - `CHARACTER_IDS`
   - `DDB_COOKIE`
   - `DDB_AUTH` *(เว้นว่างได้ ระบบ auto-refresh เอง)*
   - `POLLING_INTERVAL_MS` *(แนะนำ `10000`)*
4. กด **Apply / Create Web Service** → รอ build เสร็จ จะได้ลิงก์ `https://dnd-dm-dashboard.onrender.com`

> หมายเหตุ: Render Free tier จะ sleep หลังไม่มีคนเข้า 15 นาที (ตื่นใน ~30 วิ เมื่อมีคนเปิดลิงก์) ระหว่างที่ปาร์ตี้เปิดเว็บเล่นอยู่ เซิร์ฟเวอร์จะตื่นตลอด

---

## ตัวเลือกที่ 2: Hugging Face Spaces (ฟรีจริง สเปคแรง 2 vCPU / 16GB RAM, หลับช้ากว่ามาก)

โปรเจคนี้มี `Dockerfile` ที่ตั้งพอร์ต `7860` พร้อมไว้แล้ว:
1. เข้า https://huggingface.co/new-space → ตั้งชื่อ Space
2. เลือก **Space SDK: Docker → Blank** และเลือก **Free (2 vCPU · 16GB RAM)**
3. เชื่อมโค้ดจาก GitHub (หรือ push repo นี้ขึ้น Space)
4. ไปที่ **Settings → Variables and secrets** แล้วเพิ่ม Secrets:
   - `DDB_COOKIE` (Secret)
   - `CAMPAIGN_ID`, `CHARACTER_IDS`, `POLLING_INTERVAL_MS`
5. Space จะ build จาก `Dockerfile` อัตโนมัติและรองรับ WebSocket เต็มรูปแบบ (หลับหลังไม่มีคนเข้า 48 ชม.)

---

## ตัวเลือกที่ 3: Cloudflare Tunnel (ฟรี 100% ไม่หลับ รันจากเครื่อง DM เอง)

เหมาะมากสำหรับเปิดเล่นเฉพาะวันนัดตี้ (ไฟล์ `.env` อยู่ในเครื่องตัวเองตลอด):
```bash
npm install
npm start
# อีกหน้าต่าง terminal:
cloudflared tunnel --url http://localhost:3001
```
จะได้ลิงก์ `https://xxxx.trycloudflare.com` ส่งให้เพื่อนเข้าได้ทันที

---

## หลัง Deploy แล้ว
- เช็คสถานะเซิร์ฟเวอร์ได้ที่ `https://<your-url>/health`
- ถ้า `DDB_COOKIE` หมดอายุ สามารถกดปุ่ม **API ⚙️** ในหน้าเว็บเพื่ออัปเดตใช้งานต่อได้ทันทีใน memory (ไม่พัง 500 บน cloud แล้ว) และอย่าลืมไปอัปเดตใน Environment Variables ของ Hosting เพื่อเก็บถาวร
