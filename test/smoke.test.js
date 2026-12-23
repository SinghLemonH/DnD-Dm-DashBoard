const test = require('node:test');
const assert = require('node:assert/strict');
const {
  isChampionAttackCrit,
  extractSpellSlots,
  extractRageSlots,
  extractFighterSlots,
  calculateAC,
  calculateAbilityChecks,
  normalizePartyInventory
} = require('../routes/character');

test('Fighter Action Surge & Second Wind extraction from D&D Beyond actions.class', () => {
  const f = extractFighterSlots({
    classes: [{ definition: { name: 'Fighter' }, level: 5 }],
    actions: {
      class: [
        { name: 'Action Surge', limitedUse: { maxUses: 1, numberUsed: 1 } },
        { name: 'Second Wind', limitedUse: { maxUses: 3, numberUsed: 1 } }
      ]
    }
  });
  assert.deepEqual(f.actionSurge, { used: 1, max: 1, remaining: 0 });
  assert.deepEqual(f.secondWind, { used: 1, max: 3, remaining: 2 });
});

test('Unarmored AC calculates Draconic Resilience (2014 & 2024) and Barbarian Unarmored Defense', () => {
  // Chara (Draconic Sorcerer: DEX +2, CHA +3 -> AC 15)
  const chara2014 = calculateAC({ inventory: [] }, [{ type: 'set', subType: 'unarmored-armor-class', value: 3 }], { dexterity: 2, charisma: 3 });
  assert.equal(chara2014, 15);
  const chara2024 = calculateAC({ inventory: [] }, [{ type: 'set', subType: 'unarmored-armor-class', statId: 6 }], { dexterity: 2, charisma: 3 });
  assert.equal(chara2024, 15);
  // Barbarian Unarmored Defense: DEX +2, CON +3 -> AC 15
  const barbAc = calculateAC({ inventory: [] }, [{ type: 'set', subType: 'unarmored-armor-class', statId: 3 }], { dexterity: 2, constitution: 3 });
  assert.equal(barbAc, 15);
});

test('Bard Jack of All Trades adds half-proficiency to non-proficient skills', () => {
  const skills = calculateAbilityChecks(
    { strength: 0, dexterity: 3, constitution: 1, intelligence: 0, wisdom: 1, charisma: 3 },
    [{ type: 'half-proficiency', subType: 'ability-checks' }, { type: 'proficiency', subType: 'persuasion' }],
    2
  );
  const athletics = skills.find(s => s.key === 'athletics');
  const persuasion = skills.find(s => s.key === 'persuasion');
  assert.equal(athletics.modifier, 1); // 0 STR + 1 half-prof
  assert.equal(persuasion.modifier, 5); // 3 CHA + 2 prof
});

test('Fighter Champion Improved Critical triggers ONLY on 19 + Attack', () => {
  assert.equal(isChampionAttackCrit('Xin Zhao', 'Spear', 'to hit', 20, 1, [19], ['Xin Zhao']), true);
  assert.equal(isChampionAttackCrit('Xin Zhao', 'DEX Save', 'save', 20, 1, [19], ['Xin Zhao']), false);
  assert.equal(isChampionAttackCrit('Xin Zhao', 'Athletics', 'check', 20, 1, [19], ['Xin Zhao']), false);
  assert.equal(isChampionAttackCrit('Calder', 'Fire Bolt', 'to hit', 20, 1, [19], ['Xin Zhao']), false);
  assert.equal(isChampionAttackCrit('Xin Zhao', 'Spear', 'to hit', 20, 1, [18], ['Xin Zhao']), false);
});

test('5e Multiclass & Single-Class Spell Slot calculation with live used count', () => {
  // Calder: Wizard 4 + Artificer 1 -> Caster Lv.5 (4/3/2)
  const calderSlots = extractSpellSlots({
    classes: [
      { definition: { name: 'Artificer' }, level: 1 },
      { definition: { name: 'Wizard' }, level: 4 }
    ],
    spellSlots: [
      { level: 1, used: 1, available: 0 },
      { level: 2, used: 0, available: 0 },
      { level: 3, used: 2, available: 0 }
    ]
  });
  assert.equal(calderSlots.length, 3);
  assert.deepEqual(calderSlots.map(s => [s.level, s.remaining, s.max]), [
    [1, 3, 4],
    [2, 3, 3],
    [3, 0, 2]
  ]);

  // Martial (Fighter Champion 5) -> 0 slots
  const xinSlots = extractSpellSlots({
    classes: [{ definition: { name: 'Fighter' }, subclassDefinition: { name: 'Champion' }, level: 5 }],
    spellSlots: [{ level: 1, used: 0, available: 0 }]
  });
  assert.equal(xinSlots.length, 0);
});

test('Barbarian Rage Slots extraction from D&D Beyond actions.class', () => {
  const rage = extractRageSlots({
    classes: [{ definition: { name: 'Barbarian' }, level: 5 }],
    actions: {
      class: [{ name: 'Rage', limitedUse: { maxUses: 3, numberUsed: 1 } }]
    }
  });
  assert.deepEqual(rage, { used: 1, max: 3, remaining: 2 });

  const nonBarb = extractRageSlots({
    classes: [{ definition: { name: 'Wizard' }, level: 5 }],
    actions: { class: [] }
  });
  assert.equal(nonBarb, null);
});

test('Party Inventory filters out orphaned deleted-container items', () => {
  const normalized = normalizePartyInventory({
    currency: { pp: 0, gp: 70, ep: 0, sp: 0, cp: 0 },
    partyItems: [
      { id: 1, quantity: 1, containerEntityId: 7211170, definition: { name: 'Boots of Elvenkind', filterType: 'Wondrous item', magic: true, rarity: 'Uncommon' } },
      { id: 2, quantity: 3, containerEntityId: 7211170, definition: { name: 'Potion of Healing', filterType: 'Potion', magic: true, rarity: 'Common' } },
      { id: 3, quantity: 1, containerEntityId: 926448493, definition: { name: 'Orphaned Rifle', filterType: 'Weapon', magic: false } }
    ]
  }, '7211170');

  assert.equal(normalized.coins.gp, 70);
  assert.equal(normalized.items.length, 2);
  assert.deepEqual(normalized.items.map(i => i.name), ['Boots of Elvenkind', 'Potion of Healing']);
});
