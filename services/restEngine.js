/**
 * Short Rest & Long Rest Engine (Phase 3 — Custom Table Rules)
 * -------------------------------------------------------------
 * - Short Rest:
 *   - No fixed duration text (DM decides!)
 *   - HP recovery: Math.min(maxHp, currentHp + Math.floor(maxHp / 2))
 *   - Optional Bard Song of Rest bonus (+1d6 / level-scaled die rolled via Quantum RNG)
 *   - Restores Short Rest resources: Fighter (Action Surge, Second Wind),
 *     Bard Lv.5+ (Bardic Inspiration), Cleric (Channel Divinity), Warlock Pact Slots
 *   - Optional Wizard Arcane Recovery: restores chosen Spell Slots up to
 *     the Wizard's highest available spell slot level (table house rule!)
 * - Long Rest:
 *   - Restores HP to Max, resets Death Saves, restores ALL Spell Slots & Class Resources
 */
const characterStore = require('./characterStore');
const quantumRng = require('./quantumRng');

function getHighestSpellSlotLevel(char) {
  const slots = Array.isArray(char?.ddbSpellSlots) ? char.ddbSpellSlots : [];
  let maxLv = 0;
  slots.forEach(s => {
    if (s && Number(s.max) > 0 && Number(s.level) > maxLv) maxLv = Number(s.level);
  });
  return maxLv;
}

function getPartySongOfRestDie(chars) {
  let best = 0;
  (chars || []).forEach(c => {
    const sr = c?.ddbClassResources?.songOfRest;
    if (sr && Number(sr.dieSides) > best) best = Number(sr.dieSides);
  });
  return best;
}

function performShortRest({ charIds = null, includeSongOfRest = false, arcaneRecoveryPlan = null } = {}) {
  const allChars = characterStore.getCharacters();
  const targets = Array.isArray(charIds) && charIds.length > 0
    ? allChars.filter(c => charIds.map(String).includes(String(c.id)))
    : allChars;

  if (targets.length === 0) return { ok: false, error: 'ไม่พบตัวละครสำหรับ Short Rest' };

  let songOfRestRoll = null;
  if (includeSongOfRest) {
    const dieSides = getPartySongOfRestDie(allChars) || 6;
    const r = quantumRng.rollSingleDie(dieSides);
    songOfRestRoll = { dieSides, value: r.value, source: r.source };
  }

  const summaries = [];
  let arcaneRecoveryUsedChar = null;

  targets.forEach(c => {
    const oldHp = Number(c.hp) || 0;
    const maxHp = Math.max(1, Number(c.maxHp) || 1);
    const baseHeal = Math.floor(maxHp / 2);
    const extraHeal = songOfRestRoll ? songOfRestRoll.value : 0;
    c.hp = Math.min(maxHp, oldHp + baseHeal + extraHeal);
    if (oldHp <= 0 && c.hp > 0 && c.deathSaves) {
      c.deathSaves.success = 0;
      c.deathSaves.fail = 0;
    }

    const restoredTags = [];
    // Fighter Short Rest resources
    if (c.ddbFighter?.actionSurge && c.ddbFighter.actionSurge.used > 0) {
      c.ddbFighter.actionSurge.used = 0;
      c.ddbFighter.actionSurge.remaining = c.ddbFighter.actionSurge.max;
      restoredTags.push('Action Surge');
    }
    if (c.ddbFighter?.secondWind && c.ddbFighter.secondWind.used > 0) {
      c.ddbFighter.secondWind.used = 0;
      c.ddbFighter.secondWind.remaining = c.ddbFighter.secondWind.max;
      restoredTags.push('Second Wind');
    }
    // Bard Lv.5+ Font of Inspiration
    if (c.ddbClassResources?.bardicInspiration?.shortRest && c.ddbClassResources.bardicInspiration.used > 0) {
      c.ddbClassResources.bardicInspiration.used = 0;
      c.ddbClassResources.bardicInspiration.remaining = c.ddbClassResources.bardicInspiration.max;
      restoredTags.push('Bardic Inspiration');
    }
    // Cleric Channel Divinity
    if (c.ddbClassResources?.channelDivinity && c.ddbClassResources.channelDivinity.used > 0) {
      c.ddbClassResources.channelDivinity.used = 0;
      c.ddbClassResources.channelDivinity.remaining = c.ddbClassResources.channelDivinity.max;
      restoredTags.push('Channel Divinity');
    }
    // Warlock Pact Magic Slots
    if (Array.isArray(c.ddbSpellSlots)) {
      c.ddbSpellSlots.forEach(s => {
        if (s && s.isPact && s.used > 0) {
          s.used = 0;
          s.remaining = s.max;
          restoredTags.push(`Pact Lv.${s.level}`);
        }
      });
    }

    // Wizard Arcane Recovery (Table Rule: recover chosen slot(s) up to highest available Spell Slot level!)
    if (
      arcaneRecoveryPlan &&
      String(arcaneRecoveryPlan.charId) === String(c.id) &&
      c.ddbClassResources?.arcaneRecovery &&
      c.ddbClassResources.arcaneRecovery.used === 0 &&
      Array.isArray(c.ddbSpellSlots)
    ) {
      const highestLv = getHighestSpellSlotLevel(c);
      const chosenLevel = Number(arcaneRecoveryPlan.level) || 0;
      if (chosenLevel >= 1 && chosenLevel <= highestLv) {
        const slot = c.ddbSpellSlots.find(s => Number(s.level) === chosenLevel && !s.isPact);
        if (slot && slot.used > 0) {
          slot.used = Math.max(0, slot.used - 1);
          slot.remaining = Math.max(0, slot.max - slot.used);
          c.ddbClassResources.arcaneRecovery.used = 1;
          c.ddbClassResources.arcaneRecovery.remaining = 0;
          restoredTags.push(`Arcane Recovery (Lv.${chosenLevel})`);
          arcaneRecoveryUsedChar = { charId: String(c.id), charName: c.name, level: chosenLevel, maxSlotLevels: highestLv };
        }
      }
    }

    summaries.push({
      id: c.id,
      name: c.name,
      healed: c.hp - oldHp,
      hp: c.hp,
      maxHp,
      restoredTags
    });
  });

  characterStore.saveCharacters(true);
  return { ok: true, summaries, songOfRestRoll, arcaneRecoveryUsedChar };
}

function performLongRest({ charIds = null } = {}) {
  const allChars = characterStore.getCharacters();
  const targets = Array.isArray(charIds) && charIds.length > 0
    ? allChars.filter(c => charIds.map(String).includes(String(c.id)))
    : allChars;

  if (targets.length === 0) return { ok: false, error: 'ไม่พบตัวละครสำหรับ Long Rest' };

  targets.forEach(c => {
    c.hp = Math.max(1, Number(c.maxHp) || 1);
    c.tempHp = 0;
    if (c.deathSaves) {
      c.deathSaves.success = 0;
      c.deathSaves.fail = 0;
    }
    if (Array.isArray(c.ddbSpellSlots)) {
      c.ddbSpellSlots.forEach(s => {
        if (s && s.max > 0) { s.used = 0; s.remaining = s.max; }
      });
    }
    if (c.ddbRage && c.ddbRage.max > 0) {
      c.ddbRage.used = 0; c.ddbRage.remaining = c.ddbRage.max;
    }
    if (c.ddbFighter?.actionSurge) {
      c.ddbFighter.actionSurge.used = 0;
      c.ddbFighter.actionSurge.remaining = c.ddbFighter.actionSurge.max;
    }
    if (c.ddbFighter?.secondWind) {
      c.ddbFighter.secondWind.used = 0;
      c.ddbFighter.secondWind.remaining = c.ddbFighter.secondWind.max;
    }
    if (c.ddbClassResources) {
      Object.values(c.ddbClassResources).forEach(res => {
        if (res && typeof res.max === 'number' && res.max > 0) {
          res.used = 0;
          res.remaining = res.max;
        }
      });
    }
  });

  characterStore.saveCharacters(true);
  return { ok: true, count: targets.length, charIds: targets.map(c => String(c.id)) };
}

module.exports = {
  getHighestSpellSlotLevel,
  performShortRest,
  performLongRest
};
