const express = require('express');
const axios = require('axios');
const router = express.Router();

// ============ Auto-refresh cobalt-token (DDB_AUTH) ============
let refreshTimer = null;
let authHealthy = true;
let authErrorMessage = '';

function getAuthStatus() {
  return { ok: authHealthy, message: authErrorMessage };
}

function setAuthStatus(ok, message = '') {
  const changed = authHealthy !== ok || authErrorMessage !== message;
  authHealthy = ok;
  authErrorMessage = message;
  if (changed && global.io) {
    global.io.emit('auth_status', getAuthStatus());
  }
}

async function refreshAuthToken() {
  if (!process.env.DDB_COOKIE || process.env.DDB_COOKIE.trim() === '-') {
    setAuthStatus(false, 'ยังไม่ได้ตั้งค่า DDB_COOKIE กรุณาอัปเดตที่ปุ่ม API');
    return null;
  }
  try {
    const response = await axios.post(
      'https://auth-service.dndbeyond.com/v1/cobalt-token',
      null,
      {
        headers: {
          'Cookie': process.env.DDB_COOKIE,
          'User-Agent': 'Mozilla/5.0',
          'Origin': 'https://www.dndbeyond.com',
          'Referer': 'https://www.dndbeyond.com/'
        }
      }
    );

    const newToken = response.data && response.data.token;
    if (!newToken) throw new Error('ไม่พบ token ใน response');

    process.env.DDB_AUTH = newToken;
    setAuthStatus(true, '');
    console.log('🔄 [Auth] Refreshed DDB_AUTH token successfully');

    const ttlMs = ((response.data.ttl || 300) - 30) * 1000;
    scheduleNextRefresh(Math.max(ttlMs, 30000));

    return newToken;
  } catch (error) {
    console.error('❌ [Auth] Failed to refresh cobalt-token:', error.message);
    setAuthStatus(false, 'DDB_COOKIE หมดอายุหรือไม่ถูกต้อง กรุณาอัปเดต Cookie ใหม่ที่ปุ่ม API');
    scheduleNextRefresh(60000);
    return null;
  }
}

function scheduleNextRefresh(ms) {
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshTimer = setTimeout(refreshAuthToken, ms);
}

function startAuthAutoRefresh() {
  console.log('🔐 [Auth] Starting cobalt-token auto-refresh engine...');
  refreshAuthToken();
}

// ============ 🎲 D&D Beyond Game Log (real dice rolls from dndbeyond.com) ============
// เดิมที่เก็บ userId ไม่ได้ตั้งเป็น env var แยก — เราถอดออกมาจาก cobalt-token (DDB_AUTH)
// ที่ระบบ refresh อัตโนมัติอยู่แล้ว เพราะ token ตัวเดียวกันนี้ถูกใช้เรียก game-log API ได้เลย
function decodeUserIdFromToken(token) {
  try {
    const payloadB64 = token.split('.')[1];
    const json = Buffer.from(payloadB64, 'base64').toString('utf8');
    const payload = JSON.parse(json);
    return payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] || null;
  } catch (e) {
    return null;
  }
}

async function fetchGameLog(gameId, isRetry = false, championNames = []) {
  const userId = decodeUserIdFromToken(process.env.DDB_AUTH || '');
  if (!userId) {
    console.warn('⚠️ [GameLog] Cannot decode userId from DDB_AUTH token yet, skipping this poll.');
    return [];
  }
  try {
    const response = await axios.get(
      `https://game-log-rest-live.dndbeyond.com/v1/getmessages`,
      {
        params: { gameId, userId },
        headers: {
          'Authorization': `Bearer ${process.env.DDB_AUTH}`,
          'Cookie': process.env.DDB_COOKIE,
          'User-Agent': 'Mozilla/5.0',
          'Origin': 'https://www.dndbeyond.com',
          'Referer': 'https://www.dndbeyond.com/',
          'X-Source-Url': `https://www.dndbeyond.com/campaigns/${gameId}`
        },
        timeout: 8000
      }
    );
    return normalizeGameLogMessages(response.data && response.data.data ? response.data.data : [], championNames);
  } catch (error) {
    if (error.response && error.response.status === 401 && !isRetry) {
      console.warn('⚠️ [GameLog] Token expired, refreshing then retrying game log fetch...');
      const newToken = await refreshAuthToken();
      if (newToken) return fetchGameLog(gameId, true, championNames);
    }
    console.error('Error fetching D&D Beyond game log:', error.message);
    return [];
  }
}

// ตรวจ Improved Critical (19-20) สำหรับ Fighter (Champion) — เฉพาะการทอยโจมตี (Attack / to hit) เท่านั้น
function isChampionAttackCrit(roller, label, rollType, sides, count, values, championNames = []) {
  if (sides !== 20 || count !== 1 || !values || values[0] !== 19) return false;
  const rollerLower = String(roller || '').toLowerCase();
  const isChampion =
    /xin\s*zhao/i.test(rollerLower) ||
    (Array.isArray(championNames) && championNames.some(n => n && rollerLower.includes(String(n).toLowerCase())));
  if (!isChampion) return false;

  const rt = String(rollType || '').toLowerCase().trim();
  if (rt) {
    return rt === 'to hit' || rt === 'attack';
  }
  // กรณีทอยจาก Dashboard เอง (ไม่มี rollType จาก DDB) ต้องมีคำว่าโจมตี/อาวุธใน label และไม่ใช่ save/check
  const lbl = String(label || '').toLowerCase();
  if (!lbl) return false;
  if (/(save|saving|check|init|perception|athletics|acrobatics|stealth|insight|persuasion|investigation|survival|nature|history|religion|arcana|medicine|deception|intimidation|performance|sleight|animal|\b(str|dex|con|int|wis|cha)\b)/i.test(lbl)) {
    return false;
  }
  return /(attack|to hit|strike|spear|bow|longbow|shortbow|sword|halberd|javelin|dagger|axe|glaive|pike|lance|unarmed|หอก|ธนู|โจมตี|ฟัน|แทง)/i.test(lbl);
}

// แปลงข้อความดิบจาก D&D Beyond ให้เป็นรูปแบบเดียวกับ dice log ของแดชบอร์ดเอง
// (รองรับข้อความที่มีหลาย roll มัดมาด้วยกัน เช่น attack + damage ในข้อความเดียว)
function normalizeGameLogMessages(messages, championNames = []) {
  return messages
    .filter(m => m.eventType === 'dice/roll/fulfilled' && m.data && Array.isArray(m.data.rolls))
    .map(m => {
      const roller = (m.data.context && m.data.context.name) || 'Unknown';
      const label = m.data.action || '';
      const rollsOut = m.data.rolls.map(r => {
        const set = (r.diceNotation && r.diceNotation.set && r.diceNotation.set[0]) || {};
        const dieType = set.dieType || 'd?';
        const sides = parseInt(String(dieType).replace(/[^0-9]/g, ''), 10) || 0;
        const count = set.count || (set.dice ? set.dice.length : 1);
        const constant = (r.diceNotation && r.diceNotation.constant) || 0;
        const values = (set.dice || []).map(d => d.dieValue);
        const total = (r.result && r.result.total) != null ? r.result.total : values.reduce((a, b) => a + b, 0) + constant;
        const expr = `${count}${dieType}${constant ? (constant > 0 ? `+${constant}` : constant) : ''}`;
        const rollType = r.rollType || '';
        const isNat20 = sides === 20 && count === 1 && values[0] === 20;
        const isChampCrit = isChampionAttackCrit(roller, label, rollType, sides, count, values, championNames);
        const isCrit = isNat20 || isChampCrit;
        const isFumble = sides === 20 && count === 1 && values[0] === 1;
        // ตรวจแต้มสูงสุดของลูกเต๋าชนิดอื่นๆ (d4, d6, d8, d10, d12, d100) แม้ทอยหลายลูกพร้อมกัน
        const maxDieCount = (sides > 0 && sides !== 20 && Array.isArray(values))
          ? values.filter(v => v === sides).length
          : 0;
        const isMaxRoll = maxDieCount > 0;
        return { expr, sides, total, values, rollType, isCrit, isChampionCrit: isChampCrit, isFumble, isMaxRoll, maxDieCount };
      });

      return {
        id: `ddb-${m.id}`,
        source: 'ddb',
        roller,
        label,
        time: new Date(parseInt(m.dateTime, 10)).toISOString(),
        isCrit: rollsOut.some(r => r.isCrit),
        isChampionCrit: rollsOut.some(r => r.isChampionCrit),
        isFumble: rollsOut.some(r => r.isFumble) && !rollsOut.some(r => r.isCrit),
        isMaxRoll: rollsOut.some(r => r.isMaxRoll),
        rolls: rollsOut
      };
    })
    .sort((a, b) => new Date(a.time) - new Date(b.time)); // เก่า -> ใหม่ เรียงลำดับเวลาปกติ
}

// ============ Helpers ============

function flattenModifiers(rawData) {
  const all = [];
  if (rawData.modifiers) {
    Object.values(rawData.modifiers).forEach(modCategory => {
      if (Array.isArray(modCategory)) all.push(...modCategory);
    });
  }
  return all;
}

const ABILITY_IDS = { strength: 1, dexterity: 2, constitution: 3, intelligence: 4, wisdom: 5, charisma: 6 };
const ABILITY_SUBTYPE = {
  strength: 'strength-score', dexterity: 'dexterity-score', constitution: 'constitution-score',
  intelligence: 'intelligence-score', wisdom: 'wisdom-score', charisma: 'charisma-score'
};

function getAbilityModifier(rawData, statId, modifiers) {
  // 1. เช็ค overrideStats ก่อน (ถ้าผู้เล่นตั้งค่า Override ไว้ใน D&D Beyond)
  if (Array.isArray(rawData.overrideStats)) {
    const ov = rawData.overrideStats.find(s => s && s.id === statId && s.value != null);
    if (ov) return Math.floor((ov.value - 10) / 2);
  }

  let score = 10;
  if (rawData.stats) {
    const stat = rawData.stats.find(s => s.id === statId);
    if (stat && stat.value != null) score = stat.value;
  }
  if (rawData.bonusStats) {
    const bonus = rawData.bonusStats.find(s => s.id === statId);
    if (bonus && bonus.value) score += bonus.value;
  }

  const subTypeMap = { 1: 'strength-score', 2: 'dexterity-score', 3: 'constitution-score', 4: 'intelligence-score', 5: 'wisdom-score', 6: 'charisma-score' };
  const subType = subTypeMap[statId];

  let overrideVal = 0;
  let bonusVal = 0;
  modifiers.forEach(mod => {
    if (mod.subType === subType) {
      if (mod.type === 'bonus') bonusVal += (mod.value || 0);
      if (mod.type === 'set' && (mod.value || 0) > overrideVal) overrideVal = mod.value;
    }
  });

  score += bonusVal;
  if (overrideVal > score) score = overrideVal;

  return Math.floor((score - 10) / 2);
}

function getAllAbilityModifiers(rawData, modifiers) {
  const mods = {};
  Object.entries(ABILITY_IDS).forEach(([name, id]) => {
    mods[name] = getAbilityModifier(rawData, id, modifiers);
  });
  return mods;
}

function getProficiencyBonus(totalLevel) {
  return Math.ceil(totalLevel / 4) + 1;
}

function calculateInitiativeBonus(rawData, modifiers, dexModifier, totalLevel) {
  let bonus = dexModifier;
  let hasProficiency = false;
  let hasHalfProficiency = false;

  modifiers.forEach(mod => {
    if (mod.subType === 'initiative') {
      if (mod.type === 'bonus') bonus += (mod.value || 0);
      if (mod.type === 'proficiency') hasProficiency = true;
      if (mod.type === 'half-proficiency' || mod.type === 'half-proficiency-round-up') hasHalfProficiency = true;
    }
    // Bard Jack of All Trades ('ability-checks' half-proficiency) มีผลกับ Initiative ด้วยตามกฎ 5e
    if (mod.subType === 'ability-checks' && (mod.type === 'half-proficiency' || mod.type === 'half-proficiency-round-up')) {
      hasHalfProficiency = true;
    }
  });

  if (hasProficiency) bonus += getProficiencyBonus(totalLevel);
  else if (hasHalfProficiency) bonus += Math.floor(getProficiencyBonus(totalLevel) / 2);

  return bonus;
}

// ---- Saving Throws (6 abilities) ----
function calculateSavingThrows(abilityMods, modifiers, profBonus) {
  const result = {};
  let globalSaveBonus = 0;
  modifiers.forEach(mod => {
    if (mod.subType === 'saving-throws' && mod.type === 'bonus') {
      globalSaveBonus += (mod.value || 0);
    }
  });

  Object.entries(ABILITY_IDS).forEach(([abilityName]) => {
    const subType = `${abilityName}-saving-throws`;
    let isProficient = false;
    let bonusExtra = globalSaveBonus;
    modifiers.forEach(mod => {
      if (mod.subType === subType) {
        if (mod.type === 'proficiency') isProficient = true;
        if (mod.type === 'bonus') bonusExtra += (mod.value || 0);
      }
    });
    const total = abilityMods[abilityName] + (isProficient ? profBonus : 0) + bonusExtra;
    result[abilityName] = { modifier: total, proficient: isProficient };
  });
  return result;
}

// ---- Ability Checks / Skills (18 skills) ----
const SKILL_LIST = [
  { key: 'acrobatics', label: 'Acrobatics', ability: 'dexterity' },
  { key: 'animal-handling', label: 'Animal Handling', ability: 'wisdom' },
  { key: 'arcana', label: 'Arcana', ability: 'intelligence' },
  { key: 'athletics', label: 'Athletics', ability: 'strength' },
  { key: 'deception', label: 'Deception', ability: 'charisma' },
  { key: 'history', label: 'History', ability: 'intelligence' },
  { key: 'insight', label: 'Insight', ability: 'wisdom' },
  { key: 'intimidation', label: 'Intimidation', ability: 'charisma' },
  { key: 'investigation', label: 'Investigation', ability: 'intelligence' },
  { key: 'medicine', label: 'Medicine', ability: 'wisdom' },
  { key: 'nature', label: 'Nature', ability: 'intelligence' },
  { key: 'perception', label: 'Perception', ability: 'wisdom' },
  { key: 'performance', label: 'Performance', ability: 'charisma' },
  { key: 'persuasion', label: 'Persuasion', ability: 'charisma' },
  { key: 'religion', label: 'Religion', ability: 'intelligence' },
  { key: 'sleight-of-hand', label: 'Sleight of Hand', ability: 'dexterity' },
  { key: 'stealth', label: 'Stealth', ability: 'dexterity' },
  { key: 'survival', label: 'Survival', ability: 'wisdom' }
];

function calculateAbilityChecks(abilityMods, modifiers, profBonus) {
  // ตรวจ Global Ability Checks modifiers (เช่น Bard Jack of All Trades หรือ Stone of Good Luck)
  let globalHalfProf = false;
  let globalSkillBonus = 0;
  modifiers.forEach(mod => {
    if (mod.subType === 'ability-checks') {
      if (mod.type === 'half-proficiency' || mod.type === 'half-proficiency-round-up') globalHalfProf = true;
      if (mod.type === 'bonus') globalSkillBonus += (mod.value || 0);
    }
  });

  return SKILL_LIST.map(skill => {
    let isProficient = false;
    let isExpertise = false;
    let hasHalfProficiency = globalHalfProf;
    let bonusExtra = globalSkillBonus;

    modifiers.forEach(mod => {
      if (mod.subType === skill.key) {
        if (mod.type === 'proficiency') isProficient = true;
        if (mod.type === 'expertise') isExpertise = true;
        if (mod.type === 'half-proficiency' || mod.type === 'half-proficiency-round-up') hasHalfProficiency = true;
        if (mod.type === 'bonus') bonusExtra += (mod.value || 0);
      }
    });

    let profContribution = 0;
    if (isExpertise) profContribution = profBonus * 2;
    else if (isProficient) profContribution = profBonus;
    else if (hasHalfProficiency) profContribution = Math.floor(profBonus / 2);

    const total = abilityMods[skill.ability] + profContribution + bonusExtra;
    return {
      key: skill.key,
      label: skill.label,
      ability: skill.ability,
      modifier: total,
      proficient: isProficient,
      expertise: isExpertise
    };
  });
}

function isArmorItem(def) {
  if (!def) return false;
  const ft = (def.filterType || '').toLowerCase();
  const ty = (def.type || '').toLowerCase();
  return ft.includes('armor') || ty.includes('armor') || [1, 2, 3].includes(def.armorTypeId);
}

function isShieldItem(def) {
  if (!def) return false;
  const ft = (def.filterType || '').toLowerCase();
  const ty = (def.type || '').toLowerCase();
  return ft.includes('shield') || ty.includes('shield') || def.armorTypeId === 4;
}

function armorTierFromDef(def) {
  const ty = (def.type || '').toLowerCase();
  if (def.armorTypeId === 3 || ty.includes('heavy')) return 'heavy';
  if (def.armorTypeId === 2 || ty.includes('medium')) return 'medium';
  return 'light';
}

// Sum any armor-class 'bonus' modifiers attached directly to an item's own definition
// (e.g. the +1 on a "+1 Shield" or "+1 Chain Mail"). D&D Beyond stores a magic item's
// own enchantment under the item/definition itself, not in the character-level
// rawData.modifiers list — field name varies (grantedModifiers vs modifiers), so check both.
function sumItemAcModifiers(item, def) {
  let sum = 0;
  const sources = [
    (def && def.grantedModifiers) || [],
    (def && def.modifiers) || [],
    item.grantedModifiers || [],
    item.modifiers || []
  ];
  sources.forEach(list => {
    (list || []).forEach(gm => {
      if (gm && gm.subType === 'armor-class' && gm.type === 'bonus') {
        sum += (gm.value || 0);
      }
    });
  });
  return sum;
}

const STAT_ID_TO_NAME = {
  1: 'strength', 2: 'dexterity', 3: 'constitution',
  4: 'intelligence', 5: 'wisdom', 6: 'charisma'
};

function calculateAC(rawData, modifiers, abilityMods) {
  const dexModifier = typeof abilityMods === 'number' ? abilityMods : (abilityMods?.dexterity || 0);
  const modsObj = typeof abilityMods === 'object' && abilityMods ? abilityMods : { dexterity: dexModifier };

  // เช็ค Manual AC Override / Bonus จาก characterValues ของ D&D Beyond (typeId 1 = override, 2/3 = bonus)
  let manualAcOverride = null;
  let manualAcBonus = 0;
  if (Array.isArray(rawData.characterValues)) {
    rawData.characterValues.forEach(cv => {
      if (!cv || cv.value == null) return;
      if (cv.typeId === 1) manualAcOverride = parseInt(cv.value, 10);
      if (cv.typeId === 2 || cv.typeId === 3) manualAcBonus += (parseInt(cv.value, 10) || 0);
    });
  }
  if (manualAcOverride !== null && !Number.isNaN(manualAcOverride)) {
    return manualAcOverride;
  }

  let acOverride = 0;
  modifiers.forEach(mod => {
    if (mod.subType === 'armor-class' && mod.type === 'set') {
      if ((mod.value || 0) > acOverride) acOverride = mod.value;
    }
  });

  let baseAc = 10;
  let dexBonusAllowed = dexModifier;
  let shieldBonus = 0;
  let itemEnchantmentBonus = 0;
  let armorEquipped = false;

  if (rawData.inventory) {
    rawData.inventory.forEach(item => {
      if (!item.equipped) return;
      const def = item.definition;
      if (!def) return;

      if (isShieldItem(def)) {
        shieldBonus += (def.armorClass != null ? def.armorClass : 2);
        itemEnchantmentBonus += sumItemAcModifiers(item, def);
        return;
      }

      if (isArmorItem(def)) {
        armorEquipped = true;
        const tier = armorTierFromDef(def);
        const tierBaseFallback = tier === 'heavy' ? 16 : tier === 'medium' ? 13 : 11;
        baseAc = def.armorClass != null ? def.armorClass : tierBaseFallback;
        itemEnchantmentBonus += sumItemAcModifiers(item, def);
        if (tier === 'heavy') {
          dexBonusAllowed = 0;
        } else if (tier === 'medium') {
          dexBonusAllowed = Math.min(dexModifier, 2);
        } else {
          dexBonusAllowed = dexModifier;
        }
      }
    });
  }

  // ถ้าไม่ได้ใส่เกราะ: คำนวณ Unarmored Defense / Draconic Resilience (unarmored-armor-class)
  // ใน D&D Beyond: Draconic Resilience (2014) ส่ง { type:'set', subType:'unarmored-armor-class', value:3 }
  // Draconic Resilience (2024) ส่ง { type:'set', subType:'unarmored-armor-class', statId:6 } (CHA)
  // Barbarian Unarmored Defense ส่ง { type:'set', subType:'unarmored-armor-class', statId:3 } (CON)
  // Monk Unarmored Defense ส่ง { type:'set', subType:'unarmored-armor-class', statId:5 } (WIS)
  let unarmoredExtra = 0;
  if (!armorEquipped) {
    let bestUnarmoredBase = 10 + dexModifier;
    modifiers.forEach(mod => {
      if (mod.subType !== 'unarmored-armor-class') return;
      if (mod.type === 'set') {
        let candidate = 10 + dexModifier;
        if (mod.statId && STAT_ID_TO_NAME[mod.statId]) {
          candidate = 10 + dexModifier + (modsObj[STAT_ID_TO_NAME[mod.statId]] || 0);
        } else if (mod.value != null) {
          // DDB บางเวอร์ชันเก็บ value: 3 (บวกเพิ่มจาก 10+DEX = 13+DEX) หรือ value: 13 (ฐานใหม่ + DEX)
          candidate = mod.value >= 10 ? (mod.value + dexModifier) : (10 + mod.value + dexModifier);
        }
        if (candidate > bestUnarmoredBase) bestUnarmoredBase = candidate;
      } else if (mod.type === 'bonus') {
        unarmoredExtra += (mod.value || 0);
      }
    });
    baseAc = bestUnarmoredBase - dexModifier;
    dexBonusAllowed = dexModifier;
  }

  let acBonusFromMods = 0;
  modifiers.forEach(mod => {
    if (mod.subType === 'armor-class' && mod.type === 'bonus') {
      acBonusFromMods += (mod.value || 0);
    }
    if (armorEquipped && mod.subType === 'armored-armor-class' && mod.type === 'bonus') {
      acBonusFromMods += (mod.value || 0);
    }
  });

  let finalAc = baseAc + dexBonusAllowed + shieldBonus + acBonusFromMods + itemEnchantmentBonus + unarmoredExtra + manualAcBonus;
  if (acOverride > finalAc) finalAc = acOverride;

  if (process.env.DEBUG_AC) {
    console.log(`[AC debug] ${rawData.name || '?'}: armorEquipped=${armorEquipped} baseAc=${baseAc} dex=${dexBonusAllowed} shield=${shieldBonus} mods=${acBonusFromMods} itemEnchant=${itemEnchantmentBonus} unarmoredExtra=${unarmoredExtra} override=${acOverride} => ${finalAc}`);
  }

  return finalAc;
}

function extractDeathSaves(rawData) {
  if (rawData.deathSaves && typeof rawData.deathSaves === 'object') {
    return {
      success: rawData.deathSaves.successCount || rawData.deathSaves.success || 0,
      fail: rawData.deathSaves.failCount || rawData.deathSaves.fail || 0,
      isStabilized: !!rawData.deathSaves.isStabilized,
      source: 'ddb'
    };
  }
  return { success: 0, fail: 0, isStabilized: false, source: 'none' };
}

const ALIGNMENT_MAP = {
  1: 'Lawful Good', 2: 'Neutral Good', 3: 'Chaotic Good',
  4: 'Lawful Neutral', 5: 'Neutral', 6: 'Chaotic Neutral',
  7: 'Lawful Evil', 8: 'Neutral Evil', 9: 'Chaotic Evil'
};

function stripHtmlText(raw, maxLen = 280) {
  if (!raw) return '';
  const text = String(raw)
    .replace(/<(br|\/p|\/li|\/div)[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen - 1).trimEnd() + '…';
}

function extractFeats(rawData) {
  const list = Array.isArray(rawData.feats) ? rawData.feats : [];
  const raceName = String(rawData.race?.fullName || rawData.race?.baseRaceName || rawData.race?.definition?.name || '');
  const isVariantHuman = /variant\s*human/i.test(raceName) || (rawData.race?.racialTraits || []).some(t => /feat/i.test(t?.definition?.name || ''));
  const seen = new Set();
  const out = [];
  let nonBoonIdx = 0;

  list.forEach(f => {
    const def = f?.definition || f;
    const name = String(def?.name || '').trim();
    if (!name || seen.has(name.toLowerCase())) return;
    seen.add(name.toLowerCase());
    const desc = stripHtmlText(def?.snippet || def?.description || '', 260);

    // ระบุที่มาของ Feat (Lv.1 Variant Human / Lv.4 Feat / Campaign Boon)
    let sourceTag = 'Feat · DDB';
    const ctId = Number(f?.componentTypeId || 0);
    if (/hero'?s journey|dark bargain/i.test(name)) {
      sourceTag = 'Campaign Boon';
    } else if (ctId === 1960452172 || ctId === 306912077 || ctId === 1743923279) {
      sourceTag = isVariantHuman ? 'Lv.1 Variant Human' : 'Lv.1 Origin / Race';
    } else if (ctId === 12168134 || ctId === 258900837) {
      sourceTag = 'Lv.4 Feat';
    } else if (ctId === 222216831) {
      sourceTag = 'Lv.1 Background';
    } else {
      // Fallback ถ้า DDB ไม่ส่ง componentTypeId: สำหรับ Variant Human ตัวแรกเป็น Lv.1 Variant Human ตัวถัดไปเป็น Lv.4 Feat
      if (isVariantHuman && nonBoonIdx === 0) {
        sourceTag = 'Lv.1 Variant Human';
      } else {
        sourceTag = 'Lv.4 Feat';
      }
      nonBoonIdx++;
    }

    out.push({ name, desc, sourceTag });
  });
  return out;
}

function extractBackgroundInfo(rawData) {
  const bg = rawData.background || {};
  const def = bg.definition || {};
  const custom = bg.hasCustomBackground ? (bg.customBackground || {}) : null;
  const name = String(def.name || custom?.name || '').trim() || 'Unknown';
  const featureName = String(
    def.featureName ||
    custom?.featuresBackgroundDefinition?.featureName ||
    ''
  ).trim();
  const featureDesc = stripHtmlText(
    def.featureDescription ||
    custom?.featuresBackgroundDefinition?.featureDescription ||
    def.shortDescription ||
    custom?.description ||
    '',
    280
  );
  return { name, featureName, featureDesc };
}

function extractRacialTraits(rawData) {
  const traits = Array.isArray(rawData.race?.racialTraits) ? rawData.race.racialTraits : [];
  const seen = new Set();
  const out = [];
  traits.forEach(t => {
    const def = t?.definition || t;
    if (!def || def.hideInSheet) return;
    const name = String(def.name || '').trim();
    if (!name || /^(ability score|languages?|size|speed|age|alignment|creature type)/i.test(name)) return;
    if (seen.has(name.toLowerCase())) return;
    seen.add(name.toLowerCase());
    const desc = stripHtmlText(def.snippet || def.description || '', 200);
    out.push({ name, desc });
  });
  return out.slice(0, 8);
}

function extractOrigin(rawData) {
  return {
    race: rawData.race?.fullName || rawData.race?.baseRaceName || rawData.race?.definition?.name || 'Unknown',
    background: rawData.background?.definition?.name || rawData.background?.hasCustomBackground && rawData.background?.customBackground?.name || 'Unknown',
    alignment: ALIGNMENT_MAP[rawData.alignmentId] || 'Unknown',
    backstory: rawData.notes?.backstory || rawData.traits?.appearance || ''
  };
}

function extractPassives(abilityChecks) {
  const getSkillMod = (key) => {
    const found = (abilityChecks || []).find(s => s.key === key);
    return found ? found.modifier : 0;
  };
  return {
    perception: 10 + getSkillMod('perception'),
    investigation: 10 + getSkillMod('investigation'),
    insight: 10 + getSkillMod('insight')
  };
}

// ตาราง Spell Slots มาตรฐาน D&D 5e (Caster Level 1–20)
const MULTICLASS_SLOT_TABLE = [
  [], // 0
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1]
];

// ตาราง Pact Magic ของ Warlock (level 1–20 -> { slots, slotLevel })
const WARLOCK_PACT_TABLE = [
  null,
  { slots: 1, slotLevel: 1 }, { slots: 2, slotLevel: 1 }, { slots: 2, slotLevel: 2 }, { slots: 2, slotLevel: 2 },
  { slots: 2, slotLevel: 3 }, { slots: 2, slotLevel: 3 }, { slots: 2, slotLevel: 4 }, { slots: 2, slotLevel: 4 },
  { slots: 2, slotLevel: 5 }, { slots: 2, slotLevel: 5 }, { slots: 3, slotLevel: 5 }, { slots: 3, slotLevel: 5 },
  { slots: 3, slotLevel: 5 }, { slots: 3, slotLevel: 5 }, { slots: 3, slotLevel: 5 }, { slots: 3, slotLevel: 5 },
  { slots: 4, slotLevel: 5 }, { slots: 4, slotLevel: 5 }, { slots: 4, slotLevel: 5 }, { slots: 4, slotLevel: 5 }
];

// คำนวณ Max Spell Slots จริงตามกฎ D&D 5e แล้วจับคู่กับจำนวนช่องที่ใช้ไปแล้วจริง (`used`) จาก D&D Beyond
function extractSpellSlots(rawData) {
  const classes = Array.isArray(rawData.classes) ? rawData.classes : [];
  let effectiveCasterLevel = 0;
  let warlockLevel = 0;

  classes.forEach(cls => {
    const name = String(cls?.definition?.name || '').toLowerCase();
    const sub = String(cls?.subclassDefinition?.name || cls?.subclass?.definition?.name || '').toLowerCase();
    const lvl = parseInt(cls?.level, 10) || 0;
    if (lvl <= 0) return;

    if (name === 'warlock') {
      warlockLevel += lvl;
    } else if (['bard', 'cleric', 'druid', 'sorcerer', 'wizard'].includes(name)) {
      effectiveCasterLevel += lvl;
    } else if (name === 'artificer') {
      // กฎ 5e: Artificer ปัดขึ้น (ceil) ทั้ง single-class และ multiclass
      effectiveCasterLevel += Math.ceil(lvl / 2);
    } else if (['paladin', 'ranger'].includes(name)) {
      if (classes.length === 1) {
        if (lvl >= 2) effectiveCasterLevel += Math.ceil(lvl / 2);
      } else {
        effectiveCasterLevel += Math.floor(lvl / 2);
      }
    } else if (sub.includes('eldritch knight') || sub.includes('arcane trickster')) {
      if (lvl >= 3) effectiveCasterLevel += Math.floor(lvl / 3);
    }
  });

  const usedByLevel = {};
  if (Array.isArray(rawData.spellSlots)) {
    rawData.spellSlots.forEach(s => {
      if (s && s.level) usedByLevel[s.level] = Math.max(0, parseInt(s.used, 10) || 0);
    });
  }

  const slots = [];
  const clampedLv = Math.min(20, Math.max(0, effectiveCasterLevel));
  const maxList = MULTICLASS_SLOT_TABLE[clampedLv] || [];
  maxList.forEach((max, idx) => {
    const level = idx + 1;
    if (max > 0) {
      const used = Math.min(max, usedByLevel[level] || 0);
      slots.push({ level, max, used, remaining: Math.max(0, max - used), isPact: false });
    }
  });

  if (warlockLevel > 0) {
    const pact = WARLOCK_PACT_TABLE[Math.min(20, warlockLevel)];
    if (pact) {
      const rawPact = Array.isArray(rawData.pactMagic)
        ? rawData.pactMagic.find(p => p && p.level === pact.slotLevel)
        : null;
      const used = Math.min(pact.slots, Math.max(0, parseInt(rawPact?.used, 10) || 0));
      slots.push({ level: pact.slotLevel, max: pact.slots, used, remaining: Math.max(0, pact.slots - used), isPact: true });
    }
  }

  return slots.sort((a, b) => a.level - b.level || (a.isPact ? 1 : -1));
}

// ดึงรายชื่อเวททั้งหมดที่ตัวละครนี้เรียน/มีสิทธิ์เตรียมอยู่จริงจาก D&D Beyond เท่านั้น (ไม่สร้างเวทสมมติ)
function extractKnownSpells(rawData) {
  const byName = new Map();
  const classNameById = new Map();
  (Array.isArray(rawData.classes) ? rawData.classes : []).forEach(c => {
    if (c && c.id != null) {
      classNameById.set(c.id, String(c.definition?.name || '').trim());
    }
  });

  const ACTIVATION_LABELS = { 1: 'Action', 2: 'No Action', 3: 'Bonus Action', 4: 'Reaction', 5: 'Action', 6: 'Minute', 7: 'Hour', 8: 'Special' };
  const COMP_LABELS = { 1: 'V', 2: 'S', 3: 'M' };

  const formatSpellMeta = (def) => {
    let castingTime = def.castingTime || '';
    if (!castingTime && def.activation) {
      const t = def.activation.activationTime || 1;
      const unit = ACTIVATION_LABELS[def.activation.activationType] || 'Action';
      castingTime = (unit === 'Special' || unit === 'No Action') ? unit : `${t} ${unit}${t > 1 && /Minute|Hour/.test(unit) ? 's' : ''}`;
    }
    let range = '';
    if (typeof def.range === 'string') {
      range = def.range;
    } else if (def.range && typeof def.range === 'object') {
      const rv = def.range.rangeValue;
      const orig = def.range.origin || '';
      if (rv && Number(rv) > 0) range = `${rv} ft.${orig && !/ranged/i.test(orig) ? ` (${orig})` : ''}`;
      else range = orig || 'Self';
    }
    let duration = '';
    if (typeof def.duration === 'string') {
      duration = def.duration;
    } else if (def.duration && typeof def.duration === 'object') {
      const dt = def.duration.durationType || '';
      if (/instantaneous|until dispelled|special/i.test(dt)) {
        duration = dt;
      } else if (def.duration.durationInterval && def.duration.durationUnit) {
        const iv = def.duration.durationInterval;
        const du = def.duration.durationUnit;
        duration = `${iv} ${du}${iv > 1 && !du.endsWith('s') ? 's' : ''}`;
      } else {
        duration = dt || '';
      }
    }
    let components = '';
    if (Array.isArray(def.components)) {
      components = def.components.map(c => COMP_LABELS[c] || c).filter(Boolean).join(', ');
    } else if (typeof def.components === 'string') {
      components = def.components;
    }
    if (def.componentsDescription) {
      components = components ? `${components} (${def.componentsDescription})` : def.componentsDescription;
    }
    const description = stripHtmlText(def.description || def.snippet || '', 1600);
    return { castingTime, range, duration, components, description };
  };

  const addSpell = (s, sourceLabel, isPreparedCaster) => {
    const def = s?.definition;
    if (!def || !def.name) return;
    const level = Math.max(0, Math.min(9, parseInt(def.level, 10) || 0));
    const alwaysPrepared = !!s.alwaysPrepared || level === 0 || !isPreparedCaster;
    const prepared = alwaysPrepared || !!s.prepared;
    const name = String(def.name).trim();
    const key = name.toLowerCase();
    const school = String(def.school || '').trim() || 'Evocation';
    const concentration = !!def.concentration;
    const ritual = !!def.ritual;
    const meta = formatSpellMeta(def);
    const existing = byName.get(key);
    if (!existing || (prepared && !existing.prepared) || (alwaysPrepared && !existing.alwaysPrepared) || (!existing.description && meta.description)) {
      byName.set(key, {
        name,
        level,
        school,
        concentration,
        ritual,
        prepared: existing ? (existing.prepared || prepared) : prepared,
        alwaysPrepared: existing ? (existing.alwaysPrepared || alwaysPrepared) : alwaysPrepared,
        canSwap: existing ? (existing.canSwap && !(alwaysPrepared || level === 0)) : (isPreparedCaster && level > 0 && !alwaysPrepared),
        source: (existing && existing.source) || sourceLabel || '',
        castingTime: meta.castingTime || (existing && existing.castingTime) || '',
        range: meta.range || (existing && existing.range) || '',
        duration: meta.duration || (existing && existing.duration) || '',
        components: meta.components || (existing && existing.components) || '',
        description: meta.description || (existing && existing.description) || ''
      });
    }
  };

  // 1. Class Spells (เก็บทั้งที่เตรียมและยังไม่เตรียมสำหรับคลาสที่สลับเวทได้ เช่น Wizard / Cleric / Druid / Paladin / Artificer)
  if (Array.isArray(rawData.classSpells)) {
    rawData.classSpells.forEach(cs => {
      const clsName = classNameById.get(cs?.characterClassId) || '';
      const isPrep = /(wizard|cleric|druid|paladin|artificer)/i.test(clsName);
      const list = Array.isArray(cs?.spells) ? cs.spells : [];
      list.forEach(s => addSpell(s, clsName || 'Class', isPrep));
    });
  }

  // 2. Spells จากทุกกลุ่มใน rawData.spells (class, subclass, race, feat, background, item ฯลฯ)
  if (rawData.spells && typeof rawData.spells === 'object') {
    Object.entries(rawData.spells).forEach(([src, list]) => {
      if (!Array.isArray(list)) return;
      const srcLabel = src.charAt(0).toUpperCase() + src.slice(1);
      list.forEach(s => {
        if (!s) return;
        const normalized = s.definition ? s : { definition: s, alwaysPrepared: true, prepared: true };
        addSpell(normalized, srcLabel, false);
      });
    });
  }

  // 3. Fallback เวท Domain ที่เตรียมติดตัวเสมอสำหรับ Cleric (Life Domain) เผื่อ D&D Beyond API ไม่ส่งมาครบในบางชีต
  const classesArr = Array.isArray(rawData.classes) ? rawData.classes : [];
  const clericCls = classesArr.find(c => /cleric/i.test(c?.definition?.name || ''));
  if (clericCls) {
    const clericLv = parseInt(clericCls.level, 10) || 1;
    const subName = String(clericCls.subclassDefinition?.name || clericCls.subclass?.definition?.name || '');
    if (/life/i.test(subName)) {
      const lifeDomainSpells = [
        { minLv: 1, name: 'Bless', level: 1, school: 'Enchantment', concentration: true, ritual: false },
        { minLv: 1, name: 'Cure Wounds', level: 1, school: 'Abjuration', concentration: false, ritual: false },
        { minLv: 3, name: 'Lesser Restoration', level: 2, school: 'Abjuration', concentration: false, ritual: false },
        { minLv: 3, name: 'Spiritual Weapon', level: 2, school: 'Evocation', concentration: false, ritual: false },
        { minLv: 5, name: 'Beacon of Hope', level: 3, school: 'Abjuration', concentration: true, ritual: false },
        { minLv: 5, name: 'Revivify', level: 3, school: 'Necromancy', concentration: false, ritual: false }
      ];
      lifeDomainSpells.forEach(ds => {
        if (clericLv >= ds.minLv) {
          addSpell({ definition: ds, alwaysPrepared: true, prepared: true }, 'Life Domain', false);
        }
      });
    }
  }

  return [...byName.values()].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

// คำนวณ Walking Speed จริงจาก D&D Beyond (เผ่าพันธุ์ + Fast Movement / Unarmored Movement / Feat / Custom Speed)
function calculateSpeed(rawData) {
  let walk = parseInt(rawData.race?.weightSpeeds?.normal?.walk, 10) || 30;

  if (Array.isArray(rawData.customSpeeds)) {
    const customWalk = rawData.customSpeeds.find(cs => cs && cs.movementId === 1 && Number(cs.distance) > 0);
    if (customWalk) walk = parseInt(customWalk.distance, 10);
  }

  const wearingHeavyArmor = (Array.isArray(rawData.inventory) ? rawData.inventory : []).some(it =>
    it && it.equipped && it.definition && it.definition.armorTypeId === 3
  );

  let bonusSpeed = 0;
  let hasUnarmoredMoveMod = false;
  if (rawData.modifiers && typeof rawData.modifiers === 'object') {
    Object.values(rawData.modifiers).forEach(list => {
      if (!Array.isArray(list)) return;
      list.forEach(m => {
        if (!m) return;
        const sub = String(m.subType || '').toLowerCase();
        const val = parseInt(m.fixedValue ?? m.value, 10);
        if (!Number.isFinite(val)) return;
        if (m.type === 'set' && sub === 'innate-speed-walking' && val > walk) {
          walk = val;
        } else if (m.type === 'bonus' && sub === 'speed') {
          bonusSpeed += val;
        } else if (m.type === 'bonus' && sub === 'unarmored-movement') {
          hasUnarmoredMoveMod = true;
          if (!wearingHeavyArmor) bonusSpeed += val;
        }
      });
    });
  }

  if (!hasUnarmoredMoveMod && !wearingHeavyArmor) {
    const barb = (Array.isArray(rawData.classes) ? rawData.classes : []).find(c => /barbarian/i.test(c?.definition?.name || ''));
    if (barb && (parseInt(barb.level, 10) || 0) >= 5) {
      bonusSpeed += 10;
    }
  }

  return Math.max(5, walk + bonusSpeed);
}

// ดึง Barbarian Rage Slots จริงจาก D&D Beyond (actions.class -> "Rage" -> limitedUse.numberUsed / maxUses)
function extractRageSlots(rawData) {
  const classes = Array.isArray(rawData.classes) ? rawData.classes : [];
  const barb = classes.find(c => /barbarian/i.test(c?.definition?.name || ''));
  const barbLv = barb ? (parseInt(barb.level, 10) || 0) : 0;

  let rageAction = null;
  if (rawData.actions && typeof rawData.actions === 'object') {
    for (const list of Object.values(rawData.actions)) {
      if (!Array.isArray(list)) continue;
      const found = list.find(a => a && String(a.name || '').trim().toLowerCase() === 'rage' && a.limitedUse);
      if (found) { rageAction = found; break; }
    }
  }

  if (barbLv <= 0 && !rageAction) return null;

  const fallbackMax = barbLv <= 2 ? 2 : (barbLv <= 5 ? 3 : (barbLv <= 11 ? 4 : (barbLv <= 16 ? 5 : 6)));
  const max = (rageAction && rageAction.limitedUse && parseInt(rageAction.limitedUse.maxUses, 10)) || fallbackMax;
  const used = Math.min(max, Math.max(0, (rageAction && rageAction.limitedUse && parseInt(rageAction.limitedUse.numberUsed, 10)) || 0));
  return { used, max, remaining: Math.max(0, max - used) };
}

// ดึง Fighter Action Surge & Second Wind Slots จริงจาก D&D Beyond (actions.class -> limitedUse)
function extractFighterSlots(rawData) {
  const classes = Array.isArray(rawData.classes) ? rawData.classes : [];
  const fighter = classes.find(c => /fighter/i.test(c?.definition?.name || ''));
  const fighterLv = fighter ? (parseInt(fighter.level, 10) || 0) : 0;

  let actionSurgeAct = null;
  let secondWindAct = null;
  if (rawData.actions && typeof rawData.actions === 'object') {
    for (const list of Object.values(rawData.actions)) {
      if (!Array.isArray(list)) continue;
      for (const a of list) {
        if (!a || !a.limitedUse) continue;
        const nm = String(a.name || '').trim().toLowerCase();
        if (!actionSurgeAct && nm === 'action surge') actionSurgeAct = a;
        if (!secondWindAct && nm === 'second wind') secondWindAct = a;
      }
    }
  }

  if (fighterLv <= 0 && !actionSurgeAct && !secondWindAct) return null;

  const parseSlot = (act, fallbackMax) => {
    if (!act && fallbackMax <= 0) return null;
    const max = (act && act.limitedUse && parseInt(act.limitedUse.maxUses, 10)) || fallbackMax;
    const used = Math.min(max, Math.max(0, (act && act.limitedUse && parseInt(act.limitedUse.numberUsed, 10)) || 0));
    return { used, max, remaining: Math.max(0, max - used) };
  };

  const asFallback = fighterLv >= 17 ? 2 : (fighterLv >= 2 ? 1 : 0);
  const swFallback = fighterLv >= 1 ? 1 : 0;

  return {
    actionSurge: parseSlot(actionSurgeAct, asFallback),
    secondWind: parseSlot(secondWindAct, swFallback)
  };
}

// ดึง Sorcery Points (Sorcerer), Arcane Recovery (Wizard) และ Bardic Inspiration (Bard) จาก D&D Beyond + กติกา 5e
function extractClassResources(rawData, abilityMods = {}) {
  const classes = Array.isArray(rawData.classes) ? rawData.classes : [];
  const getClassLv = (re) => {
    const found = classes.find(c => re.test(c?.definition?.name || ''));
    return found ? (parseInt(found.level, 10) || 0) : 0;
  };
  const sorcLv = getClassLv(/sorcerer/i);
  const wizLv = getClassLv(/wizard/i);
  const bardLv = getClassLv(/bard/i);
  const clericObj = classes.find(c => /cleric/i.test(c?.definition?.name || ''));
  const clericLv = clericObj ? (parseInt(clericObj.level, 10) || 0) : 0;
  const clericSub = String(clericObj?.subclassDefinition?.name || clericObj?.subclass?.definition?.name || '');
  const isLifeDomain = clericLv >= 2 && /life/i.test(clericSub);

  let sorcAct = null;
  let arcaneRecAct = null;
  let bardInspAct = null;
  let channelDivAct = null;

  if (rawData.actions && typeof rawData.actions === 'object') {
    for (const list of Object.values(rawData.actions)) {
      if (!Array.isArray(list)) continue;
      for (const a of list) {
        if (!a || !a.limitedUse) continue;
        const nm = String(a.name || '').trim().toLowerCase();
        if (!sorcAct && (nm === 'sorcery points' || nm === 'font of magic: sorcery points' || /sorcery point/i.test(nm))) {
          sorcAct = a;
        }
        if (!arcaneRecAct && /arcane recovery/i.test(nm)) {
          arcaneRecAct = a;
        }
        if (!bardInspAct && nm === 'bardic inspiration') {
          bardInspAct = a;
        }
        if (!channelDivAct && nm === 'channel divinity') {
          channelDivAct = a;
        }
      }
    }
  }

  const out = {};

  if (sorcLv >= 2 || sorcAct) {
    const max = (sorcAct && sorcAct.limitedUse && parseInt(sorcAct.limitedUse.maxUses, 10)) || sorcLv;
    const used = Math.min(max, Math.max(0, (sorcAct && sorcAct.limitedUse && parseInt(sorcAct.limitedUse.numberUsed, 10)) || 0));
    out.sorceryPoints = { used, max, remaining: Math.max(0, max - used), level: sorcLv };
  }

  if (wizLv >= 1 || arcaneRecAct) {
    const max = (arcaneRecAct && arcaneRecAct.limitedUse && parseInt(arcaneRecAct.limitedUse.maxUses, 10)) || 1;
    const used = Math.min(max, Math.max(0, (arcaneRecAct && arcaneRecAct.limitedUse && parseInt(arcaneRecAct.limitedUse.numberUsed, 10)) || 0));
    out.arcaneRecovery = {
      used,
      max,
      remaining: Math.max(0, max - used),
      maxSlotLevels: Math.max(1, Math.ceil((wizLv || 1) / 2)),
      level: wizLv
    };
  }

  if (bardLv >= 1 || bardInspAct) {
    const chaMod = Number.isFinite(abilityMods.charisma) ? abilityMods.charisma : 3;
    const fallbackMax = Math.max(1, chaMod);
    const max = (bardInspAct && bardInspAct.limitedUse && parseInt(bardInspAct.limitedUse.maxUses, 10)) || fallbackMax;
    const used = Math.min(max, Math.max(0, (bardInspAct && bardInspAct.limitedUse && parseInt(bardInspAct.limitedUse.numberUsed, 10)) || 0));
    const dieSides = bardLv >= 15 ? 12 : (bardLv >= 10 ? 10 : (bardLv >= 5 ? 8 : 6));
    out.bardicInspiration = {
      used,
      max,
      remaining: Math.max(0, max - used),
      dieSides,
      shortRest: bardLv >= 5,
      level: bardLv
    };
    if (bardLv >= 2) {
      const restDie = bardLv >= 17 ? 12 : (bardLv >= 13 ? 10 : (bardLv >= 9 ? 8 : 6));
      out.songOfRest = { dieSides: restDie, level: bardLv };
    }
  }

  if (isLifeDomain) {
    const fallbackMax = clericLv >= 18 ? 3 : (clericLv >= 6 ? 2 : 1);
    const max = (channelDivAct && channelDivAct.limitedUse && parseInt(channelDivAct.limitedUse.maxUses, 10)) || fallbackMax;
    const used = Math.min(max, Math.max(0, (channelDivAct && channelDivAct.limitedUse && parseInt(channelDivAct.limitedUse.numberUsed, 10)) || 0));
    out.channelDivinity = {
      used,
      max,
      remaining: Math.max(0, max - used),
      isLifeDomain: true,
      healPool: clericLv * 5,
      level: clericLv
    };
  }

  return Object.keys(out).length > 0 ? out : null;
}

function transformCharacterData(rawData) {
  if (!rawData) return null;

  const modifiers = flattenModifiers(rawData);

  const baseHp = rawData.baseHitPoints || 0;
  const bonusHp = rawData.bonusHitPoints || 0;
  const overrideHp = rawData.overrideHitPoints || 0;
  const removedHp = rawData.removedHitPoints || 0;
  const tempHp = rawData.temporaryHitPoints || 0;

  const abilityMods = getAllAbilityModifiers(rawData, modifiers);
  const conModifier = abilityMods.constitution;
  const dexModifier = abilityMods.dexterity;

  let hpPerLevelBonus = 0;
  modifiers.forEach(mod => {
    if (mod.subType === 'hit-points-per-level') hpPerLevelBonus += (mod.value || 0);
  });

  const classesList = Array.isArray(rawData.classes)
    ? rawData.classes
        .filter(c => c && c.definition && c.definition.name)
        .map(c => {
          const clsName = c.definition.name;
          let sub = c.subclassDefinition?.name || c.subclass?.definition?.name || '';
          // ตัดคำซ้ำหน้าชื่อ subclass เช่น "Wizard: School of Divination" -> "School of Divination"
          if (sub) {
            sub = sub.replace(new RegExp(`^${clsName}\\s*[:\\-]\\s*`, 'i'), '').trim();
          }
          return {
            name: clsName,
            level: c.level || 1,
            subclass: sub
          };
        })
        .sort((a, b) => b.level - a.level)
    : [];
  const primaryClass = classesList[0] ? classesList[0].name : 'Unknown';
  const primarySubclass = classesList.map(c => c.subclass).filter(Boolean).join(' / ');
  const totalLevel = classesList.length > 0 ? classesList.reduce((sum, cls) => sum + cls.level, 0) : 1;
  const formatClassItem = (c) => c.subclass ? `${c.name} (${c.subclass})` : c.name;
  const classSummary = classesList.length > 1
    ? classesList.map(c => `${formatClassItem(c)} ${c.level}`).join(' / ')
    : `${formatClassItem(classesList[0] || { name: primaryClass, subclass: '' })} · Lv ${totalLevel}`;
  const profBonus = getProficiencyBonus(totalLevel);

  let calculatedMaxHp = baseHp + bonusHp + ((conModifier + hpPerLevelBonus) * totalLevel);
  const maxHp = overrideHp > 0 ? overrideHp : calculatedMaxHp;
  const currentHp = maxHp - removedHp;

  const baseAc = calculateAC(rawData, modifiers, abilityMods);
  const speed = calculateSpeed(rawData);
  const initiativeBonus = calculateInitiativeBonus(rawData, modifiers, dexModifier, totalLevel);
  const deathSaves = extractDeathSaves(rawData);
  const savingThrows = calculateSavingThrows(abilityMods, modifiers, profBonus);
  const abilityChecks = calculateAbilityChecks(abilityMods, modifiers, profBonus);
  const passives = extractPassives(abilityChecks);
  const ddbSpellSlots = extractSpellSlots(rawData);
  const ddbRage = extractRageSlots(rawData);
  const ddbFighter = extractFighterSlots(rawData);
  const ddbClassResources = extractClassResources(rawData, abilityMods);
  const knownSpells = extractKnownSpells(rawData);
  const canPrepareSpells = (Array.isArray(rawData.classes) ? rawData.classes : [])
    .some(c => /(wizard|cleric|druid|paladin|artificer)/i.test(c?.definition?.name || ''));
  const feats = extractFeats(rawData);
  const backgroundInfo = extractBackgroundInfo(rawData);
  const racialTraits = extractRacialTraits(rawData);
  const origin = extractOrigin(rawData);

  const rawCurr = rawData.currencies || {};
  const currencies = {
    pp: rawCurr.pp || 0,
    gp: rawCurr.gp || 0,
    ep: rawCurr.ep || 0,
    sp: rawCurr.sp || 0,
    cp: rawCurr.cp || 0
  };
  const gold = currencies.gp;

  const inventoryDetails = Array.isArray(rawData.inventory)
    ? rawData.inventory
        .filter(i => i && i.definition && i.definition.name)
        .map(i => {
          const def = i.definition;
          const propList = Array.isArray(def.properties) ? def.properties.map(p => String(p.name || '').trim()).filter(Boolean) : [];
          const propNames = propList.map(p => p.toLowerCase());
          const nameLow = String(def.name || '').toLowerCase();
          const twoHanded = propNames.includes('two-handed') || /(greataxe|greatsword|longbow|shortbow|halberd|glaive|pike|maul|heavy crossbow|light crossbow|greatclub|lance)/i.test(nameLow);
          const versatile = propNames.includes('versatile') || /(spear|longsword|quarterstaff|battleaxe|warhammer|trident)/i.test(nameLow);
          const dmgStr = def.damage?.diceString ? `${def.damage.diceString}${def.damageType ? ' ' + def.damageType : ''}` : '';
          return {
            name: def.name,
            qty: Math.max(1, parseInt(i.quantity, 10) || 1),
            type: def.filterType || def.type || 'Gear',
            rarity: def.rarity || 'Common',
            magic: !!def.magic,
            equipped: !!i.equipped,
            twoHanded,
            versatile,
            weight: def.weight || 0,
            cost: def.cost || 0,
            attunement: !!def.canAttune,
            damage: dmgStr,
            armorClass: def.armorClass || 0,
            properties: propList,
            tags: Array.isArray(def.tags) ? def.tags : [],
            notes: i.notes || def.notes || '',
            description: stripHtmlText(def.description || def.snippet || '', 1200)
          };
        })
    : [];

  // D&D Beyond's condition IDs — the old map only had 6 of 15 entries and had
  // id 4 wrong (labeled "Deafened" when it's actually "Exhaustion"), which is why
  // exhaustion was showing up as "Deafened" on cards.
  const CONDITION_ID_MAP = {
    1: 'Blinded', 2: 'Charmed', 3: 'Deafened', 4: 'Exhaustion', 5: 'Frightened',
    6: 'Grappled', 7: 'Incapacitated', 8: 'Invisible', 9: 'Paralyzed', 10: 'Petrified',
    11: 'Poisoned', 12: 'Prone', 13: 'Restrained', 14: 'Stunned', 15: 'Unconscious'
  };
  const conditions = [];
  if (rawData.conditions) {
    rawData.conditions.forEach(c => {
      const name = CONDITION_ID_MAP[c.id];
      if (!name) return;
      if (name === 'Exhaustion') {
        const level = c.level ?? c.levelId ?? c.value ?? 1;
        conditions.push(`Exhaustion (Level ${level})`);
      } else {
        conditions.push(name);
      }
    });
  }

  return {
    id: rawData.id,
    name: rawData.name,
    class: primaryClass,
    subclass: primarySubclass,
    classes: classesList,
    classSummary: classSummary,
    level: totalLevel,
    hp: currentHp,
    maxHp: maxHp,
    tempHp: tempHp,
    ac: baseAc,
    speed: speed,
    initiativeBonus: initiativeBonus,
    abilityModifiers: abilityMods,
    savingThrows: savingThrows,
    abilityChecks: abilityChecks,
    passives: passives,
    ddbSpellSlots: ddbSpellSlots,
    ddbRage: ddbRage,
    ddbFighter: ddbFighter,
    ddbClassResources: ddbClassResources,
    spells: knownSpells,
    canPrepareSpells: canPrepareSpells,
    feats: feats,
    backgroundInfo: backgroundInfo,
    racialTraits: racialTraits,
    deathSaves: deathSaves,
    origin: origin,
    gold: `${gold}g`,
    currencies: currencies,
    conditions: conditions,
    inventory: inventoryDetails.map(i => i.qty > 1 ? `${i.name} ×${i.qty}` : i.name),
    inventoryDetails: inventoryDetails,
    avatarUrl: rawData.decorations?.avatarUrl || ''
  };
}

async function fetchFromDDB(characterId, isRetry = false) {
  try {
    const response = await axios.get(
      `https://character-service.dndbeyond.com/character/v5/character/${characterId}`,
      {
        params: { _: Date.now() },
        headers: {
          'Cookie': process.env.DDB_COOKIE,
          'Authorization': `Bearer ${process.env.DDB_AUTH}`,
          'Cache-Control': 'no-cache'
        },
        timeout: 8000
      }
    );
    return transformCharacterData(response.data.data);
  } catch (error) {
    if (error.response && error.response.status === 401 && !isRetry) {
      console.warn(`⚠️ [Auth] Token expired while fetching character ${characterId}, refreshing...`);
      const newToken = await refreshAuthToken();
      if (newToken) return fetchFromDDB(characterId, true);
    }
    console.error(`Error pulling character ${characterId}:`, error.message);
    return null;
  }
}

// ============ Debug: ดู raw data จริงเพื่อตรวจโครงสร้าง ============
async function fetchRawDebugInfo(characterId) {
  const response = await axios.get(
    `https://character-service.dndbeyond.com/character/v5/character/${characterId}`,
    {
      headers: {
        'Cookie': process.env.DDB_COOKIE,
        'Authorization': `Bearer ${process.env.DDB_AUTH}`
      }
    }
  );
  const raw = response.data.data;
  return {
    name: raw.name,
    classes: raw.classes ? raw.classes.map(c => ({ name: c.definition?.name, level: c.level, subclass: c.subclassDefinition?.name || c.subclass?.definition?.name || null })) : null,
    spellSlots: raw.spellSlots ?? '(field not present)',
    pactMagic: raw.pactMagic ?? '(field not present)',
    deathSaves: raw.deathSaves ?? '(field not present)',
    race: raw.race ?? '(field not present)',
    background: raw.background ?? '(field not present)',
    alignmentId: raw.alignmentId ?? '(field not present)',
    rageMatches: (() => {
      const out = [];
      if (raw.actions) {
        Object.entries(raw.actions).forEach(([cat, list]) => {
          if (!Array.isArray(list)) return;
          list.filter(a => a && /rage/i.test(a.name || '')).forEach(a => {
            out.push({ cat, id: a.id, name: a.name, limitedUse: a.limitedUse });
          });
        });
      }
      if (Array.isArray(raw.classes)) {
        raw.classes.forEach(c => {
          (c.classFeatures || []).filter(f => f && /rage/i.test(f.definition?.name || '')).forEach(f => {
            out.push({ cat: 'classFeature', id: f.definition?.id, name: f.definition?.name, limitedUse: f.definition?.limitedUse });
          });
        });
      }
      return out;
    })(),
    // ตัวอย่าง modifier ทั้งหมด (ตัดมาบางส่วนเพื่อไม่ให้ยาวเกินไป) ไว้ตรวจสอบชื่อ subType จริง
    sampleModifiers: (() => {
      const all = [];
      if (raw.modifiers) Object.values(raw.modifiers).forEach(cat => { if (Array.isArray(cat)) all.push(...cat); });
      return all.slice(0, 60).map(m => ({ type: m.type, subType: m.subType, value: m.value }));
    })(),
    topLevelKeys: Object.keys(raw)
  };
}

router.get('/:id', async (req, res) => {
  const data = await fetchFromDDB(req.params.id);
  if (data) res.json(data);
  else res.status(500).json({ error: 'Failed to fetch or parse data' });
});

router.get('/:id/debug', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Debug endpoint is disabled in production' });
  }
  try {
    const info = await fetchRawDebugInfo(req.params.id);
    res.json(info);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function fetchPartyInventory(campaignId, isRetry = false) {
  if (!campaignId) return null;
  try {
    const response = await axios.get(
      `https://character-service.dndbeyond.com/character/v5/party/inventory/${campaignId}`,
      {
        params: { _: Date.now() },
        headers: {
          'Cookie': process.env.DDB_COOKIE,
          'Authorization': `Bearer ${process.env.DDB_AUTH}`,
          'Cache-Control': 'no-cache'
        },
        timeout: 8000
      }
    );
    const raw = (response.data && response.data.data) ? response.data.data : response.data;
    return normalizePartyInventory(raw, campaignId);
  } catch (error) {
    if (error.response && error.response.status === 401 && !isRetry) {
      console.warn('⚠️ [PartyInv] Token expired, refreshing then retrying...');
      const newToken = await refreshAuthToken();
      if (newToken) return fetchPartyInventory(campaignId, true);
    }
    console.error('Error fetching D&D Beyond party inventory:', error.message);
    return null;
  }
}

async function fetchPartyInventoryRaw(campaignId) {
  const response = await axios.get(
    `https://character-service.dndbeyond.com/character/v5/party/inventory/${campaignId}`,
    {
      params: { _: Date.now() },
      headers: {
        'Cookie': process.env.DDB_COOKIE,
        'Authorization': `Bearer ${process.env.DDB_AUTH}`,
        'Cache-Control': 'no-cache'
      },
      timeout: 8000
    }
  );
  return response.data;
}

function normalizePartyInventory(raw, campaignId) {
  if (!raw || typeof raw !== 'object') return { coins: { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 }, items: [] };
  const c = raw.currencies || raw.currency || {};
  const coins = {
    pp: parseInt(c.pp, 10) || 0,
    gp: parseInt(c.gp, 10) || 0,
    ep: parseInt(c.ep, 10) || 0,
    sp: parseInt(c.sp, 10) || 0,
    cp: parseInt(c.cp, 10) || 0
  };

  const items = [];
  const rawInv = raw.partyItems || raw.inventory || raw.partyInventory || raw.items || [];
  if (Array.isArray(rawInv)) {
    // กรองเฉพาะของที่อยู่ในกล่องกองกลางจริง (containerEntityId === campaignId) หรืออยู่ใน container ที่มีอยู่จริง
    // กันไอเท็มตกค้างจาก container เก่าที่ถูกลบไปแล้วใน D&D Beyond โผล่ขึ้นมา
    const validContainers = new Set([String(campaignId || '')]);
    rawInv.forEach(it => {
      if (it && it.definition && it.definition.isContainer && it.id != null) {
        validContainers.add(String(it.id));
      }
    });

    rawInv.forEach(it => {
      if (!it) return;
      if (campaignId && it.containerEntityId != null && !validContainers.has(String(it.containerEntityId))) {
        return;
      }
      const def = it.definition || it;
      const name = def.name || it.name;
      if (!name) return;
      const tagsNote = Array.isArray(def.tags) && def.tags.length > 0 ? def.tags.join(', ') : '';
      const propList = Array.isArray(def.properties) ? def.properties.map(p => String(p.name || '').trim()).filter(Boolean) : [];
      const dmgStr = def.damage?.diceString ? `${def.damage.diceString}${def.damageType ? ' ' + def.damageType : ''}` : '';
      items.push({
        id: it.id || def.id || name,
        name: String(name),
        qty: Math.max(1, parseInt(it.quantity, 10) || 1),
        type: def.isCustomItem ? 'Custom' : (def.filterType || def.type || 'Item'),
        rarity: def.rarity || 'Common',
        magic: !!def.magic || (def.rarity && def.rarity !== 'Common'),
        weight: def.weight || it.weight || 0,
        cost: def.cost || it.cost || 0,
        attunement: !!def.canAttune,
        damage: dmgStr,
        armorClass: def.armorClass || 0,
        properties: propList,
        tags: Array.isArray(def.tags) ? def.tags : [],
        notes: it.notes || def.notes || tagsNote,
        description: stripHtmlText(def.description || def.snippet || it.description || '', 1200)
      });
    });
  }

  const rawCustom = raw.customItems || [];
  if (Array.isArray(rawCustom)) {
    rawCustom.forEach(it => {
      if (!it || !it.name) return;
      items.push({
        id: `custom-${it.id || it.name}`,
        name: String(it.name),
        qty: Math.max(1, parseInt(it.quantity, 10) || 1),
        type: 'Custom',
        rarity: 'Common',
        magic: false,
        notes: it.notes || it.description || ''
      });
    });
  }

  return { coins, items };
}

module.exports = {
  router,
  fetchFromDDB,
  refreshAuthToken,
  startAuthAutoRefresh,
  getAuthStatus,
  fetchGameLog,
  isChampionAttackCrit,
  extractSpellSlots,
  extractKnownSpells,
  extractRageSlots,
  extractFighterSlots,
  calculateAC,
  calculateAbilityChecks,
  normalizePartyInventory,
  fetchPartyInventory,
  fetchPartyInventoryRaw
};