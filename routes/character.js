const express = require('express');
const axios = require('axios');
const router = express.Router();

// ============ Auto-refresh cobalt-token (DDB_AUTH) ============
let refreshTimer = null;

async function refreshAuthToken() {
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
    console.log('🔄 [Auth] Refreshed DDB_AUTH token successfully');

    const ttlMs = ((response.data.ttl || 300) - 30) * 1000;
    scheduleNextRefresh(Math.max(ttlMs, 30000));

    return newToken;
  } catch (error) {
    console.error('❌ [Auth] Failed to refresh cobalt-token:', error.message);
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
      if (mod.type === 'half-proficiency') hasHalfProficiency = true;
    }
  });

  if (hasProficiency) bonus += getProficiencyBonus(totalLevel);
  else if (hasHalfProficiency) bonus += Math.floor(getProficiencyBonus(totalLevel) / 2);

  return bonus;
}

// ---- Saving Throws (6 abilities) ----
function calculateSavingThrows(abilityMods, modifiers, profBonus) {
  const result = {};
  Object.entries(ABILITY_IDS).forEach(([abilityName]) => {
    const subType = `${abilityName}-saving-throws`;
    let isProficient = false;
    let bonusExtra = 0;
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
  return SKILL_LIST.map(skill => {
    let isProficient = false;
    let isExpertise = false;
    let hasHalfProficiency = false;
    let bonusExtra = 0;

    modifiers.forEach(mod => {
      if (mod.subType === skill.key) {
        if (mod.type === 'proficiency') isProficient = true;
        if (mod.type === 'expertise') isExpertise = true;
        if (mod.type === 'half-proficiency') hasHalfProficiency = true;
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

function calculateAC(rawData, modifiers, dexModifier) {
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
        // Some payloads leave armorClass null on light armor and expect the 11/12 base;
        // fall back sensibly by tier rather than silently dropping the armor entirely.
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

  let acBonusFromMods = 0;
  modifiers.forEach(mod => {
    if (mod.subType === 'armor-class' && mod.type === 'bonus') {
      acBonusFromMods += (mod.value || 0);
    }
  });

  let finalAc = baseAc + dexBonusAllowed + shieldBonus + acBonusFromMods + itemEnchantmentBonus;
  if (acOverride > finalAc) finalAc = acOverride;

  if (process.env.DEBUG_AC) {
    console.log(`[AC debug] ${rawData.name || '?'}: armorEquipped=${armorEquipped} baseAc=${baseAc} dex=${dexBonusAllowed} shield=${shieldBonus} mods=${acBonusFromMods} itemEnchant=${itemEnchantmentBonus} override=${acOverride} => ${finalAc}`);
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

function extractOrigin(rawData) {
  return {
    race: rawData.race?.fullName || rawData.race?.baseRaceName || rawData.race?.definition?.name || 'Unknown',
    background: rawData.background?.definition?.name || rawData.background?.hasCustomBackground && rawData.background?.customBackground?.name || 'Unknown',
    alignment: ALIGNMENT_MAP[rawData.alignmentId] || 'Unknown',
    backstory: rawData.notes?.backstory || rawData.traits?.appearance || ''
  };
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

  const primaryClass = rawData.classes && rawData.classes[0] ? rawData.classes[0].definition.name : 'Unknown';
  const totalLevel = rawData.classes ? rawData.classes.reduce((sum, cls) => sum + cls.level, 0) : 1;
  const profBonus = getProficiencyBonus(totalLevel);

  let calculatedMaxHp = baseHp + bonusHp + ((conModifier + hpPerLevelBonus) * totalLevel);
  const maxHp = overrideHp > 0 ? overrideHp : calculatedMaxHp;
  const currentHp = maxHp - removedHp;

  const baseAc = calculateAC(rawData, modifiers, dexModifier);
  const initiativeBonus = calculateInitiativeBonus(rawData, modifiers, dexModifier, totalLevel);
  const deathSaves = extractDeathSaves(rawData);
  const savingThrows = calculateSavingThrows(abilityMods, modifiers, profBonus);
  const abilityChecks = calculateAbilityChecks(abilityMods, modifiers, profBonus);
  const origin = extractOrigin(rawData);

  const gold = rawData.currencies && rawData.currencies.gp ? rawData.currencies.gp : 0;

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
    level: totalLevel,
    hp: currentHp,
    maxHp: maxHp,
    tempHp: tempHp,
    ac: baseAc,
    initiativeBonus: initiativeBonus,
    abilityModifiers: abilityMods,
    savingThrows: savingThrows,
    abilityChecks: abilityChecks,
    deathSaves: deathSaves,
    origin: origin,
    gold: `${gold}g`,
    conditions: conditions,
    inventory: rawData.inventory ? rawData.inventory.map(i => i.definition.name) : [],
    avatarUrl: rawData.decorations?.avatarUrl || ''
  };
}

async function fetchFromDDB(characterId, isRetry = false) {
  try {
    const response = await axios.get(
      `https://character-service.dndbeyond.com/character/v5/character/${characterId}`,
      {
        headers: {
          'Cookie': process.env.DDB_COOKIE,
          'Authorization': `Bearer ${process.env.DDB_AUTH}`
        },
        // ถ้าไม่ตั้ง timeout ตัวละครคนเดียวที่ D&D Beyond ตอบช้า/ค้าง จะทำให้
        // Promise.all ใน pollOnce() รอทั้งชุดช้าตามไปด้วย ทั้งที่คนอื่นพร้อมแล้ว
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
    classes: raw.classes ? raw.classes.map(c => ({ name: c.definition?.name, level: c.level, subclass: c.subclass?.definition?.name })) : null,
    spellSlots: raw.spellSlots ?? '(field not present)',
    pactMagic: raw.pactMagic ?? '(field not present)',
    deathSaves: raw.deathSaves ?? '(field not present)',
    race: raw.race ?? '(field not present)',
    background: raw.background ?? '(field not present)',
    alignmentId: raw.alignmentId ?? '(field not present)',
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
  try {
    const info = await fetchRawDebugInfo(req.params.id);
    res.json(info);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = { router, fetchFromDDB, refreshAuthToken, startAuthAutoRefresh };