/**
 * Local Native 5e Character Store & D&D Beyond 1-Click Importer (Phase 2)
 * ------------------------------------------------------------------------
 * Stores campaign characters persistently in data/characters.json
 * Supports Dual-Mode ('ddb' | 'local'), DM PIN protection, and full live mutations:
 * - HP / Max HP / Temp HP
 * - Spell Slots (with 3D Spell Cast & Mana Restore events)
 * - Class Resources (Rage, Action Surge, Second Wind, Sorcery Points,
 *   Arcane Recovery, Bardic Inspiration, Channel Divinity)
 * - Death Saves & 5e Conditions
 */
const fs = require('fs');
const path = require('path');
const rules5e = require('./rules5e');

const DATA_DIR = path.join(__dirname, '..', 'data');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const CHARS_FILE = path.join(DATA_DIR, 'characters.json');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

let config = {
  mode: 'ddb', // 'ddb' | 'local'
  dmPin: ''    // optional DM PIN stored locally (overrides or supplements process.env.DM_PIN)
};
let localCharacters = [];

function loadFromDisk() {
  ensureDirs();
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        config.mode = parsed.mode === 'local' ? 'local' : 'ddb';
        config.dmPin = String(parsed.dmPin || '').trim();
      }
    }
  } catch (e) {
    console.warn('⚠️ [LocalStore] Could not read config.json:', e.message);
  }
  try {
    if (fs.existsSync(CHARS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CHARS_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        localCharacters = parsed;
      }
    }
  } catch (e) {
    console.warn('⚠️ [LocalStore] Could not read characters.json:', e.message);
  }
}

function saveConfig() {
  ensureDirs();
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
  } catch (e) {
    console.error('❌ [LocalStore] Failed to save config.json:', e.message);
  }
}

function saveCharacters(createBackup = false) {
  ensureDirs();
  try {
    fs.writeFileSync(CHARS_FILE, JSON.stringify(localCharacters, null, 2), 'utf8');
    if (createBackup) {
      const stamp = new Date().toISOString().slice(0, 10);
      const bkPath = path.join(BACKUP_DIR, `characters-${stamp}.json`);
      fs.writeFileSync(bkPath, JSON.stringify(localCharacters, null, 2), 'utf8');
    }
  } catch (e) {
    console.error('❌ [LocalStore] Failed to save characters.json:', e.message);
  }
}

function getEffectiveDmPin() {
  return (config.dmPin || process.env.DM_PIN || '').trim();
}

function verifyDmPin(providedPin) {
  const effective = getEffectiveDmPin();
  if (!effective) return true;
  return String(providedPin || '').trim() === effective;
}

function setDmPin(newPin) {
  config.dmPin = String(newPin || '').trim().slice(0, 32);
  saveConfig();
  return { hasPin: !!getEffectiveDmPin() };
}

function getMode() {
  return config.mode;
}

function setMode(nextMode) {
  config.mode = nextMode === 'local' ? 'local' : 'ddb';
  saveConfig();
  return config.mode;
}

function getCharacters() {
  return localCharacters;
}

function findChar(charId) {
  return localCharacters.find(c => String(c.id) === String(charId)) || null;
}

// 1-Click Import from D&D Beyond live state (or saved ddb-snapshot-v1.json)
function importFromDdbCharacters(ddbChars) {
  if (!Array.isArray(ddbChars) || ddbChars.length === 0) {
    // Try loading saved snapshot if live DDB array is empty
    const snapPath = path.join(BACKUP_DIR, 'ddb-snapshot-v1.json');
    if (fs.existsSync(snapPath)) {
      const snap = JSON.parse(fs.readFileSync(snapPath, 'utf8'));
      if (snap && Array.isArray(snap.characters) && snap.characters.length > 0) {
        ddbChars = snap.characters;
      }
    }
  }
  if (!Array.isArray(ddbChars) || ddbChars.length === 0) {
    return { ok: false, error: 'ไม่พบข้อมูลตัวละครจาก D&D Beyond หรือ Snapshot สำรอง' };
  }

  localCharacters = ddbChars.map(c => {
    const cloned = JSON.parse(JSON.stringify(c));
    cloned.localManaged = true;
    cloned.ruleset = cloned.ruleset || '2014/2024';
    if (typeof cloned.tempHp !== 'number') cloned.tempHp = 0;
    if (!cloned.deathSaves) cloned.deathSaves = { success: 0, fail: 0, source: 'local' };
    else cloned.deathSaves.source = 'local';
    if (!Array.isArray(cloned.conditions)) cloned.conditions = [];
    return cloned;
  });

  saveCharacters(true);
  return { ok: true, count: localCharacters.length, characters: localCharacters };
}

// === Interactive Local Mutations ===
function updateHp(charId, { delta, hp, maxHp, tempHp }) {
  const c = findChar(charId);
  if (!c) return null;
  const oldHp = Number(c.hp) || 0;
  if (Number.isFinite(Number(maxHp)) && Number(maxHp) >= 1) {
    c.maxHp = Math.min(999, Math.max(1, parseInt(maxHp, 10)));
  }
  if (Number.isFinite(Number(tempHp)) && Number(tempHp) >= 0) {
    c.tempHp = Math.min(999, Math.max(0, parseInt(tempHp, 10)));
  }
  if (Number.isFinite(Number(hp))) {
    c.hp = Math.max(0, Math.min(c.maxHp, parseInt(hp, 10)));
  } else if (Number.isFinite(Number(delta))) {
    let d = parseInt(delta, 10);
    // Damage absorbs Temp HP first (5e Core Rule!)
    if (d < 0 && c.tempHp > 0) {
      const dmg = Math.abs(d);
      const absorbed = Math.min(c.tempHp, dmg);
      c.tempHp -= absorbed;
      d = -(dmg - absorbed);
    }
    c.hp = Math.max(0, Math.min(c.maxHp, (Number(c.hp) || 0) + d));
  }
  // Auto-reset death saves if healed above 0 HP
  if (oldHp <= 0 && c.hp > 0 && c.deathSaves) {
    c.deathSaves.success = 0;
    c.deathSaves.fail = 0;
  }
  saveCharacters();
  return { char: c, oldHp, newHp: c.hp };
}

function toggleSpellSlot(charId, level, pipIndex) {
  const c = findChar(charId);
  if (!c || !Array.isArray(c.ddbSpellSlots)) return null;
  const slot = c.ddbSpellSlots.find(s => Number(s.level) === Number(level));
  if (!slot || !slot.max) return null;

  const remBefore = Math.max(0, slot.max - (slot.used || 0));
  const isSpending = pipIndex < remBefore;
  slot.used = isSpending
    ? Math.min(slot.max, (slot.used || 0) + 1)
    : Math.max(0, (slot.used || 0) - 1);
  slot.remaining = Math.max(0, slot.max - slot.used);
  saveCharacters();
  return { char: c, level: slot.level, isSpending, remaining: slot.remaining, max: slot.max };
}

function toggleClassResource(charId, resKey, pipIndex = 0) {
  const c = findChar(charId);
  if (!c) return null;

  const toggleSlotObj = (obj) => {
    if (!obj || !obj.max) return null;
    const remBefore = Math.max(0, obj.max - (obj.used || 0));
    const isSpending = obj.max === 1 ? (obj.used || 0) === 0 : (pipIndex < remBefore);
    obj.used = isSpending
      ? Math.min(obj.max, (obj.used || 0) + 1)
      : Math.max(0, (obj.used || 0) - 1);
    obj.remaining = Math.max(0, obj.max - obj.used);
    return { isSpending, used: obj.used, remaining: obj.remaining, max: obj.max };
  };

  let res = null;
  if (resKey === 'rage' && c.ddbRage) {
    res = toggleSlotObj(c.ddbRage);
  } else if (resKey === 'actionSurge' && c.ddbFighter?.actionSurge) {
    res = toggleSlotObj(c.ddbFighter.actionSurge);
  } else if (resKey === 'secondWind' && c.ddbFighter?.secondWind) {
    res = toggleSlotObj(c.ddbFighter.secondWind);
  } else if (c.ddbClassResources && c.ddbClassResources[resKey]) {
    res = toggleSlotObj(c.ddbClassResources[resKey]);
  }
  if (!res) return null;
  saveCharacters();
  return { char: c, resKey, ...res };
}

function updateDeathSaves(charId, { type, count }) {
  const c = findChar(charId);
  if (!c) return null;
  if (!c.deathSaves) c.deathSaves = { success: 0, fail: 0, source: 'local' };
  const val = Math.max(0, Math.min(3, parseInt(count, 10) || 0));
  if (type === 'success') c.deathSaves.success = val;
  if (type === 'fail') c.deathSaves.fail = val;
  c.deathSaves.source = 'local';
  saveCharacters();
  return { char: c };
}

function toggleCondition(charId, condName) {
  const c = findChar(charId);
  if (!c) return null;
  const clean = String(condName || '').trim().slice(0, 40);
  if (!clean) return null;
  if (!Array.isArray(c.conditions)) c.conditions = [];
  const idx = c.conditions.findIndex(x => String(typeof x === 'string' ? x : x?.name || '').toLowerCase() === clean.toLowerCase());
  if (idx >= 0) c.conditions.splice(idx, 1);
  else c.conditions.push(clean);
  saveCharacters();
  return { char: c };
}

// Phase 4: Create / Update / Delete / Level-Up Local 5e Character
function upsertCharacter(charInput) {
  const existingIdx = charInput.id
    ? localCharacters.findIndex(c => String(c.id) === String(charInput.id))
    : -1;
  const prev = existingIdx >= 0 ? localCharacters[existingIdx] : null;
  const built = rules5e.recalculateCharacter(charInput, prev);
  if (existingIdx >= 0) {
    localCharacters[existingIdx] = built;
  } else {
    localCharacters.push(built);
  }
  saveCharacters(true);
  return { ok: true, character: built, created: existingIdx < 0 };
}

function deleteCharacter(charId) {
  const idx = localCharacters.findIndex(c => String(c.id) === String(charId));
  if (idx < 0) return { ok: false, error: 'ไม่พบตัวละครนี้' };
  const [removed] = localCharacters.splice(idx, 1);
  saveCharacters(true);
  return { ok: true, removed };
}

function levelUpCharacter(charId, { className, hpGain } = {}) {
  const idx = localCharacters.findIndex(c => String(c.id) === String(charId));
  if (idx < 0) return { ok: false, error: 'ไม่พบตัวละครนี้' };
  const prev = localCharacters[idx];
  const classes = Array.isArray(prev.classes) && prev.classes.length > 0
    ? prev.classes.map(c => ({ ...c }))
    : [{ name: prev.class || 'Fighter', level: prev.level || 1, subclass: prev.subclass || '' }];

  const targetName = String(className || classes[0].name).trim();
  const targetCls = classes.find(c => c.name.toLowerCase() === targetName.toLowerCase());
  if (targetCls) {
    targetCls.level = Math.min(20, (parseInt(targetCls.level, 10) || 1) + 1);
  } else {
    classes.push({ name: targetName, level: 1, subclass: '' });
  }

  const def = rules5e.CLASSES_5E[targetName] || { hitDie: 8 };
  const conMod = rules5e.getMod(prev.abilityScores?.constitution ?? 10);
  const defaultGain = Math.max(1, (Math.floor(def.hitDie / 2) + 1) + conMod);
  const addHp = Number.isFinite(Number(hpGain)) ? Math.max(1, parseInt(hpGain, 10)) : defaultGain;

  const updated = rules5e.recalculateCharacter({
    ...prev,
    classes,
    maxHp: (Number(prev.maxHp) || 10) + addHp,
    hp: (Number(prev.hp) || 0) + addHp
  }, prev);
  localCharacters[idx] = updated;
  saveCharacters(true);
  return { ok: true, character: updated, hpGain: addHp };
}

loadFromDisk();

module.exports = {
  getMode,
  setMode,
  getEffectiveDmPin,
  verifyDmPin,
  setDmPin,
  getCharacters,
  findChar,
  importFromDdbCharacters,
  updateHp,
  toggleSpellSlot,
  toggleClassResource,
  updateDeathSaves,
  toggleCondition,
  upsertCharacter,
  deleteCharacter,
  levelUpCharacter,
  saveCharacters
};
