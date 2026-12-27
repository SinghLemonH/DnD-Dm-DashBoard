/**
 * D&D 5e Core Rules Compendium & Auto-Calculation Engine (2014 + 2024, Zero Paywall)
 * -----------------------------------------------------------------------------------
 * Covers all 13 Classes, full Subclasses, Races, Backgrounds, Feats, Multiclass Spell Slots,
 * Saving Throws, 18 Skills (Proficiency / Expertise / Jack of All Trades), and Class Resources.
 */

const CLASSES_5E = {
  Barbarian: {
    hitDie: 12, caster: 'none', prepared: false, saves: ['strength', 'constitution'],
    subclasses: ['Path of the Berserker', 'Path of the Totem Warrior (Wild Heart)', 'Path of the Zealot', 'Path of the Ancestral Guardian', 'Path of the Beast', 'Path of Wild Magic', 'Path of the Giant', 'Path of the World Tree (2024)']
  },
  Bard: {
    hitDie: 8, caster: 'full', prepared: false, saves: ['dexterity', 'charisma'],
    subclasses: ['College of Lore', 'College of Valor', 'College of Eloquence', 'College of Glamour', 'College of Swords', 'College of Whispers', 'College of Creation', 'College of Spirits', 'College of Dance (2024)']
  },
  Cleric: {
    hitDie: 8, caster: 'full', prepared: true, saves: ['wisdom', 'charisma'],
    subclasses: ['Life Domain', 'Light Domain', 'Tempest Domain', 'Trickery Domain', 'War Domain', 'Knowledge Domain', 'Nature Domain', 'Grave Domain', 'Forge Domain', 'Twilight Domain', 'Peace Domain', 'Order Domain', 'Arcana Domain']
  },
  Druid: {
    hitDie: 8, caster: 'full', prepared: true, saves: ['intelligence', 'wisdom'],
    subclasses: ['Circle of the Moon', 'Circle of the Land', 'Circle of Stars', 'Circle of Wildfire', 'Circle of Spores', 'Circle of Dreams', 'Circle of the Shepherd', 'Circle of the Sea (2024)']
  },
  Fighter: {
    hitDie: 10, caster: 'none', prepared: false, saves: ['strength', 'constitution'],
    subclasses: ['Champion', 'Battle Master', 'Eldritch Knight', 'Echo Knight', 'Rune Knight', 'Psi Warrior', 'Samurai', 'Cavalier', 'Arcane Archer', 'Banneret']
  },
  Monk: {
    hitDie: 8, caster: 'none', prepared: false, saves: ['strength', 'dexterity'],
    subclasses: ['Way of the Open Hand', 'Way of Shadow', 'Way of Mercy', 'Way of the Four Elements', 'Way of the Astral Self', 'Way of the Kensei', 'Way of the Drunken Master', 'Way of the Ascendant Dragon']
  },
  Paladin: {
    hitDie: 10, caster: 'half', prepared: true, saves: ['wisdom', 'charisma'],
    subclasses: ['Oath of Devotion', 'Oath of Vengeance', 'Oath of the Ancients', 'Oath of Conquest', 'Oath of Redemption', 'Oath of Glory', 'Oath of the Watchers', 'Oath of the Crown', 'Oathbreaker']
  },
  Ranger: {
    hitDie: 10, caster: 'half', prepared: false, saves: ['strength', 'dexterity'],
    subclasses: ['Gloom Stalker', 'Hunter', 'Beast Master', 'Fey Wanderer', 'Horizon Walker', 'Monster Slayer', 'Swarmkeeper', 'Drakewarden']
  },
  Rogue: {
    hitDie: 8, caster: 'none', prepared: false, saves: ['dexterity', 'intelligence'],
    subclasses: ['Assassin', 'Thief', 'Arcane Trickster', 'Swashbuckler', 'Soulknife', 'Phantom', 'Scout', 'Inquisitive', 'Mastermind']
  },
  Sorcerer: {
    hitDie: 6, caster: 'full', prepared: false, saves: ['constitution', 'charisma'],
    subclasses: ['Draconic Bloodline', 'Wild Magic', 'Aberrant Mind', 'Clockwork Soul', 'Divine Soul', 'Shadow Magic', 'Storm Sorcery', 'Lunar Sorcery']
  },
  Warlock: {
    hitDie: 8, caster: 'pact', prepared: false, saves: ['wisdom', 'charisma'],
    subclasses: ['The Fiend', 'The Hexblade', 'The Archfey', 'The Great Old One', 'The Celestial', 'The Genie', 'The Fathomless', 'The Undead']
  },
  Wizard: {
    hitDie: 6, caster: 'full', prepared: true, saves: ['intelligence', 'wisdom'],
    subclasses: ['School of Divination', 'School of Evocation', 'School of Abjuration', 'School of Illusion', 'School of Conjuration', 'School of Enchantment', 'School of Necromancy', 'School of Transmutation', 'Bladesinging', 'Chronurgy Magic', 'Graviturgy Magic', 'Order of Scribes', 'War Magic']
  },
  Artificer: {
    hitDie: 8, caster: 'artificer', prepared: true, saves: ['constitution', 'intelligence'],
    subclasses: ['Artillerist', 'Battle Smith', 'Armorer', 'Alchemist']
  }
};

const RACES_5E = [
  { name: 'Human', speed: 30 },
  { name: 'Variant Human', speed: 30 },
  { name: 'Elf (High)', speed: 30 },
  { name: 'Elf (Wood)', speed: 35 },
  { name: 'Elf (Drow)', speed: 30 },
  { name: 'Half-Elf', speed: 30 },
  { name: 'Dwarf (Hill)', speed: 25 },
  { name: 'Dwarf (Mountain)', speed: 25 },
  { name: 'Halfling', speed: 25 },
  { name: 'Dragonborn', speed: 30 },
  { name: 'Gnome', speed: 25 },
  { name: 'Half-Orc', speed: 30 },
  { name: 'Tiefling', speed: 30 },
  { name: 'Aasimar', speed: 30 },
  { name: 'Goliath', speed: 35 },
  { name: 'Tabaxi', speed: 30 },
  { name: 'Genasi', speed: 30 },
  { name: 'Warforged', speed: 30 },
  { name: 'Harengon', speed: 30 },
  { name: 'Custom Lineage', speed: 30 }
];

const BACKGROUNDS_5E = [
  'Acolyte', 'Artisan', 'Charlatan', 'Criminal / Spy', 'Entertainer', 'Farmer',
  'Folk Hero', 'Guard', 'Guide', 'Guild Artisan', 'Hermit', 'Merchant',
  'Noble', 'Outlander', 'Sage', 'Sailor', 'Scribe', 'Soldier', 'Urchin', 'Wayfarer'
];

const FEATS_5E = [
  'Ability Score Improvement', 'Alert', 'Crossbow Expert', 'Dual Wielder', 'Elemental Adept',
  'Fey Touched', 'Great Weapon Master', 'Healer', 'Heavy Armor Master', 'Inspiring Leader',
  'Lucky', 'Mage Slayer', 'Magic Initiate', 'Metamagic Adept', 'Mobile', 'Observant',
  'Polearm Master', 'Resilient', 'Ritual Caster', 'Savage Attacker', 'Sentinel',
  'Shadow Touched', 'Sharpshooter', 'Shield Master', 'Skill Expert', 'Skilled',
  'Spell Sniper', 'Tavern Brawler', 'Telekinetic', 'Telepathic', 'Tough', 'War Caster'
];

const SKILLS_5E = [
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

const MULTICLASS_SLOTS_TABLE = [
  [],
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

function getProficiencyBonus(totalLevel) {
  return Math.ceil((Math.max(1, Number(totalLevel) || 1)) / 4) + 1;
}

function getMod(score) {
  return Math.floor(((Number(score) || 10) - 10) / 2);
}

function recalculateCharacter(char, prevChar = null) {
  const classes = Array.isArray(char.classes) && char.classes.length > 0
    ? char.classes.map(c => ({
        name: String(c.name || 'Fighter').trim(),
        level: Math.max(1, Math.min(20, parseInt(c.level, 10) || 1)),
        subclass: String(c.subclass || '').trim()
      }))
    : [{ name: char.class || 'Fighter', level: Math.max(1, parseInt(char.level, 10) || 1), subclass: char.subclass || '' }];

  const totalLevel = Math.min(20, classes.reduce((s, c) => s + c.level, 0));
  const profBonus = getProficiencyBonus(totalLevel);

  // Ability scores (default 10 if not set)
  const rawStats = char.abilityScores || prevChar?.abilityScores || {
    strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10
  };
  const abilityScores = {
    strength: Math.max(1, Math.min(30, parseInt(rawStats.strength, 10) || 10)),
    dexterity: Math.max(1, Math.min(30, parseInt(rawStats.dexterity, 10) || 10)),
    constitution: Math.max(1, Math.min(30, parseInt(rawStats.constitution, 10) || 10)),
    intelligence: Math.max(1, Math.min(30, parseInt(rawStats.intelligence, 10) || 10)),
    wisdom: Math.max(1, Math.min(30, parseInt(rawStats.wisdom, 10) || 10)),
    charisma: Math.max(1, Math.min(30, parseInt(rawStats.charisma, 10) || 10))
  };
  const mods = {
    strength: getMod(abilityScores.strength),
    dexterity: getMod(abilityScores.dexterity),
    constitution: getMod(abilityScores.constitution),
    intelligence: getMod(abilityScores.intelligence),
    wisdom: getMod(abilityScores.wisdom),
    charisma: getMod(abilityScores.charisma)
  };

  // Saving throws
  const primaryDef = CLASSES_5E[classes[0].name] || CLASSES_5E.Fighter;
  const saveProfs = Array.isArray(char.saveProficiencies)
    ? char.saveProficiencies
    : (prevChar?.savingThrows
        ? Object.entries(prevChar.savingThrows).filter(([, v]) => v?.proficient).map(([k]) => k)
        : primaryDef.saves);
  const savingThrows = {};
  ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'].forEach(ab => {
    const prof = saveProfs.includes(ab);
    savingThrows[ab] = { modifier: mods[ab] + (prof ? profBonus : 0), proficient: prof };
  });

  // 18 Skills (including Bard Jack of All Trades at Bard Lv.2+)
  const bardCls = classes.find(c => /bard/i.test(c.name));
  const hasJackOfAllTrades = bardCls && bardCls.level >= 2;
  const skillProfs = char.skillProficiencies || {}; // { key: 0 | 1 | 2 }
  const abilityChecks = SKILLS_5E.map(sk => {
    let rank = Number(skillProfs[sk.key]);
    if (!Number.isFinite(rank) && prevChar && Array.isArray(prevChar.abilityChecks)) {
      const prevSk = prevChar.abilityChecks.find(x => x.key === sk.key || x.label === sk.label);
      rank = prevSk ? (prevSk.expertise ? 2 : (prevSk.proficient ? 1 : 0)) : 0;
    }
    if (!Number.isFinite(rank)) rank = 0;
    const bonus = rank === 2
      ? profBonus * 2
      : (rank === 1 ? profBonus : (hasJackOfAllTrades ? Math.floor(profBonus / 2) : 0));
    return {
      key: sk.key,
      label: sk.label,
      ability: sk.ability,
      modifier: mods[sk.ability] + bonus,
      proficient: rank >= 1,
      expertise: rank === 2
    };
  });

  // Spell Slots (Multiclass PHB p.165 + Warlock Pact Magic)
  let effCasterLv = 0;
  let warlockLv = 0;
  classes.forEach(c => {
    const def = CLASSES_5E[c.name];
    if (!def) return;
    if (def.caster === 'full') effCasterLv += c.level;
    else if (def.caster === 'artificer') effCasterLv += Math.ceil(c.level / 2);
    else if (def.caster === 'half') effCasterLv += Math.floor(c.level / 2);
    else if (def.caster === 'pact') warlockLv += c.level;
    else if (/eldritch knight|arcane trickster/i.test(c.subclass)) effCasterLv += Math.floor(c.level / 3);
  });

  const prevSlots = Array.isArray(prevChar?.ddbSpellSlots) ? prevChar.ddbSpellSlots : [];
  const ddbSpellSlots = [];
  const row = MULTICLASS_SLOTS_TABLE[Math.min(20, effCasterLv)] || [];
  row.forEach((maxSlots, idx) => {
    const lv = idx + 1;
    const prev = prevSlots.find(s => !s.isPact && Number(s.level) === lv);
    const used = prev ? Math.min(maxSlots, Math.max(0, Number(prev.used) || 0)) : 0;
    ddbSpellSlots.push({ level: lv, max: maxSlots, used, remaining: Math.max(0, maxSlots - used), isPact: false });
  });
  if (warlockLv >= 1) {
    const pactMax = warlockLv >= 17 ? 4 : (warlockLv >= 11 ? 3 : (warlockLv >= 2 ? 2 : 1));
    const pactLv = Math.min(5, Math.ceil(warlockLv / 2));
    const prev = prevSlots.find(s => s.isPact);
    const used = prev ? Math.min(pactMax, Math.max(0, Number(prev.used) || 0)) : 0;
    ddbSpellSlots.push({ level: pactLv, max: pactMax, used, remaining: Math.max(0, pactMax - used), isPact: true });
  }

  // Class Resources (Rage, Fighter, Sorcery, Arcane Recovery, Bardic Inspiration, Song of Rest, Channel Divinity)
  const getLv = (re) => {
    const f = classes.find(c => re.test(c.name));
    return f ? f.level : 0;
  };
  const barbLv = getLv(/barbarian/i);
  let ddbRage = null;
  if (barbLv >= 1) {
    const maxR = barbLv >= 20 ? 99 : (barbLv >= 17 ? 6 : (barbLv >= 12 ? 5 : (barbLv >= 6 ? 4 : (barbLv >= 3 ? 3 : 2))));
    const usedR = Math.min(maxR, Number(prevChar?.ddbRage?.used) || 0);
    ddbRage = { max: maxR, used: usedR, remaining: Math.max(0, maxR - usedR) };
  }

  const fighterLv = getLv(/fighter/i);
  let ddbFighter = null;
  if (fighterLv >= 1) {
    const swMax = 1;
    const swUsed = Math.min(swMax, Number(prevChar?.ddbFighter?.secondWind?.used) || 0);
    const asMax = fighterLv >= 17 ? 2 : (fighterLv >= 2 ? 1 : 0);
    const asUsed = Math.min(asMax, Number(prevChar?.ddbFighter?.actionSurge?.used) || 0);
    ddbFighter = {
      secondWind: { max: swMax, used: swUsed, remaining: Math.max(0, swMax - swUsed) },
      actionSurge: asMax > 0 ? { max: asMax, used: asUsed, remaining: Math.max(0, asMax - asUsed) } : null
    };
  }

  const prevRes = prevChar?.ddbClassResources || {};
  const ddbClassResources = {};
  const sorcLv = getLv(/sorcerer/i);
  if (sorcLv >= 2) {
    const used = Math.min(sorcLv, Number(prevRes.sorceryPoints?.used) || 0);
    ddbClassResources.sorceryPoints = { max: sorcLv, used, remaining: Math.max(0, sorcLv - used), level: sorcLv };
  }
  const wizLv = getLv(/wizard/i);
  if (wizLv >= 1) {
    const used = Math.min(1, Number(prevRes.arcaneRecovery?.used) || 0);
    const highestSlot = Math.max(1, ...ddbSpellSlots.map(s => Number(s.level) || 0));
    ddbClassResources.arcaneRecovery = { max: 1, used, remaining: 1 - used, maxSlotLevels: highestSlot, level: wizLv };
  }
  if (bardCls) {
    const maxBi = Math.max(1, mods.charisma);
    const used = Math.min(maxBi, Number(prevRes.bardicInspiration?.used) || 0);
    const dieSides = bardCls.level >= 15 ? 12 : (bardCls.level >= 10 ? 10 : (bardCls.level >= 5 ? 8 : 6));
    ddbClassResources.bardicInspiration = { max: maxBi, used, remaining: Math.max(0, maxBi - used), dieSides, shortRest: bardCls.level >= 5, level: bardCls.level };
    if (bardCls.level >= 2) {
      ddbClassResources.songOfRest = { dieSides: 6, level: bardCls.level };
    }
  }
  const clericCls = classes.find(c => /cleric/i.test(c.name));
  if (clericCls && clericCls.level >= 2 && /life/i.test(clericCls.subclass || '')) {
    const maxCd = clericCls.level >= 18 ? 3 : (clericCls.level >= 6 ? 2 : 1);
    const used = Math.min(maxCd, Number(prevRes.channelDivinity?.used) || 0);
    ddbClassResources.channelDivinity = { max: maxCd, used, remaining: Math.max(0, maxCd - used), isLifeDomain: true, healPool: clericCls.level * 5, level: clericCls.level };
  }

  const formatCls = (c) => c.subclass ? `${c.name} (${c.subclass})` : c.name;
  const classSummary = classes.length > 1
    ? classes.map(c => `${formatCls(c)} ${c.level}`).join(' / ')
    : `${formatCls(classes[0])} · Lv ${totalLevel}`;

  const canPrepareSpells = classes.some(c => CLASSES_5E[c.name]?.prepared);

  return {
    ...(prevChar || {}),
    ...char,
    id: String(char.id || `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
    localManaged: true,
    name: String(char.name || 'New Adventurer').trim(),
    ruleset: char.ruleset || prevChar?.ruleset || '2014/2024',
    race: String(char.race || prevChar?.race || 'Human').trim(),
    classes,
    class: classes[0].name,
    subclass: classes.map(c => c.subclass).filter(Boolean).join(' / '),
    level: totalLevel,
    classSummary,
    abilityScores,
    savingThrows,
    abilityChecks,
    hp: Math.max(0, Math.min(Number(char.maxHp) || 10, Number(char.hp ?? char.maxHp) || 10)),
    maxHp: Math.max(1, Number(char.maxHp) || 10),
    tempHp: Math.max(0, Number(char.tempHp) || 0),
    ac: Math.max(1, Number(char.ac) || (10 + mods.dexterity)),
    speed: Math.max(0, Number(char.speed) || 30),
    gold: String(char.gold ?? prevChar?.gold ?? '0g'),
    ddbSpellSlots,
    ddbRage,
    ddbFighter,
    ddbClassResources: Object.keys(ddbClassResources).length > 0 ? ddbClassResources : null,
    canPrepareSpells,
    spells: Array.isArray(char.spells) ? char.spells : (prevChar?.spells || []),
    inventory: Array.isArray(char.inventory) ? char.inventory : (prevChar?.inventory || []),
    feats: Array.isArray(char.feats) ? char.feats : (prevChar?.feats || []),
    conditions: Array.isArray(char.conditions) ? char.conditions : (prevChar?.conditions || []),
    deathSaves: char.deathSaves || prevChar?.deathSaves || { success: 0, fail: 0, source: 'local' }
  };
}

module.exports = {
  CLASSES_5E,
  RACES_5E,
  BACKGROUNDS_5E,
  FEATS_5E,
  SKILLS_5E,
  getProficiencyBonus,
  getMod,
  recalculateCharacter
};
