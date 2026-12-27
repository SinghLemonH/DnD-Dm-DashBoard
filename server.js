require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs'); // เพิ่มเพื่อใช้จัดการระบบไฟล์ .env
const crypto = require('crypto'); // ใช้ CSPRNG (crypto.randomInt) เพื่อให้การทอยเต๋าสุ่มจริงแบบไม่มีแพตเทิร์น/modulo bias

const campaignRoutes = require('./routes/campaign');
const characterRoutes = require('./routes/character');
const quantumRng = require('./services/quantumRng');
const characterStore = require('./services/characterStore');
const restEngine = require('./services/restEngine');
const rules5e = require('./services/rules5e');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());

// สถิติความยุติธรรมของระบบสุ่ม Quantum / CSPRNG (Fairness Audit API)
app.get('/api/rng-stats', (req, res) => {
  res.json(quantumRng.getAuditStats());
});

// Serve immutable-like campaign assets with 7-day browser cache for instant repeat loads
app.use('/assets', express.static(path.join(__dirname, 'public', 'assets'), { maxAge: '7d' }));
// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// แปลคำอธิบายเวท/ไอเท็มจากอังกฤษเป็นภาษาไทยแบบแคชในแรม (รองรับ 2 แหล่ง: Google Translate + MyMemory)
const thTranslateCache = new Map();
async function translateChunkToThai(chunk) {
  const hdrs = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36' };
  // 1) Google Translate endpoint
  try {
    const resp = await axios.get('https://translate.googleapis.com/translate_a/single', {
      params: { client: 'gtx', sl: 'en', tl: 'th', dt: 't', q: chunk },
      headers: hdrs,
      timeout: 5500
    });
    const parts = Array.isArray(resp.data?.[0]) ? resp.data[0] : [];
    const out = parts.map(c => (Array.isArray(c) ? c[0] : '')).join('').trim();
    if (out && out.toLowerCase() !== chunk.toLowerCase()) return out;
  } catch (e) {}

  // 2) MyMemory Free Translation API fallback (ทำงานได้เสถียรบน Cloud IP อย่าง Render)
  try {
    const resp = await axios.get('https://api.mymemory.translated.net/get', {
      params: { q: chunk.slice(0, 480), langpair: 'en|th' },
      headers: hdrs,
      timeout: 6500
    });
    const out = String(resp.data?.responseData?.translatedText || '').trim();
    if (out && !/MYMEMORY WARNING/i.test(out) && out.toLowerCase() !== chunk.toLowerCase()) return out;
  } catch (e) {}

  return null;
}

app.post('/api/translate-th', async (req, res) => {
  try {
    const text = String(req.body?.text || '').trim().slice(0, 1800);
    if (!text) return res.json({ translated: '' });
    if (thTranslateCache.has(text)) {
      return res.json({ translated: thTranslateCache.get(text), cached: true });
    }
    // แบ่งประโยคไม่เกิน ~420 ตัวอักษรต่อรอบเพื่อให้แปลครบไม่โดนตัด
    const sentences = text.match(/[^.!?]+[.!?]*\s*/g) || [text];
    const chunks = [];
    let cur = '';
    for (const s of sentences) {
      if ((cur + s).length > 420 && cur) { chunks.push(cur.trim()); cur = s; }
      else cur += s;
    }
    if (cur.trim()) chunks.push(cur.trim());

    const results = [];
    for (const ch of chunks.slice(0, 4)) {
      const tr = await translateChunkToThai(ch);
      results.push(tr || ch);
    }
    const translated = results.join(' ').trim();
    const succeeded = translated.toLowerCase() !== text.toLowerCase();
    if (succeeded) {
      if (thTranslateCache.size > 400) {
        const firstKey = thTranslateCache.keys().next().value;
        thTranslateCache.delete(firstKey);
      }
      thTranslateCache.set(text, translated);
    }
    res.json({ translated, cached: false, fallback: !succeeded });
  } catch (e) {
    res.json({ translated: String(req.body?.text || ''), fallback: true });
  }
});

// Optional DM PIN guard (ตั้งค่าในหน้าเว็บ หรือ DM_PIN ใน .env เพื่อล็อกปุ่มสำคัญของ DM)
function requireDmPin(req, res, next) {
  const configuredPin = characterStore.getEffectiveDmPin();
  if (!configuredPin) return next();
  const provided = String(req.headers['x-dm-pin'] || req.body?.pin || '').trim();
  if (!characterStore.verifyDmPin(provided)) {
    return res.status(403).json({ error: 'ต้องใส่ DM PIN ให้ถูกต้องก่อนดำเนินการนี้', requiresPin: true });
  }
  return next();
}

// Helper: อัปเดตไฟล์ .env เฉพาะเมื่อมีไฟล์อยู่จริง (บน Cloud Hosting เช่น Render/HF Spaces จะไม่มีไฟล์ .env บน disk)
function tryPersistEnv(updates) {
  const envPath = path.join(__dirname, '.env');
  try {
    if (!fs.existsSync(envPath)) {
      return false;
    }
    let envFile = fs.readFileSync(envPath, 'utf8');
    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined || value === null) continue;
      const regex = new RegExp(`^${key}=.*$`, 'm');
      if (regex.test(envFile)) {
        envFile = envFile.replace(regex, `${key}=${value}`);
      } else {
        envFile += `\n${key}=${value}`;
      }
    }
    fs.writeFileSync(envPath, envFile);
    return true;
  } catch (err) {
    console.warn('⚠️ [System] Could not write to .env (ephemeral/cloud disk):', err.message);
    return false;
  }
}

// Health check endpoint สำหรับ Render / Hugging Face Spaces / Uptime monitor
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    clients: global.io ? global.io.engine.clientsCount : 0,
    uptime: Math.floor(process.uptime())
  });
});

// Open5e Monster Search Proxy (ฟรี ไม่ต้องใช้ API Key) สำหรับค้นหามอนสเตอร์ลง Initiative Tracker
app.get('/api/monsters', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ results: [] });
  try {
    const response = await axios.get('https://api.open5e.com/v1/monsters/', {
      params: { name__icontains: q, limit: 15 },
      timeout: 6000
    });
    const list = (response.data && response.data.results) || [];
    const ql = q.toLowerCase();
    // เรียงให้ชื่อที่ตรง/ขึ้นต้นด้วยคำค้นอยู่บนสุด
    list.sort((a, b) => {
      const an = (a.name || '').toLowerCase();
      const bn = (b.name || '').toLowerCase();
      const aScore = an === ql ? 0 : (an.startsWith(ql) ? 1 : 2);
      const bScore = bn === ql ? 0 : (bn.startsWith(ql) ? 1 : 2);
      return aScore - bScore || an.localeCompare(bn);
    });
    const results = list.slice(0, 8).map(m => {
      const dex = typeof m.dexterity === 'number' ? m.dexterity : 10;
      return {
        slug: m.slug,
        name: m.name,
        size: m.size || '',
        type: m.type || '',
        cr: m.challenge_rating || '?',
        ac: m.armor_class || 10,
        hp: m.hit_points || 10,
        dexMod: Math.floor((dex - 10) / 2)
      };
    });
    res.json({ results });
  } catch (err) {
    console.error('❌ [Open5e] Monster search failed:', err.message);
    res.status(502).json({ error: 'ค้นหามอนสเตอร์จาก Open5e ไม่สำเร็จ', results: [] });
  }
});

// API สำหรับรับค่า Cookie และ Auth ใหม่จากหน้า Dashboard
app.post('/api/settings', requireDmPin, (req, res) => {
  const { cookie, auth } = req.body;

  if (!cookie) {
    return res.status(400).json({ error: 'Missing cookie data' });
  }

  try {
    // 1. อัปเดตค่าใน Runtime Memory ทันที เพื่อให้ระบบ Polling ดึงข้อมูลต่อได้เลยโดยไม่ต้องรีสตาร์ทเซิร์ฟเวอร์
    process.env.DDB_COOKIE = cookie;
    if (auth) process.env.DDB_AUTH = auth;

    // 2. เขียนทับลงไฟล์ .env ถ้ามีไฟล์อยู่ (ถ้ารันบน Cloud จะอัปเดตเฉพาะใน memory ไม่ให้ crash 500)
    const persisted = tryPersistEnv({
      DDB_COOKIE: cookie,
      ...(auth ? { DDB_AUTH: auth } : {})
    });

    console.log(`✅ [System] DDB Cookie & Auth updated (persisted to .env: ${persisted})`);
    res.json({
      success: true,
      persisted,
      message: persisted
        ? 'Settings updated and saved to .env!'
        : 'Settings updated in memory (cloud mode — set env vars in hosting dashboard to persist across restarts).'
    });

    // อัปเดต Cookie ใหม่แล้ว ลอง refresh cobalt-token ทันที
    characterRoutes.refreshAuthToken();
  } catch (error) {
    console.error('❌ Error updating settings:', error.message);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// API สำหรับโหลดแคมเปญใหม่จาก Campaign ID (ดึงรายชื่อตัวละครอัตโนมัติ)
app.post('/api/campaign/load', requireDmPin, async (req, res) => {
  const { campaignId } = req.body;

  if (!campaignId || !/^\d+$/.test(String(campaignId).trim())) {
    return res.status(400).json({ error: 'กรุณาใส่ Campaign ID เป็นตัวเลข (ดูจาก URL เช่น dndbeyond.com/campaigns/7211170)' });
  }

  try {
    const cleanId = String(campaignId).trim();
    const ids = await campaignRoutes.fetchCampaignCharacterIds(cleanId);

    if (!ids || ids.length === 0) {
      return res.status(404).json({ error: 'ไม่พบตัวละครในแคมเปญนี้ กรุณาตรวจสอบ Campaign ID หรืออัปเดต Cookie ก่อน' });
    }

    // 1. อัปเดต Runtime Memory ทันที
    process.env.CAMPAIGN_ID = cleanId;
    process.env.CHARACTER_IDS = ids.join(',');

    // 2. เขียนทับลงไฟล์ .env ถ้ามีไฟล์อยู่ (ถ้ารันบน Cloud จะอัปเดตเฉพาะใน memory ไม่ให้ crash 500)
    const persisted = tryPersistEnv({
      CAMPAIGN_ID: cleanId,
      CHARACTER_IDS: ids.join(',')
    });

    console.log(`✅ [System] Loaded campaign ${cleanId} with ${ids.length} characters (persisted: ${persisted}):`, ids);
    res.json({ success: true, campaignId: cleanId, characterIds: ids, persisted });
  } catch (error) {
    console.error('❌ Error loading campaign:', error.message);
    res.status(500).json({ error: 'ดึงข้อมูลแคมเปญไม่สำเร็จ: ' + error.message });
  }
});

app.get('/api/campaign/current', (req, res) => {
  res.json({ campaignId: process.env.CAMPAIGN_ID || '' });
});

// ============================================================
// 🛡️ Local 5e Standalone Store API, 1-Click DDB Importer & DM PIN (Phase 2)
// ============================================================
app.get('/api/local/status', (req, res) => {
  res.json({
    mode: characterStore.getMode(),
    localCount: characterStore.getCharacters().length,
    hasDmPin: !!characterStore.getEffectiveDmPin()
  });
});

app.post('/api/local/pin', requireDmPin, (req, res) => {
  const newPin = String(req.body?.newPin || '').trim();
  const out = characterStore.setDmPin(newPin);
  if (global.io) global.io.emit('campaign_update', campaignRoutes.getLatestState());
  res.json({ success: true, ...out });
});

app.post('/api/local/import-ddb', requireDmPin, async (req, res) => {
  try {
    let sourceChars = campaignRoutes.getDdbCharacters();
    if (!sourceChars || sourceChars.length === 0) {
      await campaignRoutes.pollOnce(true).catch(() => {});
      sourceChars = campaignRoutes.getDdbCharacters();
    }
    const result = characterStore.importFromDdbCharacters(sourceChars);
    if (!result.ok) return res.status(400).json({ error: result.error });
    characterStore.setMode('local');
    campaignRoutes.addCombatLogEntry(`📥 นำเข้าตัวละคร ${result.count} ตัวจาก D&D Beyond เข้าสู่โหมด Local 5e เรียบร้อย!`);
    if (global.io) global.io.emit('campaign_update', campaignRoutes.getLatestState());
    res.json({ success: true, count: result.count, mode: 'local' });
  } catch (e) {
    res.status(500).json({ error: 'นำเข้าไม่สำเร็จ: ' + e.message });
  }
});

app.post('/api/local/mode', requireDmPin, (req, res) => {
  const targetMode = req.body?.mode === 'local' ? 'local' : 'ddb';
  if (targetMode === 'local' && characterStore.getCharacters().length === 0) {
    return res.status(400).json({ error: 'ยังไม่มีตัวละครในโหมด Local กรุณากด "นำเข้าจาก D&D Beyond" ก่อน' });
  }
  characterStore.setMode(targetMode);
  if (global.io) global.io.emit('campaign_update', campaignRoutes.getLatestState());
  res.json({ success: true, mode: targetMode });
});

// === Phase 4: 5e Compendium + Character Builder / Editor / Level-Up / Export APIs ===
app.get('/api/5e/compendium', (req, res) => {
  res.json({
    classes: rules5e.CLASSES_5E,
    races: rules5e.RACES_5E,
    backgrounds: rules5e.BACKGROUNDS_5E,
    feats: rules5e.FEATS_5E,
    skills: rules5e.SKILLS_5E
  });
});

app.post('/api/local/characters', (req, res) => {
  try {
    const payload = req.body;
    if (!payload || !payload.name) return res.status(400).json({ error: 'กรุณาระบุชื่อตัวละคร' });
    const out = characterStore.upsertCharacter(payload);
    if (characterStore.getMode() !== 'local') characterStore.setMode('local');
    campaignRoutes.addCombatLogEntry(out.created
      ? `✨ สร้างตัวละครใหม่: ${out.character.name} (${out.character.classSummary})`
      : `📝 อัปเดตชีทตัวละคร: ${out.character.name} (${out.character.classSummary})`);
    if (global.io) global.io.emit('campaign_update', campaignRoutes.getLatestState());
    res.json({ success: true, ...out });
  } catch (e) {
    res.status(500).json({ error: 'บันทึกตัวละครไม่สำเร็จ: ' + e.message });
  }
});

app.post('/api/local/characters/:id/level-up', (req, res) => {
  try {
    const out = characterStore.levelUpCharacter(req.params.id, req.body || {});
    if (!out.ok) return res.status(404).json({ error: out.error });
    campaignRoutes.addCombatLogEntry(`⬆️ LEVEL UP! ${out.character.name} อัปเป็น ${out.character.classSummary} (+${out.hpGain} Max HP!)`);
    if (global.io) global.io.emit('campaign_update', campaignRoutes.getLatestState());
    res.json({ success: true, ...out });
  } catch (e) {
    res.status(500).json({ error: 'Level Up ไม่สำเร็จ: ' + e.message });
  }
});

app.delete('/api/local/characters/:id', requireDmPin, (req, res) => {
  try {
    const out = characterStore.deleteCharacter(req.params.id);
    if (!out.ok) return res.status(404).json({ error: out.error });
    campaignRoutes.addCombatLogEntry(`🗑️ ลบตัวละคร ${out.removed.name} ออกจากแคมเปญ`);
    if (global.io) global.io.emit('campaign_update', campaignRoutes.getLatestState());
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'ลบตัวละครไม่สำเร็จ: ' + e.message });
  }
});

app.get('/api/local/export', (req, res) => {
  res.setHeader('Content-Disposition', 'attachment; filename="dnd-party-backup.json"');
  res.json(characterStore.getCharacters());
});

// === Phase 3: Short Rest & Long Rest APIs (DM PIN protected for Long Rest) ===
app.post('/api/local/short-rest', (req, res) => {
  try {
    if (characterStore.getMode() !== 'local') {
      return res.status(400).json({ error: 'กรุณาเปิดโหมด LOCAL 5e ก่อนใช้งาน Short Rest ในเว็บ' });
    }
    const { charIds, includeSongOfRest, arcaneRecoveryPlan, room } = req.body || {};
    const out = restEngine.performShortRest({ charIds, includeSongOfRest: !!includeSongOfRest, arcaneRecoveryPlan });
    if (!out.ok) return res.status(400).json({ error: out.error });

    const bonusTxt = out.songOfRestRoll ? ' (Song of Rest)' : '';
    campaignRoutes.addCombatLogEntry(`🏕️ Short Rest สำเร็จ (${out.summaries.length} ตัวละคร · ฟื้น ⌊MaxHP/2⌋${bonusTxt})`);

    // รีเซ็ต Xin Zhao E / R ในห้องด้วย (1/Short Rest)
    const cleanRoom = sanitizeRoomCode(room);
    if (cleanRoom) {
      xinSkillsByRoom.set(cleanRoom, { dashUsed: false, ultUsed: false });
      io.to(cleanRoom).emit('xin_skills_update', { dashUsed: false, ultUsed: false, triggered: null });
      if (out.songOfRestRoll) {
        io.to(cleanRoom).emit('fate_dice_event', {
          charName: 'Nepya',
          kind: 'song_of_rest',
          value: out.songOfRestRoll.dieSides,
          remaining: 1,
          max: 1
        });
      } else if (out.arcaneRecoveryUsedChar) {
        io.to(cleanRoom).emit('fate_dice_event', {
          charId: out.arcaneRecoveryUsedChar.charId,
          charName: out.arcaneRecoveryUsedChar.charName,
          kind: 'arcane_recovery',
          value: out.arcaneRecoveryUsedChar.level,
          remaining: 0,
          max: 1
        });
      }
    }
    io.emit('campaign_update', campaignRoutes.getLatestState());
    res.json({ success: true, ...out });
  } catch (e) {
    res.status(500).json({ error: 'Short Rest ไม่สำเร็จ: ' + e.message });
  }
});

app.post('/api/local/long-rest', requireDmPin, (req, res) => {
  try {
    if (characterStore.getMode() !== 'local') {
      return res.status(400).json({ error: 'กรุณาเปิดโหมด LOCAL 5e ก่อนใช้งาน Long Rest ในเว็บ' });
    }
    const { charIds, room } = req.body || {};
    const out = restEngine.performLongRest({ charIds });
    if (!out.ok) return res.status(400).json({ error: out.error });

    campaignRoutes.addCombatLogEntry(`🌙 Long Rest สำเร็จ! ฟื้น HP, Spell Slots และสกิลทุกคลาสเต็ม 100% (${out.count} ตัวละคร)`);

    const cleanRoom = sanitizeRoomCode(room);
    if (cleanRoom) {
      // รีเซ็ต Xin Zhao E/R, Lucky, ถุงมือเหล็ก Calder (3/3), และ Portent (พร้อมทอยใหม่)
      xinSkillsByRoom.set(cleanRoom, { dashUsed: false, ultUsed: false });
      io.to(cleanRoom).emit('xin_skills_update', { dashUsed: false, ultUsed: false, triggered: null });

      const fMap = fateDiceByRoom.get(cleanRoom) || {};
      out.charIds.forEach(cid => {
        if (fMap[cid]) {
          fMap[cid].luckyUsed = 0;
          fMap[cid].tinkerUsed = 0;
          fMap[cid].portent = [{ value: null, used: false }, { value: null, used: false }];
        }
      });
      fateDiceByRoom.set(cleanRoom, fMap);
      io.to(cleanRoom).emit('fate_dice_init', fMap);

      io.to(cleanRoom).emit('spell_restore', {
        id: `longrest-${Date.now()}`,
        charName: 'Party Long Rest',
        totalRestored: out.count,
        levelsRestored: []
      });
    }
    io.emit('campaign_update', campaignRoutes.getLatestState());
    res.json({ success: true, ...out });
  } catch (e) {
    res.status(500).json({ error: 'Long Rest ไม่สำเร็จ: ' + e.message });
  }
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
const diceLogClearedAtByRoom = new Map(); // roomCode -> timestamp ms (ซ่อนรอยทอยเก่าก่อนเวลากดเคลียร์)
const MAX_DICE_LOG = 50;
const DDB_ROLL_MAX_AGE_MS = 8 * 60 * 60 * 1000; // ซ่อนรอยทอยเก่าจากวันก่อน (เกิน 8 ชม.) อัตโนมัติ
const seenDdbRollIds = new Set();
let ddbGameLogInitialized = false;

function getRoomDashboardLog(room) {
  if (!dashboardLogsByRoom.has(room)) dashboardLogsByRoom.set(room, []);
  return dashboardLogsByRoom.get(room);
}

// รวม log ของห้อง (ที่กดทอยเอง) + log กลางจาก D&D Beyond (เฉพาะวันนี้/หลังเวลากดเคลียร์) เรียงตามเวลา
function combinedLogForRoom(room) {
  const clearedAt = diceLogClearedAtByRoom.get(room) || 0;
  const minTime = Math.max(clearedAt, Date.now() - DDB_ROLL_MAX_AGE_MS);
  const recentDdb = ddbLog.filter(e => {
    const t = new Date(e.time).getTime();
    return Number.isFinite(t) && t >= minTime;
  });
  const merged = [...recentDdb, ...getRoomDashboardLog(room)];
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
// สำคัญ: broadcast เป็น live pop-up ('dice_rolled') เฉพาะรอยที่เพิ่งทอยจริงภายใน 2 นาทีล่าสุดเท่านั้น!
// กันปัญหารอยเก่าจากวันก่อนเด้งขึ้นมาตอนเซิร์ฟเวอร์รีสตาร์ทหรือตอน Token เพิ่งรีเฟรชเสร็จ
const DDB_LIVE_BROADCAST_MAX_AGE_MS = 2 * 60 * 1000;
function pushDdbEntry(entry, broadcast = true) {
  const entryTimeMs = new Date(entry.time).getTime();
  const ageMs = Number.isFinite(entryTimeMs) ? (Date.now() - entryTimeMs) : Infinity;
  // เก็บลง ddbLog เฉพาะรอยที่ยังไม่หมดอายุ (<= 8 ชม.)
  if (ageMs <= DDB_ROLL_MAX_AGE_MS) {
    ddbLog.push(entry);
    if (ddbLog.length > MAX_DICE_LOG) ddbLog.shift();
  }
  // ยิง live event เฉพาะตอนที่ initialized แล้ว และเป็นรอยที่เพิ่งทอยจริงภายใน 2 นาทีเท่านั้น
  if (broadcast && ageMs <= DDB_LIVE_BROADCAST_MAX_AGE_MS) {
    io.emit('dice_rolled', entry);
  }
}

function rollExpression(count, sides, modifier) {
  return quantumRng.rollExpression(count, sides, modifier);
}

function getChampionNames() {
  const latest = campaignRoutes.getLatestState();
  const chars = (latest && latest.characters) || [];
  return chars
    .filter(c => {
      if (Array.isArray(c.classes) && c.classes.length > 0) {
        return c.classes.some(cls => /fighter/i.test(cls.name || '') && /champion/i.test(cls.subclass || ''));
      }
      return /fighter/i.test(c.class || '') && /champion/i.test(c.subclass || '');
    })
    .map(c => c.name);
}

async function pollDdbGameLog(force = false) {
  const gameId = process.env.CAMPAIGN_ID;
  if (!gameId) return;
  // Smart Polling: ไม่ยิง D&D Beyond ถ้าไม่มีใครเปิดเว็บอยู่
  if (!force && (!global.io || global.io.engine.clientsCount === 0)) return;
  try {
    const entries = await characterRoutes.fetchGameLog(gameId, false, getChampionNames());
    const freshEntries = entries.filter(e => !seenDdbRollIds.has(e.id));
    freshEntries.forEach(e => seenDdbRollIds.add(e.id));

    // รอบแรกที่ดึงมาสำเร็จ (ตอน server เพิ่งเปิด/token เพิ่งพร้อม) แค่เติมประวัติเงียบๆ ไม่ broadcast/เล่นเสียง
    // และอย่าเพิ่งตั้ง ddbGameLogInitialized = true ถ้ายังดึงไม่ได้ (entries.length === 0)
    freshEntries.forEach(e => pushDdbEntry(e, ddbGameLogInitialized));
    if (entries.length > 0) {
      ddbGameLogInitialized = true;
    }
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
const owlbearUsedByRoom = new Map(); // roomCode -> boolean (Shared Command: 1 ครั้ง/รอบ)
const partyStashByRoom = new Map(); // roomCode -> { coins: { pp, gp, sp, cp }, items: [] }
const handsStateByRoom = new Map(); // roomCode -> { [charId]: { mode: '1h'|'2h', left, right, twoHand } }
const acOverridesByRoom = new Map(); // roomCode -> { [charId]: number }
const speedOverridesByRoom = new Map(); // roomCode -> { [charId]: number }
const turnEconomyByRoom = new Map(); // roomCode -> { [charId]: { action: boolean, bonus: boolean, reaction: boolean } } (true = จ่ายแล้ว)
const activeSpellByRoom = new Map(); // roomCode -> { [charId]: { name, level, school, concentration, charClass } }
const spellPrepByRoom = new Map(); // roomCode -> { [charId]: { [spellNameLower]: boolean } } (override prepared state)
const fateDiceByRoom = new Map(); // roomCode -> { [charId]: { luckyUsed: number, portent: [{ value, used }, { value, used }] } }
const shieldBuffByRoom = new Map(); // roomCode -> { [charId]: boolean } (Arcane Shield +5 AC aura)
const familiarByRoom = new Map(); // roomCode -> { [charId]: { familiarId, spiritType, customName } }
const rageStateByRoom = new Map(); // roomCode -> { [charId]: { used, max, active } }
const xinSkillsByRoom = new Map(); // roomCode -> { dashUsed: boolean, ultUsed: boolean }
const MAX_TRACKER_COMBATANTS = 60;

function sanitizeStashState(payload) {
  if (!payload || typeof payload !== 'object') return null;
  const c = payload.coins || {};
  const clampCoin = (v) => Math.max(0, Math.min(9999999, parseInt(v, 10) || 0));
  const rawItems = Array.isArray(payload.items) ? payload.items.slice(0, 100) : [];
  const items = rawItems
    .filter(it => it && String(it.name || '').trim())
    .map(it => ({
      id: String(it.id || `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`).slice(0, 40),
      name: String(it.name).trim().slice(0, 80),
      qty: Math.max(1, Math.min(9999, parseInt(it.qty, 10) || 1)),
      note: String(it.note || '').trim().slice(0, 80)
    }));
  return {
    coins: {
      pp: clampCoin(c.pp),
      gp: clampCoin(c.gp),
      sp: clampCoin(c.sp),
      cp: clampCoin(c.cp)
    },
    items
  };
}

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
      if (currentData && currentData.characters && currentData.characters.length > 0) {
        socket.emit('campaign_update', currentData);
      } else if (process.env.CHARACTER_IDS || process.env.CAMPAIGN_ID) {
        // Smart Polling: ถ้ายังไม่มีข้อมูลแคชและเพิ่งมีคนเข้าห้อง ให้ดึงทันทีไม่ต้องรอรอบ
        campaignRoutes.pollOnce().catch(() => {});
      }
      socket.emit('dice_log_init', combinedLogForRoom(room));
      if (!ddbGameLogInitialized && process.env.CAMPAIGN_ID) {
        pollDdbGameLog(true).catch(() => {});
      }
      // ส่งสถานะ Initiative Tracker ล่าสุดของห้องนี้ให้คนที่เพิ่งเข้ามา (หรือ [] ถ้ายังไม่มีใครตั้งอะไรไว้)
      socket.emit('tracker_init', getRoomTrackerState(room));
      socket.emit('owlbear_state', { used: !!owlbearUsedByRoom.get(room) });
      socket.emit('stash_init', partyStashByRoom.get(room) || null);
      socket.emit('hands_init', handsStateByRoom.get(room) || {});
      socket.emit('ac_overrides_init', acOverridesByRoom.get(room) || {});
      socket.emit('speed_overrides_init', speedOverridesByRoom.get(room) || {});
      socket.emit('turn_economy_init', turnEconomyByRoom.get(room) || {});
      socket.emit('active_spells_init', activeSpellByRoom.get(room) || {});
      socket.emit('spell_prep_init', spellPrepByRoom.get(room) || {});
      socket.emit('fate_dice_init', fateDiceByRoom.get(room) || {});
      socket.emit('shield_buff_init', shieldBuffByRoom.get(room) || {});
      socket.emit('familiar_init', familiarByRoom.get(room) || {});
      socket.emit('rage_init', rageStateByRoom.get(room) || {});
      socket.emit('xin_skills_init', xinSkillsByRoom.get(room) || { dashUsed: false, ultUsed: false });
      socket.emit('auth_status', characterRoutes.getAuthStatus());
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
      const advMode = ['adv', 'disadv'].includes(payload?.advMode) ? payload.advMode : null;

      if (![4, 6, 8, 10, 12, 20, 100].includes(sides)) return;

      let rolls, total, rngSource, expr;
      if (sides === 20 && count === 1 && advMode) {
        // Advantage / Disadvantage: roll 2d20 via Quantum RNG and pick higher/lower!
        const res2 = rollExpression(2, 20, 0);
        const kept = advMode === 'adv' ? Math.max(res2.rolls[0], res2.rolls[1]) : Math.min(res2.rolls[0], res2.rolls[1]);
        rolls = [kept];
        total = kept + modifier;
        rngSource = res2.rngSource;
        const modStr = modifier ? (modifier > 0 ? `+${modifier}` : modifier) : '';
        expr = `2d20${advMode === 'adv' ? 'kh1' : 'kl1'}${modStr} [${res2.rolls[0]}, ${res2.rolls[1]}]`;
      } else {
        const res1 = rollExpression(count, sides, modifier);
        rolls = res1.rolls;
        total = res1.total;
        rngSource = res1.rngSource;
        expr = `${count}d${sides}${modifier ? (modifier > 0 ? `+${modifier}` : modifier) : ''}`;
      }
      const isNat20 = sides === 20 && count === 1 && rolls[0] === 20;
      const isChampionCrit = characterRoutes.isChampionAttackCrit(roller, label, '', sides, count, rolls, getChampionNames());
      const isCrit = isNat20 || isChampionCrit;
      const isFumble = sides === 20 && count === 1 && rolls[0] === 1;
      const maxDieCount = (sides > 0 && sides !== 20)
        ? rolls.filter(v => v === sides).length
        : 0;
      const isMaxRoll = maxDieCount > 0;

      const entry = {
        id: `dash-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        source: 'dashboard',
        rngSource,
        roller, label,
        time: new Date().toISOString(),
        isCrit, isChampionCrit, isFumble, isMaxRoll,
        clientRollId,
        rolls: [{ expr, sides, total, values: rolls, isCrit, isChampionCrit, isFumble, isMaxRoll, maxDieCount }]
      };

      pushDashboardEntry(room, entry);
    } catch (e) {
      console.error('Error handling roll_dice:', e.message);
    }
  });

  // DM กด "เคลียร์" หน้าประวัติทอยเต๋า — เคลียร์ทั้งรอยทอยในเว็บและซ่อนรอยเก่าจาก D&D Beyond ก่อนเวลานี้ในห้องนี้
  socket.on('clear_dice_log', () => {
    try {
      const room = socket.data.room;
      if (!room) return;
      dashboardLogsByRoom.set(room, []);
      diceLogClearedAtByRoom.set(room, Date.now());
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
      const prev = trackerStateByRoom.get(room);
      trackerStateByRoom.set(room, state);
      socket.to(room).emit('tracker_update', state);

      // เมื่อขึ้นรอบใหม่ (roundNumber เปลี่ยน) รีเซ็ตสิทธิ์น้อง Owlbear และ Action/Bonus/Reaction ของทุกคนให้อัตโนมัติ
      if (prev && state.roundNumber !== prev.roundNumber) {
        if (owlbearUsedByRoom.get(room)) {
          owlbearUsedByRoom.set(room, false);
          io.to(room).emit('owlbear_state', { used: false });
        }
        turnEconomyByRoom.set(room, {});
        io.to(room).emit('turn_economy_init', {});
      }
    } catch (e) {
      console.error('Error handling tracker_update:', e.message);
    }
  });

  // ทดสอบยิงผลทอย Nat 1 / Champion 19 (Attack) / Nat 20 ไปที่ OBS Overlay ในห้องเดียวกัน
  socket.on('test_crit_roll', (payload) => {
    try {
      const room = socket.data.room;
      if (!room) return;
      const kind = String(payload?.kind || '20');
      let entry;
      if (kind === '1') {
        entry = {
          id: `test-${Date.now()}-1`,
          source: 'dashboard',
          roller: 'Chara (Test)',
          label: 'Stealth Check',
          time: new Date().toISOString(),
          isCrit: false, isChampionCrit: false, isFumble: true, isMaxRoll: false,
          rolls: [{ expr: '1d20+2', sides: 20, total: 3, values: [1], isCrit: false, isChampionCrit: false, isFumble: true, isMaxRoll: false, maxDieCount: 0 }]
        };
      } else if (kind === '19') {
        entry = {
          id: `test-${Date.now()}-19`,
          source: 'dashboard',
          roller: 'Xin Zhao (Test)',
          label: 'Spear · Attack',
          time: new Date().toISOString(),
          isCrit: true, isChampionCrit: true, isFumble: false, isMaxRoll: false,
          rolls: [{ expr: '1d20+6', sides: 20, total: 25, values: [19], rollType: 'to hit', isCrit: true, isChampionCrit: true, isFumble: false, isMaxRoll: false, maxDieCount: 0 }]
        };
      } else if (kind === 'max') {
        entry = {
          id: `test-${Date.now()}-max`,
          source: 'dashboard',
          roller: 'CharV (Test)',
          label: 'Greataxe Damage',
          time: new Date().toISOString(),
          isCrit: false, isChampionCrit: false, isFumble: false, isMaxRoll: true,
          rolls: [{ expr: '2d12+4', sides: 12, total: 23, values: [12, 7], rollType: 'damage', isCrit: false, isChampionCrit: false, isFumble: false, isMaxRoll: true, maxDieCount: 1 }]
        };
      } else {
        entry = {
          id: `test-${Date.now()}-20`,
          source: 'dashboard',
          roller: 'CharV (Test)',
          label: 'Greataxe · Attack',
          time: new Date().toISOString(),
          isCrit: true, isChampionCrit: false, isFumble: false, isMaxRoll: false,
          rolls: [{ expr: '1d20+6', sides: 20, total: 26, values: [20], rollType: 'to hit', isCrit: true, isChampionCrit: false, isFumble: false, isMaxRoll: false, maxDieCount: 0 }]
        };
      }
      // ยิงตรงเข้าห้อง (OBS Overlay ที่ต่อ ?room=... จะเด้ง 3D Alert + เสียงทันที โดยไม่รกประวัติถาวร)
      io.to(room).emit('dice_rolled', entry);
    } catch (e) {
      console.error('Error handling test_crit_roll:', e.message);
    }
  });

  // สกิลเฉพาะตัวของ Xin Zhao (ID 157476494) ซิงค์สถานะ พร้อมใช้ (สี) / ใช้แล้ว (สีเทา) ทั้งห้อง + ยิงอนิเมชั่น E / R
  socket.on('xin_skills_toggle', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload) return;
      const cur = xinSkillsByRoom.get(room) || { dashUsed: false, ultUsed: false };
      const next = {
        dashUsed: payload.dashUsed !== undefined ? !!payload.dashUsed : cur.dashUsed,
        ultUsed: payload.ultUsed !== undefined ? !!payload.ultUsed : cur.ultUsed
      };
      let triggered = null;
      if (!cur.dashUsed && next.dashUsed) triggered = 'E';
      else if (!cur.ultUsed && next.ultUsed) triggered = 'R';
      xinSkillsByRoom.set(room, next);
      io.to(room).emit('xin_skills_update', { ...next, triggered });
    } catch (e) {
      console.error('Error handling xin_skills_toggle:', e.message);
    }
  });

  // Barbarian Rage Slots + Fire Border + 3D Fury / Zen Restore Alert (ซิงค์ทั้ง Web + OBS)
  socket.on('rage_update', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId) return;
      const charId = String(payload.charId).slice(0, 40);
      const max = Math.max(1, Math.min(20, parseInt(payload.max, 10) || 3));
      const used = Math.max(0, Math.min(max, parseInt(payload.used, 10) || 0));
      const active = !!payload.active;
      const action = String(payload.action || 'sync'); // 'rage' | 'calm' | 'restore' | 'sync'

      if (!rageStateByRoom.has(room)) rageStateByRoom.set(room, {});
      rageStateByRoom.get(room)[charId] = { used, max, active };

      io.to(room).emit('rage_update', {
        charId,
        charName: String(payload.charName || 'Barbarian').slice(0, 60),
        used,
        max,
        remaining: Math.max(0, max - used),
        active,
        action
      });
    } catch (e) {
      console.error('Error handling rage_update:', e.message);
    }
  });

  // ของที่ตัวละครถืออยู่ในมือ (ซ้าย / ขวา / สองมือ) + แจ้งเตือน -1 Action เมื่อสลับอาวุธ
  socket.on('hands_update', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId || !payload.hands) return;
      const charId = String(payload.charId).slice(0, 40);
      const h = payload.hands;
      const clean = {
        mode: h.mode === '2h' ? '2h' : '1h',
        left: String(h.left || '').trim().slice(0, 80),
        right: String(h.right || '').trim().slice(0, 80),
        twoHand: String(h.twoHand || '').trim().slice(0, 80)
      };
      if (!handsStateByRoom.has(room)) handsStateByRoom.set(room, {});
      handsStateByRoom.get(room)[charId] = clean;

      io.to(room).emit('hands_update', {
        charId,
        charName: String(payload.charName || 'Adventurer').slice(0, 60),
        hands: clean,
        swapped: !!payload.swapped,
        costAction: !!payload.costAction
      });
    } catch (e) {
      console.error('Error handling hands_update:', e.message);
    }
  });

  // ซิงค์ของที่ถือในมือทั้งปาร์ตี้เข้าห้อง (ใช้เมื่อเซิร์ฟเวอร์รีสตาร์ทใหม่แล้ว client มีค่าเดิมในเครื่อง)
  socket.on('hands_sync_all', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || typeof payload !== 'object') return;
      const existing = handsStateByRoom.get(room);
      if (existing && Object.keys(existing).length > 0) return; // ห้องมีข้อมูลกลางอยู่แล้ว ไม่เขียนทับ
      const cleanMap = {};
      Object.entries(payload).slice(0, 30).forEach(([cid, h]) => {
        if (!h || typeof h !== 'object') return;
        const cleanCid = String(cid).slice(0, 40);
        cleanMap[cleanCid] = {
          mode: h.mode === '2h' ? '2h' : '1h',
          left: String(h.left || '').trim().slice(0, 80),
          right: String(h.right || '').trim().slice(0, 80),
          twoHand: String(h.twoHand || '').trim().slice(0, 80)
        };
      });
      if (Object.keys(cleanMap).length === 0) return;
      handsStateByRoom.set(room, cleanMap);
      socket.to(room).emit('hands_init', cleanMap);
    } catch (e) {
      console.error('Error handling hands_sync_all:', e.message);
    }
  });

  // ซิงค์ค่าแก้ AC เอง (Manual AC Override) ภายในห้องเดียวกันเท่านั้น
  socket.on('ac_override_update', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId) return;
      const charId = String(payload.charId).slice(0, 40);
      if (!acOverridesByRoom.has(room)) acOverridesByRoom.set(room, {});
      const map = acOverridesByRoom.get(room);
      if (payload.ac === null || payload.ac === undefined || payload.ac === '') {
        delete map[charId];
      } else {
        const n = parseInt(payload.ac, 10);
        if (!Number.isFinite(n) || n < 0 || n > 99) return;
        map[charId] = n;
      }
      io.to(room).emit('ac_overrides_init', map);
    } catch (e) {
      console.error('Error handling ac_override_update:', e.message);
    }
  });

  // ซิงค์ค่าแก้ Speed เอง (Manual Speed Override) ภายในห้องเดียวกันเท่านั้น (Web + OBS Party HUD)
  socket.on('speed_override_update', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId) return;
      const charId = String(payload.charId).slice(0, 40);
      if (!speedOverridesByRoom.has(room)) speedOverridesByRoom.set(room, {});
      const map = speedOverridesByRoom.get(room);
      if (payload.speed === null || payload.speed === undefined || payload.speed === '') {
        delete map[charId];
      } else {
        const n = parseInt(payload.speed, 10);
        if (!Number.isFinite(n) || n < 0 || n > 300) return;
        map[charId] = n;
      }
      io.to(room).emit('speed_overrides_init', map);
    } catch (e) {
      console.error('Error handling speed_override_update:', e.message);
    }
  });

  // ซิงค์สถานะการจ่าย Action / Bonus Action / Reaction (Manual) ภายในห้องเดียวกัน (Web + OBS Party HUD)
  socket.on('turn_economy_update', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || typeof payload !== 'object') return;
      if (payload.resetAll) {
        turnEconomyByRoom.set(room, {});
        io.to(room).emit('turn_economy_init', {});
        return;
      }
      if (!payload.charId) return;
      const charId = String(payload.charId).slice(0, 40);
      if (!turnEconomyByRoom.has(room)) turnEconomyByRoom.set(room, {});
      const map = turnEconomyByRoom.get(room);
      const next = {
        action: !!payload.action,
        bonus: !!payload.bonus,
        reaction: !!payload.reaction
      };
      if (!next.action && !next.bonus && !next.reaction) {
        delete map[charId];
      } else {
        map[charId] = next;
      }
      io.to(room).emit('turn_economy_init', map);

      // ส่ง Pop-up Alert แจ้งเตือนตอนจ่ายหรือคืน Action / Bonus Action / Reaction ให้ทุกคนในห้อง (Web + OBS)
      const slot = ['action', 'bonus', 'reaction'].includes(payload.slot) ? payload.slot : null;
      const resetChar = !!payload.resetChar;
      if (slot || resetChar) {
        io.to(room).emit('turn_economy_event', {
          charId,
          charName: String(payload.charName || 'Adventurer').slice(0, 60),
          slot,
          isUsed: slot ? !!next[slot] : false,
          resetChar
        });
      }
    } catch (e) {
      console.error('Error handling turn_economy_update:', e.message);
    }
  });

  // เลือกร่ายเวทจริงจากรายการเวทใน D&D Beyond -> กติกา D&D 5e Concentration:
  // - ถ้าร่ายเวท Concentration ใหม่ -> แทนที่ Concentration เดิมทันที
  // - ถ้าร่ายเวทที่ไม่ใช่ Concentration -> คงเวท Concentration เดิมไว้ไม่ให้หาย (แต่ยังเล่น 3D + เสียงของเวทใหม่)
  socket.on('cast_named_spell', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId || !payload.spellName) return;
      const charId = String(payload.charId).slice(0, 40);
      const spellObj = {
        charId,
        charName: String(payload.charName || 'Spellcaster').slice(0, 60),
        charClass: String(payload.charClass || '').slice(0, 60),
        spellName: String(payload.spellName).trim().slice(0, 80),
        level: Math.max(0, Math.min(9, parseInt(payload.level, 10) || 0)),
        school: String(payload.school || 'Evocation').trim().slice(0, 30),
        concentration: !!payload.concentration
      };
      if (!activeSpellByRoom.has(room)) activeSpellByRoom.set(room, {});
      const roomMap = activeSpellByRoom.get(room);
      const prev = roomMap[charId];
      // เก็บ/แทนที่บนการ์ดเฉพาะเมื่อเวทใหม่เป็น Concentration หรือยังไม่มี Concentration ค้างอยู่
      if (spellObj.concentration) {
        roomMap[charId] = spellObj;
        io.to(room).emit('active_spells_init', roomMap);
      } else if (!prev || !prev.concentration) {
        // ไม่ได้ถือ Concentration อยู่: ไม่ต้องค้างป้ายบนการ์ด (หรือถ้าอยากให้เห็นเฉพาะ Concentration ก็ไม่เขียนทับ)
        // ลบป้าย non-concentration เก่าออกถ้ามี เพื่อให้ป้ายบนการ์ดหมายถึง Concentration ที่กำลังถืออยู่จริงๆ
        if (prev && !prev.concentration) {
          delete roomMap[charId];
          io.to(room).emit('active_spells_init', roomMap);
        }
      }
      io.to(room).emit('named_spell_cast', spellObj);

      // ถ้าร่ายเวท "Shield" -> เปิดออร่าโล่กันเวท (+5 AC) ให้อัตโนมัติทั้งเว็บและ OBS Party HUD
      if (/^\s*shield\s*$/i.test(spellObj.spellName)) {
        if (!shieldBuffByRoom.has(room)) shieldBuffByRoom.set(room, {});
        shieldBuffByRoom.get(room)[charId] = true;
        io.to(room).emit('shield_buff_init', shieldBuffByRoom.get(room));
      }
    } catch (e) {
      console.error('Error handling cast_named_spell:', e.message);
    }
  });

  // เปิด/ปิดออร่าโล่กันเวท Shield (+5 AC) แบบซิงค์ทั้งห้อง (Web + OBS)
  socket.on('shield_buff_toggle', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId) return;
      const charId = String(payload.charId).slice(0, 40);
      if (!shieldBuffByRoom.has(room)) shieldBuffByRoom.set(room, {});
      const map = shieldBuffByRoom.get(room);
      if (payload.active) map[charId] = true;
      else delete map[charId];
      io.to(room).emit('shield_buff_init', map);
    } catch (e) {
      console.error('Error handling shield_buff_toggle:', e.message);
    }
  });

  socket.on('clear_named_spell', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId) return;
      const charId = String(payload.charId).slice(0, 40);
      if (activeSpellByRoom.has(room)) {
        delete activeSpellByRoom.get(room)[charId];
        io.to(room).emit('active_spells_init', activeSpellByRoom.get(room));
      }
    } catch (e) {
      console.error('Error handling clear_named_spell:', e.message);
    }
  });

  // ซิงค์การลากสลับเวทที่เตรียม (Prepared ↔ Unprepared) สำหรับคลาสสายเตรียมเวท (Wizard/Cleric/Artificer/Druid/Paladin)
  socket.on('spell_prep_update', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId) return;
      const charId = String(payload.charId).slice(0, 40);
      if (!spellPrepByRoom.has(room)) spellPrepByRoom.set(room, {});
      const map = spellPrepByRoom.get(room);
      if (payload.reset) {
        delete map[charId];
      } else if (payload.overrides && typeof payload.overrides === 'object') {
        const clean = {};
        Object.entries(payload.overrides).slice(0, 120).forEach(([k, v]) => {
          clean[String(k).toLowerCase().slice(0, 80)] = !!v;
        });
        map[charId] = clean;
      }
      io.to(room).emit('spell_prep_init', map);
    } catch (e) {
      console.error('Error handling spell_prep_update:', e.message);
    }
  });

  // ซิงค์ Lucky Feat (Luck Points) & Wizard Divination (Portent Dice 2 ลูก) ภายในห้องเดียวกัน + แจ้งเตือน OBS
  socket.on('fate_dice_update', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId) return;
      const charId = String(payload.charId).slice(0, 40);
      if (!fateDiceByRoom.has(room)) fateDiceByRoom.set(room, {});
      const map = fateDiceByRoom.get(room);
      const prev = map[charId] || { luckyUsed: 0, portent: [{ value: null, used: false }, { value: null, used: false }] };
      const st = payload.state || {};
      const clampD20 = (v) => {
        if (v === null || v === undefined || v === '') return null;
        const n = parseInt(v, 10);
        return Number.isFinite(n) ? Math.max(1, Math.min(20, n)) : null;
      };
      const cleanPortent = Array.isArray(st.portent)
        ? [0, 1].map(i => ({
            value: clampD20(st.portent[i]?.value),
            used: !!st.portent[i]?.used
          }))
        : prev.portent;
      const clampOptInt = (v, maxV) => {
        if (v === null || v === undefined || v === '') return null;
        const n = parseInt(v, 10);
        return Number.isFinite(n) ? Math.max(0, Math.min(maxV, n)) : null;
      };
      const cleanState = {
        luckyUsed: Math.max(0, Math.min(6, parseInt(st.luckyUsed, 10) || 0)),
        tinkerUsed: Math.max(0, Math.min(3, parseInt(st.tinkerUsed, 10) || 0)),
        sorceryUsed: clampOptInt(st.sorceryUsed, 20),
        arcaneRecoveryUsed: clampOptInt(st.arcaneRecoveryUsed, 1),
        inspirationUsed: clampOptInt(st.inspirationUsed, 10),
        portent: cleanPortent
      };
      map[charId] = cleanState;
      io.to(room).emit('fate_dice_init', map);

      if (payload.event && payload.event.kind) {
        io.to(room).emit('fate_dice_event', {
          charId,
          charName: String(payload.charName || 'Adventurer').slice(0, 60),
          kind: String(payload.event.kind).slice(0, 30),
          value: clampD20(payload.event.value),
          remaining: parseInt(payload.event.remaining, 10) || 0,
          max: parseInt(payload.event.max, 10) || 3
        });
      }
    } catch (e) {
      console.error('Error handling fate_dice_update:', e.message);
    }
  });

  // กองกลางปาร์ตี้ (Party Treasury & Shared Loot) ซิงค์ทุกคนในห้อง
  socket.on('stash_update', (payload) => {
    try {
      const room = socket.data.room;
      if (!room) return;
      const state = sanitizeStashState(payload);
      if (!state) return;
      partyStashByRoom.set(room, state);
      socket.to(room).emit('stash_update', state);
    } catch (e) {
      console.error('Error handling stash_update:', e.message);
    }
  });

  // ซิงค์สัตว์อัญเชิญ Find Familiar (เลือกสัตว์ 5e + ประเภทวิญญาณ Fey/Celestial/Fiend) ภายในห้องเดียวกัน (Web + OBS)
  socket.on('familiar_update', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId) return;
      const charId = String(payload.charId).slice(0, 40);
      if (!familiarByRoom.has(room)) familiarByRoom.set(room, {});
      const map = familiarByRoom.get(room);
      if (payload.dismiss || !payload.familiarId) {
        delete map[charId];
      } else {
        const spiritRaw = String(payload.spiritType || 'Fey');
        const spiritType = ['Fey', 'Celestial', 'Fiend'].includes(spiritRaw) ? spiritRaw : 'Fey';
        map[charId] = {
          familiarId: String(payload.familiarId).toLowerCase().slice(0, 30),
          spiritType,
          customName: String(payload.customName || '').trim().slice(0, 40)
        };
      }
      io.to(room).emit('familiar_init', map);
    } catch (e) {
      console.error('Error handling familiar_update:', e.message);
    }
  });

  // ============================================================
  // ⚔️ Local 5e Interactive Mutations (HP, Spell Slots, Class Resources, Death Saves, Conditions)
  // ============================================================
  socket.on('local_hp_update', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId) return;
      if (characterStore.getMode() !== 'local') return;
      const res = characterStore.updateHp(payload.charId, payload);
      if (!res) return;
      const diff = res.newHp - res.oldHp;
      if (diff !== 0) {
        campaignRoutes.addCombatLogEntry(diff < 0
          ? `🩸 ${res.char.name} took ${Math.abs(diff)} damage (${res.newHp}/${res.char.maxHp} HP)`
          : `💚 ${res.char.name} healed ${diff} HP (${res.newHp}/${res.char.maxHp} HP)`);
      }
      io.emit('campaign_update', campaignRoutes.getLatestState());
    } catch (e) {
      console.error('Error handling local_hp_update:', e.message);
    }
  });

  socket.on('local_spell_slot_toggle', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId) return;
      if (characterStore.getMode() !== 'local') return;
      const res = characterStore.toggleSpellSlot(payload.charId, payload.level, payload.pipIndex);
      if (!res) return;
      if (res.isSpending) {
        campaignRoutes.addCombatLogEntry(`✨ ${res.char.name} cast a Level ${res.level} Spell (${res.remaining}/${res.max} left)`);
        io.to(room).emit('spell_cast', {
          id: `spell-${Date.now()}-${res.char.id}-${res.level}`,
          charId: res.char.id,
          charName: res.char.name,
          className: res.char.class || '',
          level: res.level,
          remaining: res.remaining,
          max: res.max
        });
      } else {
        campaignRoutes.addCombatLogEntry(`💧 ${res.char.name} restored Level ${res.level} Spell Slot (${res.remaining}/${res.max})`);
        io.to(room).emit('spell_restore', {
          id: `mana-${Date.now()}-${res.char.id}`,
          charId: res.char.id,
          charName: res.char.name,
          totalRestored: 1,
          levelsRestored: [res.level]
        });
      }
      io.emit('campaign_update', campaignRoutes.getLatestState());
    } catch (e) {
      console.error('Error handling local_spell_slot_toggle:', e.message);
    }
  });

  socket.on('local_class_res_toggle', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId || !payload.resKey) return;
      if (characterStore.getMode() !== 'local') return;
      const res = characterStore.toggleClassResource(payload.charId, payload.resKey, payload.pipIndex);
      if (!res) return;
      const c = res.char;
      const k = res.resKey;

      if (k === 'rage') {
        campaignRoutes.addCombatLogEntry(res.isSpending
          ? `🔥 ${c.name} entered RAGE! (${res.remaining}/${res.max} left)`
          : `🌿 ${c.name} restored Rage (${res.remaining}/${res.max})`);
        io.to(room).emit('rage_update', {
          charId: String(c.id), charName: c.name, used: res.used, max: res.max,
          remaining: res.remaining, active: res.isSpending, action: res.isSpending ? 'rage' : 'restore'
        });
      } else if (k === 'actionSurge' || k === 'secondWind') {
        const skill = k === 'actionSurge' ? 'action_surge' : 'second_wind';
        campaignRoutes.addCombatLogEntry(res.isSpending
          ? `⚡ ${c.name} used ${k === 'actionSurge' ? 'ACTION SURGE' : 'SECOND WIND'}! (${res.remaining}/${res.max} left)`
          : `✨ ${c.name} restored ${k === 'actionSurge' ? 'Action Surge' : 'Second Wind'}`);
        io.to(room).emit('fighter_skill', {
          charId: String(c.id), charName: c.name, skill,
          action: res.isSpending ? 'use' : 'restore', remaining: res.remaining, max: res.max
        });
      } else {
        const kindMap = {
          sorceryPoints: res.isSpending ? 'sorcery' : 'sorcery_restore',
          arcaneRecovery: res.isSpending ? 'arcane_recovery' : 'arcane_recovery_restore',
          bardicInspiration: res.isSpending ? 'inspiration' : 'inspiration_restore',
          channelDivinity: res.isSpending ? 'channel_divinity' : 'channel_divinity_restore'
        };
        const valMap = {
          arcaneRecovery: c.ddbClassResources?.arcaneRecovery?.maxSlotLevels || 3,
          bardicInspiration: c.ddbClassResources?.bardicInspiration?.dieSides || 8,
          channelDivinity: c.ddbClassResources?.channelDivinity?.healPool || 25
        };
        const evKind = kindMap[k];
        if (evKind) {
          io.to(room).emit('fate_dice_event', {
            charId: String(c.id), charName: c.name, kind: evKind,
            value: valMap[k] || null, remaining: res.remaining, max: res.max
          });
        }
      }
      io.emit('campaign_update', campaignRoutes.getLatestState());
    } catch (e) {
      console.error('Error handling local_class_res_toggle:', e.message);
    }
  });

  socket.on('local_death_save_update', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId) return;
      if (characterStore.getMode() !== 'local') return;
      const res = characterStore.updateDeathSaves(payload.charId, payload);
      if (res) io.emit('campaign_update', campaignRoutes.getLatestState());
    } catch (e) {
      console.error('Error handling local_death_save_update:', e.message);
    }
  });

  socket.on('local_condition_toggle', (payload) => {
    try {
      const room = socket.data.room;
      if (!room || !payload || !payload.charId || !payload.condition) return;
      if (characterStore.getMode() !== 'local') return;
      const res = characterStore.toggleCondition(payload.charId, payload.condition);
      if (res) io.emit('campaign_update', campaignRoutes.getLatestState());
    } catch (e) {
      console.error('Error handling local_condition_toggle:', e.message);
    }
  });

  // น้อง Owlbear Shared Command (1 ครั้ง/รอบ) — ซิงค์สถานะใช้สิทธิ์ให้ทุกคนในห้อง (+ เล่นอนิเมชั่น 3D เมื่อสั่งออกศึก)
  socket.on('owlbear_toggle', (payload) => {
    try {
      const room = socket.data.room;
      if (!room) return;
      const used = !!(payload && payload.used);
      owlbearUsedByRoom.set(room, used);
      io.to(room).emit('owlbear_state', { used, triggered: used });
    } catch (e) {
      console.error('Error handling owlbear_toggle:', e.message);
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