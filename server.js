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

// ============================================================
// 🎲 Dice Log — รวม 2 แหล่ง:
//   (1) ddbLog: รอยทอยจริงจาก D&D Beyond (เกม log เดียว ใช้ CAMPAIGN_ID ตัวเดียวทั้ง deployment)
//       เป็นข้อมูลแคมเปญเดียวกันจริงๆ เลยเห็นเหมือนกันได้ทุกห้อง ไม่ต้องแยก
//   (2) dashboardLogsByRoom: รอยที่กดทอยเองในแดชบอร์ด — แยกเก็บ "ต่อห้อง" (roomCode)
//       ห้องไหนไม่รู้รหัส ก็จะไม่เห็นรอยทอยของห้องอื่นเลย (Socket.IO room ทำหน้าที่กันรั่วให้)
const ddbLog = [];
const dashboardLogsByRoom = new Map(); // roomCode -> array of entries
const MAX_DICE_LOG = 50;
const seenDdbRollIds = new Set();
let ddbGameLogInitialized = false;

function getRoomDashboardLog(room) {
  if (!dashboardLogsByRoom.has(room)) dashboardLogsByRoom.set(room, []);
  return dashboardLogsByRoom.get(room);
}

// รวม log ของห้อง (ที่กดทอยเอง) + log กลางจาก D&D Beyond (แคมเปญเดียวกันทุกห้อง) เรียงตามเวลา
function combinedLogForRoom(room) {
  const merged = [...ddbLog, ...getRoomDashboardLog(room)];
  merged.sort((a, b) => new Date(a.time) - new Date(b.time));
  return merged.slice(-MAX_DICE_LOG);
}

// รอยที่กดทอยเองในแดชบอร์ด — broadcast ให้เห็นเฉพาะคนที่อยู่ห้องเดียวกัน (io.to(room))
function pushDashboardEntry(room, entry) {
  const log = getRoomDashboardLog(room);
  log.push(entry);
  if (log.length > MAX_DICE_LOG) log.shift();
  io.to(room).emit('dice_rolled', entry);
}

// รอยที่ sync มาจาก D&D Beyond — เป็นแคมเปญเดียวกันจริงๆ เลย broadcast ให้ทุกห้องเห็นเหมือนกันหมด
function pushDdbEntry(entry, broadcast = true) {
  ddbLog.push(entry);
  if (ddbLog.length > MAX_DICE_LOG) ddbLog.shift();
  if (broadcast) io.emit('dice_rolled', entry);
}

function rollExpression(count, sides, modifier) {
  const rolls = [];
  for (let i = 0; i < count; i++) {
    rolls.push(1 + Math.floor(Math.random() * sides));
  }
  const total = rolls.reduce((a, b) => a + b, 0) + modifier;
  return { rolls, total };
}

async function pollDdbGameLog() {
  const gameId = process.env.CAMPAIGN_ID;
  if (!gameId) return;
  try {
    const entries = await characterRoutes.fetchGameLog(gameId);
    const freshEntries = entries.filter(e => !seenDdbRollIds.has(e.id));
    freshEntries.forEach(e => seenDdbRollIds.add(e.id));

    // รอบแรกที่ดึงมา (ตอน server เพิ่งเปิด) แค่เติมประวัติเงียบๆ ไม่ broadcast/เล่นเสียง
    // กันไม่ให้ทุกคนได้ยินเสียงรัวๆ จากรอยทอยเก่าที่เพิ่งเจอครั้งแรก
    freshEntries.forEach(e => pushDdbEntry(e, ddbGameLogInitialized));
    ddbGameLogInitialized = true;
  } catch (e) {
    console.error('Error polling D&D Beyond game log:', e.message);
  }
}

// ตรวจ/ทำความสะอาดรหัสห้องจากฝั่ง client — จำกัดความยาวและตัดอักขระที่ไม่ควรมีใน Socket.IO room name
function sanitizeRoomCode(raw) {
  const s = String(raw || '').trim().slice(0, 40);
  return s || null;
}

// ============================================================
// 🛡️ Initiative Tracker state — sync กันแบบ real-time ระหว่างทุกคนที่รู้รหัสห้องเดียวกัน
// เซิร์ฟเวอร์เป็นแหล่งความจริงกลาง (source of truth) ต่อห้อง: ใครแก้ HP/condition/adv-disadv/
// ลำดับเทิร์น ฯลฯ จะถูกเก็บไว้ที่นี่แล้วอัปเดตให้ทุกคนในห้องเห็นเหมือนกันทันที ไม่ใช่แค่ localStorage
// ของเครื่องตัวเองอีกต่อไป
const trackerStateByRoom = new Map(); // roomCode -> { combatants, currentTurnIndex, roundNumber }
const MAX_TRACKER_COMBATANTS = 60;

function getRoomTrackerState(room) {
  return trackerStateByRoom.get(room) || { combatants: [], currentTurnIndex: 0, roundNumber: 1 };
}

function sanitizeTrackerState(payload) {
  if (!payload || !Array.isArray(payload.combatants)) return null;
  return {
    combatants: payload.combatants.slice(0, MAX_TRACKER_COMBATANTS),
    currentTurnIndex: parseInt(payload.currentTurnIndex, 10) || 0,
    roundNumber: parseInt(payload.roundNumber, 10) || 1
  };
}

const server = http.createServer(app);
const io = new Server(server);

global.io = io;

io.on('connection', (socket) => {
  console.log(`⚡ DM Dashboard Connected: ${socket.id}`);

  // ยังไม่ join ห้องใดๆ ตอนนี้ — client ต้องส่ง 'join_room' มาก่อน ถึงจะเริ่มเห็น/ทอยลูกเต๋าได้
  // (กันไม่ให้เห็นรอยทอยของห้องอื่นแม้จะ deploy อยู่ที่เดียวกัน)
  socket.data.room = null;

  socket.on('join_room', (payload) => {
    try {
      const room = sanitizeRoomCode(payload?.room);
      if (!room) return;

      if (socket.data.room && socket.data.room !== room) {
        socket.leave(socket.data.room); // สลับห้อง: ออกจากห้องเดิมก่อน
      }
      socket.join(room);
      socket.data.room = room;
      console.log(`🚪 ${socket.id} joined room: ${room}`);

      const currentData = campaignRoutes.getLatestState();
      if (currentData) {
        socket.emit('campaign_update', currentData);
      }
      socket.emit('dice_log_init', combinedLogForRoom(room));
      // ส่งสถานะ Initiative Tracker ล่าสุดของห้องนี้ให้คนที่เพิ่งเข้ามา (หรือ [] ถ้ายังไม่มีใครตั้งอะไรไว้)
      socket.emit('tracker_init', getRoomTrackerState(room));
    } catch (e) {
      console.error('Error handling join_room:', e.message);
    }
  });

  socket.on('roll_dice', (payload) => {
    try {
      const room = socket.data.room;
      if (!room) return; // ยังไม่ join ห้อง ห้ามทอย (กันรั่วไปห้องอื่น/ห้องว่าง)

      const roller = String(payload?.roller || 'Unknown').slice(0, 40);
      const sides = parseInt(payload?.sides, 10);
      const count = Math.min(Math.max(parseInt(payload?.count, 10) || 1, 1), 20);
      const modifier = parseInt(payload?.modifier, 10) || 0;
      const label = payload?.label ? String(payload.label).slice(0, 40) : '';
      const clientRollId = payload?.clientRollId ? String(payload.clientRollId).slice(0, 60) : null;

      if (![4, 6, 8, 10, 12, 20, 100].includes(sides)) return;

      const { rolls, total } = rollExpression(count, sides, modifier);
      const isCrit = sides === 20 && count === 1 && rolls[0] === 20;
      const isFumble = sides === 20 && count === 1 && rolls[0] === 1;
      const expr = `${count}d${sides}${modifier ? (modifier > 0 ? `+${modifier}` : modifier) : ''}`;

      const entry = {
        id: `dash-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        source: 'dashboard',
        roller, label,
        time: new Date().toISOString(),
        isCrit, isFumble,
        clientRollId,
        rolls: [{ expr, total, values: rolls, isCrit, isFumble }]
      };

      pushDashboardEntry(room, entry);
    } catch (e) {
      console.error('Error handling roll_dice:', e.message);
    }
  });

  // DM กด "เคลียร์" หน้าประวัติทอยเต๋า — ลบเฉพาะรอยที่ DM กดทอยเองในห้องนี้เท่านั้น
  // ไม่กระทบห้องอื่น และไม่ลบรอยที่ sync จาก D&D Beyond (ddbLog แยกเก็บต่างหาก ห้ามลบ)
  socket.on('clear_dice_log', () => {
    try {
      const room = socket.data.room;
      if (!room) return;
      dashboardLogsByRoom.set(room, []);
      io.to(room).emit('dice_log_init', combinedLogForRoom(room));
    } catch (e) {
      console.error('Error handling clear_dice_log:', e.message);
    }
  });

  // ทุกครั้งที่ DM ในห้องแก้ Initiative Tracker (HP, condition, adv/disadv, ลำดับเทิร์น, เพิ่ม/ลบตัวละคร ฯลฯ)
  // client จะส่งสถานะทั้งก้อนมาที่นี่ — เก็บเป็นสถานะกลางของห้อง แล้ว broadcast ให้ทุกคนอื่นในห้องเดียวกันเห็นทันที
  // (ไม่ส่งกลับไปหาคนที่ส่งมาเอง เพราะฝั่งนั้น apply การเปลี่ยนแปลงไปแล้วในเครื่องตัวเอง)
  socket.on('tracker_update', (payload) => {
    try {
      const room = socket.data.room;
      if (!room) return;
      const state = sanitizeTrackerState(payload);
      if (!state) return;
      trackerStateByRoom.set(room, state);
      socket.to(room).emit('tracker_update', state);
    } catch (e) {
      console.error('Error handling tracker_update:', e.message);
    }
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Disconnected: ${socket.id}`);
  });
});

// ดึง D&D Beyond game log ทุก 5 วิ (เร็วพอจะรู้สึก real-time แต่ไม่ถี่จนโดนจำกัด request)
setInterval(pollDdbGameLog, 5000);
pollDdbGameLog();

campaignRoutes.startPolling();
characterRoutes.startAuthAutoRefresh();

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`⚔️ DM Server Engine is fully live on port ${PORT}`);
  console.log(`👉 Open http://localhost:${PORT} in your browser`);
});