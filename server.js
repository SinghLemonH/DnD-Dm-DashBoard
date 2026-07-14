require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs'); // เพิ่มเพื่อใช้จัดการระบบไฟล์ .env

const campaignRoutes = require('./routes/campaign');
const characterRoutes = require('./routes/character');

const app = express();
app.use(cors());
app.use(express.json());

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// API สำหรับรับค่า Cookie และ Auth ใหม่จากหน้า Dashboard
app.post('/api/settings', (req, res) => {
  const { cookie, auth } = req.body;

  if (!cookie) {
    return res.status(400).json({ error: 'Missing cookie data' });
  }

  try {
    // 1. อัปเดตค่าใน Runtime Memory ทันที เพื่อให้ระบบ Polling ดึงข้อมูลต่อได้เลยโดยไม่ต้องรีสตาร์ทเซิร์ฟเวอร์
    process.env.DDB_COOKIE = cookie;
    process.env.DDB_AUTH = auth || process.env.DDB_AUTH;

    // 2. เขียนทับลงไฟล์ .env เพื่อบันทึกค่าไว้ถาวร (สำหรับตอนปิด-เปิดโปรเจกต์ใหม่ครั้งหน้า)
    const envPath = path.join(__dirname, '.env');
    let envFile = fs.readFileSync(envPath, 'utf8');
    
    // ใช้ Regular Expression ในการหาบรรทัดของ Cookie และ Auth แล้วเขียนทับ
    envFile = envFile.replace(/^DDB_COOKIE=.*$/m, `DDB_COOKIE=${cookie}`);
    if (auth) {
      envFile = envFile.replace(/^DDB_AUTH=.*$/m, `DDB_AUTH=${auth}`);
    }
    
    fs.writeFileSync(envPath, envFile);

    console.log('✅ [System] DDB Cookie & Auth updated successfully via Dashboard!');
    res.json({ success: true, message: 'Settings updated successfully!' });

    // อัปเดต Cookie ใหม่แล้ว ลอง refresh cobalt-token ทันที (ไม่ต้องรอรอบถัดไป)
    characterRoutes.refreshAuthToken();
  } catch (error) {
    console.error('❌ Error updating .env file:', error.message);
    res.status(500).json({ error: 'Failed to update settings file' });
  }
});

// API สำหรับโหลดแคมเปญใหม่จาก Campaign ID (ดึงรายชื่อตัวละครอัตโนมัติ)
app.post('/api/campaign/load', async (req, res) => {
  const { campaignId } = req.body;

  if (!campaignId || !/^\d+$/.test(String(campaignId).trim())) {
    return res.status(400).json({ error: 'กรุณาใส่ Campaign ID เป็นตัวเลข (ดูจาก URL เช่น dndbeyond.com/campaigns/7211170)' });
  }

  try {
    const ids = await campaignRoutes.fetchCampaignCharacterIds(String(campaignId).trim());

    if (!ids || ids.length === 0) {
      return res.status(404).json({ error: 'ไม่พบตัวละครในแคมเปญนี้ กรุณาตรวจสอบ Campaign ID หรืออัปเดต Cookie ก่อน' });
    }

    // 1. อัปเดต Runtime Memory ทันที
    process.env.CAMPAIGN_ID = String(campaignId).trim();
    process.env.CHARACTER_IDS = ids.join(',');

    // 2. เขียนทับลงไฟล์ .env เพื่อบันทึกค่าไว้ถาวร
    const envPath = path.join(__dirname, '.env');
    let envFile = fs.readFileSync(envPath, 'utf8');
    envFile = envFile.replace(/^CAMPAIGN_ID=.*$/m, `CAMPAIGN_ID=${campaignId}`);
    envFile = envFile.replace(/^CHARACTER_IDS=.*$/m, `CHARACTER_IDS=${ids.join(',')}`);
    fs.writeFileSync(envPath, envFile);

    console.log(`✅ [System] Loaded campaign ${campaignId} with ${ids.length} characters:`, ids);
    res.json({ success: true, campaignId, characterIds: ids });
  } catch (error) {
    console.error('❌ Error loading campaign:', error.message);
    res.status(500).json({ error: 'ดึงข้อมูลแคมเปญไม่สำเร็จ: ' + error.message });
  }
});

app.get('/api/campaign/current', (req, res) => {
  res.json({ campaignId: process.env.CAMPAIGN_ID || '' });
});

app.use('/api/character', characterRoutes.router);
app.use('/api/campaign', campaignRoutes.router);

const server = http.createServer(app);
const io = new Server(server);

global.io = io;

io.on('connection', (socket) => {
  console.log(`⚡ DM Dashboard Connected: ${socket.id}`);
  
  const currentData = campaignRoutes.getLatestState();
  if (currentData) {
    socket.emit('campaign_update', currentData);
  }

  socket.on('disconnect', () => {
    console.log(`🔌 Disconnected: ${socket.id}`);
  });
});

campaignRoutes.startPolling();
characterRoutes.startAuthAutoRefresh();

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`⚔️ DM Server Engine is fully live on port ${PORT}`);
  console.log(`👉 Open http://localhost:${PORT} in your browser`);
});