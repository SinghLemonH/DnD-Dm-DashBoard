const express = require('express');
const axios = require('axios');
const characterModule = require('./character');
const characterStore = require('../services/characterStore');
const router = express.Router();

let cachedCampaignState = [];
let cachedPartyInventory = { coins: { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 }, items: [] };
let combatLog = [{ id: 1, round: 'System', text: 'Dashboard initialized' }];
let logIdCounter = 2;

// ดึงรายชื่อ Character ID ทั้งหมดจากหน้าแคมเปญ D&D Beyond
// (D&D Beyond ไม่มี public API สำหรับดึงรายชื่อตัวละครในแคมเปญโดยตรง
//  จึงต้องดึงหน้า HTML ของแคมเปญมา parse หาลิงก์ /characters/{id} แทน)
async function fetchCampaignCharacterIds(campaignId) {
  const response = await axios.get(`https://www.dndbeyond.com/campaigns/${campaignId}`, {
    headers: {
      'Cookie': process.env.DDB_COOKIE,
      'User-Agent': 'Mozilla/5.0'
    }
  });

  const html = response.data;
  if (typeof html !== 'string') {
    throw new Error('ไม่สามารถอ่านหน้าแคมเปญได้ (อาจต้องอัปเดต Cookie ก่อน)');
  }

  // ลิงก์ตัวละครในหน้าแคมเปญจะอยู่ในรูปแบบ /characters/12345678 หรือ /profile/xxx/characters/12345678
  const matches = [...html.matchAll(/\/characters\/(\d+)/g)].map(m => m[1]);
  const uniqueIds = [...new Set(matches)];

  return uniqueIds;
}

function getLatestState() {
  const mode = characterStore.getMode();
  const localChars = characterStore.getCharacters();
  const useLocal = mode === 'local' && localChars.length > 0;
  return {
    characters: useLocal ? localChars : cachedCampaignState,
    partyInventory: cachedPartyInventory,
    combatLog: combatLog,
    dataMode: useLocal ? 'local' : 'ddb',
    localCount: localChars.length,
    hasDmPin: !!characterStore.getEffectiveDmPin()
  };
}

function processStateDiff(oldState, newState) {
  if (!oldState || oldState.length === 0) return;

  newState.forEach(newChar => {
    const oldChar = oldState.find(c => c.id === newChar.id);
    if (oldChar) {
      if (newChar.hp < oldChar.hp) {
        const dmg = oldChar.hp - newChar.hp;
        addCombatLogEntry(`💥 ${newChar.name} takes ${dmg} damage!`);
      }
      else if (newChar.hp > oldChar.hp) {
        const heal = newChar.hp - oldChar.hp;
        addCombatLogEntry(`💚 ${newChar.name} is healed for +${heal} HP.`);
      }
      
      if (newChar.conditions.length > oldChar.conditions.length) {
        const added = newChar.conditions.filter(x => !oldChar.conditions.includes(x));
        if (added.length > 0) {
          addCombatLogEntry(`⚠️ ${newChar.name} is now affected by [${added.join(', ')}]`);
        }
      }

      // ตรวจจับการใช้ Spell Slot (used เพิ่ม) และฟื้นฟู Spell Slot (used ลด เช่น Short/Long Rest)
      const oldSlots = Array.isArray(oldChar.ddbSpellSlots) ? oldChar.ddbSpellSlots : [];
      const newSlots = Array.isArray(newChar.ddbSpellSlots) ? newChar.ddbSpellSlots : [];
      let totalRestored = 0;
      const levelsRestored = [];

      newSlots.forEach(ns => {
        const os = oldSlots.find(s => s.level === ns.level && !!s.isPact === !!ns.isPact);
        if (!os) return;
        if (ns.used > os.used) {
          const slotLabel = ns.isPact ? `Pact Lv.${ns.level}` : `Level ${ns.level}`;
          addCombatLogEntry(`✨ ${newChar.name} cast a ${slotLabel} spell! (${ns.remaining}/${ns.max} left)`);
          if (global.io) {
            global.io.emit('spell_cast', {
              id: `spell-${Date.now()}-${newChar.id}-${ns.level}`,
              charId: newChar.id,
              charName: newChar.name,
              className: newChar.class || '',
              level: ns.level,
              isPact: !!ns.isPact,
              remaining: ns.remaining,
              max: ns.max,
              time: new Date().toISOString()
            });
          }
        } else if (ns.used < os.used) {
          const diff = os.used - ns.used;
          totalRestored += diff;
          levelsRestored.push(ns.level);
        }
      });

      if (totalRestored > 0) {
        addCombatLogEntry(`💧 ${newChar.name} restored ${totalRestored} spell slot(s) (Lv.${levelsRestored.join(', ')})`);
        if (global.io) {
          global.io.emit('spell_restore', {
            id: `mana-${Date.now()}-${newChar.id}`,
            charId: newChar.id,
            charName: newChar.name,
            totalRestored,
            levelsRestored,
            time: new Date().toISOString()
          });
        }
      }

      // ตรวจจับ Barbarian Rage Slot จริงจาก D&D Beyond (กดติ๊กใช้ Rage หรือเอาติ๊กออก/Long Rest)
      if (oldChar.ddbRage && newChar.ddbRage) {
        if (newChar.ddbRage.used > oldChar.ddbRage.used) {
          addCombatLogEntry(`🔥 ${newChar.name} entered RAGE! (${newChar.ddbRage.remaining}/${newChar.ddbRage.max} left)`);
          if (global.io) {
            global.io.emit('rage_update', {
              charId: String(newChar.id),
              charName: newChar.name,
              used: newChar.ddbRage.used,
              max: newChar.ddbRage.max,
              remaining: newChar.ddbRage.remaining,
              active: true,
              action: 'rage',
              source: 'ddb'
            });
          }
        } else if (newChar.ddbRage.used < oldChar.ddbRage.used) {
          addCombatLogEntry(`🌿 ${newChar.name} restored Rage slot(s) (${newChar.ddbRage.remaining}/${newChar.ddbRage.max})`);
          if (global.io) {
            global.io.emit('rage_update', {
              charId: String(newChar.id),
              charName: newChar.name,
              used: newChar.ddbRage.used,
              max: newChar.ddbRage.max,
              remaining: newChar.ddbRage.remaining,
              active: false,
              action: 'restore',
              source: 'ddb'
            });
          }
        }
      }

      // ตรวจจับ Fighter Action Surge & Second Wind จริงจาก D&D Beyond
      if (oldChar.ddbFighter && newChar.ddbFighter) {
        const oldAS = oldChar.ddbFighter.actionSurge;
        const newAS = newChar.ddbFighter.actionSurge;
        if (oldAS && newAS) {
          if (newAS.used > oldAS.used) {
            addCombatLogEntry(`⚡ ${newChar.name} used ACTION SURGE! (${newAS.remaining}/${newAS.max} left)`);
            if (global.io) {
              global.io.emit('fighter_skill', {
                charId: String(newChar.id),
                charName: newChar.name,
                skill: 'action_surge',
                action: 'use',
                remaining: newAS.remaining,
                max: newAS.max
              });
            }
          } else if (newAS.used < oldAS.used) {
            addCombatLogEntry(`⚔️ ${newChar.name} restored Action Surge (${newAS.remaining}/${newAS.max})`);
            if (global.io) {
              global.io.emit('fighter_skill', {
                charId: String(newChar.id),
                charName: newChar.name,
                skill: 'action_surge',
                action: 'restore',
                remaining: newAS.remaining,
                max: newAS.max
              });
            }
          }
        }

        const oldSW = oldChar.ddbFighter.secondWind;
        const newSW = newChar.ddbFighter.secondWind;
        if (oldSW && newSW) {
          if (newSW.used > oldSW.used) {
            addCombatLogEntry(`💚 ${newChar.name} used SECOND WIND! (${newSW.remaining}/${newSW.max} left)`);
            if (global.io) {
              global.io.emit('fighter_skill', {
                charId: String(newChar.id),
                charName: newChar.name,
                skill: 'second_wind',
                action: 'use',
                remaining: newSW.remaining,
                max: newSW.max
              });
            }
          } else if (newSW.used < oldSW.used) {
            addCombatLogEntry(`💚 ${newChar.name} restored Second Wind (${newSW.remaining}/${newSW.max})`);
            if (global.io) {
              global.io.emit('fighter_skill', {
                charId: String(newChar.id),
                charName: newChar.name,
                skill: 'second_wind',
                action: 'restore',
                remaining: newSW.remaining,
                max: newSW.max
              });
            }
          }
        }
      }

      // ตรวจจับ Sorcery Points (Sorcerer), Arcane Recovery (Wizard), Bardic Inspiration (Bard) แบบ Live จาก D&D Beyond
      if (oldChar.ddbClassResources && newChar.ddbClassResources) {
        const oldR = oldChar.ddbClassResources;
        const newR = newChar.ddbClassResources;

        if (oldR.sorceryPoints && newR.sorceryPoints && newR.sorceryPoints.used !== oldR.sorceryPoints.used) {
          const isSpend = newR.sorceryPoints.used > oldR.sorceryPoints.used;
          addCombatLogEntry(isSpend
            ? `🔥 ${newChar.name} spent Sorcery Point(s) (${newR.sorceryPoints.remaining}/${newR.sorceryPoints.max} left)`
            : `✨ ${newChar.name} restored Sorcery Point(s) (${newR.sorceryPoints.remaining}/${newR.sorceryPoints.max})`);
          if (global.io) {
            global.io.emit('fate_dice_event', {
              charId: String(newChar.id),
              charName: newChar.name,
              kind: isSpend ? 'sorcery' : 'sorcery_restore',
              remaining: newR.sorceryPoints.remaining,
              max: newR.sorceryPoints.max,
              source: 'ddb'
            });
          }
        }

        if (oldR.arcaneRecovery && newR.arcaneRecovery && newR.arcaneRecovery.used !== oldR.arcaneRecovery.used) {
          const isSpend = newR.arcaneRecovery.used > oldR.arcaneRecovery.used;
          addCombatLogEntry(isSpend
            ? `💎 ${newChar.name} used Arcane Recovery (up to ${newR.arcaneRecovery.maxSlotLevels} spell lv.)`
            : `✨ ${newChar.name} restored Arcane Recovery (1/1)`);
          if (global.io) {
            global.io.emit('fate_dice_event', {
              charId: String(newChar.id),
              charName: newChar.name,
              kind: isSpend ? 'arcane_recovery' : 'arcane_recovery_restore',
              value: newR.arcaneRecovery.maxSlotLevels,
              remaining: newR.arcaneRecovery.remaining,
              max: newR.arcaneRecovery.max,
              source: 'ddb'
            });
          }
        }

        if (oldR.bardicInspiration && newR.bardicInspiration && newR.bardicInspiration.used !== oldR.bardicInspiration.used) {
          const isSpend = newR.bardicInspiration.used > oldR.bardicInspiration.used;
          const dieStr = `1d${newR.bardicInspiration.dieSides || 8}`;
          addCombatLogEntry(isSpend
            ? `🎵 ${newChar.name} granted Bardic Inspiration (${dieStr}) (${newR.bardicInspiration.remaining}/${newR.bardicInspiration.max} left)`
            : `🎵 ${newChar.name} restored Bardic Inspiration (${newR.bardicInspiration.remaining}/${newR.bardicInspiration.max})`);
          if (global.io) {
            global.io.emit('fate_dice_event', {
              charId: String(newChar.id),
              charName: newChar.name,
              kind: isSpend ? 'inspiration' : 'inspiration_restore',
              value: newR.bardicInspiration.dieSides || 8,
              remaining: newR.bardicInspiration.remaining,
              max: newR.bardicInspiration.max,
              source: 'ddb'
            });
          }
        }

        if (oldR.channelDivinity && newR.channelDivinity && newR.channelDivinity.used !== oldR.channelDivinity.used) {
          const isSpend = newR.channelDivinity.used > oldR.channelDivinity.used;
          const pool = newR.channelDivinity.healPool || 25;
          addCombatLogEntry(isSpend
            ? `💚 ${newChar.name} cast Channel Divinity: Preserve Life (Heal Pool ${pool} HP · ${newR.channelDivinity.remaining}/${newR.channelDivinity.max} left)`
            : `✨ ${newChar.name} restored Channel Divinity (${newR.channelDivinity.remaining}/${newR.channelDivinity.max})`);
          if (global.io) {
            global.io.emit('fate_dice_event', {
              charId: String(newChar.id),
              charName: newChar.name,
              kind: isSpend ? 'channel_divinity' : 'channel_divinity_restore',
              value: pool,
              remaining: newR.channelDivinity.remaining,
              max: newR.channelDivinity.max,
              source: 'ddb'
            });
          }
        }
      }
    }
  });
}

function addCombatLogEntry(text) {
  if (combatLog.length > 40) combatLog.shift();
  const now = new Date();
  const timeString = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;
  combatLog.push({ id: logIdCounter++, round: timeString, text: text });
}

async function pollOnce(forceDdb = false) {
  // เมื่ออยู่ในโหมด Local 5e Standalone ไม่ต้องยิง D&D Beyond API ให้เปลืองแบนด์วิดท์/เสี่ยง 403
  if (!forceDdb && characterStore.getMode() === 'local' && characterStore.getCharacters().length > 0) {
    return { updated: 0, skipped: 'local_mode' };
  }
  let idsString = (process.env.CHARACTER_IDS || '').trim();
  if ((!idsString || idsString === '-') && /^\d+$/.test((process.env.CAMPAIGN_ID || '').trim()) && process.env.DDB_COOKIE) {
    try {
      const campId = process.env.CAMPAIGN_ID.trim();
      const fetchedIds = await fetchCampaignCharacterIds(campId);
      if (fetchedIds && fetchedIds.length > 0) {
        idsString = fetchedIds.join(',');
        process.env.CHARACTER_IDS = idsString;
        console.log(`✅ [Auto-Load] Fetched ${fetchedIds.length} characters from campaign ${campId}`);
      }
    } catch (err) {
      console.warn('⚠️ [Auto-Load] Failed to fetch campaign characters:', err.message);
    }
  }

  const characterIds = idsString.split(',').map(id => id.trim()).filter(id => id && id !== '-');

  if (characterIds.length === 0) {
    console.warn('⚠️ No CHARACTER_IDS configured in .env file!');
    return { updated: 0 };
  }

  const promises = characterIds.map(id => characterModule.fetchFromDDB(id));
  const campId = (process.env.CAMPAIGN_ID || '').trim();
  const partyInvPromise = /^\d+$/.test(campId)
    ? characterModule.fetchPartyInventory(campId)
    : Promise.resolve(null);

  const [results, partyInv] = await Promise.all([Promise.all(promises), partyInvPromise]);
  const validResults = results.filter(char => char !== null);

  if (partyInv) {
    cachedPartyInventory = partyInv;
  }

  if (validResults.length > 0 || partyInv) {
    if (validResults.length > 0) {
      processStateDiff(cachedCampaignState, validResults);
      cachedCampaignState = validResults;
    }

    if (global.io) {
      global.io.emit('campaign_update', getLatestState());
    }
  }

  return { updated: validResults.length };
}

async function startPolling() {
  const interval = parseInt(process.env.POLLING_INTERVAL_MS) || 8000;
  console.log(`🔄 Smart Polling engine configured (every ${interval}ms when clients are connected)`);

  setInterval(async () => {
    try {
      // Smart Polling: ข้ามการยิง D&D Beyond ถ้าไม่มีคนเปิดแดชบอร์ดอยู่
      if (!global.io || global.io.engine.clientsCount === 0) return;
      await pollOnce();
    } catch (err) {
      console.error('Error occurred during polling loop:', err.message);
    }
  }, interval);
}

router.get('/', (req, res) => {
  res.json(getLatestState());
});

router.get('/party-inventory-debug', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Debug endpoint is disabled in production' });
  }
  try {
    const campId = (process.env.CAMPAIGN_ID || '').trim();
    if (!campId) return res.status(400).json({ error: 'No CAMPAIGN_ID' });
    const raw = await characterModule.fetchPartyInventoryRaw(campId);
    res.json(raw);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// บังคับให้ sync ทันที ไม่ต้องรอรอบ polling ถัดไป (กดจากปุ่ม "Sync now" บนหน้าเว็บ)
router.post('/sync-now', async (req, res) => {
  try {
    const result = await pollOnce();
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = {
  router,
  startPolling,
  getLatestState,
  fetchCampaignCharacterIds,
  pollOnce,
  addCombatLogEntry,
  getDdbCharacters: () => cachedCampaignState
};