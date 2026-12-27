/**
 * Modular D&D 5e Character Builder, Sheet Editor & Level-Up Wizard (Phase 4)
 * Supports all 13 Classes, full Subclasses, Races, Backgrounds, Feats, 2014 & 2024 Rules,
 * Multiclassing, Spells & Inventory — Zero Paywall.
 */
(function () {
  let compendiumCache = null;
  let draftChar = null;
  let activeTab = 'core';

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
  }

  async function ensureCompendium() {
    if (compendiumCache) return compendiumCache;
    const res = await fetch('/api/5e/compendium');
    compendiumCache = await res.json();
    return compendiumCache;
  }

  function makeBlankDraft() {
    return {
      id: null,
      name: '',
      ruleset: '2014/2024',
      race: 'Human',
      backgroundName: 'Folk Hero',
      avatarUrl: '',
      hp: 10,
      maxHp: 10,
      tempHp: 0,
      ac: 12,
      speed: 30,
      gold: '10g',
      classes: [{ name: 'Fighter', level: 1, subclass: '' }],
      abilityScores: { strength: 15, dexterity: 14, constitution: 13, intelligence: 12, wisdom: 10, charisma: 8 },
      saveProficiencies: ['strength', 'constitution'],
      skillProficiencies: {},
      feats: [],
      spells: [],
      inventory: []
    };
  }

  function cloneExistingToDraft(char) {
    const cloned = JSON.parse(JSON.stringify(char));
    const saveProfs = [];
    if (cloned.savingThrows) {
      Object.entries(cloned.savingThrows).forEach(([ab, v]) => { if (v && v.proficient) saveProfs.push(ab); });
    }
    const skillProfs = {};
    if (Array.isArray(cloned.abilityChecks)) {
      cloned.abilityChecks.forEach(sk => {
        if (sk && sk.key) skillProfs[sk.key] = sk.expertise ? 2 : (sk.proficient ? 1 : 0);
      });
    }
    const scores = cloned.abilityScores || { strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10 };
    return {
      ...cloned,
      ruleset: cloned.ruleset || '2014/2024',
      race: cloned.race || 'Human',
      backgroundName: cloned.backgroundInfo?.name || cloned.backgroundName || 'Folk Hero',
      classes: Array.isArray(cloned.classes) && cloned.classes.length > 0
        ? cloned.classes
        : [{ name: cloned.class || 'Fighter', level: cloned.level || 1, subclass: cloned.subclass || '' }],
      abilityScores: scores,
      saveProficiencies: saveProfs,
      skillProficiencies: skillProfs,
      feats: Array.isArray(cloned.feats) ? cloned.feats : [],
      spells: Array.isArray(cloned.spells) ? cloned.spells : [],
      inventory: Array.isArray(cloned.inventory) ? cloned.inventory : []
    };
  }

  function syncCoreInputsToDraft() {
    if (!draftChar) return;
    const g = (id) => document.getElementById(id);
    if (g('cb-name')) draftChar.name = g('cb-name').value.trim();
    if (g('cb-ruleset')) draftChar.ruleset = g('cb-ruleset').value;
    if (g('cb-race')) draftChar.race = g('cb-race').value;
    if (g('cb-bg')) draftChar.backgroundName = g('cb-bg').value;
    if (g('cb-avatar')) draftChar.avatarUrl = g('cb-avatar').value.trim();
    if (g('cb-maxhp')) draftChar.maxHp = Math.max(1, parseInt(g('cb-maxhp').value, 10) || 10);
    if (g('cb-hp')) draftChar.hp = Math.max(0, Math.min(draftChar.maxHp, parseInt(g('cb-hp').value, 10) || 0));
    if (g('cb-ac')) draftChar.ac = Math.max(1, parseInt(g('cb-ac').value, 10) || 10);
    if (g('cb-speed')) draftChar.speed = Math.max(0, parseInt(g('cb-speed').value, 10) || 30);
    if (g('cb-gold')) draftChar.gold = g('cb-gold').value.trim() || '0g';

    // Sync multiclass rows
    document.querySelectorAll('.cb-class-row').forEach((row, idx) => {
      if (!draftChar.classes[idx]) return;
      const clsSel = row.querySelector('.cb-cls-name');
      const lvInp = row.querySelector('.cb-cls-lv');
      const subInp = row.querySelector('.cb-cls-sub');
      if (clsSel) draftChar.classes[idx].name = clsSel.value;
      if (lvInp) draftChar.classes[idx].level = Math.max(1, Math.min(20, parseInt(lvInp.value, 10) || 1));
      if (subInp) draftChar.classes[idx].subclass = subInp.value.trim();
    });

    // Sync ability scores & saves
    ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'].forEach(ab => {
      const inp = g(`cb-stat-${ab}`);
      if (inp) draftChar.abilityScores[ab] = Math.max(1, Math.min(30, parseInt(inp.value, 10) || 10));
    });
    const saveCbs = document.querySelectorAll('.cb-save-cb');
    if (saveCbs.length > 0) {
      draftChar.saveProficiencies = [...saveCbs].filter(c => c.checked).map(c => c.value);
    }
    document.querySelectorAll('.cb-skill-sel').forEach(sel => {
      draftChar.skillProficiencies[sel.getAttribute('data-skill')] = parseInt(sel.value, 10) || 0;
    });
  }

  function switchBuilderTab(tab) {
    syncCoreInputsToDraft();
    activeTab = tab;
    renderBuilderModal();
  }

  function addMulticlassRow() {
    syncCoreInputsToDraft();
    draftChar.classes.push({ name: 'Wizard', level: 1, subclass: '' });
    renderBuilderModal();
  }

  function removeMulticlassRow(idx) {
    syncCoreInputsToDraft();
    if (draftChar.classes.length <= 1) return;
    draftChar.classes.splice(idx, 1);
    renderBuilderModal();
  }

  function onClassSelectChange(idx, newClass) {
    syncCoreInputsToDraft();
    draftChar.classes[idx].name = newClass;
    draftChar.classes[idx].subclass = '';
    renderBuilderModal();
  }

  function applyStandardArray() {
    syncCoreInputsToDraft();
    const arr = [15, 14, 13, 12, 10, 8];
    ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'].forEach((ab, i) => {
      draftChar.abilityScores[ab] = arr[i];
    });
    renderBuilderModal();
  }

  function roll4d6DropLowest() {
    syncCoreInputsToDraft();
    ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'].forEach(ab => {
      const rolls = [0, 0, 0, 0].map(() => Math.floor(Math.random() * 6) + 1).sort((a, b) => a - b);
      draftChar.abilityScores[ab] = rolls[1] + rolls[2] + rolls[3];
    });
    renderBuilderModal();
  }

  function addFeatToDraft() {
    syncCoreInputsToDraft();
    const sel = document.getElementById('cb-feat-pick');
    const custom = document.getElementById('cb-feat-custom');
    const tagSel = document.getElementById('cb-feat-tag');
    const descInp = document.getElementById('cb-feat-desc');
    const name = (custom && custom.value.trim()) || (sel && sel.value);
    if (!name) return;
    draftChar.feats.push({
      name,
      sourceTag: (tagSel && tagSel.value) || 'Lv.4 Feat',
      description: (descInp && descInp.value.trim()) || ''
    });
    renderBuilderModal();
  }

  function removeFeatFromDraft(idx) {
    syncCoreInputsToDraft();
    draftChar.feats.splice(idx, 1);
    renderBuilderModal();
  }

  function addSpellToDraft() {
    syncCoreInputsToDraft();
    const nm = document.getElementById('cb-sp-name')?.value.trim();
    if (!nm) return;
    const lv = parseInt(document.getElementById('cb-sp-lv')?.value, 10) || 0;
    const school = document.getElementById('cb-sp-school')?.value || 'Evocation';
    const conc = !!document.getElementById('cb-sp-conc')?.checked;
    const rit = !!document.getElementById('cb-sp-rit')?.checked;
    const desc = document.getElementById('cb-sp-desc')?.value.trim() || '';
    draftChar.spells.push({
      name: nm, level: lv, school, concentration: conc, ritual: rit,
      prepared: true, alwaysPrepared: lv === 0, description: desc
    });
    renderBuilderModal();
  }

  function removeSpellFromDraft(idx) {
    syncCoreInputsToDraft();
    draftChar.spells.splice(idx, 1);
    renderBuilderModal();
  }

  function addItemToDraft() {
    syncCoreInputsToDraft();
    const nm = document.getElementById('cb-it-name')?.value.trim();
    if (!nm) return;
    const qty = Math.max(1, parseInt(document.getElementById('cb-it-qty')?.value, 10) || 1);
    const type = document.getElementById('cb-it-type')?.value.trim() || 'Gear';
    const desc = document.getElementById('cb-it-desc')?.value.trim() || '';
    draftChar.inventory.push({ name: nm, quantity: qty, type, description: desc, equipped: false });
    renderBuilderModal();
  }

  function removeItemFromDraft(idx) {
    syncCoreInputsToDraft();
    draftChar.inventory.splice(idx, 1);
    renderBuilderModal();
  }

  async function saveCharacterDraft() {
    syncCoreInputsToDraft();
    if (!draftChar.name) { alert('กรุณากรอกชื่อตัวละคร'); return; }
    draftChar.backgroundInfo = { name: draftChar.backgroundName || 'Folk Hero', featureName: '', description: '' };
    try {
      const res = await fetch('/api/local/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draftChar)
      });
      const data = await res.json();
      if (!res.ok) { alert('❌ ' + (data.error || 'บันทึกไม่สำเร็จ')); return; }
      window.__dataMode = 'local';
      if (typeof updateLocalModePill === 'function') updateLocalModePill();
      closeStatModal();
    } catch (e) {
      alert('❌ เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
    }
  }

  async function quickLevelUpChar(charId) {
    const chars = window.__lastCharacters || [];
    const char = chars.find(c => String(c.id) === String(charId));
    if (!char) return;
    const clsName = prompt(`⬆ LEVEL UP สำหรับ ${char.name}!\nพิมพ์ชื่อคลาสที่ต้องการอัปเลเวล +1 (เช่น ${char.class}):`, char.class || 'Fighter');
    if (!clsName) return;
    const hpRaw = prompt(`เพิ่ม Max HP กี่แต้ม? (ปล่อยว่างเพื่อใช้ค่าเฉลี่ย 5e + CON อัตโนมัติ):`, '');
    const hpGain = (hpRaw && hpRaw.trim() !== '') ? parseInt(hpRaw.trim(), 10) : undefined;
    try {
      const res = await fetch(`/api/local/characters/${encodeURIComponent(charId)}/level-up`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ className: clsName.trim(), hpGain })
      });
      const data = await res.json();
      if (!res.ok) { alert('❌ ' + (data.error || 'Level Up ไม่สำเร็จ')); return; }
      closeStatModal();
      alert(`🎉 LEVEL UP! ${data.character.name} อัปเป็น ${data.character.classSummary} (+${data.hpGain} Max HP · อัปเดต Spell Slots & สกิลคลาสให้อัตโนมัติแล้ว!)`);
    } catch (e) {
      alert('❌ เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
    }
  }

  async function deleteLocalChar(charId, charName) {
    if (!confirm(`ยืนยันลบตัวละคร "${charName}" ออกจากแคมเปญ?`)) return;
    let pin = '';
    let res = await fetch(`/api/local/characters/${encodeURIComponent(charId)}`, { method: 'DELETE' });
    let data = await res.json().catch(() => ({}));
    if (res.status === 403 && data.requiresPin) {
      pin = prompt('🔒 กรุณาใส่ DM PIN เพื่อยืนยันการลบตัวละคร:');
      if (pin === null) return;
      res = await fetch(`/api/local/characters/${encodeURIComponent(charId)}`, {
        method: 'DELETE',
        headers: { 'x-dm-pin': pin }
      });
      data = await res.json().catch(() => ({}));
    }
    if (!res.ok) { alert('❌ ' + (data.error || 'ลบไม่สำเร็จ')); return; }
    closeStatModal();
  }

  function renderBuilderModal() {
    const comp = compendiumCache;
    if (!comp || !draftChar) return;

    const backdrop = document.getElementById('stat-modal-backdrop');
    const titleEl = document.getElementById('stat-modal-title');
    const bodyEl = document.getElementById('stat-modal-body');
    const box = backdrop.querySelector('.modal-box');
    if (box) box.style.maxWidth = '820px';
    window.__statModalBackAction = null;

    titleEl.innerHTML = `${draftChar.id ? 'แก้ไขชีทตัวละคร 5e' : 'สร้างตัวละคร 5e ใหม่ (ไม่กั๊ก 13 คลาส)'}${draftChar.name ? ' · ' + esc(draftChar.name) : ''}`;

    const tabs = [
      ['core', '1. ข้อมูล & คลาส'],
      ['stats', '2. ค่าพลัง & 18 สกิล'],
      ['feats', `3. Feats (${draftChar.feats.length})`],
      ['spells', `4. เวทมนตร์ (${draftChar.spells.length})`],
      ['items', `5. กระเป๋า (${draftChar.inventory.length})`]
    ];
    const tabsHtml = `
      <div class="flex flex-wrap gap-1.5 pb-3 border-b" style="border-color:var(--border);">
        ${tabs.map(([k, lbl]) => `
          <button type="button" onclick="CharBuilder.switchTab('${k}')" class="btn ${activeTab === k ? 'btn-violet' : 'btn-ghost'} px-2.5 py-1 text-xs">${lbl}</button>
        `).join('')}
      </div>`;

    let contentHtml = '';
    const classNames = Object.keys(comp.classes || {});

    if (activeTab === 'core') {
      const classRowsHtml = draftChar.classes.map((cls, idx) => {
        const subs = (comp.classes[cls.name] && comp.classes[cls.name].subclasses) || [];
        return `
          <div class="cb-class-row grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded-lg" style="background:var(--surface); border:1px solid var(--border);">
            <div class="sm:col-span-4">
              <label class="block text-[10px] mb-0.5" style="color:var(--ink-dim);">คลาส (Class)</label>
              <select class="cb-cls-name w-full px-2 py-1 text-xs rounded" onchange="CharBuilder.onClassChange(${idx}, this.value)">
                ${classNames.map(cn => `<option value="${esc(cn)}" ${cls.name === cn ? 'selected' : ''}>${esc(cn)}</option>`).join('')}
              </select>
            </div>
            <div class="sm:col-span-5">
              <label class="block text-[10px] mb-0.5" style="color:var(--ink-dim);">Subclass (เลือกหรือพิมพ์เอง)</label>
              <input list="cb-sublist-${idx}" class="cb-cls-sub w-full px-2 py-1 text-xs rounded" value="${esc(cls.subclass || '')}" placeholder="เลือก/พิมพ์ Subclass..." />
              <datalist id="cb-sublist-${idx}">${subs.map(s => `<option value="${esc(s)}">`).join('')}</datalist>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-[10px] mb-0.5" style="color:var(--ink-dim);">Level</label>
              <input type="number" min="1" max="20" class="cb-cls-lv w-full px-2 py-1 text-xs rounded mono" value="${cls.level || 1}" />
            </div>
            <div class="sm:col-span-1 flex items-end justify-end">
              ${draftChar.classes.length > 1 ? `<button type="button" onclick="CharBuilder.removeClass(${idx})" class="icon-btn" style="color:var(--rose);" title="ลบคลาสนี้">✕</button>` : ''}
            </div>
          </div>`;
      }).join('');

      contentHtml = `
        <div class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div class="sm:col-span-2">
              <label class="block text-[11px] font-bold mb-1" style="color:var(--ink-dim);">ชื่อตัวละคร *</label>
              <input id="cb-name" type="text" value="${esc(draftChar.name)}" placeholder="เช่น Calder, Arannis..." class="w-full px-2.5 py-1.5 text-xs rounded" />
            </div>
            <div>
              <label class="block text-[11px] font-bold mb-1" style="color:var(--ink-dim);">กติกา (Ruleset)</label>
              <select id="cb-ruleset" class="w-full px-2.5 py-1.5 text-xs rounded">
                <option value="2014/2024" ${draftChar.ruleset === '2014/2024' ? 'selected' : ''}>5e Hybrid (2014 + 2024)</option>
                <option value="2014" ${draftChar.ruleset === '2014' ? 'selected' : ''}>5e (2014 Classic)</option>
                <option value="2024" ${draftChar.ruleset === '2024' ? 'selected' : ''}>5e (2024 Revised)</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label class="block text-[11px] font-bold mb-1" style="color:var(--ink-dim);">เผ่าพันธุ์ (Race / Species)</label>
              <input id="cb-race" list="cb-races-list" value="${esc(draftChar.race)}" class="w-full px-2.5 py-1.5 text-xs rounded" />
              <datalist id="cb-races-list">${(comp.races || []).map(r => `<option value="${esc(r.name)}">`).join('')}</datalist>
            </div>
            <div>
              <label class="block text-[11px] font-bold mb-1" style="color:var(--ink-dim);">ภูมิหลัง (Background)</label>
              <input id="cb-bg" list="cb-bg-list" value="${esc(draftChar.backgroundName)}" class="w-full px-2.5 py-1.5 text-xs rounded" />
              <datalist id="cb-bg-list">${(comp.backgrounds || []).map(b => `<option value="${esc(b)}">`).join('')}</datalist>
            </div>
            <div>
              <label class="block text-[11px] font-bold mb-1" style="color:var(--ink-dim);">ลิงก์รูปโปรไฟล์ (Avatar URL)</label>
              <input id="cb-avatar" type="text" value="${esc(draftChar.avatarUrl || '')}" placeholder="https://..." class="w-full px-2.5 py-1.5 text-xs rounded" />
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <div><label class="block text-[10px] mb-0.5" style="color:var(--ink-dim);">HP ปัจจุบัน</label><input id="cb-hp" type="number" min="0" value="${draftChar.hp}" class="w-full px-2 py-1 text-xs rounded mono" /></div>
            <div><label class="block text-[10px] mb-0.5" style="color:var(--ink-dim);">Max HP</label><input id="cb-maxhp" type="number" min="1" value="${draftChar.maxHp}" class="w-full px-2 py-1 text-xs rounded mono" /></div>
            <div><label class="block text-[10px] mb-0.5" style="color:var(--ink-dim);">AC</label><input id="cb-ac" type="number" min="1" value="${draftChar.ac}" class="w-full px-2 py-1 text-xs rounded mono" /></div>
            <div><label class="block text-[10px] mb-0.5" style="color:var(--ink-dim);">Speed (ft)</label><input id="cb-speed" type="number" min="0" value="${draftChar.speed}" class="w-full px-2 py-1 text-xs rounded mono" /></div>
            <div><label class="block text-[10px] mb-0.5" style="color:var(--ink-dim);">Gold</label><input id="cb-gold" type="text" value="${esc(draftChar.gold)}" class="w-full px-2 py-1 text-xs rounded mono" /></div>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider" style="color:var(--arcane);">คลาส & Multiclass (คำนวณ Spell Slots & สกิลคลาสอัตโนมัติ)</span>
              <button type="button" onclick="CharBuilder.addClass()" class="btn-ghost px-2 py-0.5 text-[11px]">+ เพิ่ม Multiclass</button>
            </div>
            ${classRowsHtml}
          </div>
        </div>`;
    } else if (activeTab === 'stats') {
      const abs = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
      const abCards = abs.map(ab => {
        const val = draftChar.abilityScores[ab] || 10;
        const mod = Math.floor((val - 10) / 2);
        const modTxt = mod >= 0 ? `+${mod}` : `${mod}`;
        const hasSave = (draftChar.saveProficiencies || []).includes(ab);
        return `
          <div class="p-2.5 rounded-lg text-center space-y-1" style="background:var(--surface); border:1px solid var(--border);">
            <div class="text-[10px] font-bold uppercase" style="color:var(--ink-dim);">${ab.slice(0, 3)}</div>
            <input id="cb-stat-${ab}" type="number" min="1" max="30" value="${val}" class="w-16 text-center px-1 py-1 text-sm font-bold mono rounded" />
            <div class="text-xs font-bold mono" style="color:var(--violet);">${modTxt}</div>
            <label class="inline-flex items-center gap-1 text-[10px] cursor-pointer" style="color:var(--ink-dim);">
              <input type="checkbox" class="cb-save-cb" value="${ab}" ${hasSave ? 'checked' : ''} /> Save Prof
            </label>
          </div>`;
      }).join('');

      const skillsHtml = (comp.skills || []).map(sk => {
        const rank = draftChar.skillProficiencies[sk.key] || 0;
        return `
          <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-xs" style="background:var(--surface); border:1px solid var(--border);">
            <span style="color:var(--ink);">${esc(sk.label)} <span class="text-[10px]" style="color:var(--ink-dim);">(${sk.ability.slice(0, 3).toUpperCase()})</span></span>
            <select class="cb-skill-sel text-[11px] px-1.5 py-0.5 rounded" data-skill="${sk.key}">
              <option value="0" ${rank === 0 ? 'selected' : ''}>ปกติ</option>
              <option value="1" ${rank === 1 ? 'selected' : ''}>Proficient</option>
              <option value="2" ${rank === 2 ? 'selected' : ''}>Expertise (×2)</option>
            </select>
          </div>`;
      }).join('');

      contentHtml = `
        <div class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-bold uppercase" style="color:var(--arcane);">ค่าพลัง 6 ด้าน (Ability Scores)</span>
            <div class="flex gap-1.5">
              <button type="button" onclick="CharBuilder.standardArray()" class="btn-ghost px-2 py-1 text-[11px]">Standard Array</button>
              <button type="button" onclick="CharBuilder.roll4d6()" class="btn-ghost px-2 py-1 text-[11px]">ทอย 4d6 ตัดต่ำสุด</button>
            </div>
          </div>
          <div class="grid grid-cols-3 sm:grid-cols-6 gap-2">${abCards}</div>
          <div class="text-xs font-bold uppercase pt-1" style="color:var(--arcane);">ความชำนาญ 18 สกิล (Skills)</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-1">${skillsHtml}</div>
        </div>`;
    } else if (activeTab === 'feats') {
      const listHtml = draftChar.feats.length > 0
        ? draftChar.feats.map((f, i) => `
            <div class="flex items-start justify-between gap-2 p-2.5 rounded-lg" style="background:var(--surface); border:1px solid var(--border);">
              <div class="min-w-0">
                <div class="text-xs font-bold" style="color:var(--ink);">${esc(f.name)} ${f.sourceTag ? `<span class="badge ml-1" style="font-size:9px;">${esc(f.sourceTag)}</span>` : ''}</div>
                ${f.description ? `<div class="text-[11px] mt-0.5" style="color:var(--ink-dim);">${esc(f.description)}</div>` : ''}
              </div>
              <button type="button" onclick="CharBuilder.removeFeat(${i})" class="icon-btn shrink-0" style="color:var(--rose);">✕</button>
            </div>`).join('')
        : `<div class="text-xs italic text-center py-4" style="color:var(--ink-dim);">ยังไม่มี Feat</div>`;

      contentHtml = `
        <div class="space-y-3">
          <div class="p-3 rounded-lg space-y-2" style="background:var(--bg-inset); border:1px solid var(--border);">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select id="cb-feat-pick" class="px-2 py-1.5 text-xs rounded">
                <option value="">-- เลือก Feat 5e Core --</option>
                ${(comp.feats || []).map(f => `<option value="${esc(f)}">${esc(f)}</option>`).join('')}
              </select>
              <input id="cb-feat-custom" type="text" placeholder="หรือพิมพ์ชื่อ Custom Feat..." class="px-2 py-1.5 text-xs rounded" />
              <select id="cb-feat-tag" class="px-2 py-1.5 text-xs rounded">
                <option value="Lv.4 Feat">Lv.4 Feat</option>
                <option value="Lv.1 Variant Human">Lv.1 Variant Human</option>
                <option value="Origin Feat (2024)">Origin Feat (2024)</option>
                <option value="Campaign Boon">Campaign Boon</option>
              </select>
            </div>
            <div class="flex gap-2">
              <input id="cb-feat-desc" type="text" placeholder="คำอธิบายเพิ่มเติม (ไม่บังคับ)..." class="flex-1 px-2 py-1.5 text-xs rounded" />
              <button type="button" onclick="CharBuilder.addFeat()" class="btn btn-violet px-3 py-1.5 text-xs shrink-0">+ เพิ่ม Feat</button>
            </div>
          </div>
          <div class="space-y-1.5 max-h-60 overflow-y-auto">${listHtml}</div>
        </div>`;
    } else if (activeTab === 'spells') {
      const listHtml = draftChar.spells.length > 0
        ? draftChar.spells.map((sp, i) => `
            <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-xs" style="background:var(--surface); border:1px solid var(--border);">
              <span class="truncate" style="color:var(--ink);"><strong>${esc(sp.name)}</strong> <span class="text-[10.5px]" style="color:var(--ink-dim);">Lv.${sp.level || 0} · ${esc(sp.school || '')}${sp.concentration ? ' · Conc' : ''}${sp.ritual ? ' · Ritual' : ''}</span></span>
              <button type="button" onclick="CharBuilder.removeSpell(${i})" class="icon-btn shrink-0" style="color:var(--rose);">✕</button>
            </div>`).join('')
        : `<div class="text-xs italic text-center py-4" style="color:var(--ink-dim);">ยังไม่มีเวทมนตร์</div>`;

      contentHtml = `
        <div class="space-y-3">
          <div class="p-3 rounded-lg space-y-2" style="background:var(--bg-inset); border:1px solid var(--border);">
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input id="cb-sp-name" type="text" placeholder="ชื่อเวท (เช่น Fireball)..." class="sm:col-span-2 px-2 py-1.5 text-xs rounded" />
              <select id="cb-sp-lv" class="px-2 py-1.5 text-xs rounded">
                <option value="0">Cantrip (Lv 0)</option>
                ${[1,2,3,4,5,6,7,8,9].map(l => `<option value="${l}">Level ${l}</option>`).join('')}
              </select>
              <select id="cb-sp-school" class="px-2 py-1.5 text-xs rounded">
                ${['Evocation','Abjuration','Conjuration','Divination','Enchantment','Illusion','Necromancy','Transmutation'].map(sc => `<option value="${sc}">${sc}</option>`).join('')}
              </select>
            </div>
            <div class="flex flex-wrap items-center gap-3">
              <label class="text-xs inline-flex items-center gap-1 cursor-pointer"><input id="cb-sp-conc" type="checkbox" /> Concentration</label>
              <label class="text-xs inline-flex items-center gap-1 cursor-pointer"><input id="cb-sp-rit" type="checkbox" /> Ritual</label>
              <input id="cb-sp-desc" type="text" placeholder="คำอธิบายเวท (ไม่บังคับ)..." class="flex-1 px-2 py-1 text-xs rounded" />
              <button type="button" onclick="CharBuilder.addSpell()" class="btn btn-violet px-3 py-1 text-xs shrink-0">+ เพิ่มเวท</button>
            </div>
          </div>
          <div class="space-y-1 max-h-60 overflow-y-auto">${listHtml}</div>
        </div>`;
    } else if (activeTab === 'items') {
      const listHtml = draftChar.inventory.length > 0
        ? draftChar.inventory.map((it, i) => `
            <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-xs" style="background:var(--surface); border:1px solid var(--border);">
              <span class="truncate" style="color:var(--ink);"><strong>${esc(it.name)}</strong> <span class="mono text-[10.5px]" style="color:var(--arcane);">×${it.quantity || 1}</span> <span class="text-[10.5px]" style="color:var(--ink-dim);">${esc(it.type || '')}</span></span>
              <button type="button" onclick="CharBuilder.removeItem(${i})" class="icon-btn shrink-0" style="color:var(--rose);">✕</button>
            </div>`).join('')
        : `<div class="text-xs italic text-center py-4" style="color:var(--ink-dim);">ยังไม่มีไอเท็มในกระเป๋า</div>`;

      contentHtml = `
        <div class="space-y-3">
          <div class="p-3 rounded-lg space-y-2" style="background:var(--bg-inset); border:1px solid var(--border);">
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input id="cb-it-name" type="text" placeholder="ชื่อไอเท็ม/อาวุธ..." class="sm:col-span-2 px-2 py-1.5 text-xs rounded" />
              <input id="cb-it-qty" type="number" min="1" value="1" class="px-2 py-1.5 text-xs rounded mono" />
              <input id="cb-it-type" type="text" placeholder="ประเภท (Weapon/Potion)" class="px-2 py-1.5 text-xs rounded" />
            </div>
            <div class="flex gap-2">
              <input id="cb-it-desc" type="text" placeholder="คำอธิบายไอเท็ม (ไม่บังคับ)..." class="flex-1 px-2 py-1 text-xs rounded" />
              <button type="button" onclick="CharBuilder.addItem()" class="btn btn-violet px-3 py-1 text-xs shrink-0">+ เพิ่มไอเท็ม</button>
            </div>
          </div>
          <div class="space-y-1 max-h-60 overflow-y-auto">${listHtml}</div>
        </div>`;
    }

    const leftFooter = draftChar.id
      ? `<div class="flex flex-wrap gap-2">
           <button type="button" onclick="CharBuilder.levelUp('${esc(draftChar.id)}')" class="btn btn-arcane px-3 py-1.5 text-xs">⬆ Level Up</button>
           <button type="button" onclick="CharBuilder.deleteChar('${esc(draftChar.id)}', '${esc(draftChar.name).replace(/'/g, "\\'")}')" class="btn-ghost px-2.5 py-1.5 text-xs" style="color:var(--rose);border-color:var(--rose);">ลบตัวละคร</button>
         </div>`
      : `<a href="/api/local/export" target="_blank" class="btn-ghost px-2.5 py-1.5 text-xs inline-flex items-center">ดาวน์โหลด Backup JSON</a>`;

    bodyEl.innerHTML = `
      <div class="p-4 sm:p-5 space-y-4">
        ${tabsHtml}
        ${contentHtml}
        <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style="border-color:var(--border);">
          ${leftFooter}
          <div class="flex gap-2">
            <button type="button" onclick="closeStatModal()" class="btn-ghost px-3 py-1.5 text-xs">ยกเลิก</button>
            <button type="button" onclick="CharBuilder.save()" class="btn btn-violet px-4 py-1.5 text-xs">บันทึกตัวละคร</button>
          </div>
        </div>
      </div>`;
    backdrop.classList.remove('hidden');
  }

  async function open(charId = null) {
    await ensureCompendium();
    activeTab = 'core';
    if (charId) {
      const existing = (window.__lastCharacters || []).find(c => String(c.id) === String(charId));
      draftChar = existing ? cloneExistingToDraft(existing) : makeBlankDraft();
    } else {
      draftChar = makeBlankDraft();
    }
    renderBuilderModal();
  }

  window.CharBuilder = {
    open,
    switchTab: switchBuilderTab,
    addClass: addMulticlassRow,
    removeClass: removeMulticlassRow,
    onClassChange: onClassSelectChange,
    standardArray: applyStandardArray,
    roll4d6: roll4d6DropLowest,
    addFeat: addFeatToDraft,
    removeFeat: removeFeatFromDraft,
    addSpell: addSpellToDraft,
    removeSpell: removeSpellFromDraft,
    addItem: addItemToDraft,
    removeItem: removeItemFromDraft,
    save: saveCharacterDraft,
    levelUp: quickLevelUpChar,
    deleteChar: deleteLocalChar
  };
})();
