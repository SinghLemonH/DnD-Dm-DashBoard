const socket = io();

    // ============================================================
    // 🎨 Adventure Tabletop Theme Toggle (Vanirym Wood & Parchment / Midnight Tavern)
    // ============================================================
    const THEME_STORAGE_KEY = 'dm-dashboard-theme-v2';
    function dndIco(name, size = 14) {
      return window.DnDIcons ? window.DnDIcons.icon(name, size) : '';
    }
    function escHtml(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
    }
    socket.on('auth_status', (st) => {
      const banner = document.getElementById('auth-warning-banner');
      const txt = document.getElementById('auth-warning-text');
      if (!banner) return;
      if (st && st.ok === false) {
        if (txt && st.message) txt.textContent = st.message;
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    });
    function applyTheme(theme) {
      const isMidnight = theme === 'midnight';
      document.documentElement.setAttribute('data-theme', isMidnight ? 'midnight' : 'adventure');
      const btn = document.getElementById('theme-toggle-btn');
      if (btn) {
        btn.innerHTML = dndIco(isMidnight ? 'sun' : 'moon', 14);
        btn.title = isMidnight ? 'สลับเป็นธีมโต๊ะผจญภัย (Adventure Parchment)' : 'สลับเป็นธีมโรงเตี๊ยมกลางคืน (Midnight Tavern)';
      }
    }
    function toggleTheme() {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'midnight' ? 'adventure' : 'midnight';
      try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch (e) {}
      applyTheme(next);
    }
    (function initTheme() {
      let saved = 'adventure';
      try { saved = localStorage.getItem(THEME_STORAGE_KEY) || 'adventure'; } catch (e) {}
      applyTheme(saved);
    })();

    // ============================================================
    // 🗺️ Campaign Map Atlas Viewer (Neverwinter / Neverwinter Wood / Greenest)
    // ============================================================
    const ATLAS_MAPS = {
      neverwinter: '/assets/map-neverwinter.jpg',
      swordcoast:  '/assets/map-swordcoast.jpg',
      greenest:    '/assets/map-greenest.jpg'
    };
    let __currentAtlasMap = 'neverwinter';
    function selectAtlasMap(key) {
      if (!ATLAS_MAPS[key]) return;
      __currentAtlasMap = key;
      const img = document.getElementById('atlas-map-img');
      if (img) img.src = ATLAS_MAPS[key];
      document.querySelectorAll('[data-map-tab]').forEach(btn => {
        btn.classList.toggle('btn-arcane', btn.getAttribute('data-map-tab') === key);
      });
    }
    function openMapViewer() {
      selectAtlasMap(__currentAtlasMap);
      const el = document.getElementById('map-modal-backdrop');
      if (el) el.classList.remove('hidden');
    }
    function closeMapViewer() {
      const el = document.getElementById('map-modal-backdrop');
      if (el) el.classList.add('hidden');
    }

    // ============================================================
    // 🌐 Global Description Language Toggle (Base = ภาษาไทย 'th', สลับเป็น 'en' ได้ทุกจุด)
    // ============================================================
    const LANG_STORAGE_KEY = 'dm-dashboard-lang';
    window.__descLang = (function () {
      try { return localStorage.getItem(LANG_STORAGE_KEY) === 'en' ? 'en' : 'th'; } catch (e) { return 'th'; }
    })();
    function updateLangButton() {
      const btn = document.getElementById('lang-toggle-btn');
      if (!btn) return;
      btn.textContent = window.__descLang === 'en' ? 'EN' : 'TH';
      btn.classList.toggle('btn-arcane', window.__descLang === 'th');
    }
    function toggleDescLanguage() {
      window.__descLang = window.__descLang === 'th' ? 'en' : 'th';
      try { localStorage.setItem(LANG_STORAGE_KEY, window.__descLang); } catch (e) {}
      updateLangButton();
      // ถ้าเปิดหน้า Action Sheet อยู่ รีเฟรชให้เปลี่ยนภาษาทันที
      if (window.__activeActionSheetChar && !document.getElementById('action-sheet-backdrop')?.classList.contains('hidden')) {
        renderActionSheetContent(window.__activeActionSheetChar);
      }
    }
    updateLangButton();

    // ============================================================
    // 📜 Patch Notes Modal (ประวัติการอัปเดตทั้งหมด v0.1.0 - v1.0.0)
    // ============================================================
    const PATCH_NOTES = [
      {
        version: 'v1.0.0',
        date: '26 ธ.ค. 2569',
        title: 'Official Release · Spellcraft, Turn Economy & Full OBS Suite',
        badge: 'LATEST',
        items: [
          'ระบบเลือกร่ายเวทจริงจาก D&D Beyond (เฉพาะผู้ร่ายเวท) พร้อมเหรียญตราเวท 3D และเสียงแยกครบทั้ง 8 School of Magic',
          'กติกา Concentration D&D 5e แท้: ร่ายเวทอื่นไม่ทำให้ Concentration เดิมหาย · ร่าย Concentration ใหม่จะแทนที่ของเดิมทันที',
          'ออร่าโล่กันเวท Shield (+5 AC) วนลูปสีฟ้าทั้งบนการ์ดเว็บและ OBS Party HUD พร้อมปุ่มกดปิดโล่เมื่อจบเทิร์น',
          'หน้าจัดเวทแบบบล็อกสี่เหลี่ยมเปิด/ปิด (ON/OFF) สำหรับ Wizard/Cleric + ปุ่มดูเวท KNOWN + ป้าย RITUAL / CONC + คำอธิบายเวทภาษาไทยล่วงหน้า 105+ บท (กด ✕ ย้อนกลับได้)',
          'เพิ่มช่องเก็บเต๋า Portent Dice (Wizard Divination), แต้ม Lucky Feat, และ ถุงมือเหล็กเวทมนตร์ 3/3 (Calder) พร้อมไอคอนเฉพาะและแจ้งเตือน OBS',
          'เพิ่มปุ่มติ๊กจ่าย/คืน Action · Bonus · Reaction (ACT/BON/REA) แบบ Manual พร้อมอนิเมชั่นเด้ง/สั่น, เสียงคลิก 3 แบบ, และ Pop-up Alert ทั้งเว็บและ OBS',
          'OBS Overlay ครบ 3 เลเยอร์แยกอิสระ: เต๋า 2D & 3D Alert (/overlay.html), Party HUD มุมซ้ายล่าง (/party-overlay.html), และตาราง Initiative Order มุมขวาบน (/initiative-overlay.html)',
          'อัปเกรดลูกเต๋า 3D รูปทรง D&D แท้ (d10 หน้าว่าวแท้, ฟอนต์ Cinzel ขีดเส้นใต้เลข 6/9), 8 สกินแฟนตาซีลายผิว, ไอคอนเต๋า 2D ตรงรุ่น, และระบบสุ่มแท้ CSPRNG',
          'เพิ่ม Speed จาก D&D Beyond + ปุ่มแก้ Speed เอง, เสริมเวท Cleric Life Domain ครบ, โลจิกหยิบของจากมือเปล่าไม่เสีย Action, ซ่อนรอยทอยเก่าข้ามวัน, และปรับ Responsive ครบทุกขนาดจอ'
        ]
      },
      {
        version: 'v0.8.0',
        date: '24 ธ.ค. 2569',
        title: 'Live Class Resources, 3D Combat Effects & QA Hardening',
        items: [
          'ซิงค์ Spell Slots (รองรับ Multiclass), Barbarian Rage Slots, และ Fighter Action Surge / Second Wind แบบ Live จาก D&D Beyond',
          'เอฟเฟกต์ 3D Barbarian Rage (พุ่งทุบจอ + รอยช้ำทุบพื้นดิน + กรอบไฟลุก + เสียงคำราม & เมทัล) และ Fighter Action Surge (พุ่งกระแทกจอแตก + เสียงทุบ & War Horn + แรงสั่น UI)',
          'เพิ่มแถบสกิลเฉพาะตัว Xin Zhao (LoL Homebrew: 3-Hit, Dash, Ult) พร้อมไอคอนจาก LoL',
          'แก้ความแม่นยำ AC (Draconic Resilience 2014/2024, Unarmored Defense), Saving Throws, Bard Jack of All Trades, และ Multiclass/Subclass ครบทุกคน',
          'เสริมความปลอดภัยและเสถียรภาพ: ปิด /debug บน Production, รองรับ DM_PIN, แจ้งเตือน Cookie หมดอายุ, และชุด Smoke Tests 7/7'
        ]
      },
      {
        version: 'v0.6.0',
        date: '23 ธ.ค. 2569',
        title: 'Party Treasury, Held-in-Hands & Action Cheat Sheet',
        items: [
          'เชื่อม Party Inventory (กองกลางจริงจาก D&D Beyond) และกระเป๋าทุกคนในรูปแบบ 2 แท็บเรียบง่าย พร้อมตัวกรองแยกตัวละครและคลิกดูรายละเอียดไอเท็มได้ทุกชิ้น',
          'ระบบของที่ถือในมือ (ซ้าย / ขวา / สองมือ 2H) ซิงค์ทุกคนในห้องเดียวกัน พร้อมแจ้งเตือนสลับอาวุธ',
          'คู่มือ Actions / Bonus Actions / Reactions / Feats / Background / ท่าพื้นฐาน D&D 5e (รวมตารางแขนกล Calder, พันธะ Ruby–Chara 120 ฟุต, และ GWM + PAM)',
          'กล่องคำสั่งน้อง Owlbear (Shared Command 1 ครั้ง/รอบ) พร้อมปุ่มทอยด่วนและรีเซ็ตอัตโนมัติเมื่อขึ้น Round ใหม่'
        ]
      },
      {
        version: 'v0.4.0',
        date: '22 ธ.ค. 2569',
        title: 'OBS Dice Overlay & 3D Critical Alert Engine',
        items: [
          'สร้างหน้า OBS Overlay พื้นหลังโปร่งใส 100% (/overlay.html) รับผลทอยจาก D&D Beyond แบบ Real-time',
          '2D Roll Toast มุมขวาล่าง + 3D Alert กลางจอสำหรับ Nat 20, Fighter Champion Crit 19 (เฉพาะโจมตี), Nat 1, และแต้มสูงสุดของเต๋าทุกชนิด (d4–d100)',
          'เพิ่มแถบปรับระดับเสียง Master Volume 0–100% และเสียงเอฟเฟกต์ตอนใช้/ฟื้นฟูสล็อตเวทและ Rage'
        ]
      },
      {
        version: 'v0.2.0',
        date: '21 ธ.ค. 2569',
        title: 'Tyranny of Dragons 2D Tabletop Redesign',
        items: [
          'รีดีไซน์ธีมใหม่เป็น 2D Adventure Tabletop (Adventure Parchment / Midnight Tavern) เข้าธีมแคมเปญ Tiamat',
          'เพิ่มแบนเนอร์ปกมังกรห้าเศียร, ลายพื้นหลัง Vector ไร้รอยต่อ, แผนที่ Campaign Atlas (Neverwinter / Neverwinter Wood / Greenest), และชุดไอคอน SVG วาดหมึก 2D แทนอิโมจิ'
        ]
      },
      {
        version: 'v0.1.0',
        date: '20 ธ.ค. 2569',
        title: 'Cloud Revival & Core Engine',
        items: [
          'ชุบชีวิตโปรเจกต์ขึ้น Render Cloud Deploy พร้อมแก้บั๊ก .env crash 500 และเพิ่ม Smart Polling',
          'Auto-load รายชื่อตัวละครจาก Campaign ID, ระบบแยกห้องด้วยรหัสห้อง, และระบบค้นหามอนสเตอร์ SRD 5e ผ่าน Open5e'
        ]
      }
    ];

    function openPatchNotesModal() {
      __prepModalCharId = null;
      __statModalBackAction = null;
      const titleEl = document.getElementById('stat-modal-title');
      const bodyEl = document.getElementById('stat-modal-body');
      const backdrop = document.getElementById('stat-modal-backdrop');
      if (!titleEl || !bodyEl || !backdrop) return;

      titleEl.innerHTML = `${dndIco('scroll', 17)} Patch Notes · DM DnD Dashboard <span class="badge ml-1" style="background:var(--gold);color:#241508;border-color:var(--border-strong);">v1.0.0</span>`;

      bodyEl.innerHTML = `
        <div class="p-4 space-y-4">
          ${PATCH_NOTES.map(p => `
            <div class="p-3.5 rounded-lg" style="background:var(--surface-inset); border:1.5px solid ${p.badge ? 'var(--gold)' : 'var(--border)'};">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div class="flex items-center gap-2">
                  <span class="mono font-bold text-sm px-2 py-0.5 rounded" style="background:var(--panel); border:1.5px solid var(--border-strong); color:var(--arcane);">${p.version}</span>
                  <strong class="text-xs sm:text-sm" style="color:var(--ink);">${p.title}</strong>
                  ${p.badge ? `<span class="badge" style="background:var(--emerald);color:#fff;border-color:#14532d;font-size:9px;">${p.badge}</span>` : ''}
                </div>
                <span class="mono text-[10.5px]" style="color:var(--ink-dim);">${p.date}</span>
              </div>
              <ul class="text-xs space-y-1.5 pl-4 list-disc leading-relaxed" style="color:var(--ink-dim);">
                ${p.items.map(it => `<li>${it}</li>`).join('')}
              </ul>
            </div>
          `).join('')}
        </div>
      `;

      const box = backdrop.querySelector('.modal-box');
      if (box) box.style.maxWidth = '740px';
      backdrop.classList.remove('hidden');
    }

    // คัดลอกลิงก์ OBS Browser Source Overlay (พื้นใส + 2D Banner + 3D Crit Alert)
    function copyObsOverlayLink() {
      const url = new URL('/overlay.html', window.location.origin);
      if (window.__room) url.searchParams.set('room', window.__room);
      url.searchParams.set('pos', 'bottom-right');
      url.searchParams.set('theme', 'parchment');
      const link = url.toString();
      navigator.clipboard.writeText(link)
        .then(() => alert(`📺 คัดลอกลิงก์ OBS Overlay (ลูกเต๋า + 3D Alert) แล้ว!\n\n${link}\n\nวางใน OBS → Browser Source (แนะนำ 1920x1080)\nทิป: เติม &test=1 ต่อท้ายเพื่อลองกดเทสในเบราว์เซอร์ได้`))
        .catch(() => alert('ลิงก์ OBS Overlay:\n' + link));
    }

    // คัดลอกลิงก์ OBS Party HUD (การ์ดปาร์ตี้แบบย่อมุมซ้ายล่าง พื้นใส Live จาก D&D Beyond)
    function copyPartyHudLink() {
      const url = new URL('/party-overlay.html', window.location.origin);
      if (window.__room) url.searchParams.set('room', window.__room);
      url.searchParams.set('pos', 'bottom-center');
      url.searchParams.set('layout', 'row');
      const link = url.toString();
      navigator.clipboard.writeText(link)
        .then(() => alert(`🛡️ คัดลอกลิงก์ OBS Party HUD (มุมซ้ายล่างแบบย่อ) แล้ว!\n\n${link}\n\nวางใน OBS → Browser Source (แนะนำ 1920x1080)\nปรับรูปแบบได้จาก URL:\n• &layout=grid (3×2 มุมซ้ายล่าง)\n• &layout=list (เรียงแนวตั้งชิดขอบซ้าย)\n• &layout=row (แถวยาวแนวนอนด้านล่าง)\n• &theme=parchment (ธีมกระดาษสีครีม)\n• &scale=0.85 (ย่อขนาดลงอีก)`))
        .catch(() => alert('ลิงก์ OBS Party HUD:\n' + link));
    }

    // คัดลอกลิงก์ OBS Initiative Order (มุมขวาบน พื้นใส เรียบง่าย ซ่อนอัตโนมัติตอนยังไม่ได้สู้)
    function copyInitiativeHudLink() {
      const url = new URL('/initiative-overlay.html', window.location.origin);
      if (window.__room) url.searchParams.set('room', window.__room);
      url.searchParams.set('pos', 'top-right');
      const link = url.toString();
      navigator.clipboard.writeText(link)
        .then(() => alert(`⚔️ คัดลอกลิงก์ OBS Initiative Order (มุมขวาบน) แล้ว!\n\n${link}\n\nวางใน OBS → Browser Source (แนะนำ 1920x1080)\n• ตอนยังไม่เริ่มสู้จะซ่อนพื้นใสให้อัตโนมัติ\n• ไม่โชว์เลข HP มอนสเตอร์ (โชว์แค่ BLOODIED / DEAD)\n• เติม &theme=parchment เพื่อใช้ธีมกระดาษ หรือ &scale=0.9 เพื่อย่อขนาด`))
        .catch(() => alert('ลิงก์ OBS Initiative Order:\n' + link));
    }

    // ============================================================
    // 🦉 น้อง Owlbear Shared Command (1 ครั้ง/รอบ — ซิงค์ทั้งห้อง)
    // ============================================================
    window.__owlbearUsed = false;
    function renderOwlbearStatus() {
      const btn = document.getElementById('owlbear-status-btn');
      if (!btn) return;
      if (window.__owlbearUsed) {
        btn.className = 'btn btn-rose px-3.5 py-2 text-xs whitespace-nowrap inline-flex items-center gap-1.5';
        btn.innerHTML = `${dndIco('hourglass', 13)} ใช้สิทธิ์รอบนี้แล้ว (คลิกเพื่อรีเซ็ต)`;
      } else {
        btn.className = 'btn btn-emerald px-3.5 py-2 text-xs whitespace-nowrap inline-flex items-center gap-1.5';
        btn.innerHTML = `${dndIco('check', 13)} พร้อมออกศึก (1 ครั้ง/รอบ)`;
      }
    }
    function toggleOwlbearUsed() {
      if (!window.__room) { openRoomModal(); return; }
      window.__owlbearUsed = !window.__owlbearUsed;
      renderOwlbearStatus();
      socket.emit('owlbear_toggle', { used: window.__owlbearUsed });
    }
    function rollOwlbear(sides, count, modifier, label) {
      if (!window.__room) { openRoomModal(); return; }
      socket.emit('roll_dice', {
        roller: '🦉 น้อง Owlbear',
        sides,
        count,
        modifier,
        label
      });
    }
    function sendTestCrit(kind) {
      if (!window.__room) { openRoomModal(); return; }
      socket.emit('test_crit_roll', { kind });
    }
    socket.on('owlbear_state', (data) => {
      window.__owlbearUsed = !!(data && data.used);
      renderOwlbearStatus();
      if (data && data.used && data.triggered && window.Crit3D && window.Crit3D.showOwlbearLeap3D) {
        window.Crit3D.showOwlbearLeap3D({ soundEnabled: isSoundEnabled() });
      }
    });

    // ============================================================
    // 🪙 กองกลางปาร์ตี้ (Party Treasury & Shared Loot — ซิงค์ทั้งห้อง + สำรองในเครื่อง)
    // ============================================================
    let partyStash = { coins: { pp: 0, gp: 0, sp: 0, cp: 0 }, items: [] };

    function getStashStorageKey() {
      return `dm-dashboard-stash-${window.__room || 'default'}`;
    }
    function loadLocalStash() {
      try {
        const raw = localStorage.getItem(getStashStorageKey());
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.coins && Array.isArray(parsed.items)) return parsed;
      } catch (e) {}
      return null;
    }
    function saveLocalStash() {
      try { localStorage.setItem(getStashStorageKey(), JSON.stringify(partyStash)); } catch (e) {}
    }
    function persistStash() {
      saveLocalStash();
      if (window.__room) socket.emit('stash_update', partyStash);
    }
    let __ddbInvFilter = 'all';
    let __ddbCharFilter = 'all';
    window.__lastPartyInventory = { coins: { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 }, items: [] };

    function switchTreasuryTab(tab) {
      const tabs = ['partyinv', 'ddb'];
      const target = tabs.includes(tab) ? tab : 'partyinv';
      tabs.forEach(t => {
        const pane = document.getElementById(`treasury-pane-${t}`);
        const btn = document.getElementById(`treasury-tab-${t}`);
        const active = t === target;
        if (pane) pane.classList.toggle('hidden', !active);
        if (btn) btn.classList.toggle('is-active', active);
      });
    }

    function setDdbCharFilter(charId) {
      __ddbCharFilter = String(charId || 'all');
      renderDdbCharFilterBar();
      renderDdbPartyInventory();
      renderDdbMemberCoinsHighlight();
    }

    function renderDdbCharFilterBar() {
      const bar = document.getElementById('ddb-char-filter-bar');
      if (!bar) return;
      const chars = window.__lastCharacters || [];
      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      const shortName = (n) => {
        const s = String(n || '').trim();
        const first = s.split(/\s+/)[0];
        return first.length >= 3 ? first : s.slice(0, 12);
      };
      const chips = [
        `<button type="button" onclick="setDdbCharFilter('all')" class="char-filter-chip ${__ddbCharFilter === 'all' ? 'is-active' : ''}">ทุกคน (${chars.length})</button>`,
        ...chars.map(ch => {
          const cid = String(ch.id);
          const active = __ddbCharFilter === cid;
          return `<button type="button" onclick="setDdbCharFilter('${esc(cid)}')" class="char-filter-chip ${active ? 'is-active' : ''}" title="${esc(ch.name)}">${esc(shortName(ch.name))}</button>`;
        })
      ];
      bar.innerHTML = chips.join('');
    }

    function renderDdbMemberCoinsHighlight() {
      document.querySelectorAll('[data-member-coin-id]').forEach(row => {
        const cid = row.getAttribute('data-member-coin-id');
        const active = __ddbCharFilter !== 'all' && __ddbCharFilter === cid;
        row.style.borderColor = active ? 'var(--rose)' : '';
        row.style.background = active ? 'rgba(184, 46, 46, 0.08)' : '';
      });
    }

    function renderDdbPartyInventoryBox(pi) {
      if (pi && pi.coins) window.__lastPartyInventory = pi;
      const cur = window.__lastPartyInventory || { coins: {}, items: [] };
      const c = cur.coins || {};
      ['pp', 'gp', 'ep', 'sp', 'cp'].forEach(k => {
        const el = document.getElementById(`pi-coin-${k}`);
        if (el) el.textContent = (c[k] || 0).toLocaleString();
      });
      const items = Array.isArray(cur.items) ? cur.items : [];
      const countEl = document.getElementById('pi-item-count');
      if (countEl) countEl.textContent = String(items.length);

      const list = document.getElementById('pi-items-list');
      if (list) {
        if (items.length === 0) {
          list.innerHTML = `<div class="text-xs py-6 text-center" style="color:var(--ink-dim);">ยังไม่มีไอเท็มใน Party Inventory ของ D&amp;D Beyond</div>`;
        } else {
          window.__itemDetailRegistry = window.__itemDetailRegistry || {};
          const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
          list.innerHTML = items.map((it, idx) => {
            const regKey = `pi-${idx}`;
            window.__itemDetailRegistry[regKey] = { ...it, owner: 'กองกลางปาร์ตี้' };
            return `
            <button type="button" onclick="openItemDetailModal('${regKey}')" class="stash-item-row w-full text-left flex items-center justify-between gap-2 px-3 py-2 text-xs cursor-pointer transition-colors hover:brightness-95" title="คลิกเพื่อดูรายละเอียดไอเท็ม">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="font-semibold truncate" style="color:${it.magic ? 'var(--emerald)' : 'var(--ink)'};">${esc(it.name)}</span>
                  <span class="badge" style="font-size:9px;padding:1px 5px;color:var(--ink-dim);">${esc(it.type || 'Item')}</span>
                </div>
                ${it.notes ? `<div class="text-[11px] truncate mt-0.5" style="color:var(--ink-dim);">${esc(it.notes)}</div>` : ''}
              </div>
              <span class="mono font-bold shrink-0" style="color:var(--arcane);">×${it.qty || 1}</span>
            </button>
          `;
          }).join('');
        }
      }
      updateTreasuryGrandTotal();
    }

    function setDdbInvFilter(filter) {
      __ddbInvFilter = filter;
      document.querySelectorAll('[data-inv-filter]').forEach(btn => {
        btn.classList.toggle('btn-arcane', btn.getAttribute('data-inv-filter') === filter);
      });
      renderDdbPartyInventory();
    }

    function renderDdbPartyTreasury() {
      const chars = window.__lastCharacters || [];
      const sum = { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 };
      const memberRows = [];

      chars.forEach(ch => {
        const c = ch.currencies || {
          pp: 0,
          gp: parseInt(String(ch.gold || '0').replace(/[^0-9]/g, ''), 10) || 0,
          ep: 0, sp: 0, cp: 0
        };
        sum.pp += c.pp || 0;
        sum.gp += c.gp || 0;
        sum.ep += c.ep || 0;
        sum.sp += c.sp || 0;
        sum.cp += c.cp || 0;

        const parts = [];
        if (c.pp) parts.push(`${c.pp}pp`);
        if (c.gp || parts.length === 0) parts.push(`${c.gp || 0}gp`);
        if (c.ep) parts.push(`${c.ep}ep`);
        if (c.sp) parts.push(`${c.sp}sp`);
        if (c.cp) parts.push(`${c.cp}cp`);
        memberRows.push({ id: String(ch.id), name: ch.name, text: parts.join(' · ') });
      });

      ['pp', 'gp', 'ep', 'sp', 'cp'].forEach(k => {
        const el = document.getElementById(`ddb-sum-${k}`);
        if (el) el.textContent = (sum[k] || 0).toLocaleString();
      });

      const memberList = document.getElementById('ddb-member-coins-list');
      if (memberList) {
        if (memberRows.length === 0) {
          memberList.innerHTML = `<div class="text-xs py-4 text-center" style="color:var(--ink-dim);">รอ sync ข้อมูลจาก D&amp;D Beyond…</div>`;
        } else {
          const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
          memberList.innerHTML = memberRows.map(m => `
            <button type="button" data-member-coin-id="${esc(m.id)}" onclick="setDdbCharFilter(__ddbCharFilter === '${esc(m.id)}' ? 'all' : '${esc(m.id)}')" class="stash-item-row w-full flex items-center justify-between px-3 py-1.5 text-xs text-left cursor-pointer">
              <span class="font-semibold truncate" style="color:var(--ink);">${esc(m.name)}</span>
              <span class="mono font-bold shrink-0" style="color:var(--arcane);">${m.text}</span>
            </button>
          `).join('');
        }
      }

      renderDdbCharFilterBar();
      renderDdbMemberCoinsHighlight();
      renderDdbPartyInventory();
      updateTreasuryGrandTotal();
    }

    function renderDdbPartyInventory() {
      const list = document.getElementById('ddb-party-items-list');
      const countEl = document.getElementById('ddb-inv-count');
      if (!list) return;
      const chars = window.__lastCharacters || [];
      if (chars.length === 0) {
        if (countEl) countEl.textContent = '0';
        list.innerHTML = `<div class="text-xs py-6 text-center" style="color:var(--ink-dim);">รอ sync ข้อมูลไอเท็มจาก D&amp;D Beyond…</div>`;
        return;
      }

      const q = String((document.getElementById('ddb-inv-search') && document.getElementById('ddb-inv-search').value) || '').trim().toLowerCase();
      const rows = [];
      chars.forEach(ch => {
        if (__ddbCharFilter !== 'all' && String(ch.id) !== __ddbCharFilter) return;
        const details = Array.isArray(ch.inventoryDetails) && ch.inventoryDetails.length > 0
          ? ch.inventoryDetails
          : (ch.inventory || []).map(name => ({ name, qty: 1, type: 'Gear', rarity: 'Common', magic: false }));
        details.forEach(it => {
          const nameLow = String(it.name || '').toLowerCase();
          const typeLow = String(it.type || '').toLowerCase();
          const isConsumable = /(potion|scroll|water|elixir|oil|bomb|flask|rations|torch|antitoxin|healer)/i.test(nameLow) || typeLow.includes('potion') || typeLow.includes('scroll');
          const isMagic = !!it.magic || (it.rarity && it.rarity !== 'Common') || typeLow.includes('wondrous') || typeLow.includes('ring') || typeLow.includes('wand');
          const isGear = typeLow.includes('weapon') || typeLow.includes('armor') || typeLow.includes('shield');

          if (__ddbInvFilter === 'consumable' && !isConsumable) return;
          if (__ddbInvFilter === 'magic' && !isMagic) return;
          if (__ddbInvFilter === 'gear' && !isGear) return;
          if (q && !nameLow.includes(q) && !String(ch.name || '').toLowerCase().includes(q)) return;

          rows.push({
            ...it,
            name: it.name,
            qty: it.qty || 1,
            owner: ch.name,
            rarity: it.rarity || 'Common',
            magic: isMagic
          });
        });
      });

      if (countEl) countEl.textContent = String(rows.length);

      if (rows.length === 0) {
        list.innerHTML = `<div class="text-xs py-6 text-center" style="color:var(--ink-dim);">ไม่พบไอเท็มที่ตรงกับตัวกรอง</div>`;
        return;
      }

      window.__itemDetailRegistry = window.__itemDetailRegistry || {};
      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      list.innerHTML = rows.map((r, idx) => {
        const regKey = `mem-${idx}`;
        window.__itemDetailRegistry[regKey] = r;
        return `
        <button type="button" onclick="openItemDetailModal('${regKey}')" class="stash-item-row w-full text-left flex items-center justify-between gap-2 px-3 py-1.5 text-xs cursor-pointer transition-colors hover:brightness-95" title="คลิกเพื่อดูรายละเอียดไอเท็ม">
          <div class="min-w-0 flex-1 flex items-center gap-2">
            <span class="font-semibold truncate" style="color:${r.magic ? 'var(--emerald)' : 'var(--ink)'};">${esc(r.name)}</span>
            ${r.magic ? `<span class="badge" style="font-size:9px;padding:1px 5px;color:var(--violet);border-color:var(--violet);">${esc(r.rarity)}</span>` : ''}
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span class="mono font-bold" style="color:var(--arcane);">×${r.qty}</span>
            <span class="badge" style="font-size:9px;padding:1px 6px;color:var(--ink-dim);">${esc(r.owner)}</span>
          </div>
        </button>
      `;
      }).join('');
    }

    const ITEM_TH_DB = {
      'boots of elvenkind': 'ขณะสวมรองเท้าคู่นี้ ฝีเท้าของคุณจะเงียบสนิทไร้เสียงไม่ว่าจะเดินบนพื้นผิวแบบใด และได้รับ Advantage ในการทอย Dexterity (Stealth) Check เพื่อซ่อนตัวหรือย่องเบา',
      'potion of healing': 'เมื่อดื่มน้ำยานี้ จะฟื้นฟู HP ทันที 2d4 + 2 (ใช้ Bonus Action ดื่มเองในกติกา 2024 หรือใช้ Action ป้อนให้เพื่อนที่ล้มอยู่)',
      'potion of healing (greater)': 'เมื่อดื่มน้ำยารักษาขั้นสูงนี้ จะฟื้นฟู HP ทันที 4d4 + 4 (ใช้ Bonus Action ดื่มเอง หรือ Action ป้อนเพื่อน)',
      'potion of healing (superior)': 'เมื่อดื่มน้ำยารักษาชั้นยอดนี้ จะฟื้นฟู HP ทันที 8d4 + 8',
      'holy water': 'น้ำมนต์ศักดิ์สิทธิ์ ใช้ Action ปาใส่เป้าหมายในระยะ 20 ฟุต (Improvised Weapon) หากโดน Fiend หรือ Undead ทำดาเมจ Radiant 2d6',
      'bag of holding': 'กระเป๋ามิติที่ภายในใหญ่กว่าภายนอก จุของได้ถึง 500 ปอนด์ (ปริมาตร 64 ลบ.ฟุต) โดยตัวกระเป๋าหนักคงที่แค่ 15 ปอนด์เสมอ ใช้ Action หยิบของข้างในได้',
      'cloak of protection': 'ผ้าคลุมป้องกัน (ต้อง Attune) ขณะสวมใส่ได้รับ +1 AC และ +1 Saving Throws ทุกชนิด',
      'greataxe, +1': 'ขวานยักษ์เวทมนตร์ +1: ได้โบนัส +1 ทั้งการทอยโจมตีและดาเมจ (1d12 + 1 Slashing · Heavy, Two-Handed)',
      'glaive, +1': 'ง้าวเวทมนตร์ +1: ได้โบนัส +1 ทั้งการทอยโจมตีและดาเมจ (1d10 + 1 Slashing · Heavy, Reach 10 ฟุต, Two-Handed)',
      'dagger, +1': 'มีดสั้นเวทมนตร์ +1: ได้โบนัส +1 ทั้งการทอยโจมตีและดาเมจ (1d4 + 1 Piercing · Finesse, Light, Thrown 20/60 ฟุต)',
      'shield': 'โล่ป้องกัน: เมื่อถือในมือ 1 ข้าง จะเพิ่ม +2 AC (ถือโล่ได้ทีละ 1 อันเท่านั้น)',
      'healer\'s kit': 'ชุดปฐมพยาบาล (ใช้ได้ 10 ครั้ง): ใช้ Action พยุงเพื่อนที่กำลังจะตาย (0 HP) ให้พ้นขีดอันตราย (Stabilize) ได้ทันทีโดยไม่ต้องทอย Medicine Check'
    };

    function openItemDetailModal(regKey) {
      __prepModalCharId = null;
      __statModalBackAction = null;
      const it = window.__itemDetailRegistry && window.__itemDetailRegistry[regKey];
      if (!it) return;
      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      const titleEl = document.getElementById('stat-modal-title');
      const bodyEl = document.getElementById('stat-modal-body');
      const backdrop = document.getElementById('stat-modal-backdrop');
      if (!titleEl || !bodyEl || !backdrop) return;

      titleEl.textContent = it.name || 'Item Detail';

      const badges = [];
      if (it.type) badges.push(`<span class="badge" style="color:var(--ink-dim);">${esc(it.type)}</span>`);
      if (it.rarity && it.rarity !== 'Common') badges.push(`<span class="badge" style="color:var(--violet);border-color:var(--violet);">${esc(it.rarity)}</span>`);
      if (it.attunement) badges.push(`<span class="badge" style="color:var(--rose);border-color:var(--rose);">Requires Attunement</span>`);
      if (it.equipped) badges.push(`<span class="badge" style="color:var(--emerald);border-color:var(--emerald);">Equipped</span>`);

      const metaRows = [];
      metaRows.push(`<div class="stat-row"><span class="text-xs" style="color:var(--ink-dim);">เจ้าของ / แหล่งที่มา</span><strong class="text-xs">${esc(it.owner || 'กองกลางปาร์ตี้')}</strong></div>`);
      metaRows.push(`<div class="stat-row"><span class="text-xs" style="color:var(--ink-dim);">จำนวน</span><strong class="mono text-xs" style="color:var(--arcane);">×${it.qty || 1}</strong></div>`);
      if (it.damage) metaRows.push(`<div class="stat-row"><span class="text-xs" style="color:var(--ink-dim);">Damage</span><strong class="mono text-xs" style="color:var(--rose);">${esc(it.damage)}</strong></div>`);
      if (it.armorClass) metaRows.push(`<div class="stat-row"><span class="text-xs" style="color:var(--ink-dim);">Armor Class</span><strong class="mono text-xs">${esc(it.armorClass)}</strong></div>`);
      if (it.weight) metaRows.push(`<div class="stat-row"><span class="text-xs" style="color:var(--ink-dim);">น้ำหนัก (ต่อชิ้น)</span><strong class="mono text-xs">${esc(it.weight)} lb.</strong></div>`);
      if (it.cost) metaRows.push(`<div class="stat-row"><span class="text-xs" style="color:var(--ink-dim);">มูลค่า</span><strong class="mono text-xs" style="color:var(--arcane);">${esc(it.cost)} gp</strong></div>`);
      if (Array.isArray(it.properties) && it.properties.length > 0) {
        metaRows.push(`<div class="stat-row"><span class="text-xs" style="color:var(--ink-dim);">คุณสมบัติ</span><span class="text-xs text-right">${esc(it.properties.join(', '))}</span></div>`);
      }

      const rawDesc = it.description || it.notes || '';
      const builtInTh = ITEM_TH_DB[String(it.name || '').trim().toLowerCase()] || '';
      const isAlreadyThai = /[\u0E00-\u0E7F]/.test(rawDesc);
      const cachedTh = builtInTh || (isAlreadyThai ? rawDesc : (rawDesc ? __clientSpellThCache[rawDesc] : ''));
      const preferEn = window.__descLang === 'en';
      const initialDesc = preferEn
        ? (rawDesc || cachedTh || 'No description available in D&D Beyond.')
        : (cachedTh || (rawDesc ? 'กำลังแปลรายละเอียดไอเท็มเป็นภาษาไทย…' : 'ไอเท็มนี้ไม่มีคำอธิบายเพิ่มเติมใน D&D Beyond (เช่น ไอเท็มที่สร้างเองแบบ Custom)'));

      const tagsHtml = (Array.isArray(it.tags) && it.tags.length > 0)
        ? `<div class="px-4 pb-3 flex flex-wrap gap-1">${it.tags.map(t => `<span class="badge" style="font-size:9px;padding:1px 6px;color:var(--ink-dim);">${esc(t)}</span>`).join('')}</div>`
        : '';

      bodyEl.innerHTML = `
        <div class="px-4 pt-3 pb-2 flex flex-wrap gap-1.5">${badges.join('')}</div>
        <div class="border-y" style="border-color:var(--border);">${metaRows.join('')}</div>
        <div class="p-4">
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <div class="text-[11px] uppercase font-bold tracking-wider" style="color:var(--arcane);">รายละเอียดไอเท็ม (${preferEn ? 'English' : 'ภาษาไทย'})</div>
            ${(rawDesc && !isAlreadyThai) ? `<button type="button" id="item-desc-lang-btn" class="btn-ghost text-[10px] px-2 py-0.5">${preferEn ? 'ดูแปลไทย TH' : 'ดูต้นฉบับ EN'}</button>` : ''}
          </div>
          <p id="item-desc-text" class="text-xs leading-relaxed whitespace-pre-line" style="color:var(--ink);">${esc(initialDesc)}</p>
          ${it.notes && it.description && it.notes !== it.description ? `<div class="mt-3 pt-2 border-t text-[11px]" style="border-color:var(--border); color:var(--ink-dim);"><strong>Note:</strong> ${esc(it.notes)}</div>` : ''}
        </div>
        ${tagsHtml}
      `;
      backdrop.classList.remove('hidden');

      if (rawDesc && !isAlreadyThai) {
        let showingEn = preferEn;
        const langBtn = document.getElementById('item-desc-lang-btn');
        const descEl = document.getElementById('item-desc-text');
        const bindToggle = (thText) => {
          if (!langBtn || !descEl) return;
          langBtn.onclick = () => {
            showingEn = !showingEn;
            descEl.textContent = showingEn ? rawDesc : thText;
            langBtn.textContent = showingEn ? 'ดูแปลไทย TH' : 'ดูต้นฉบับ EN';
          };
        };
        if (cachedTh) {
          bindToggle(cachedTh);
        } else {
          fetch('/api/translate-th', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: rawDesc })
          })
            .then(r => r.json())
            .then(d => {
              const th = (d && d.translated) ? d.translated : rawDesc;
              if (d && !d.fallback) __clientSpellThCache[rawDesc] = th;
              const curEl = document.getElementById('item-desc-text');
              if (curEl && !showingEn) curEl.textContent = th;
              bindToggle(th);
            })
            .catch(() => {
              const curEl = document.getElementById('item-desc-text');
              if (curEl) curEl.textContent = rawDesc;
            });
        }
      }
    }

    function updateTreasuryGrandTotal() {
      const el = document.getElementById('treasury-grand-total');
      if (!el) return;
      const chars = window.__lastCharacters || [];
      const partyGp = chars.reduce((sum, ch) => {
        if (ch.currencies) {
          const c = ch.currencies;
          return sum + (c.pp || 0) * 10 + (c.gp || 0) + (c.ep || 0) * 0.5 + (c.sp || 0) * 0.1 + (c.cp || 0) * 0.01;
        }
        return sum + (parseFloat(String(ch.gold || '0').replace(/[^0-9.]/g, '')) || 0);
      }, 0);
      const piC = (window.__lastPartyInventory && window.__lastPartyInventory.coins) || {};
      const piGpEq = (piC.pp || 0) * 10 + (piC.gp || 0) + (piC.ep || 0) * 0.5 + (piC.sp || 0) * 0.1 + (piC.cp || 0) * 0.01;
      const total = Math.round((partyGp + piGpEq) * 100) / 100;
      el.innerHTML = `${dndIco('coins', 13)} รวมทั้งตี้: ${total.toLocaleString()} gp (กองกลาง ${Math.round(piGpEq * 100) / 100} gp)`;
    }
    function renderPartyStash() {
      const c = partyStash.coins || { pp: 0, gp: 0, sp: 0, cp: 0 };
      ['pp', 'gp', 'sp', 'cp'].forEach(k => {
        const inp = document.getElementById(`stash-coin-${k}`);
        if (inp) inp.value = c[k] || 0;
      });
      updateTreasuryGrandTotal();

      const list = document.getElementById('stash-items-list');
      if (!list) return;
      if (!partyStash.items || partyStash.items.length === 0) {
        list.innerHTML = `<div class="text-xs py-6 text-center" style="color:var(--ink-dim);">ยังไม่มีไอเท็มในกองกลาง เพิ่มของส่วนกลางหรือ Quest Item ด้านบนได้เลย</div>`;
        return;
      }
      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      list.innerHTML = partyStash.items.map(it => `
        <div class="stash-item-row flex items-center justify-between gap-2 px-3 py-2">
          <div class="min-w-0 flex-1">
            <div class="text-sm font-semibold truncate" style="color:var(--ink);">${esc(it.name)}</div>
            ${it.note ? `<div class="text-[11px] truncate" style="color:var(--ink-dim);">${esc(it.note)}</div>` : ''}
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button onclick="adjustStashItemQty('${it.id}', -1)" class="icon-btn" style="width:24px;height:24px;font-size:12px;" title="ลดจำนวน">-</button>
            <span class="mono text-xs font-bold px-1.5" style="color:var(--arcane);">×${it.qty}</span>
            <button onclick="adjustStashItemQty('${it.id}', 1)" class="icon-btn" style="width:24px;height:24px;font-size:12px;" title="เพิ่มจำนวน">+</button>
            <button onclick="removeStashItem('${it.id}')" class="icon-btn" style="width:24px;height:24px;font-size:11px;color:var(--rose);" title="ลบไอเท็มนี้">✕</button>
          </div>
        </div>
      `).join('');
    }
    function setStashCoin(unit, val) {
      partyStash.coins[unit] = Math.max(0, parseInt(val, 10) || 0);
      persistStash();
      renderPartyStash();
    }
    function adjustStashCoin(unit, delta) {
      partyStash.coins[unit] = Math.max(0, (partyStash.coins[unit] || 0) + delta);
      persistStash();
      renderPartyStash();
    }
    function quickStashMoney(sign) {
      const amtEl = document.getElementById('stash-quick-amt');
      const unitEl = document.getElementById('stash-quick-unit');
      const amt = parseInt(amtEl && amtEl.value, 10);
      if (!amt || amt <= 0) return;
      const unit = (unitEl && unitEl.value) || 'gp';
      adjustStashCoin(unit, sign * amt);
      amtEl.value = '';
    }
    function addStashItem() {
      const nameEl = document.getElementById('stash-item-name');
      const qtyEl = document.getElementById('stash-item-qty');
      const noteEl = document.getElementById('stash-item-note');
      const name = String((nameEl && nameEl.value) || '').trim();
      if (!name) return;
      const qty = Math.max(1, parseInt(qtyEl && qtyEl.value, 10) || 1);
      const note = String((noteEl && noteEl.value) || '').trim();

      const existing = partyStash.items.find(i => i.name.toLowerCase() === name.toLowerCase() && (i.note || '') === note);
      if (existing) {
        existing.qty += qty;
      } else {
        partyStash.items.unshift({
          id: 'item-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
          name, qty, note
        });
      }
      if (nameEl) nameEl.value = '';
      if (qtyEl) qtyEl.value = '1';
      if (noteEl) noteEl.value = '';
      persistStash();
      renderPartyStash();
    }
    function adjustStashItemQty(id, delta) {
      const idx = partyStash.items.findIndex(i => i.id === id);
      if (idx === -1) return;
      const next = partyStash.items[idx].qty + delta;
      if (next <= 0) {
        partyStash.items.splice(idx, 1);
      } else {
        partyStash.items[idx].qty = next;
      }
      persistStash();
      renderPartyStash();
    }
    function removeStashItem(id) {
      partyStash.items = partyStash.items.filter(i => i.id !== id);
      persistStash();
      renderPartyStash();
    }

    socket.on('stash_init', (serverState) => {
      if (serverState && serverState.coins) {
        partyStash = serverState;
        saveLocalStash();
      } else {
        // ถ้าเซิร์ฟเวอร์เพิ่งตื่นและยังว่าง ให้กู้จากสำรองในเครื่องแล้วซิงค์กลับเข้าห้องอัตโนมัติ
        const local = loadLocalStash();
        if (local) {
          partyStash = local;
          if (window.__room) socket.emit('stash_update', partyStash);
        }
      }
      renderPartyStash();
    });
    socket.on('stash_update', (serverState) => {
      if (!serverState || !serverState.coins) return;
      partyStash = serverState;
      saveLocalStash();
      renderPartyStash();
    });

    // ============================================================
    // 🤲 ของที่ตัวละครถือในมือ (ซ้าย / ขวา / สองมือ) + Pop Alert เสีย -1 Action
    // ============================================================
    let handsStateMap = {};
    const openHandsEditors = new Set();

    function getHandsStorageKey() {
      return `dm-dashboard-hands-${window.__room || 'default'}`;
    }
    function loadLocalHands() {
      try { return JSON.parse(localStorage.getItem(getHandsStorageKey())) || {}; } catch (e) { return {}; }
    }
    function saveLocalHands() {
      try { localStorage.setItem(getHandsStorageKey(), JSON.stringify(handsStateMap)); } catch (e) {}
    }
    function getCharHands(charId) {
      return handsStateMap[String(charId)] || { mode: '1h', left: '', right: '', twoHand: '' };
    }
    function toggleHandsEditor(charId) {
      const id = String(charId);
      if (openHandsEditors.has(id)) openHandsEditors.delete(id);
      else openHandsEditors.add(id);
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }
    function getCharInventoryOptions(char) {
      const details = Array.isArray(char.inventoryDetails) && char.inventoryDetails.length > 0
        ? char.inventoryDetails
        : (char.inventory || []).map(name => ({ name, type: 'Gear', twoHanded: false, versatile: false, equipped: false }));
      // เรียงอาวุธ โล่ และของที่ equipped ไว้บนสุดเพื่อให้ DM เลือกง่าย
      const seen = new Set();
      const unique = [];
      details.forEach(it => {
        if (!it.name || seen.has(it.name)) return;
        seen.add(it.name);
        unique.push(it);
      });
      unique.sort((a, b) => {
        const score = (x) => {
          const t = String(x.type || '').toLowerCase();
          if (t.includes('weapon') || t.includes('shield')) return 0;
          if (x.equipped) return 1;
          if (/(potion|scroll|water|torch|lantern|wand|rod|staff|focus|instrument|lute|lyre)/i.test(x.name)) return 2;
          return 3;
        };
        return score(a) - score(b) || a.name.localeCompare(b.name);
      });
      return unique;
    }

    function playWeaponSwapCue() {
      if (!isSoundEnabled()) return;
      try {
        const ctx = getAudioCtx();
        const now = ctx.currentTime;
        // เสียงชัก/สลับอาวุธโลหะสั้นๆ
        [760, 1280].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.05);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.22, now + i * 0.05 + 0.12);
          gain.gain.setValueAtTime(0.12 * getSoundVolume(), now + i * 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.16);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now + i * 0.05); osc.stop(now + i * 0.05 + 0.18);
        });
      } catch (e) {}
    }

    function showWeaponSwapAlert(charName, hands, costAction = true) {
      playWeaponSwapCue();
      let wrap = document.getElementById('swap-alert-stack');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'swap-alert-stack';
        document.body.appendChild(wrap);
      }
      const desc = hands.mode === '2h'
        ? `สองมือ (2H): ${hands.twoHand || 'มือเปล่า'}`
        : `ซ้าย: ${hands.left || 'ว่าง'} · ขวา: ${hands.right || 'ว่าง'}`;
      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      const toast = document.createElement('div');
      toast.className = 'swap-alert-toast';
      if (!costAction) {
        toast.style.borderColor = 'var(--emerald)';
        toast.style.borderLeftColor = 'var(--emerald)';
      }
      const badgeStyle = costAction ? '' : 'style="background:var(--emerald);color:#ffffff;"';
      toast.innerHTML = `
        <div class="swap-alert-badge" ${badgeStyle}>${costAction ? '-1 ACTION' : 'สลับของ'}</div>
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold flex items-center gap-1.5" style="color:var(--ink);">${dndIco('swords', 14)} ${esc(charName)} ${costAction ? 'สลับของในมือ!' : 'หยิบของเข้ามือ'}</div>
          <div class="text-xs mt-0.5" style="color:var(--ink-dim);">${esc(desc)}</div>
        </div>
      `;
      wrap.appendChild(toast);
      while (wrap.children.length > 3) wrap.firstElementChild.remove();
      setTimeout(() => {
        toast.classList.add('leaving');
        setTimeout(() => toast.remove(), 380);
      }, 4500);
    }

    function onHandsModeSwitch(charId, mode) {
      const id = String(charId);
      const cur = { ...getCharHands(id), mode: mode === '2h' ? '2h' : '1h' };
      handsStateMap[id] = cur;
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }

    function saveCharHands(charId, charName) {
      const id = String(charId);
      const prev = getCharHands(id);
      const modeEl = document.getElementById(`hands-mode-${id}`);
      let mode = (modeEl && modeEl.value === '2h') ? '2h' : '1h';
      let left = '';
      let right = '';
      let twoHand = '';

      const chars = window.__lastCharacters || [];
      const char = chars.find(c => String(c.id) === id);
      const items = char ? getCharInventoryOptions(char) : [];
      const isTwoHandItem = (itemName) => {
        const found = items.find(i => i.name === itemName);
        return !!(found && found.twoHanded);
      };

      if (mode === '2h') {
        const el2h = document.getElementById(`hands-2h-${id}`);
        twoHand = (el2h && el2h.value) || '';
      } else {
        const elL = document.getElementById(`hands-left-${id}`);
        const elR = document.getElementById(`hands-right-${id}`);
        left = (elL && elL.value) || '';
        right = (elR && elR.value) || '';
        // ถ้าเลือกอาวุธ 2 มือ (เช่น Greataxe / Longbow) ในช่องซ้ายหรือขวา ให้สลับเป็นโหมดสองมืออัตโนมัติ
        if (isTwoHandItem(left)) {
          mode = '2h'; twoHand = left; left = ''; right = '';
        } else if (isTwoHandItem(right)) {
          mode = '2h'; twoHand = right; left = ''; right = '';
        }
      }

      const next = { mode, left, right, twoHand };
      const changed = prev.mode !== next.mode || prev.left !== next.left || prev.right !== next.right || prev.twoHand !== next.twoHand;
      // เช็กว่ามีการ "เปลี่ยนแทนที่ของที่ถืออยู่แล้ว" หรือไม่ (ถ้าหยิบใส่มือที่ว่างอยู่ ไม่เสีย Action!)
      const replacedLeft = !!(prev.left && prev.left !== next.left);
      const replacedRight = !!(prev.right && prev.right !== next.right);
      const replaced2h = !!(prev.twoHand && prev.twoHand !== next.twoHand);
      const switchedTo2hWhileHolding = next.mode === '2h' && prev.mode === '1h' && !!(prev.left || prev.right);
      const costAction = changed && (replacedLeft || replacedRight || replaced2h || switchedTo2hWhileHolding);
      const swapped = changed;

      handsStateMap[id] = next;
      saveLocalHands();
      openHandsEditors.delete(id);

      if (window.__room) {
        socket.emit('hands_update', { charId: id, charName, hands: next, swapped, costAction });
      } else {
        if (swapped) showWeaponSwapAlert(charName, next, costAction);
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }

    function renderHeldHandsSection(char) {
      const id = String(char.id);
      const h = getCharHands(id);
      const isEditing = openHandsEditors.has(id);
      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));

      const summaryHtml = h.mode === '2h'
        ? `<div class="hands-pill hands-pill-2h"><span class="inline-flex items-center gap-1">${dndIco('hands', 11)} สองมือ (2H)</span><strong class="truncate">${esc(h.twoHand || 'มือเปล่า')}</strong></div>`
        : `<div class="grid grid-cols-2 gap-1.5">
             <div class="hands-pill"><span class="inline-flex items-center gap-1">${dndIco('handLeft', 11)} ซ้าย</span><strong class="truncate">${esc(h.left || 'ว่าง')}</strong></div>
             <div class="hands-pill"><span class="inline-flex items-center gap-1">${dndIco('handRight', 11)} ขวา</span><strong class="truncate">${esc(h.right || 'ว่าง')}</strong></div>
           </div>`;

      if (!isEditing) {
        return `
          <div class="hands-box mb-4 p-2.5">
            <div class="flex items-center justify-between mb-1.5">
              <span class="text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1" style="color:var(--ink-dim);">${dndIco('swords', 12)} ของที่ถือในมือ</span>
              <button onclick="toggleHandsEditor('${id}')" class="btn-ghost text-[10px] px-2 py-0.5 inline-flex items-center gap-1" title="สลับของในมือ (แจ้งเตือน -1 Action)">${dndIco('edit', 10)} สลับของ</button>
            </div>
            ${summaryHtml}
          </div>`;
      }

      const items = getCharInventoryOptions(char);
      const makeOpts = (selected, only2hFilter) => {
        const filtered = only2hFilter
          ? items.filter(it => it.twoHanded || it.versatile || /weapon|staff|bow|axe|sword|spear|halberd/i.test(it.type + ' ' + it.name))
          : items;
        const list = filtered.length > 0 ? filtered : items;
        const opts = [`<option value="">(มือเปล่า)</option>`];
        list.forEach(it => {
          const tag = it.twoHanded ? ' [2H]' : (it.versatile ? ' [1H/2H]' : '');
          const sel = it.name === selected ? 'selected' : '';
          opts.push(`<option value="${esc(it.name)}" ${sel}>${esc(it.name)}${tag}</option>`);
        });
        return opts.join('');
      };

      const editorFields = h.mode === '2h'
        ? `<div class="mb-2">
             <label class="block text-[10px] mb-1" style="color:var(--ink-dim);">อาวุธสองมือ (2H)</label>
             <select id="hands-2h-${id}" class="w-full px-2 py-1 text-xs">${makeOpts(h.twoHand, true)}</select>
           </div>`
        : `<div class="grid grid-cols-2 gap-1.5 mb-2">
             <div>
               <label class="block text-[10px] mb-1" style="color:var(--ink-dim);">มือซ้าย</label>
               <select id="hands-left-${id}" class="w-full px-1.5 py-1 text-xs">${makeOpts(h.left, false)}</select>
             </div>
             <div>
               <label class="block text-[10px] mb-1" style="color:var(--ink-dim);">มือขวา</label>
               <select id="hands-right-${id}" class="w-full px-1.5 py-1 text-xs">${makeOpts(h.right, false)}</select>
             </div>
           </div>`;

      return `
        <div class="hands-box mb-4 p-2.5">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1" style="color:var(--arcane);">${dndIco('swords', 12)} เลือกของที่ถือ</span>
            <button onclick="toggleHandsEditor('${id}')" class="text-xs" style="color:var(--ink-dim);" title="ยกเลิก">✕</button>
          </div>
          <input type="hidden" id="hands-mode-${id}" value="${h.mode}" />
          <div class="grid grid-cols-2 gap-1 mb-2">
            <button type="button" onclick="onHandsModeSwitch('${id}', '1h')" class="btn ${h.mode === '1h' ? 'btn-arcane' : ''} py-1 text-[11px]">แยกซ้าย-ขวา</button>
            <button type="button" onclick="onHandsModeSwitch('${id}', '2h')" class="btn ${h.mode === '2h' ? 'btn-arcane' : ''} py-1 text-[11px]">จับสองมือ (2H)</button>
          </div>
          ${editorFields}
          <button type="button" onclick="saveCharHands('${id}', '${esc(char.name).replace(/'/g, "\\'")}')" class="btn ${(h.left || h.right || h.twoHand) ? 'btn-rose' : 'btn-emerald'} w-full py-1.5 text-xs inline-flex items-center justify-center gap-1.5">${dndIco('swords', 12)} ${(h.left || h.right || h.twoHand) ? 'ยืนยันสลับของ (-1 Action)' : 'ยืนยันหยิบของ (ฟรี · ไม่เสีย Action)'}</button>
        </div>`;
    }

    let turnEconomyMap = {}; // { [charId]: { action: boolean, bonus: boolean, reaction: boolean } } (true = จ่ายแล้ว)
    window.__lastEconAnim = null; // { id, slot, ts } สำหรับเล่นอนิเมชั่นเด้ง/สั่นหลัง re-render
    function getCharTurnEconomy(charId) {
      const st = turnEconomyMap[String(charId)];
      return st ? { action: !!st.action, bonus: !!st.bonus, reaction: !!st.reaction } : { action: false, bonus: false, reaction: false };
    }
    function getCharNameById(charId) {
      const c = (window.__lastCharacters || []).find(ch => String(ch.id) === String(charId));
      return (c && c.name) || 'Adventurer';
    }
    function toggleTurnEconomy(charId, slot) {
      const id = String(charId);
      const cur = getCharTurnEconomy(id);
      cur[slot] = !cur[slot];
      if (!cur.action && !cur.bonus && !cur.reaction) delete turnEconomyMap[id];
      else turnEconomyMap[id] = cur;
      window.__lastEconAnim = { id, slot, ts: Date.now() };
      const charName = getCharNameById(id);
      if (window.__room) {
        socket.emit('turn_economy_update', { charId: id, charName, slot, ...cur });
      } else if (window.Crit3D && window.Crit3D.showTurnEconToast) {
        window.Crit3D.showTurnEconToast({ charName, slot, isUsed: cur[slot], soundEnabled: isSoundEnabled() });
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }
    function resetCharTurnEconomy(charId) {
      const id = String(charId);
      delete turnEconomyMap[id];
      window.__lastEconAnim = null;
      const charName = getCharNameById(id);
      if (window.__room) {
        socket.emit('turn_economy_update', { charId: id, charName, resetChar: true, action: false, bonus: false, reaction: false });
      } else if (window.Crit3D && window.Crit3D.showTurnEconToast) {
        window.Crit3D.showTurnEconToast({ charName, resetChar: true, soundEnabled: isSoundEnabled() });
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }
    socket.on('turn_economy_event', (ev) => {
      if (!ev || !window.Crit3D || !window.Crit3D.showTurnEconToast) return;
      window.Crit3D.showTurnEconToast({ ...ev, soundEnabled: isSoundEnabled() });
    });

    // ============================================================
    // ✨ Active Spell Picker & School-Themed Cast (เฉพาะผู้ร่ายเวท · ดึงเวทจริงจาก DDB เท่านั้น)
    // ============================================================
    let activeSpellMap = {}; // { [charId]: { spellName, level, school, concentration, charClass } }
    let spellPrepOverrides = {}; // { [charId]: { [spellNameLower]: boolean } }
    let __prepModalCharId = null;
    let __dragSpellName = null;

    function isSpellPreparedForChar(charId, sp) {
      if (!sp) return false;
      if (sp.alwaysPrepared || (sp.level || 0) === 0) return true;
      const ov = spellPrepOverrides[String(charId)];
      const key = String(sp.name || '').toLowerCase();
      if (ov && Object.prototype.hasOwnProperty.call(ov, key)) return !!ov[key];
      return !!sp.prepared;
    }

    function setSpellPreparedState(charId, spellName, nextPrepared) {
      const id = String(charId);
      const key = String(spellName || '').toLowerCase();
      if (!key) return;
      if (!spellPrepOverrides[id]) spellPrepOverrides[id] = {};
      spellPrepOverrides[id][key] = !!nextPrepared;
      if (window.__room) {
        socket.emit('spell_prep_update', { charId: id, overrides: spellPrepOverrides[id] });
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
      if (__prepModalCharId === id) renderSpellPrepModal(id);
    }

    function resetSpellPrepToDdb(charId) {
      const id = String(charId);
      delete spellPrepOverrides[id];
      if (window.__room) {
        socket.emit('spell_prep_update', { charId: id, reset: true });
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
      if (__prepModalCharId === id) renderSpellPrepModal(id);
    }

    const SCHOOL_TH_NAMES = {
      evocation: 'Evocation (พลังทำลาย)', abjuration: 'Abjuration (ป้องกัน)',
      divination: 'Divination (ทำนาย)', conjuration: 'Conjuration (อัญเชิญ)',
      enchantment: 'Enchantment (สะกดจิต)', illusion: 'Illusion (ภาพลวงตา)',
      necromancy: 'Necromancy (เนโครแมนซี)', transmutation: 'Transmutation (แปรธาตุ)'
    };
    const __clientSpellThCache = {};

    let __statModalBackAction = null;
    function openSpellDetailModal(charId, spellName, returnMode = null) {
      __prepModalCharId = null;
      const id = String(charId);
      __statModalBackAction = returnMode === 'prep'
        ? () => openSpellPrepModal(id)
        : (returnMode === 'known' ? () => openKnownSpellsModal(id) : null);
      const char = (window.__lastCharacters || []).find(c => String(c.id) === id);
      const spells = (char && Array.isArray(char.spells)) ? char.spells : [];
      const sp = spells.find(s => String(s.name || '').toLowerCase() === String(spellName || '').toLowerCase());
      const titleEl = document.getElementById('stat-modal-title');
      const bodyEl = document.getElementById('stat-modal-body');
      const backdrop = document.getElementById('stat-modal-backdrop');
      if (!sp || !titleEl || !bodyEl || !backdrop) return;

      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      const dotColor = getSchoolAccent(sp.school);
      const lvLabel = sp.level === 0 ? 'Cantrip (เวทพื้นฐาน)' : `เวทระดับ ${sp.level}`;
      const schLow = String(sp.school || '').toLowerCase();
      const schTh = Object.entries(SCHOOL_TH_NAMES).find(([k]) => schLow.includes(k))?.[1] || (sp.school || 'Magic');
      titleEl.innerHTML = `<span class="spell-school-dot" style="display:inline-block;vertical-align:middle;margin-right:6px;background:${dotColor};box-shadow:0 0 6px ${dotColor};"></span>${esc(sp.name)}`;

      const badges = [
        `<span class="badge" style="color:var(--arcane);border-color:var(--gold);">${lvLabel}</span>`,
        `<span class="badge" style="color:${dotColor};border-color:${dotColor};">${esc(schTh)}</span>`
      ];
      if (sp.concentration) badges.push(`<span class="badge" style="color:var(--rose);border-color:var(--rose);">CONCENTRATION (ต้องคุมสมาธิ)</span>`);
      if (sp.ritual) badges.push(`<span class="badge" style="color:#0ea5e9;border-color:#0ea5e9;">RITUAL (พิธีกรรม)</span>`);

      const trTime = (v) => String(v || '')
        .replace(/Bonus Action/gi, 'Bonus Action (โบนัสแอคชั่น)')
        .replace(/Reaction/gi, 'Reaction (รีแอคชั่น)')
        .replace(/1 Action/gi, '1 Action (แอคชั่นหลัก)')
        .replace(/Minutes?/gi, 'นาที')
        .replace(/Hours?/gi, 'ชั่วโมง');
      const trDur = (v) => String(v || '')
        .replace(/Instantaneous/gi, 'ทันที (Instantaneous)')
        .replace(/Until Dispelled/gi, 'จนกว่าจะถูกลบล้าง')
        .replace(/Minutes?/gi, 'นาที')
        .replace(/Hours?/gi, 'ชั่วโมง')
        .replace(/Rounds?/gi, 'รอบ');

      const metaRows = [];
      if (sp.castingTime) metaRows.push(`<div class="stat-row"><span class="text-xs" style="color:var(--ink-dim);">เวลาร่าย</span><strong class="text-xs">${esc(trTime(sp.castingTime))}</strong></div>`);
      if (sp.range) metaRows.push(`<div class="stat-row"><span class="text-xs" style="color:var(--ink-dim);">ระยะ</span><strong class="text-xs">${esc(String(sp.range).replace(/Self/gi, 'ตัวเอง (Self)').replace(/Touch/gi, 'สัมผัส (Touch)'))}</strong></div>`);
      if (sp.duration) metaRows.push(`<div class="stat-row"><span class="text-xs" style="color:var(--ink-dim);">ระยะเวลา</span><strong class="text-xs">${esc(sp.concentration ? 'สมาธิสูงสุด ' + trDur(sp.duration) : trDur(sp.duration))}</strong></div>`);
      if (sp.components) metaRows.push(`<div class="stat-row"><span class="text-xs" style="color:var(--ink-dim);">ส่วนประกอบ</span><strong class="text-xs text-right">${esc(sp.components)}</strong></div>`);

      const rawDesc = sp.description || '';
      const builtInTh = (window.CharacterAbilities && window.CharacterAbilities.SPELL_TH_DB)
        ? window.CharacterAbilities.SPELL_TH_DB[String(sp.name || '').trim().toLowerCase()]
        : '';
      const cachedTh = builtInTh || (rawDesc ? __clientSpellThCache[rawDesc] : '');
      const preferEn = window.__descLang === 'en';
      const initialDesc = preferEn
        ? (rawDesc || cachedTh || 'No description available in D&D Beyond.')
        : (cachedTh || (rawDesc ? 'กำลังแปลความสามารถเวทเป็นภาษาไทย…' : 'ไม่มีคำอธิบายเวทเพิ่มเติมจาก D&D Beyond'));

      bodyEl.innerHTML = `
        <div class="px-4 pt-3 pb-2 flex flex-wrap gap-1.5">${badges.join('')}</div>
        ${metaRows.length ? `<div class="border-y" style="border-color:var(--border);">${metaRows.join('')}</div>` : ''}
        <div class="p-4">
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <div class="text-[11px] uppercase font-bold tracking-wider" style="color:var(--arcane);">ความสามารถของเวท (${preferEn ? 'English' : 'ภาษาไทย'})</div>
            ${rawDesc ? `<button type="button" id="spell-desc-lang-btn" class="btn-ghost text-[10px] px-2 py-0.5">${preferEn ? 'ดูแปลไทย TH' : 'ดูต้นฉบับ EN'}</button>` : ''}
          </div>
          <p id="spell-desc-text" class="text-xs leading-relaxed whitespace-pre-line" style="color:var(--ink);">${esc(initialDesc)}</p>
        </div>
      `;

      const box = backdrop.querySelector('.modal-box');
      if (box) box.style.maxWidth = '580px';
      backdrop.classList.remove('hidden');

      if (rawDesc || cachedTh) {
        let showingEn = preferEn;
        const langBtn = document.getElementById('spell-desc-lang-btn');
        const descEl = document.getElementById('spell-desc-text');
        const bindToggle = (thText) => {
          if (!langBtn || !descEl) return;
          langBtn.onclick = () => {
            showingEn = !showingEn;
            descEl.textContent = showingEn ? (rawDesc || thText) : thText;
            langBtn.textContent = showingEn ? 'ดูแปลไทย TH' : 'ดูต้นฉบับ EN';
          };
        };
        if (cachedTh) {
          bindToggle(cachedTh);
        } else {
          fetch('/api/translate-th', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: rawDesc })
          })
            .then(r => r.json())
            .then(d => {
              const th = (d && d.translated) ? d.translated : rawDesc;
              if (d && !d.fallback) __clientSpellThCache[rawDesc] = th;
              const curDescEl = document.getElementById('spell-desc-text');
              if (curDescEl && !showingEn) curDescEl.textContent = th;
              bindToggle(th);
            })
            .catch(() => {
              const curDescEl = document.getElementById('spell-desc-text');
              if (curDescEl) curDescEl.textContent = rawDesc;
            });
        }
      }
    }

    function openKnownSpellsModal(charId) {
      __prepModalCharId = null;
      const id = String(charId);
      const char = (window.__lastCharacters || []).find(c => String(c.id) === id);
      const titleEl = document.getElementById('stat-modal-title');
      const bodyEl = document.getElementById('stat-modal-body');
      const backdrop = document.getElementById('stat-modal-backdrop');
      if (!char || !titleEl || !bodyEl || !backdrop) return;

      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      const spells = Array.isArray(char.spells) ? char.spells : [];
      titleEl.innerHTML = `${dndIco('sparkle', 17)} เวทที่เรียนรู้ทั้งหมด (Known) · ${esc(char.name)}`;

      const byLevel = new Map();
      spells.forEach(sp => {
        const lv = sp.level || 0;
        if (!byLevel.has(lv)) byLevel.set(lv, []);
        byLevel.get(lv).push(sp);
      });

      const sectionsHtml = [...byLevel.entries()].sort((a, b) => a[0] - b[0]).map(([lv, list]) => {
        const lvTitle = lv === 0 ? 'Cantrips (Lv 0)' : `Level ${lv} Spells`;
        const tiles = list.map(sp => {
          const dotColor = getSchoolAccent(sp.school);
          const safeName = esc(sp.name).replace(/'/g, "\\'");
          return `
            <button type="button" onclick="openSpellDetailModal('${id}', '${safeName}', 'known')" class="prep-tile is-on" style="border-color:var(--violet);" title="คลิกเพื่ออ่านความสามารถของเวทนี้">
              <div class="flex items-center justify-between gap-1.5 w-full">
                <span class="inline-flex items-center gap-1.5 text-[10px] font-bold truncate" style="color:var(--ink-dim);">
                  <span class="spell-school-dot" style="background:${dotColor};"></span>
                  ${esc(sp.school)}
                </span>
                <span class="badge" style="font-size:8px;padding:0 5px;color:var(--violet);border-color:var(--violet);">อ่าน ▸</span>
              </div>
              <div class="text-xs font-bold leading-snug" style="color:var(--ink);">${esc(sp.name)}</div>
              ${(sp.concentration || sp.ritual) ? `<div class="flex flex-wrap items-center gap-1 mt-0.5">${sp.ritual ? `<span class="badge" style="font-size:8.5px;padding:0 5px;color:#0ea5e9;border-color:#0ea5e9;">RITUAL</span>` : ''}${sp.concentration ? `<span class="badge" style="font-size:8.5px;padding:0 5px;color:var(--arcane);border-color:var(--gold);">CONC</span>` : ''}</div>` : ''}
            </button>`;
        }).join('');
        return `
          <div>
            <div class="text-[11px] font-bold uppercase tracking-wider mb-2" style="color:var(--arcane);">${lvTitle}</div>
            <div class="prep-tile-grid">${tiles}</div>
          </div>`;
      }).join('');

      bodyEl.innerHTML = `
        <div class="p-4 space-y-4">
          <div class="text-xs p-2.5 rounded" style="background:var(--surface-inset); border:1px solid var(--border); color:var(--ink-dim);">
            คลาสสาย <strong>Known Spells</strong> (รู้ทั้งหมด <strong class="mono" style="color:var(--violet);">${spells.length}</strong> เวท · สลับเวทเองไม่ได้ · ดึงตรงจาก D&amp;D Beyond)
          </div>
          ${sectionsHtml || '<div class="text-xs py-6 text-center" style="color:var(--ink-dim);">ยังไม่มีรายการเวทใน D&amp;D Beyond</div>'}
        </div>
      `;
      const box = backdrop.querySelector('.modal-box');
      if (box) box.style.maxWidth = '760px';
      backdrop.classList.remove('hidden');
    }

    function openSpellPrepModal(charId) {
      __prepModalCharId = String(charId);
      renderSpellPrepModal(__prepModalCharId);
      const backdrop = document.getElementById('stat-modal-backdrop');
      if (backdrop) {
        const box = backdrop.querySelector('.modal-box');
        if (box) box.style.maxWidth = '760px';
        backdrop.classList.remove('hidden');
      }
    }

    function onSpellPrepDragStart(evt, spellName) {
      __dragSpellName = spellName;
      evt.dataTransfer.effectAllowed = 'move';
      try { evt.dataTransfer.setData('text/plain', spellName); } catch (e) {}
    }

    function onSpellPrepDrop(evt, charId, targetPrepared) {
      evt.preventDefault();
      evt.currentTarget.classList.remove('drag-over');
      const name = __dragSpellName || (evt.dataTransfer && evt.dataTransfer.getData('text/plain'));
      __dragSpellName = null;
      if (!name) return;
      setSpellPreparedState(charId, name, targetPrepared);
    }

    function renderSpellPrepModal(charId) {
      const id = String(charId);
      const char = (window.__lastCharacters || []).find(c => String(c.id) === id);
      const titleEl = document.getElementById('stat-modal-title');
      const bodyEl = document.getElementById('stat-modal-body');
      if (!char || !titleEl || !bodyEl) return;

      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      const spells = Array.isArray(char.spells) ? char.spells : [];
      const lockedSpells = spells.filter(sp => !sp.canSwap);
      const swappableSpells = spells.filter(sp => sp.canSwap);
      const onCount = swappableSpells.filter(sp => isSpellPreparedForChar(id, sp)).length;

      titleEl.innerHTML = `${dndIco('sparkle', 17)} จัดเวทที่เตรียม · ${esc(char.name)}`;

      // จัดกลุ่มเวทที่เปิด/ปิดได้ตาม Spell Level (Lv 1, Lv 2, Lv 3...)
      const byLevel = new Map();
      swappableSpells.forEach(sp => {
        const lv = sp.level || 1;
        if (!byLevel.has(lv)) byLevel.set(lv, []);
        byLevel.get(lv).push(sp);
      });

      const sectionsHtml = [...byLevel.entries()].sort((a, b) => a[0] - b[0]).map(([lv, list]) => {
        const tiles = list.map(sp => {
          const isOn = isSpellPreparedForChar(id, sp);
          const dotColor = getSchoolAccent(sp.school);
          const safeName = esc(sp.name).replace(/'/g, "\\'");
          return `
            <div onclick="setSpellPreparedState('${id}', '${safeName}', ${!isOn})" class="prep-tile ${isOn ? 'is-on' : ''}" role="button" tabindex="0" title="คลิกเพื่อ${isOn ? 'ปิด (ถอดเวท)' : 'เปิด (เตรียมเวท)'}">
              <div class="flex items-center justify-between gap-1 w-full">
                <span class="inline-flex items-center gap-1.5 text-[10px] font-bold truncate" style="color:var(--ink-dim);">
                  <span class="spell-school-dot" style="background:${dotColor};"></span>
                  ${esc(sp.school)}
                </span>
                <div class="flex items-center gap-1 shrink-0">
                  <button type="button" onclick="event.stopPropagation(); openSpellDetailModal('${id}', '${safeName}', 'prep')" class="icon-btn" style="width:19px;height:19px;font-size:10px;font-weight:800;" title="อ่านรายละเอียดเวทนี้">?</button>
                  <span class="prep-tile-state">${isOn ? 'ON ✓' : 'OFF'}</span>
                </div>
              </div>
              <div class="text-xs font-bold leading-snug" style="color:${isOn ? 'var(--ink)' : 'var(--ink-dim)'};">${esc(sp.name)}</div>
              ${(sp.concentration || sp.ritual) ? `<div class="flex flex-wrap items-center gap-1 mt-0.5">${sp.ritual ? `<span class="badge" style="font-size:8.5px;padding:0 5px;color:#0ea5e9;border-color:#0ea5e9;" title="Ritual Spell (ร่ายแบบพิธีกรรม +10 นาที ไม่เสีย Spell Slot)">RITUAL</span>` : ''}${sp.concentration ? `<span class="badge" style="font-size:8.5px;padding:0 5px;color:var(--arcane);border-color:var(--gold);">CONC</span>` : ''}</div>` : ''}
            </div>`;
        }).join('');

        return `
          <div>
            <div class="text-[11px] font-bold uppercase tracking-wider mb-2" style="color:var(--arcane);">Level ${lv} Spells</div>
            <div class="prep-tile-grid">${tiles}</div>
          </div>`;
      }).join('');

      const lockedHtml = lockedSpells.length > 0 ? `
        <div class="pt-2 border-t" style="border-color:var(--border);">
          <div class="text-[10.5px] font-bold uppercase tracking-wider mb-1.5" style="color:var(--ink-dim);">เวทติดตัว (Cantrip / Domain / Race · เปิดตลอด)</div>
          <div class="flex flex-wrap gap-1.5">
            ${lockedSpells.map(sp => {
              const safeN = esc(sp.name).replace(/'/g, "\\'");
              return `<button type="button" onclick="openSpellDetailModal('${id}', '${safeN}', 'prep')" class="prep-locked-chip cursor-pointer hover:brightness-95" title="คลิกเพื่ออ่านความสามารถเวทนี้"><span class="spell-school-dot" style="background:${getSchoolAccent(sp.school)};"></span>${esc(sp.name)}</button>`;
            }).join('')}
          </div>
        </div>` : '';

      bodyEl.innerHTML = `
        <div class="p-4 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs p-2.5 rounded" style="background:var(--surface-inset); border:1px solid var(--border);">
            <span style="color:var(--ink);">กำลังเตรียมอยู่ <strong class="mono" style="color:var(--emerald);">${onCount}</strong> / ${swappableSpells.length} เวท <span style="color:var(--ink-dim);">(คลิกที่บล็อกเพื่อเปิด/ปิด)</span></span>
            <button type="button" onclick="resetSpellPrepToDdb('${id}')" class="btn px-2.5 py-1 text-[11px]">↺ รีเซ็ตตาม D&amp;D Beyond</button>
          </div>
          ${sectionsHtml || '<div class="text-xs py-6 text-center" style="color:var(--ink-dim);">ไม่มีเวท Lv 1+ ที่ต้องเลือกเตรียมใน D&amp;D Beyond</div>'}
          ${lockedHtml}
        </div>
      `;
    }

    socket.on('spell_prep_init', (map) => {
      spellPrepOverrides = (map && typeof map === 'object') ? { ...map } : {};
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
      if (__prepModalCharId && !document.getElementById('stat-modal-backdrop')?.classList.contains('hidden')) {
        renderSpellPrepModal(__prepModalCharId);
      }
    });

    const SCHOOL_COLOR_MAP = {
      evocation: '#ef4444', abjuration: '#0ea5e9', divination: '#eab308',
      conjuration: '#10b981', enchantment: '#ec4899', illusion: '#8b5cf6',
      necromancy: '#84cc16', transmutation: '#f59e0b'
    };
    function getSchoolAccent(school) {
      const low = String(school || '').toLowerCase();
      for (const [k, v] of Object.entries(SCHOOL_COLOR_MAP)) {
        if (low.includes(k)) return v;
      }
      return '#8b5cf6';
    }
    function confirmCastSpell(charId) {
      const id = String(charId);
      const sel = document.getElementById(`spell-picker-${id}`);
      if (!sel || !sel.value) return;
      const char = (window.__lastCharacters || []).find(c => String(c.id) === id);
      const spells = (char && Array.isArray(char.spells)) ? char.spells : [];
      const chosen = spells[parseInt(sel.value, 10)];
      if (!chosen) return;
      const payload = {
        charId: id,
        charName: char.name || 'Spellcaster',
        charClass: char.classSummary || char.class || '',
        spellName: chosen.name,
        level: chosen.level || 0,
        school: chosen.school || 'Evocation',
        concentration: !!chosen.concentration
      };
      // กติกา D&D 5e Concentration: ถ้าเวทใหม่เป็น Concentration ให้แทนที่เดิม · ถ้าไม่ใช่ ให้คง Concentration เดิมไว้!
      if (payload.concentration) {
        activeSpellMap[id] = payload;
      }
      if (window.__room) {
        socket.emit('cast_named_spell', payload);
      } else if (window.Crit3D && window.Crit3D.showNamedSpellCast) {
        window.Crit3D.showNamedSpellCast({ ...payload, soundEnabled: isSoundEnabled() });
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
      if (/find\s+familiar/i.test(payload.spellName)) {
        setTimeout(() => openFamiliarPickerModal(id), 550);
      }
    }
    function clearActiveSpell(charId) {
      const id = String(charId);
      delete activeSpellMap[id];
      if (window.__room) socket.emit('clear_named_spell', { charId: id });
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }
    function renderSpellCastSection(char) {
      const spells = Array.isArray(char.spells) ? char.spells : [];
      const hasSlots = Array.isArray(char.ddbSpellSlots) && char.ddbSpellSlots.length > 0;
      if (!hasSlots && spells.length === 0) return ''; // ซ่อนช่องนี้สำหรับคนร่ายเวทไม่ได้
      if (spells.length === 0) return '';

      const id = String(char.id);
      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      const active = activeSpellMap[id];

      // สำหรับคลาสสายเตรียมเวท (Wizard/Cleric/Artificer/Druid/Paladin) ให้ช่องเลือกร่ายโชว์เฉพาะเวทที่เตรียมอยู่ตอนนี้
      const castableSpells = [];
      spells.forEach((sp, idx) => {
        if (!char.canPrepareSpells || isSpellPreparedForChar(id, sp)) {
          castableSpells.push({ ...sp, idx });
        }
      });

      // จัดกลุ่มเวทตาม Level (Cantrip -> Lv 1 -> Lv 2 -> ...)
      const grouped = new Map();
      castableSpells.forEach(sp => {
        const lv = sp.level || 0;
        if (!grouped.has(lv)) grouped.set(lv, []);
        grouped.get(lv).push(sp);
      });
      const optGroupsHtml = [...grouped.entries()].sort((a, b) => a[0] - b[0]).map(([lv, list]) => {
        const label = lv === 0 ? 'Cantrips (Lv 0)' : `Level ${lv} Spells`;
        const opts = list.map(sp => {
          const concTag = sp.concentration ? ' · Conc.' : '';
          const ritTag = sp.ritual ? ' · Ritual' : '';
          const schTag = sp.school ? ` [${sp.school}]` : '';
          return `<option value="${sp.idx}">${esc(sp.name)}${schTag}${ritTag}${concTag}</option>`;
        }).join('');
        return `<optgroup label="${label}">${opts}</optgroup>`;
      }).join('');

      const activeHtml = active ? `
        <div class="active-spell-banner" style="border-color:${getSchoolAccent(active.school)};">
          <button type="button" onclick="openSpellDetailModal('${id}', '${esc(active.spellName).replace(/'/g, "\\'")}')" class="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer" title="คลิกเพื่ออ่านรายละเอียดเวทนี้">
            <span class="spell-school-dot" style="background:${getSchoolAccent(active.school)}; box-shadow:0 0 6px ${getSchoolAccent(active.school)};"></span>
            <div class="min-w-0 flex-1">
              <div class="text-[11px] font-bold truncate" style="color:var(--ink);">${esc(active.spellName)}</div>
              <div class="text-[9px] truncate" style="color:var(--ink-dim);">${esc(active.school)}${active.concentration ? ' · Concentration' : ''}</div>
            </div>
          </button>
          <button type="button" onclick="clearActiveSpell('${id}')" class="icon-btn shrink-0" style="width:20px;height:20px;font-size:10px;color:var(--rose);" title="หยุดร่าย / เลิก Concentration">✕</button>
        </div>` : '';

      const prepBtnHtml = char.canPrepareSpells
        ? `<button type="button" onclick="openSpellPrepModal('${id}')" class="btn-ghost text-[9.5px] px-1.5 py-0.5 inline-flex items-center gap-1" title="เปิด/ปิดเวทที่เตรียม (เฉพาะคลาสสายเตรียมเวท)">${dndIco('edit', 10)} จัดเวท</button>`
        : `<button type="button" onclick="openKnownSpellsModal('${id}')" class="btn-ghost text-[9.5px] px-1.5 py-0.5 inline-flex items-center gap-1" title="คลิกเพื่อดูรายการเวทที่เรียนรู้ทั้งหมด (Known Spells)">${dndIco('book', 10)} KNOWN</button>`;

      return `
        <div class="spell-cast-box mb-3 p-2.5">
          <div class="flex items-center justify-between gap-1 mb-1.5">
            <span class="text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1" style="color:var(--violet);">${dndIco('sparkle', 12)} ร่ายเวท (${castableSpells.length})</span>
            ${prepBtnHtml}
          </div>
          ${activeHtml}
          <div class="flex items-center gap-1.5">
            <select id="spell-picker-${id}" class="flex-1 min-w-0 px-2 py-1 text-xs">
              <option value="">-- เลือกเวทที่พร้อมร่าย --</option>
              ${optGroupsHtml}
            </select>
            <button type="button" onclick="confirmCastSpell('${id}')" class="btn btn-violet px-2.5 py-1 text-xs whitespace-nowrap shrink-0" title="ยืนยันร่ายเวท (ขึ้น 3D + เสียงตามสายเวททั้งเว็บและ OBS)">ร่าย</button>
          </div>
        </div>`;
    }
    socket.on('active_spells_init', (map) => {
      activeSpellMap = (map && typeof map === 'object') ? { ...map } : {};
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    });
    socket.on('named_spell_cast', (ev) => {
      if (!ev || !window.Crit3D || !window.Crit3D.showNamedSpellCast) return;
      window.Crit3D.showNamedSpellCast({ ...ev, soundEnabled: isSoundEnabled() });
    });

    // ============================================================
    // 🔮 Lucky Feat & Wizard School of Divination (Portent Dice Storage)
    // ============================================================
    let fateDiceMap = {}; // { [charId]: { luckyUsed: 0, portent: [{ value, used }, { value, used }] } }
    function getFateDice(charId) {
      const st = fateDiceMap[String(charId)];
      if (st && Array.isArray(st.portent)) {
        return {
          luckyUsed: Number(st.luckyUsed) || 0,
          tinkerUsed: Number(st.tinkerUsed) || 0,
          sorceryUsed: (st.sorceryUsed !== null && st.sorceryUsed !== undefined) ? Number(st.sorceryUsed) : null,
          arcaneRecoveryUsed: (st.arcaneRecoveryUsed !== null && st.arcaneRecoveryUsed !== undefined) ? Number(st.arcaneRecoveryUsed) : null,
          inspirationUsed: (st.inspirationUsed !== null && st.inspirationUsed !== undefined) ? Number(st.inspirationUsed) : null,
          portent: [
            { value: st.portent[0]?.value ?? null, used: !!st.portent[0]?.used },
            { value: st.portent[1]?.value ?? null, used: !!st.portent[1]?.used }
          ]
        };
      }
      return {
        luckyUsed: 0,
        tinkerUsed: 0,
        sorceryUsed: null,
        arcaneRecoveryUsed: null,
        inspirationUsed: null,
        portent: [{ value: null, used: false }, { value: null, used: false }]
      };
    }
    function emitFateDice(charId, state, event = null) {
      const id = String(charId);
      fateDiceMap[id] = state;
      const charName = getCharNameById(id);
      if (window.__room) {
        socket.emit('fate_dice_update', { charId: id, charName, state, event });
      } else if (event && window.Crit3D && window.Crit3D.showFateDiceAlert) {
        window.Crit3D.showFateDiceAlert({ ...event, charName, soundEnabled: isSoundEnabled() });
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }
    function secureRandomInt(min, max) {
      const range = max - min + 1;
      if (window.crypto && window.crypto.getRandomValues) {
        const limit = Math.floor(0x100000000 / range) * range;
        const buf = new Uint32Array(1);
        let v;
        do {
          window.crypto.getRandomValues(buf);
          v = buf[0];
        } while (v >= limit);
        return min + (v % range);
      }
      return min + Math.floor(Math.random() * range);
    }
    function rollPortentPair(charId) {
      const st = getFateDice(charId);
      const r1 = secureRandomInt(1, 20);
      const r2 = secureRandomInt(1, 20);
      st.portent = [{ value: r1, used: false }, { value: r2, used: false }];
      emitFateDice(charId, st, null);
    }
    function setPortentValue(charId, idx, rawVal) {
      const st = getFateDice(charId);
      const trimmed = String(rawVal || '').trim();
      if (trimmed === '') {
        st.portent[idx] = { value: null, used: false };
      } else {
        const n = Math.max(1, Math.min(20, parseInt(trimmed, 10) || 1));
        st.portent[idx] = { value: n, used: false };
      }
      emitFateDice(charId, st, null);
    }
    function usePortentSlot(charId, idx) {
      const st = getFateDice(charId);
      const slot = st.portent[idx];
      if (!slot || slot.value == null) return;
      if (slot.used) {
        slot.used = false;
        emitFateDice(charId, st, null);
      } else {
        slot.used = true;
        emitFateDice(charId, st, { kind: 'portent', value: slot.value });
      }
    }
    function toggleLuckyPip(charId, maxPoints, pipIndex) {
      const st = getFateDice(charId);
      const remainingBefore = Math.max(0, maxPoints - st.luckyUsed);
      // คลิกเม็ดที่ยังเปิดอยู่ (pipIndex < remainingBefore) -> จ่าย 1 แต้ม, คลิกเม็ดที่ดับแล้ว -> คืน 1 แต้ม
      let nextUsed;
      let kind;
      if (pipIndex < remainingBefore) {
        nextUsed = Math.min(maxPoints, st.luckyUsed + 1);
        kind = 'lucky';
      } else {
        nextUsed = Math.max(0, st.luckyUsed - 1);
        kind = 'lucky_restore';
      }
      st.luckyUsed = nextUsed;
      emitFateDice(charId, st, { kind, remaining: Math.max(0, maxPoints - nextUsed), max: maxPoints });
    }
    function rollLuckyD20(charId) {
      const charName = getCharNameById(charId);
      if (!window.__room) { openRoomModal(); return; }
      socket.emit('roll_dice', { roller: charName, sides: 20, count: 1, modifier: 0, label: 'Lucky Feat (d20)' });
    }
    function toggleTinkerGauntletPip(charId, pipIndex) {
      const maxUses = 3;
      const st = getFateDice(charId);
      const remBefore = Math.max(0, maxUses - (st.tinkerUsed || 0));
      const isSpending = pipIndex < remBefore;
      const nextUsed = isSpending
        ? Math.min(maxUses, (st.tinkerUsed || 0) + 1)
        : Math.max(0, (st.tinkerUsed || 0) - 1);
      st.tinkerUsed = nextUsed;
      emitFateDice(charId, st, {
        kind: isSpending ? 'gauntlet' : 'gauntlet_restore',
        remaining: Math.max(0, maxUses - nextUsed),
        max: maxUses
      });
    }
    function rollTinkerArmD6(charId) {
      const charName = getCharNameById(charId);
      if (!window.__room) { openRoomModal(); return; }
      socket.emit('roll_dice', { roller: charName, sides: 6, count: 1, modifier: 0, label: 'ถุงมือเหล็กเวทมนตร์ (1d6)' });
    }
    function getClassResourcesForChar(char) {
      if (char && char.ddbClassResources) return char.ddbClassResources;
      const classes = Array.isArray(char?.classes) ? char.classes : [];
      const getLv = (re) => {
        const f = classes.find(c => re.test(c?.name || ''));
        return f ? (parseInt(f.level, 10) || 0) : 0;
      };
      const out = {};
      const sorcLv = getLv(/sorcerer/i);
      const wizLv = getLv(/wizard/i);
      const bardLv = getLv(/bard/i);
      if (sorcLv >= 2) out.sorceryPoints = { used: 0, max: sorcLv, remaining: sorcLv, level: sorcLv };
      if (wizLv >= 1) out.arcaneRecovery = { used: 0, max: 1, remaining: 1, maxSlotLevels: Math.max(1, Math.ceil(wizLv / 2)), level: wizLv };
      if (bardLv >= 1) {
        const dieSides = bardLv >= 15 ? 12 : (bardLv >= 10 ? 10 : (bardLv >= 5 ? 8 : 6));
        out.bardicInspiration = { used: 0, max: 4, remaining: 4, dieSides, shortRest: bardLv >= 5, level: bardLv };
        if (bardLv >= 2) {
          const restDie = bardLv >= 17 ? 12 : (bardLv >= 13 ? 10 : (bardLv >= 9 ? 8 : 6));
          out.songOfRest = { dieSides: restDie, level: bardLv };
        }
      }
      const clericCls = classes.find(c => /cleric/i.test(c?.name || ''));
      const clericLv = clericCls ? (parseInt(clericCls.level, 10) || 0) : 0;
      const clericSub = String(clericCls?.subclass || char?.subclass || '');
      if (clericLv >= 2 && /life/i.test(clericSub)) {
        const maxCd = clericLv >= 18 ? 3 : (clericLv >= 6 ? 2 : 1);
        out.channelDivinity = { used: 0, max: maxCd, remaining: maxCd, isLifeDomain: true, healPool: clericLv * 5, level: clericLv };
      }
      return Object.keys(out).length > 0 ? out : null;
    }
    function toggleSorceryPip(charId, maxPts, ddbUsed, pipIndex) {
      const st = getFateDice(charId);
      const curUsed = st.sorceryUsed !== null ? st.sorceryUsed : (ddbUsed || 0);
      const remBefore = Math.max(0, maxPts - curUsed);
      const isSpending = pipIndex < remBefore;
      const nextUsed = isSpending ? Math.min(maxPts, curUsed + 1) : Math.max(0, curUsed - 1);
      st.sorceryUsed = nextUsed;
      emitFateDice(charId, st, {
        kind: isSpending ? 'sorcery' : 'sorcery_restore',
        remaining: Math.max(0, maxPts - nextUsed),
        max: maxPts
      });
    }
    function resetSorceryPoints(charId, maxPts) {
      const st = getFateDice(charId);
      st.sorceryUsed = 0;
      emitFateDice(charId, st, { kind: 'sorcery_restore', remaining: maxPts, max: maxPts });
    }
    function toggleArcaneRecovery(charId, maxSlotLevels, ddbUsed) {
      const st = getFateDice(charId);
      const curUsed = st.arcaneRecoveryUsed !== null ? st.arcaneRecoveryUsed : (ddbUsed || 0);
      const isSpending = curUsed === 0;
      st.arcaneRecoveryUsed = isSpending ? 1 : 0;
      emitFateDice(charId, st, {
        kind: isSpending ? 'arcane_recovery' : 'arcane_recovery_restore',
        value: maxSlotLevels,
        remaining: isSpending ? 0 : 1,
        max: 1
      });
    }
    function toggleInspirationPip(charId, maxPts, dieSides, ddbUsed, pipIndex) {
      const st = getFateDice(charId);
      const curUsed = st.inspirationUsed !== null ? st.inspirationUsed : (ddbUsed || 0);
      const remBefore = Math.max(0, maxPts - curUsed);
      const isSpending = pipIndex < remBefore;
      const nextUsed = isSpending ? Math.min(maxPts, curUsed + 1) : Math.max(0, curUsed - 1);
      st.inspirationUsed = nextUsed;
      emitFateDice(charId, st, {
        kind: isSpending ? 'inspiration' : 'inspiration_restore',
        value: dieSides,
        remaining: Math.max(0, maxPts - nextUsed),
        max: maxPts
      });
    }
    function resetBardicInspiration(charId, maxPts, dieSides) {
      const st = getFateDice(charId);
      st.inspirationUsed = 0;
      emitFateDice(charId, st, { kind: 'inspiration_restore', value: dieSides, remaining: maxPts, max: maxPts });
    }
    function rollBardicInspirationDie(charId, dieSides) {
      const charName = getCharNameById(charId);
      if (!window.__room) { openRoomModal(); return; }
      socket.emit('roll_dice', { roller: charName, sides: dieSides || 8, count: 1, modifier: 0, label: `Bardic Inspiration (1d${dieSides || 8})` });
    }
    function triggerSongOfRest(charId, dieSides) {
      if (window.__dataMode === 'local') {
        openShortRestModal(true);
        return;
      }
      const charName = getCharNameById(charId);
      const sides = dieSides || 6;
      if (window.__room) {
        socket.emit('fate_dice_update', {
          charId: String(charId),
          charName,
          state: getFateDice(charId),
          event: { kind: 'song_of_rest', value: sides, remaining: 1, max: 1 }
        });
        socket.emit('roll_dice', { roller: charName, sides, count: 1, modifier: 0, label: `Song of Rest (+1d${sides} HP)` });
      } else if (window.Crit3D && window.Crit3D.showSongOfRest3D) {
        window.Crit3D.showSongOfRest3D({ charName, dieSides: sides, soundEnabled: isSoundEnabled() });
      }
    }
    function previewClassResource3D(charId, kind, value, remaining, max) {
      const charName = getCharNameById(charId);
      const ev = { charId: String(charId), charName, kind, value, remaining, max };
      if (window.__room) {
        socket.emit('fate_dice_update', {
          charId: String(charId),
          charName,
          state: getFateDice(charId),
          event: { kind, value, remaining, max }
        });
      } else if (window.Crit3D && window.Crit3D.showFateDiceAlert) {
        window.Crit3D.showFateDiceAlert({ ...ev, soundEnabled: isSoundEnabled() });
      }
    }
    function renderFateDiceSection(char) {
      const subText = `${char.subclass || ''} ${char.classSummary || ''}`;
      const isDivination = /divination/i.test(subText);
      const isCalder = /calder/i.test(char.name || '') || String(char.id) === '158702475';
      const hasLucky = Array.isArray(char.feats) && char.feats.some(f => /lucky/i.test(f?.name || ''));
      const clsRes = getClassResourcesForChar(char);
      if (!isDivination && !hasLucky && !isCalder && !clsRes) return '';

      const id = String(char.id);
      const st = getFateDice(id);
      let html = '';

      if (clsRes && clsRes.sorceryPoints) {
        const sp = clsRes.sorceryPoints;
        const usedSp = Math.max(0, Number(sp.used) || 0);
        const remSp = Math.max(0, sp.max - usedSp);
        const isLocal = window.__dataMode === 'local';
        const spPips = Array.from({ length: sp.max }, (_, i) => {
          const isUsed = i >= remSp;
          const clickAttr = isLocal ? `onclick="localToggleClassRes('${id}', 'sorceryPoints', ${i})"` : '';
          return `<span ${clickAttr} class="cls-res-pip sorc-pip ${isUsed ? 'is-used' : ''}" style="cursor:${isLocal ? 'pointer' : 'default'};" title="${isLocal ? (isUsed ? 'คลิกเพื่อคืน 1 Sorcery Point' : 'คลิกเพื่อจ่าย 1 Sorcery Point') : `ซิงค์สดจาก D&D Beyond (${remSp}/${sp.max})`}">${dndIco('flame', 13)}</span>`;
        }).join('');
        html += `
          <div class="fate-box mb-3 p-2.5" style="border-color:#ea580c;">
            <div class="flex items-center justify-between gap-1 mb-1.5">
              <span class="text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1" style="color:#c2410c;">${dndIco('flame', 12)} SORCERY POINTS (${remSp}/${sp.max})</span>
              <span class="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded" style="background:rgba(234,88,12,0.12);color:#c2410c;">${isLocal ? 'LOCAL 5e' : 'LIVE DDB'}</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">${spPips}<span class="text-[9.5px] ml-auto" style="color:var(--ink-dim);">Long Rest</span></div>
          </div>`;
      }

      if (clsRes && clsRes.arcaneRecovery) {
        const ar = clsRes.arcaneRecovery;
        const usedAr = Math.max(0, Number(ar.used) || 0);
        const isReady = usedAr === 0;
        const isLocal = window.__dataMode === 'local';
        const clickAttr = isLocal ? `onclick="localToggleClassRes('${id}', 'arcaneRecovery', 0)"` : '';
        html += `
          <div class="fate-box mb-3 px-2.5 py-2 flex items-center justify-between gap-2" style="border-color:${isReady ? '#0284c7' : 'var(--border)'};" title="Arcane Recovery (${isLocal ? 'คลิกเพื่อใช้/คืน' : 'Live D&D Beyond'})">
            <span class="text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1" style="color:${isReady ? '#0369a1' : 'var(--ink-dim)'};">${dndIco('sparkle', 12)} ARCANE RECOVERY</span>
            <span ${clickAttr} class="text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1" style="cursor:${isLocal ? 'pointer' : 'default'}; ${isReady ? 'background:rgba(2,132,199,0.16);color:#0369a1;border:1px solid #0284c7;' : 'background:var(--bg-inset);color:var(--ink-dim);border:1px solid var(--border);opacity:0.75;'}">
              <span style="width:6px;height:6px;border-radius:50%;background:${isReady ? '#0ea5e9' : '#9ca3af'};"></span>${isReady ? 'พร้อมใช้' : 'ใช้แล้ว'}
            </span>
          </div>`;
      }

      if (clsRes && clsRes.channelDivinity) {
        const cd = clsRes.channelDivinity;
        const usedCd = Math.max(0, Number(cd.used) || 0);
        const remCd = Math.max(0, cd.max - usedCd);
        const isReady = remCd > 0;
        const isLocal = window.__dataMode === 'local';
        const clickAttr = isLocal ? `onclick="localToggleClassRes('${id}', 'channelDivinity', 0)"` : '';
        html += `
          <div class="fate-box mb-3 px-2.5 py-2 flex items-center justify-between gap-2" style="border-color:${isReady ? '#059669' : 'var(--border)'};" title="Channel Divinity: Preserve Life (${isLocal ? 'คลิกเพื่อใช้/คืน' : 'Live D&D Beyond'} · แจกฮีลรวม ${cd.healPool} HP)">
            <div class="min-w-0">
              <div class="text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1" style="color:${isReady ? '#047857' : 'var(--ink-dim)'};">${dndIco('heart', 12)} CHANNEL DIVINITY (${remCd}/${cd.max})</div>
              <div class="text-[9.5px]" style="color:var(--ink-dim);">Preserve Life · ฮีลรวม ${cd.healPool} HP · Short Rest</div>
            </div>
            <span ${clickAttr} class="text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0" style="cursor:${isLocal ? 'pointer' : 'default'}; ${isReady ? 'background:rgba(16,185,129,0.16);color:#047857;border:1px solid #059669;' : 'background:var(--bg-inset);color:var(--ink-dim);border:1px solid var(--border);opacity:0.75;'}">
              <span style="width:6px;height:6px;border-radius:50%;background:${isReady ? '#10b981' : '#9ca3af'};"></span>${isReady ? 'พร้อมใช้' : 'ใช้แล้ว'}
            </span>
          </div>`;
      }

      if (clsRes && clsRes.bardicInspiration) {
        const bi = clsRes.bardicInspiration;
        const usedBi = Math.max(0, Number(bi.used) || 0);
        const remBi = Math.max(0, bi.max - usedBi);
        const isLocal = window.__dataMode === 'local';
        const biPips = Array.from({ length: bi.max }, (_, i) => {
          const isUsed = i >= remBi;
          const clickAttr = isLocal ? `onclick="localToggleClassRes('${id}', 'bardicInspiration', ${i})"` : '';
          return `<span ${clickAttr} class="cls-res-pip bard-pip ${isUsed ? 'is-used' : ''}" style="cursor:${isLocal ? 'pointer' : 'default'};" title="${isLocal ? (isUsed ? 'คลิกเพื่อคืน 1 Bardic Inspiration' : 'คลิกเพื่อมอบ 1 Bardic Inspiration') : `ซิงค์สดจาก D&D Beyond (${remBi}/${bi.max})`}">♪</span>`;
        }).join('');
        html += `
          <div class="fate-box mb-3 p-2.5" style="border-color:#9333ea;">
            <div class="flex items-center justify-between gap-1 mb-1.5">
              <span class="text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1" style="color:#7e22ce;">${dndIco('sparkle', 12)} BARDIC INSPIRATION · d${bi.dieSides} (${remBi}/${bi.max})</span>
              <button type="button" onclick="rollBardicInspirationDie('${id}', ${bi.dieSides})" class="btn-ghost text-[9.5px] px-1.5 py-0.5" title="ทอยลูกเต๋า Bardic Inspiration 1d${bi.dieSides}">ทอย d${bi.dieSides}</button>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">${biPips}<span class="text-[9.5px] ml-auto" style="color:var(--ink-dim);">${bi.shortRest ? 'Short Rest' : 'Long Rest'}</span></div>
          </div>`;
      }

      if (clsRes && clsRes.songOfRest) {
        html += `
          <div class="fate-box mb-3 px-2.5 py-2 flex items-center justify-between gap-2" style="border-color:#d97706;" title="Song of Rest = Short Rest: บรรเลงบทเพลงพักผ่อนให้ปาร์ตี้ฟื้น HP (⌊MaxHP/2⌋ + Current HP) และฟื้นสกิล Short Rest">
            <span class="text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1" style="color:#b45309;">${dndIco('flame', 12)} SONG OF REST · SHORT REST</span>
            <button type="button" onclick="triggerSongOfRest('${id}', 6)" class="btn-ghost text-[10px] px-2 py-0.5" style="color:#b45309;border-color:rgba(217,119,6,0.45);" title="บรรเลง Song of Rest (Short Rest ทั้งปาร์ตี้ + อนิเมชั่นกองไฟ 3D)">บรรเลงพักสั้น</button>
          </div>`;
      }

      if (isCalder) {
        const maxG = 3;
        const remG = Math.max(0, maxG - (st.tinkerUsed || 0));
        const gPips = [0, 1, 2].map(i => {
          const isUsed = i >= remG;
          return `<button type="button" onclick="toggleTinkerGauntletPip('${id}', ${i})" class="gauntlet-pip ${isUsed ? 'is-used' : ''}" title="${isUsed ? 'คลิกเพื่อคืนชาร์จถุงมือเหล็ก' : 'คลิกเพื่อใช้ชาร์จถุงมือเหล็ก (1/3)'}">${dndIco('gauntlet', 16)}</button>`;
        }).join('');
        html += `
          <div class="fate-box mb-3 p-2.5" style="border-color:#0284c7;">
            <div class="flex items-center justify-between gap-1 mb-1.5">
              <span class="text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1" style="color:#0284c7;">${dndIco('gauntlet', 13)} ถุงมือเหล็กเวทมนตร์ (${remG}/${maxG})</span>
              <button type="button" onclick="rollTinkerArmD6('${id}')" class="btn-ghost text-[9.5px] px-1.5 py-0.5" title="ทอย 1d6 สุ่มผลกลไกแขนกล">ทอย 1d6</button>
            </div>
            <div class="flex items-center gap-2">${gPips}<span class="text-[10px] ml-auto" style="color:var(--ink-dim);">3 ครั้ง / วัน</span></div>
          </div>`;
      }

      if (isDivination) {
        const slotsHtml = [0, 1].map(idx => {
          const p = st.portent[idx] || { value: null, used: false };
          const hasVal = p.value !== null && p.value !== undefined;
          return `
            <div class="portent-slot ${p.used ? 'is-used' : ''}">
              <span class="text-[9.5px] font-bold" style="color:var(--ink-dim);">d20 #${idx + 1}</span>
              <input type="number" min="1" max="20" value="${hasVal ? p.value : ''}" placeholder="-" onchange="setPortentValue('${id}', ${idx}, this.value)" class="portent-input" title="พิมพ์เลข Portent d20 เอง หรือกดปุ่มทอยเก็บด้านบน" />
              <button type="button" onclick="usePortentSlot('${id}', ${idx})" ${!hasVal ? 'disabled' : ''} class="btn ${p.used ? '' : 'btn-violet'} px-1.5 py-0.5 text-[10px]" style="${!hasVal ? 'opacity:0.4;cursor:not-allowed;' : ''}">${p.used ? 'คืน' : 'ใช้'}</button>
            </div>`;
        }).join('');

        html += `
          <div class="fate-box mb-3 p-2.5">
            <div class="flex items-center justify-between gap-1 mb-1.5">
              <span class="text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1" style="color:#6366f1;">${dndIco('d20', 12)} PORTENT DICE (Divination)</span>
              <button type="button" onclick="rollPortentPair('${id}')" class="btn-ghost text-[9.5px] px-1.5 py-0.5" title="ทอยเก็บเต๋า Portent ใหม่ 2 ลูก (Long Rest)">ทอย 2d20</button>
            </div>
            <div class="grid grid-cols-2 gap-1.5">${slotsHtml}</div>
          </div>`;
      }

      if (hasLucky) {
        const maxPts = 3;
        const rem = Math.max(0, maxPts - st.luckyUsed);
        const pips = [0, 1, 2].map(i => {
          const isUsed = i >= rem;
          return `<button type="button" onclick="toggleLuckyPip('${id}', ${maxPts}, ${i})" class="lucky-pip ${isUsed ? 'is-used' : ''}" title="${isUsed ? 'คลิกเพื่อคืนแต้ม Lucky' : 'คลิกเพื่อจ่าย 1 Luck Point'}">★</button>`;
        }).join('');

        html += `
          <div class="fate-box mb-3 p-2.5">
            <div class="flex items-center justify-between gap-1 mb-1.5">
              <span class="text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1" style="color:var(--arcane);">${dndIco('sparkle', 12)} LUCKY FEAT (${rem}/${maxPts})</span>
              <button type="button" onclick="rollLuckyD20('${id}')" class="btn-ghost text-[9.5px] px-1.5 py-0.5" title="ทอยลูกเต๋า Lucky d20 ทันที">ทอย d20</button>
            </div>
            <div class="flex items-center gap-1.5">${pips}</div>
          </div>`;
      }

      return html;
    }
    socket.on('fate_dice_init', (map) => {
      fateDiceMap = (map && typeof map === 'object') ? { ...map } : {};
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    });
    socket.on('fate_dice_event', (ev) => {
      if (!ev || !window.Crit3D || !window.Crit3D.showFateDiceAlert) return;
      window.Crit3D.showFateDiceAlert({ ...ev, soundEnabled: isSoundEnabled() });
    });

    // ============================================================
    // 🛡️ Arcane Shield (+5 AC) Looping Blue Ward Aura (Web + OBS)
    // ============================================================
    let shieldBuffMap = {}; // { [charId]: true }
    function toggleArcaneShield(charId, active) {
      const id = String(charId);
      if (active) shieldBuffMap[id] = true;
      else delete shieldBuffMap[id];
      if (!active && window.Crit3D && window.Crit3D.playTurnEconSound) {
        window.Crit3D.playTurnEconSound('bonus', true, isSoundEnabled());
      }
      if (window.__room) {
        socket.emit('shield_buff_toggle', { charId: id, active: !!active });
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }
    socket.on('shield_buff_init', (map) => {
      shieldBuffMap = (map && typeof map === 'object') ? { ...map } : {};
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    });

    // ============================================================
    // 🦉 Find Familiar (D&D 5e Core Rules — 15 PHB Familiars)
    // ============================================================
    let familiarMap = {}; // { [charId]: { familiarId, spiritType, customName } }
    window.__famPickerSpirit = 'Fey';

    function getFamiliarList() {
      return (window.CharacterAbilities && Array.isArray(window.CharacterAbilities.FAMILIAR_DB))
        ? window.CharacterAbilities.FAMILIAR_DB : [];
    }
    function getFamiliarById(famId) {
      return getFamiliarList().find(f => f.id === String(famId || '').toLowerCase()) || null;
    }
    function hasFindFamiliarSpell(char) {
      if (!char) return false;
      const id = String(char.id);
      if (familiarMap[id]) return true;
      return Array.isArray(char.spells) && char.spells.some(s => /find\s+familiar/i.test(s?.name || ''));
    }
    function formatStatMod(score) {
      const m = Math.floor(((Number(score) || 10) - 10) / 2);
      return m >= 0 ? `+${m}` : `${m}`;
    }
    function spiritBadgeStyle(spiritType) {
      if (spiritType === 'Celestial') return 'border-color:#d97706;background:rgba(245,158,11,0.16);color:#b45309;';
      if (spiritType === 'Fiend') return 'border-color:#dc2626;background:rgba(220,38,38,0.14);color:#b91c1c;';
      return 'border-color:#7c3aed;background:rgba(124,58,237,0.14);color:#6d28d9;';
    }

    function selectFamiliarForChar(charId, famId) {
      const id = String(charId);
      const nameInput = document.getElementById('fam-custom-name-input');
      const customName = nameInput ? nameInput.value.trim().slice(0, 40) : (familiarMap[id]?.customName || '');
      const spiritType = window.__famPickerSpirit || familiarMap[id]?.spiritType || 'Fey';
      familiarMap[id] = { familiarId: famId, spiritType, customName };
      if (window.__room) {
        socket.emit('familiar_update', { charId: id, familiarId: famId, spiritType, customName });
      }
      window.__statModalBackAction = null;
      closeStatModal();
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }

    function dismissFamiliar(charId) {
      const id = String(charId);
      delete familiarMap[id];
      if (window.__room) {
        socket.emit('familiar_update', { charId: id, dismiss: true });
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }

    function setFamiliarPickerSpirit(spirit) {
      window.__famPickerSpirit = spirit;
      document.querySelectorAll('.fam-spirit-btn').forEach(btn => {
        btn.classList.toggle('is-active', btn.getAttribute('data-spirit') === spirit);
      });
    }

    function addFamiliarToTracker(charId) {
      const id = String(charId);
      const st = familiarMap[id];
      if (!st) return;
      const fam = getFamiliarById(st.familiarId);
      if (!fam) return;
      const char = (window.__lastCharacters || []).find(c => String(c.id) === id);
      const ownerShort = char ? String(char.name || '').split(' ')[0] : 'Caster';
      const famLabel = st.customName
        ? `${st.customName} (${fam.name})`
        : `${ownerShort}'s ${fam.name}`;
      const dexMod = Math.floor(((fam.stats.dex || 10) - 10) / 2);
      const initRoll = Math.floor(Math.random() * 20) + 1 + dexMod;
      const existingIdx = combatants.findIndex(c => c.refId === `fam-${id}`);
      if (existingIdx >= 0) {
        combatants[existingIdx].name = famLabel;
        combatants[existingIdx].avatarUrl = fam.img;
        combatants[existingIdx].maxHp = fam.hp;
        combatants[existingIdx].hp = fam.hp;
        combatants[existingIdx].isDown = false;
        combatants[existingIdx].isDead = false;
      } else {
        combatants.push({
          id: 'fam-' + id + '-' + Date.now(),
          refId: 'fam-' + id,
          type: 'player',
          name: famLabel,
          avatarUrl: fam.img,
          initiative: initRoll,
          maxHp: fam.hp,
          hp: fam.hp,
          conditions: [],
          deathSaves: { success: 0, fail: 0 },
          deathSaveSource: 'none',
          isDead: false,
          isDown: false,
          advState: null
        });
      }
      persistTracker();
      renderInitiative();
      const trackerEl = document.getElementById('initiative-list');
      if (trackerEl) trackerEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function openFamiliarPickerModal(charId) {
      const id = String(charId);
      const char = (window.__lastCharacters || []).find(c => String(c.id) === id);
      const cur = familiarMap[id];
      const isEn = window.__descLang === 'en';
      window.__famPickerSpirit = (cur && cur.spiritType) || 'Fey';
      window.__statModalBackAction = null;

      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      const fams = getFamiliarList();
      const rules = (window.CharacterAbilities && window.CharacterAbilities.FIND_FAMILIAR_RULES) || { th: [], en: [] };
      const ruleList = isEn ? rules.en : rules.th;

      const spiritBtns = ['Fey', 'Celestial', 'Fiend'].map(sp => `
        <button type="button" data-spirit="${sp}" onclick="setFamiliarPickerSpirit('${sp}')" class="fam-spirit-btn ${window.__famPickerSpirit === sp ? 'is-active' : ''}">${sp}</button>
      `).join('');

      const cardsHtml = fams.map(f => {
        const isSelected = cur && cur.familiarId === f.id;
        const hl = isEn ? f.highlightEn : f.highlightTh;
        const pos = f.imgPos || '50% 30%';
        return `
          <div class="fam-pick-card ${isSelected ? 'is-selected' : ''}">
            <div class="fam-pick-img-wrap" onclick="openFamiliarStatModal('${id}', '${f.id}', true)" title="${isEn ? 'Click to view 5e Stat Block' : 'คลิกดูรายละเอียด Stat 5e เต็ม'}">
              <img src="${esc(f.img)}" alt="${esc(f.name)}" style="object-position:${pos};" loading="lazy" />
              <div class="fam-pick-img-grad"></div>
              <span class="fam-pick-stat-chip">AC ${f.ac} · HP ${f.hp}</span>
              ${isSelected ? `<span class="fam-pick-active-chip">${isEn ? 'ACTIVE' : 'กำลังใช้'}</span>` : ''}
            </div>
            <div class="p-3 flex flex-col gap-1.5 flex-1">
              <div class="flex items-baseline justify-between gap-1.5">
                <span class="heading font-bold text-sm truncate" style="color:var(--ink);">${esc(f.name)}</span>
                <span class="text-[11px] shrink-0" style="color:var(--ink-dim);">${esc(f.nameTh)}</span>
              </div>
              <div class="text-[10.5px] mono font-semibold" style="color:var(--arcane);">${esc(f.speed)}</div>
              <div class="text-[11px] leading-snug flex-1 fam-pick-hl" style="color:var(--ink-dim);">${esc(hl)}</div>
              <div class="flex items-center gap-1.5 pt-2 mt-auto">
                <button type="button" onclick="selectFamiliarForChar('${id}', '${f.id}')" class="btn ${isSelected ? 'btn-arcane' : 'btn-violet'} flex-1 py-1.5 text-xs">${isSelected ? (isEn ? 'Active' : 'ใช้อยู่') : (isEn ? 'Summon' : 'เลือกตัวนี้')}</button>
                <button type="button" onclick="openFamiliarStatModal('${id}', '${f.id}', true)" class="btn-ghost px-2.5 py-1.5 text-[11px]" title="ดู Stat 5e เต็ม">Stat</button>
              </div>
            </div>
          </div>`;
      }).join('');

      const backdrop = document.getElementById('stat-modal-backdrop');
      const modalBox = backdrop ? backdrop.querySelector('.modal-box') : null;
      if (modalBox) modalBox.style.maxWidth = '880px';

      document.getElementById('stat-modal-title').innerHTML = `${dndIco('sparkle', 16)} Find Familiar · ${esc(char ? char.name : 'Caster')}`;
      document.getElementById('stat-modal-body').innerHTML = `
        <div class="p-4 sm:p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg" style="background:var(--bg-inset); border:1px solid var(--border);">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs font-bold uppercase tracking-wide" style="color:var(--ink-dim);">${isEn ? 'Spirit Type:' : 'ประเภทวิญญาณ:'}</span>
              ${spiritBtns}
            </div>
            <input id="fam-custom-name-input" type="text" maxlength="40" value="${esc(cur?.customName || '')}" placeholder="${isEn ? 'Custom name (optional)...' : 'ตั้งชื่อสัตว์เลี้ยง (ไม่บังคับ)...'}" class="px-3 py-1.5 text-xs rounded-md flex-1" style="min-width:190px; max-width:280px; background:var(--surface); border:1px solid var(--border); color:var(--ink);" />
          </div>

          <div class="fam-picker-grid">${cardsHtml}</div>

          <div class="p-3.5 rounded-lg text-xs space-y-1.5" style="background:var(--bg-inset); border:1px solid var(--border);">
            <div class="font-bold uppercase tracking-wider text-[11px] mb-1" style="color:var(--arcane);">${isEn ? 'Find Familiar Core Rules (D&D 5e)' : 'กติกาหลักของเวท Find Familiar (D&D 5e Core Rules)'}</div>
            ${ruleList.map(r => `<div class="leading-relaxed" style="color:var(--ink-dim);">• ${esc(r)}</div>`).join('')}
          </div>
        </div>`;
      backdrop.classList.remove('hidden');
    }

    function openFamiliarStatModal(charId, famId, fromPicker = false) {
      const id = String(charId);
      const fam = getFamiliarById(famId);
      if (!fam) return;
      const cur = familiarMap[id];
      const spiritType = (fromPicker ? window.__famPickerSpirit : (cur && cur.spiritType)) || 'Fey';
      const isEn = window.__descLang === 'en';
      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      const rules = (window.CharacterAbilities && window.CharacterAbilities.FIND_FAMILIAR_RULES) || { th: [], en: [] };
      const ruleList = isEn ? rules.en : rules.th;

      window.__statModalBackAction = fromPicker ? () => openFamiliarPickerModal(id) : null;

      const statKeys = [
        ['STR', fam.stats.str], ['DEX', fam.stats.dex], ['CON', fam.stats.con],
        ['INT', fam.stats.int], ['WIS', fam.stats.wis], ['CHA', fam.stats.cha]
      ];
      const statsGridHtml = statKeys.map(([k, v]) => `
        <div class="p-1.5 rounded text-center" style="background:var(--surface); border:1px solid var(--border);">
          <div class="text-[9.5px] font-bold uppercase" style="color:var(--ink-dim);">${k}</div>
          <div class="mono font-bold text-xs" style="color:var(--ink);">${v} <span class="text-[10px]" style="color:var(--arcane);">(${formatStatMod(v)})</span></div>
        </div>`).join('');

      const traitsHtml = fam.traits.length > 0
        ? fam.traits.map(t => `
            <div class="p-2 rounded" style="background:var(--surface); border:1px solid var(--border);">
              <div class="font-bold text-xs mb-0.5" style="color:var(--ink);">${esc(t.name)}</div>
              <div class="text-xs leading-relaxed" style="color:var(--ink-dim);">${esc(isEn ? t.descEn : t.descTh)}</div>
            </div>`).join('')
        : `<div class="text-xs italic" style="color:var(--ink-dim);">${isEn ? 'No special racial traits.' : 'ไม่มีสกิลติดตัวพิเศษ'}</div>`;

      const actionsHtml = fam.actions.length > 0
        ? fam.actions.map(a => `
            <div class="p-2 rounded" style="background:var(--surface); border:1px solid var(--border);">
              <div class="font-bold text-xs mb-0.5" style="color:var(--ink);">${esc(a.name)}</div>
              <div class="text-xs leading-relaxed" style="color:var(--ink-dim);">${esc(isEn ? a.descEn : a.descTh)}</div>
            </div>`).join('')
        : `<div class="text-xs italic" style="color:var(--ink-dim);">${isEn ? 'No attack actions. Can use Help, Dash, Disengage, Dodge, Hide, or Deliver Touch Spells.' : 'ไม่มีท่าโจมตี (ใช้ Help, Dash, Disengage, Dodge, Hide หรือส่งเวทระยะ Touch ได้)'}</div>`;

      const footerBtns = fromPicker
        ? `<button type="button" onclick="selectFamiliarForChar('${id}', '${fam.id}')" class="btn btn-violet px-4 py-1.5 text-xs">${isEn ? 'Summon This Familiar' : 'เลือกอัญเชิญตัวนี้'}</button>`
        : `<div class="flex flex-wrap gap-2">
             <button type="button" onclick="addFamiliarToTracker('${id}'); closeStatModal();" class="btn btn-arcane px-3 py-1.5 text-xs">+ ${isEn ? 'Add to Initiative' : 'เพิ่มลง Initiative Tracker'}</button>
             <button type="button" onclick="openFamiliarPickerModal('${id}')" class="btn-ghost px-3 py-1.5 text-xs">${isEn ? 'Change Form' : 'เปลี่ยนร่างสัตว์'}</button>
           </div>`;

      const backdrop = document.getElementById('stat-modal-backdrop');
      const modalBox = backdrop ? backdrop.querySelector('.modal-box') : null;
      if (modalBox) modalBox.style.maxWidth = '660px';

      document.getElementById('stat-modal-title').innerHTML = `${esc(fam.name)} · ${esc(fam.nameTh)}`;
      document.getElementById('stat-modal-body').innerHTML = `
        <div class="p-4 sm:p-5 space-y-3.5">
          <div class="flex flex-col sm:flex-row gap-3.5 items-start p-3.5 rounded-lg" style="background:var(--bg-inset); border:1px solid var(--border);">
            <img src="${esc(fam.img)}" alt="${esc(fam.name)}" class="w-28 h-28 rounded-lg object-cover shrink-0" style="border:2px solid var(--gold); object-position:${fam.imgPos || '50% 30%'};" />
            <div class="flex-1 min-w-0 space-y-1.5">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-sm font-bold" style="color:var(--ink);">${esc(fam.name)} (${esc(fam.nameTh)})</span>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded border" style="${spiritBadgeStyle(spiritType)}">${esc(fam.size)} ${esc(spiritType)}</span>
              </div>
              <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <span><strong style="color:var(--ink-dim);">AC:</strong> <span class="mono font-bold">${fam.ac}</span></span>
                <span><strong style="color:var(--ink-dim);">HP:</strong> <span class="mono font-bold">${fam.hp}</span> <span class="text-[11px]" style="color:var(--ink-dim);">(${esc(fam.hitDice)})</span></span>
                <span><strong style="color:var(--ink-dim);">Speed:</strong> <span class="mono font-bold">${esc(fam.speed)}</span></span>
              </div>
              <div class="text-xs"><strong style="color:var(--ink-dim);">Skills:</strong> ${esc(fam.skills)}</div>
              <div class="text-xs"><strong style="color:var(--ink-dim);">Senses:</strong> ${esc(fam.senses)}</div>
            </div>
          </div>

          <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5">${statsGridHtml}</div>

          <div class="space-y-1.5">
            <div class="text-[11px] font-bold uppercase tracking-wider" style="color:var(--arcane);">${isEn ? 'Traits' : 'ความสามารถติดตัว (Traits)'}</div>
            ${traitsHtml}
          </div>

          <div class="space-y-1.5">
            <div class="text-[11px] font-bold uppercase tracking-wider" style="color:var(--rose);">${isEn ? 'Actions (5e Stat Block)' : 'แอคชัน (Actions)'}</div>
            ${actionsHtml}
          </div>

          <div class="p-2.5 rounded-lg text-xs space-y-1" style="background:var(--bg-inset); border:1px solid var(--border);">
            <div class="font-bold uppercase tracking-wider text-[10.5px]" style="color:var(--violet);">${isEn ? 'Find Familiar Rules Reminder' : 'กติกา Find Familiar (5e Core Rules)'}</div>
            ${ruleList.map(r => `<div class="leading-snug" style="color:var(--ink-dim);">• ${esc(r)}</div>`).join('')}
          </div>

          <div class="flex items-center justify-end pt-1">${footerBtns}</div>
        </div>`;
      document.getElementById('stat-modal-backdrop').classList.remove('hidden');
    }

    function renderFamiliarSection(char) {
      if (!hasFindFamiliarSpell(char)) return '';
      const id = String(char.id);
      const cur = familiarMap[id];
      const fam = cur ? getFamiliarById(cur.familiarId) : null;
      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));

      if (!fam) {
        return `
          <div class="familiar-box mb-3 p-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1" style="color:#0f766e;">${dndIco('sparkle', 12)} FIND FAMILIAR</span>
              <button type="button" onclick="openFamiliarPickerModal('${id}')" class="btn btn-arcane px-2 py-0.5 text-[10.5px]">เลือกสัตว์อัญเชิญ (15 ตัว)</button>
            </div>
          </div>`;
      }

      const displayName = cur.customName ? `${cur.customName} (${fam.name})` : `${fam.name} · ${fam.nameTh}`;
      return `
        <div class="familiar-box is-active mb-3 p-2.5">
          <div class="flex items-center gap-2.5">
            <button type="button" onclick="openFamiliarStatModal('${id}', '${fam.id}', false)" class="fam-avatar-btn shrink-0" title="คลิกเพื่อดู Stat 5e เต็ม">
              <img src="${esc(fam.img)}" alt="${esc(fam.name)}" style="object-position:${fam.imgPos || '50% 30%'};" />
            </button>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1 flex-wrap">
                <button type="button" onclick="openFamiliarStatModal('${id}', '${fam.id}', false)" class="text-xs font-bold truncate hover:underline text-left" style="color:var(--ink);">${esc(displayName)}</button>
                <span class="text-[9px] font-bold px-1.5 py-0 rounded border shrink-0" style="${spiritBadgeStyle(cur.spiritType)}">${esc(cur.spiritType)}</span>
              </div>
              <div class="text-[10px] mono mt-0.5 truncate" style="color:var(--ink-dim);">AC ${fam.ac} · HP ${fam.hp} · ${esc(fam.speed)}</div>
            </div>
          </div>
          <div class="flex items-center gap-1 mt-2 pt-1.5 border-t" style="border-color:rgba(15,118,110,0.22);">
            <button type="button" onclick="openFamiliarStatModal('${id}', '${fam.id}', false)" class="btn-ghost flex-1 py-0.5 text-[10px]" title="ดู Stat Block 5e เต็ม">ดู Stat</button>
            <button type="button" onclick="openFamiliarPickerModal('${id}')" class="btn-ghost flex-1 py-0.5 text-[10px]" title="เปลี่ยนร่างสัตว์ Familiar">เปลี่ยน</button>
            <button type="button" onclick="addFamiliarToTracker('${id}')" class="btn-ghost flex-1 py-0.5 text-[10px]" style="color:var(--arcane);" title="เพิ่ม Familiar ลงตาราง Initiative Tracker">+ Init</button>
            <button type="button" onclick="dismissFamiliar('${id}')" class="icon-btn shrink-0" style="width:22px;height:22px;font-size:10px;color:var(--rose);" title="เก็บเข้ามิติลับ (Dismiss)">✕</button>
          </div>
        </div>`;
    }

    socket.on('familiar_init', (map) => {
      familiarMap = (map && typeof map === 'object') ? { ...map } : {};
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    });
    function renderTurnEconomyBar(char) {
      const id = String(char.id);
      const st = getCharTurnEconomy(id);
      const anyUsed = st.action || st.bonus || st.reaction;
      const anim = window.__lastEconAnim;
      const animActive = anim && anim.id === id && (Date.now() - anim.ts) < 550;
      const clsA = animActive && anim.slot === 'action' ? ' anim-action' : '';
      const clsB = animActive && anim.slot === 'bonus' ? ' anim-bonus' : '';
      const clsR = animActive && anim.slot === 'reaction' ? ' anim-reaction' : '';
      return `
        <div class="turn-econ-bar mb-3" title="คลิกเพื่อติ๊กว่าจ่าย Action / Bonus / Reaction แล้ว (ซิงค์ทั้งห้องและ OBS · รีเซ็ตอัตโนมัติเมื่อขึ้นรอบใหม่)">
          <button type="button" onclick="toggleTurnEconomy('${id}', 'action')" class="econ-pill econ-action ${st.action ? 'is-used' : ''}${clsA}" title="Action: ${st.action ? 'จ่ายแล้ว (คลิกคืน)' : 'พร้อมใช้ (คลิกจ่าย)'}">
            <span class="econ-dot"></span>ACT
          </button>
          <button type="button" onclick="toggleTurnEconomy('${id}', 'bonus')" class="econ-pill econ-bonus ${st.bonus ? 'is-used' : ''}${clsB}" title="Bonus Action: ${st.bonus ? 'จ่ายแล้ว (คลิกคืน)' : 'พร้อมใช้ (คลิกจ่าย)'}">
            <span class="econ-dot"></span>BON
          </button>
          <button type="button" onclick="toggleTurnEconomy('${id}', 'reaction')" class="econ-pill econ-reaction ${st.reaction ? 'is-used' : ''}${clsR}" title="Reaction: ${st.reaction ? 'จ่ายแล้ว (คลิกคืน)' : 'พร้อมใช้ (คลิกจ่าย)'}">
            <span class="econ-dot"></span>REA
          </button>
          ${anyUsed ? `<button type="button" onclick="resetCharTurnEconomy('${id}')" class="econ-reset-btn" title="รีเซ็ต A/B/R ของตัวละครนี้">↺</button>` : ''}
        </div>`;
    }
    socket.on('turn_economy_init', (serverMap) => {
      const prevMap = turnEconomyMap;
      const nextMap = (serverMap && typeof serverMap === 'object') ? { ...serverMap } : {};
      // ถ้าเป็นการอัปเดตจากคนอื่นในห้อง ให้จับว่าช่องไหนเปลี่ยนเพื่อเล่นอนิเมชั่นเด้ง/สั่นด้วย
      if (!window.__lastEconAnim || (Date.now() - window.__lastEconAnim.ts) > 250) {
        const ids = new Set([...Object.keys(prevMap), ...Object.keys(nextMap)]);
        for (const cid of ids) {
          const p = prevMap[cid] || {};
          const n = nextMap[cid] || {};
          for (const slot of ['action', 'bonus', 'reaction']) {
            if (!!p[slot] !== !!n[slot]) {
              window.__lastEconAnim = { id: cid, slot, ts: Date.now() };
              break;
            }
          }
        }
      }
      turnEconomyMap = nextMap;
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    });

    socket.on('hands_init', (serverHands) => {
      if (serverHands && Object.keys(serverHands).length > 0) {
        handsStateMap = serverHands;
        saveLocalHands();
      } else {
        const local = loadLocalHands();
        if (local && Object.keys(local).length > 0) {
          handsStateMap = local;
          // เซิร์ฟเวอร์เพิ่งรีสตาร์ทและห้องยังว่างอยู่ -> ส่งค่าของในมือที่เครื่องนี้จำไว้ไปซิงค์ให้ทุกคนในห้องเดียวกัน
          if (window.__room) socket.emit('hands_sync_all', local);
        }
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    });

    socket.on('hands_update', (payload) => {
      if (!payload || !payload.charId || !payload.hands) return;
      handsStateMap[String(payload.charId)] = payload.hands;
      saveLocalHands();
      if (payload.swapped) {
        showWeaponSwapAlert(payload.charName || 'Adventurer', payload.hands, !!payload.costAction);
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    });

    // เมื่อมีคนใช้ Spell Slot ใน D&D Beyond -> เล่นอนิเมชั่น 3D + เสียงตาม Spell Level บนหน้าเว็บหลัก
    socket.on('spell_cast', (ev) => {
      if (!ev || !window.Crit3D || !window.Crit3D.showSpellCast) return;
      window.Crit3D.showSpellCast({ ...ev, soundEnabled: isSoundEnabled() });
    });

    // เมื่อมีคนฟื้นฟู Spell Slot (Short/Long Rest) -> เสียงหวืดดดเติมมานาเบาๆ + การ์ดมุมขวาล่าง
    socket.on('spell_restore', (ev) => {
      if (!ev || !window.Crit3D || !window.Crit3D.showManaRestore) return;
      window.Crit3D.showManaRestore({ ...ev, soundEnabled: isSoundEnabled() });
    });

    // ============================================================
    // 🔥 Barbarian RAGE SLOTS (ซิงค์ทั้งห้อง + 3D Fury + กรอบไฟรอบจอ + Zen Calm Restore)
    // ============================================================
    let rageStateMap = {};

    function getRageStorageKey() {
      return `dm-dashboard-rage-${window.__room || 'default'}`;
    }
    function loadLocalRage() {
      try { return JSON.parse(localStorage.getItem(getRageStorageKey())) || {}; } catch (e) { return {}; }
    }
    function saveLocalRage() {
      try { localStorage.setItem(getRageStorageKey(), JSON.stringify(rageStateMap)); } catch (e) {}
    }
    function getBarbarianMaxRages(char) {
      const classes = Array.isArray(char.classes) ? char.classes : [];
      const barb = classes.find(c => /barbarian/i.test(c.name || ''));
      const lvl = barb ? barb.level : (/barbarian/i.test(char.class || '') ? (char.level || 1) : 0);
      if (lvl <= 0) return 0;
      if (lvl <= 2) return 2;
      if (lvl <= 5) return 3;
      if (lvl <= 11) return 4;
      if (lvl <= 16) return 5;
      return 6;
    }
    function getCharRage(char) {
      const id = String(char.id);
      const local = rageStateMap[id];
      if (char.ddbRage && typeof char.ddbRage.max === 'number') {
        return {
          used: char.ddbRage.used,
          max: char.ddbRage.max,
          active: !!(local && local.active),
          isLiveDdb: true
        };
      }
      const max = getBarbarianMaxRages(char) || 3;
      const cur = local || { used: 0, max, active: false };
      return { used: Math.min(max, Math.max(0, cur.used || 0)), max, active: !!cur.active, isLiveDdb: false };
    }
    function syncFireBorderFromRageMap() {
      // กรอบไฟรอบจอจะขึ้นเฉพาะช่วงเอฟเฟกต์ 3D RAGE แล้วดับเองอัตโนมัติ (ส่วนการ์ด CharV ยังโชว์สถานะ RAGING ให้ DM เห็น)
    }
    function emitRageChange(charId, charName, nextState, action) {
      rageStateMap[String(charId)] = nextState;
      saveLocalRage();
      if (window.__room) {
        socket.emit('rage_update', { charId: String(charId), charName, ...nextState, action });
      } else {
        handleRageUpdateEvent({ charId: String(charId), charName, ...nextState, remaining: Math.max(0, nextState.max - nextState.used), action });
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }
    function triggerBarbarianRage(charId, charName, max) {
      const id = String(charId);
      const cur = rageStateMap[id] || { used: 0, max, active: false };
      if (cur.used >= max) {
        alert(`${charName} ใช้ Rage Slot หมดแล้ว (${max}/${max}) ต้องคืน Slot ก่อนนะ!`);
        return;
      }
      emitRageChange(id, charName, { used: cur.used + 1, max, active: true }, 'rage');
    }
    function endBarbarianRage(charId, charName, max) {
      const id = String(charId);
      const cur = rageStateMap[id] || { used: 0, max, active: false };
      emitRageChange(id, charName, { used: cur.used, max, active: false }, 'calm');
    }
    function restoreBarbarianRageSlot(charId, charName, max) {
      const id = String(charId);
      const cur = rageStateMap[id] || { used: 0, max, active: false };
      if (cur.used <= 0) return;
      emitRageChange(id, charName, { used: Math.max(0, cur.used - 1), max, active: false }, 'restore');
    }
    function handleRageUpdateEvent(ev) {
      if (!ev || !ev.charId) return;
      rageStateMap[String(ev.charId)] = { used: ev.used, max: ev.max, active: !!ev.active };
      saveLocalRage();
      syncFireBorderFromRageMap();
      if (window.Crit3D) {
        const soundEnabled = isSoundEnabled();
        if (ev.action === 'rage') {
          window.Crit3D.showRageBurst({ charName: ev.charName, remaining: ev.remaining, max: ev.max, soundEnabled });
        } else if (ev.action === 'restore') {
          window.Crit3D.showRageCalmRestore({ charName: ev.charName, remaining: ev.remaining, max: ev.max, restored: true, soundEnabled });
        } else if (ev.action === 'calm') {
          window.Crit3D.showRageCalmRestore({ charName: ev.charName, remaining: ev.remaining, max: ev.max, restored: false, soundEnabled });
        }
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }

    socket.on('rage_init', (serverRage) => {
      if (serverRage && Object.keys(serverRage).length > 0) {
        rageStateMap = serverRage;
        saveLocalRage();
      } else {
        const local = loadLocalRage();
        if (local && Object.keys(local).length > 0) rageStateMap = local;
      }
      syncFireBorderFromRageMap();
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    });
    socket.on('rage_update', handleRageUpdateEvent);

    // เมื่อ Fighter ใช้หรือคืน Action Surge / Second Wind ใน D&D Beyond -> เล่น 3D + UI Stomp Quake / Wind FX
    socket.on('fighter_skill', (ev) => {
      if (!ev || !window.Crit3D || !window.Crit3D.showFighterSkill) return;
      window.Crit3D.showFighterSkill({ ...ev, soundEnabled: isSoundEnabled() });
    });

    // ============================================================
    // ⚔️ Xin Zhao Custom LoL Ability Bar (เฉพาะ Character ID 157476494)
    // ============================================================
    const XIN_ZHAO_CHAR_ID = '157476494';
    let xinSkillState = { dashUsed: false, ultUsed: false };

    function getXinStorageKey() {
      return `dm-dashboard-xin-skills-${window.__room || 'default'}`;
    }
    function loadLocalXinSkills() {
      try {
        const raw = JSON.parse(localStorage.getItem(getXinStorageKey()));
        if (raw && typeof raw === 'object') return { dashUsed: !!raw.dashUsed, ultUsed: !!raw.ultUsed };
      } catch (e) {}
      return null;
    }
    function saveLocalXinSkills() {
      try { localStorage.setItem(getXinStorageKey(), JSON.stringify(xinSkillState)); } catch (e) {}
    }
    function toggleXinSkill(key) {
      if (key !== 'dashUsed' && key !== 'ultUsed') return;
      xinSkillState[key] = !xinSkillState[key];
      saveLocalXinSkills();
      playWeaponSwapCue();
      if (window.__room) {
        socket.emit('xin_skills_toggle', xinSkillState);
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }
    socket.on('xin_skills_init', (st) => {
      if (st && (st.dashUsed || st.ultUsed)) {
        xinSkillState = { dashUsed: !!st.dashUsed, ultUsed: !!st.ultUsed };
        saveLocalXinSkills();
      } else {
        const local = loadLocalXinSkills();
        if (local) xinSkillState = local;
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    });
    socket.on('xin_skills_update', (st) => {
      if (!st) return;
      xinSkillState = { dashUsed: !!st.dashUsed, ultUsed: !!st.ultUsed };
      saveLocalXinSkills();
      if ((st.triggered === 'E' || st.triggered === 'R') && window.Crit3D && window.Crit3D.showXinZhaoSkill3D) {
        window.Crit3D.showXinZhaoSkill3D({ skill: st.triggered, charName: 'Xin Zhao', soundEnabled: isSoundEnabled() });
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    });

    // ไอคอน eye/eye-off ใช้ร่วมกันหลายจุด (การ์ด, HP monster, รหัสห้อง ฯลฯ) — ย้ายมาไว้บนสุดเพราะโค้ด room-code ต้องใช้ทันทีตอนโหลดหน้า
    const ICON_EYE = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
    const ICON_EYE_OFF = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-2.16 3.19"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.75 9.75 0 0 0 4.16-.91"/><line x1="2" y1="2" x2="22" y2="22"/></svg>';

    // ============================================================
    // 🚪 Room code — แยกวงทอยเต๋ากันระหว่างกลุ่มที่เปิดเว็บ deployment เดียวกัน
    // ต้อง join_room ก่อน ถึงจะได้ dice_log_init / campaign_update และทอยเต๋าได้
    // ============================================================
    const ROOM_STORAGE_KEY = 'dm-dashboard-room';
    const ROOM_HIDDEN_STORAGE_KEY = 'dm-dashboard-room-code-hidden';
    window.__room = null;
    window.__roomCodeHidden = (function loadRoomHiddenPref() {
      try { return localStorage.getItem(ROOM_HIDDEN_STORAGE_KEY) === '1'; } catch (e) { return false; }
    })();

    // แสดงรหัสห้อง หรือซ่อนเป็น ●●● ตามที่ DM เลือกไว้ (กันคนเห็นจอหลุดตอนแชร์สกรีน/ถ่ายทอดสด)
    function renderRoomCodeDisplay() {
      const displayEl = document.getElementById('room-code-display');
      if (displayEl) {
        displayEl.textContent = !window.__room ? '-' : (window.__roomCodeHidden ? '•'.repeat(Math.min(10, window.__room.length)) : window.__room);
      }
      const btn = document.getElementById('room-code-eye-btn');
      if (btn) btn.innerHTML = window.__roomCodeHidden ? ICON_EYE_OFF : ICON_EYE;
    }

    function toggleRoomCodeVisibility() {
      window.__roomCodeHidden = !window.__roomCodeHidden;
      try { localStorage.setItem(ROOM_HIDDEN_STORAGE_KEY, window.__roomCodeHidden ? '1' : '0'); } catch (e) {}
      renderRoomCodeDisplay();
    }

    function joinRoom(room) {
      window.__room = room;
      renderRoomCodeDisplay();
      try { localStorage.setItem(ROOM_STORAGE_KEY, room); } catch (e) {}
      socket.emit('join_room', { room });
      const backdrop = document.getElementById('room-modal-backdrop');
      if (backdrop) backdrop.classList.add('hidden');
      const closeBtn = document.getElementById('room-modal-close-btn');
      if (closeBtn) closeBtn.style.display = '';
    }

    function openRoomModal() {
      const input = document.getElementById('room-code-input');
      if (input) input.value = window.__room || '';
      const errEl = document.getElementById('room-modal-error');
      if (errEl) errEl.textContent = '';
      document.getElementById('room-modal-backdrop').classList.remove('hidden');
      if (input) input.focus();
    }

    function closeRoomModal() {
      // ปิดได้เฉพาะตอนที่ join ห้องอยู่แล้วเท่านั้น (ครั้งแรกที่ยังไม่มีห้องต้องบังคับใส่ก่อน)
      if (!window.__room) return;
      document.getElementById('room-modal-backdrop').classList.add('hidden');
    }

    function generateRandomRoomCode() {
      const words = ['dragon', 'goblin', 'raven', 'ember', 'shadow', 'gale', 'rune', 'thorn', 'wyvern', 'frost'];
      const w = words[Math.floor(Math.random() * words.length)];
      const num = Math.floor(1000 + Math.random() * 9000);
      const code = `${w}-${num}`;
      const input = document.getElementById('room-code-input');
      if (input) input.value = code;
    }

    function submitRoomCode() {
      const input = document.getElementById('room-code-input');
      const errEl = document.getElementById('room-modal-error');
      const raw = (input && input.value || '').trim();
      if (!raw) {
        if (errEl) errEl.textContent = 'กรุณาใส่รหัสห้อง หรือกด 🎲 สุ่มให้';
        return;
      }
      joinRoom(raw.slice(0, 40));
    }

    function copyRoomInviteLink() {
      if (!window.__room) return;
      const url = new URL(window.location.href);
      url.searchParams.set('room', window.__room);
      navigator.clipboard.writeText(url.toString())
        .then(() => alert('📋 คัดลอกลิงก์เชิญเข้าห้องแล้ว ส่งให้เพื่อนเข้าห้องนี้ได้เลย'))
        .catch(() => alert('ลิงก์ห้องนี้คือ: ' + url.toString()));
    }

    (function initRoom() {
      renderRoomCodeDisplay(); // เซ็ตไอคอนตา + placeholder ตั้งแต่แรก ก่อนรู้ว่าจะ auto-join ห้องได้ไหม
      // ลำดับความสำคัญ: ?room=... ใน URL (จากลิงก์เชิญ) > รหัสที่จำไว้ในเครื่องนี้ > ต้องใส่เอง
      let room = null;
      try {
        const urlRoom = new URLSearchParams(window.location.search).get('room');
        if (urlRoom) room = urlRoom.trim().slice(0, 40);
      } catch (e) {}
      if (!room) {
        try { room = localStorage.getItem(ROOM_STORAGE_KEY) || null; } catch (e) {}
      }
      if (room) {
        joinRoom(room);
      } else {
        openRoomModal(); // ยังไม่มีห้อง — บังคับให้ใส่ก่อนใช้งาน (ปุ่มปิดจะถูกซ่อนไว้)
      }
    })();

    // ============================================================
    // Campaign / party loading
    // ============================================================
    fetch('/api/campaign/current')
      .then(r => r.json())
      .then(data => {
        if (data.campaignId) {
          document.getElementById('camp-id').innerText = data.campaignId;
          document.getElementById('campaign-id-input').value = data.campaignId;
        }
      })
      .catch(() => {});

    const openInventories = new Set();

    // ---- Professional line-icon set for show/hide toggles (replaces 👁/🙈 emoji) ----
    const ICON_EDIT = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>';
    const ICON_INVENTORY = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.73Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>';


    // ---- Condition icon/animation/description metadata — shared between Party cards
    // and the Initiative tracker so both show conditions the exact same way ----
    const CONDITION_META = {
      'Blinded': '🙈', 'Charmed': '💞', 'Deafened': '🔇', 'Exhaustion': '🥱',
      'Frightened': '😱', 'Grappled': '🪢', 'Incapacitated': '💫', 'Invisible': '👻',
      'Paralyzed': '⚡', 'Petrified': '🗿', 'Poisoned': '☠️', 'Prone': '🛌',
      'Restrained': '⛓️', 'Stunned': '🌀', 'Unconscious': '💤'
    };
    const CONDITION_DESC = {
      'Blinded': "Can't see; auto-fails sight checks; attacks against you have advantage, your attacks have disadvantage.",
      'Charmed': "Can't attack the charmer; charmer has advantage on social checks vs you.",
      'Deafened': "Can't hear; auto-fails hearing checks.",
      'Exhaustion': "Stacking penalties to ability checks, speed, HP max, and more per level.",
      'Frightened': "Disadvantage on checks/attacks while source is in sight; can't move closer to it.",
      'Grappled': "Speed becomes 0; ends if grappler is incapacitated.",
      'Incapacitated': "Can't take actions or reactions.",
      'Invisible': "Can't be seen without special sense; attacks against you have disadvantage, yours have advantage.",
      'Paralyzed': "Incapacitated, can't move/speak; auto-fail STR/DEX saves; attacks vs you are crits within 5ft.",
      'Petrified': "Turned to stone; incapacitated, resistant to all damage, immune to poison/disease.",
      'Poisoned': "Disadvantage on attack rolls and ability checks.",
      'Prone': "Disadvantage on attacks; melee attacks vs you have advantage, ranged have disadvantage.",
      'Restrained': "Speed 0; disadvantage on attacks/DEX saves; attacks vs you have advantage.",
      'Stunned': "Incapacitated, can't move, can speak falteringly; auto-fail STR/DEX saves; attacks vs you have advantage.",
      'Unconscious': "Incapacitated, can't move/speak, unaware; drops items, falls prone; attacks vs you have advantage/auto-crit within 5ft."
    };
    function renderConditionBadges(conditions, removableForId) {
      return conditions && conditions.length > 0
        ? conditions.map(c => {
            const key = c.split(' (')[0]; // "Exhaustion (Level 1)" -> "Exhaustion"
            const icon = CONDITION_META[key] || '⚠️';
            const animClass = CONDITION_META[key] ? `cond-icon-${key.toLowerCase()}` : 'cond-icon-default';
            const desc = CONDITION_DESC[key] || '';
            const removeBtn = removableForId
              ? `<span onclick="removeMonsterCondition('${removableForId}', '${c.replace(/'/g, "\\'")}')" style="cursor:pointer; margin-left:4px; opacity:0.7;" title="เอาออก">✕</span>`
              : '';
            return `<span class="badge badge-cond" title="${desc}"><span class="cond-icon ${animClass}">${icon}</span> ${c}${removeBtn}</span>`;
          }).join('')
        : (removableForId ? '' : `<span class="badge" style="color:var(--ink-dim);">No conditions</span>`);
    }

    function formatInitBonus(bonus) {
      if (bonus === undefined || bonus === null || isNaN(bonus)) return '–';
      return bonus >= 0 ? `+${bonus}` : `${bonus}`;
    }

    async function loadCampaign() {
      const input = document.getElementById('campaign-id-input');
      const btn = document.getElementById('load-campaign-btn');
      const campaignId = input.value.trim();
      if (!campaignId) { alert('กรุณาใส่ Campaign ID ก่อน'); return; }

      btn.disabled = true;
      btn.innerText = 'กำลังโหลด...';
      try {
        const headers = { 'Content-Type': 'application/json' };
        let response = await fetch('/api/campaign/load', {
          method: 'POST',
          headers,
          body: JSON.stringify({ campaignId })
        });
        let result = await response.json();
        if (response.status === 403 && result.requiresPin) {
          const pin = prompt('🔒 กรุณาใส่ DM PIN เพื่อโหลดแคมเปญใหม่:');
          if (!pin) return;
          response = await fetch('/api/campaign/load', {
            method: 'POST',
            headers: { ...headers, 'x-dm-pin': pin },
            body: JSON.stringify({ campaignId, pin })
          });
          result = await response.json();
        }
        if (result.success) {
          localStorage.removeItem(getOrderStorageKey());
          alert(`✅ โหลดแคมเปญสำเร็จ พบตัวละคร ${result.characterIds.length} ตัว กำลังรีเฟรช...`);
          window.location.reload();
        } else {
          alert('❌ ' + result.error);
        }
      } catch (err) {
        alert('❌ ไม่สามารถเชื่อมต่อกับ Backend ได้');
      } finally {
        btn.disabled = false;
        btn.innerText = 'Load campaign';
      }
    }

    async function syncNow() {
      const btn = document.getElementById('sync-now-btn');
      btn.disabled = true;
      const originalText = btn.innerText;
      btn.innerText = 'กำลัง sync...';
      try {
        const response = await fetch('/api/campaign/sync-now', { method: 'POST' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'sync failed');
        btn.innerText = '✅ Synced!';
      } catch (err) {
        btn.innerText = '❌ Sync failed';
      } finally {
        setTimeout(() => { btn.innerText = originalText; btn.disabled = false; }, 1500);
      }
    }

    async function openApiSetup() {
      const newCookie = prompt("🔑 วางค่า DDB_COOKIE ลงที่นี่:\n\nไม่ต้องใส่ Auth token แล้ว ระบบจะขอให้อัตโนมัติ");
      if (!newCookie) return;
      try {
        const headers = { 'Content-Type': 'application/json' };
        let response = await fetch('/api/settings', {
          method: 'POST',
          headers,
          body: JSON.stringify({ cookie: newCookie })
        });
        let result = await response.json();
        if (response.status === 403 && result.requiresPin) {
          const pin = prompt('🔒 กรุณาใส่ DM PIN เพื่ออัปเดต Cookie:');
          if (!pin) return;
          response = await fetch('/api/settings', {
            method: 'POST',
            headers: { ...headers, 'x-dm-pin': pin },
            body: JSON.stringify({ cookie: newCookie, pin })
          });
          result = await response.json();
        }
        if (result.success) {
          alert("✅ อัปเดต Cookie เรียบร้อยแล้ว! กำลังเชื่อมต่อใหม่...");
          window.location.reload();
        } else {
          alert("❌ " + result.error);
        }
      } catch (err) {
        alert("❌ ไม่สามารถส่งข้อมูลไปอัปเดตที่ Backend ได้");
      }
    }

    // ---- Card order (drag & drop) ----
    function getOrderStorageKey() {
      const campId = document.getElementById('camp-id').innerText || 'default';
      return `dm-dashboard-card-order-${campId}`;
    }
    function getSavedOrder() {
      try { return JSON.parse(localStorage.getItem(getOrderStorageKey())) || []; } catch { return []; }
    }
    function saveOrder(orderArray) { localStorage.setItem(getOrderStorageKey(), JSON.stringify(orderArray)); }
    function applySavedOrder(characters) {
      const savedOrder = getSavedOrder();
      if (savedOrder.length === 0) return characters;
      const charMap = new Map(characters.map(c => [String(c.id), c]));
      const ordered = [];
      savedOrder.forEach(id => { if (charMap.has(String(id))) { ordered.push(charMap.get(String(id))); charMap.delete(String(id)); } });
      charMap.forEach(c => ordered.push(c));
      return ordered;
    }

    let draggedCardId = null;
    function handleDragStart(e, charId) { draggedCardId = String(charId); e.dataTransfer.effectAllowed = 'move'; e.currentTarget.classList.add('opacity-40'); }
    function handleDragEnd(e) { e.currentTarget.classList.remove('opacity-40'); document.querySelectorAll('.char-card').forEach(el => el.style.boxShadow = ''); }
    function handleDragOver(e) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; e.currentTarget.style.boxShadow = '0 0 0 2px var(--arcane) inset'; }
    function handleDragLeave(e) { e.currentTarget.style.boxShadow = ''; }
    function handleDrop(e, targetCharId) {
      e.preventDefault();
      e.currentTarget.style.boxShadow = '';
      const targetId = String(targetCharId);
      if (!draggedCardId || draggedCardId === targetId) return;
      const currentIds = Array.from(document.querySelectorAll('.char-card')).map(el => el.dataset.charId);
      const fromIndex = currentIds.indexOf(draggedCardId);
      const toIndex = currentIds.indexOf(targetId);
      if (fromIndex === -1 || toIndex === -1) return;
      currentIds.splice(fromIndex, 1);
      currentIds.splice(toIndex, 0, draggedCardId);
      saveOrder(currentIds);
      draggedCardId = null;
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }

    // ---- Hide/show player cards ----
    function getHiddenStorageKey() {
      const campId = document.getElementById('camp-id').innerText || 'default';
      return `dm-dashboard-hidden-cards-${campId}`;
    }
    function getHiddenSet() {
      try { return new Set(JSON.parse(localStorage.getItem(getHiddenStorageKey())) || []); } catch { return new Set(); }
    }
    function saveHiddenSet(set) { localStorage.setItem(getHiddenStorageKey(), JSON.stringify([...set])); }
    function hideCard(charId) {
      const hidden = getHiddenSet();
      hidden.add(String(charId));
      saveHiddenSet(hidden);
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }
    function unhideCard(charId) {
      const hidden = getHiddenSet();
      hidden.delete(String(charId));
      saveHiddenSet(hidden);
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }

    let lastSyncTime = null;
    function updateSyncIndicator() {
      const el = document.getElementById('sync-indicator');
      if (!lastSyncTime) { el.innerHTML = `<span class="sync-dot"></span> waiting for first sync…`; return; }
      const secs = Math.round((Date.now() - lastSyncTime) / 1000);
      const label = secs < 2 ? 'just now' : `${secs}s ago`;
      el.innerHTML = `<span class="sync-dot"></span> last synced ${label}`;
    }
    setInterval(updateSyncIndicator, 1000);

    // ============================================================
    // 🎲 Dice Log — ทอยแล้วบรอดแคสต์ให้ทุกคนที่เปิดหน้านี้อยู่เห็นพร้อมกัน
    // ============================================================
    function formatDiceEntry(entry) {
      const time = new Date(entry.time).toLocaleString('th-TH', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const labelTxt = entry.label ? ` : <em>${escHtml(entry.label)}</em>` : '';
      const sourceTag = entry.source === 'ddb'
        ? ' <span class="badge" style="font-size:9px; padding:1px 6px; background:rgba(216,193,122,0.12); color:var(--gold,#d8c17a); border-color:var(--gold,#d8c17a);" title="ทอยจริงจาก D&D Beyond">D&D Beyond</span>'
        : (entry.rngSource === 'quantum'
            ? ' <span class="badge" style="font-size:9px; padding:1px 6px; background:rgba(124,58,237,0.12); color:var(--violet); border-color:var(--violet);" title="สุ่มแท้จาก ANU Quantum RNG + Hardware CSPRNG">QUANTUM RNG</span>'
            : (entry.rngSource === 'atmospheric'
                ? ' <span class="badge" style="font-size:9px; padding:1px 6px; background:rgba(2,132,199,0.12); color:#0284c7; border-color:#0284c7;" title="สุ่มแท้จาก RANDOM.ORG Atmospheric Noise + Hardware CSPRNG">TRUE RNG</span>'
                : ''));

      const badgesHtml = entry.rolls.map(r => {
        const badgeClass = r.isCrit ? 'is-crit' : (r.isFumble ? 'is-fumble' : '');
        return `<div class="dice-entry-badge ${badgeClass}">${r.total}</div>`;
      }).join('');

      const exprHtml = entry.rolls.map(r => {
        const critTag = r.isChampionCrit ? ' ⚔️ CHAMPION CRIT 19!'
          : (r.isCrit ? ' ✨ NAT 20!'
          : (r.isFumble ? ' 💀 NAT 1'
          : (r.isMaxRoll ? ` 🔥 MAX d${r.sides || ''}!` : '')));
        const valuesDetail = r.values && r.values.length > 1 ? ` (${r.values.join(', ')})` : '';
        return `<span class="mono">${r.expr}</span>${valuesDetail}${critTag}`;
      }).join(' + ');

      return `
        <div class="dice-entry">
          <div class="flex items-center gap-1">${badgesHtml}</div>
          <div class="dice-entry-detail">
            <strong style="color:var(--ink);">${entry.roller}</strong> ทอย ${exprHtml}${labelTxt}${sourceTag}
          </div>
          <div class="dice-entry-time">${time}</div>
        </div>`;
    }

    function renderDiceLogHistory(entries) {
      const list = document.getElementById('dice-log-list');
      if (!entries || entries.length === 0) {
        list.innerHTML = '<div class="log-entry">ยังไม่มีใครทอยลูกเต๋า กดปุ่ม d20 ด้านบนเพื่อเริ่มได้เลย!</div>';
        return;
      }
      list.innerHTML = [...entries].reverse().map(formatDiceEntry).join('');
    }

    function prependDiceEntry(entry) {
      const list = document.getElementById('dice-log-list');
      const placeholder = list.querySelector('.log-entry');
      if (placeholder) placeholder.remove();
      list.insertAdjacentHTML('afterbegin', formatDiceEntry(entry));
      // จำกัดจำนวนรายการที่โชว์ในหน้าไม่ให้ยาวเกินไป
      const items = list.querySelectorAll('.dice-entry');
      if (items.length > 50) items[items.length - 1].remove();

      if (entry.isCrit) playCue('heal');
      else if (entry.isFumble) playCue('dmg');
      else playCue('turn');
    }

    socket.on('dice_log_init', (entries) => renderDiceLogHistory(entries));

    // DM กดเคลียร์หน้าประวัติทอยเต๋า — ลบเฉพาะรอยที่ทอยเองในแดชบอร์ดนี้ ("dashboard")
    // ส่วนรอยที่ sync มาจาก D&D Beyond ("ddb") จะไม่ถูกลบ (เซิร์ฟเวอร์เป็นคนกรองให้)
    function clearDiceLog() {
      if (!confirm('เคลียร์ประวัติการทอยเต๋าทั้งหมดในห้องนี้?')) return;
      socket.emit('clear_dice_log');
    }
    async function openRngAuditModal() {
      const backdrop = document.getElementById('stat-modal-backdrop');
      const titleEl = document.getElementById('stat-modal-title');
      const bodyEl = document.getElementById('stat-modal-body');
      if (!backdrop || !titleEl || !bodyEl) return;
      window.__statModalBackAction = null;
      const box = backdrop.querySelector('.modal-box');
      if (box) box.style.maxWidth = '660px';

      titleEl.innerHTML = `${dndIco('sparkle', 16)} Quantum / True-RNG Fairness Audit`;
      bodyEl.innerHTML = `<div class="p-5 text-center text-xs" style="color:var(--ink-dim);">กำลังดึงสถิติความสุ่มจากเซิร์ฟเวอร์...</div>`;
      backdrop.classList.remove('hidden');

      try {
        const res = await fetch('/api/rng-stats');
        const st = await res.json();
        const srcLabel = st.activeSource === 'quantum'
          ? 'ANU Quantum Vacuum RNG + OS Hardware CSPRNG'
          : (st.activeSource === 'atmospheric'
              ? 'RANDOM.ORG Atmospheric Noise + OS Hardware CSPRNG'
              : 'OS Hardware CSPRNG (SHA-256 + Rejection Sampling)');
        const counts = Array.isArray(st.d20Counts) ? st.d20Counts : Array(20).fill(0);
        const maxC = Math.max(1, ...counts);
        const barsHtml = counts.map((c, idx) => {
          const pct = Math.round((c / maxC) * 100);
          const col = idx === 19 ? '#d97706' : (idx === 0 ? '#dc2626' : 'var(--violet)');
          return `
            <div class="flex flex-col items-center gap-1" title="หน้า ${idx + 1}: ออก ${c} ครั้ง">
              <span class="text-[9px] mono" style="color:var(--ink-dim);">${c}</span>
              <div style="width:100%; height:76px; display:flex; align-items:flex-end; background:var(--bg-inset); border-radius:4px; overflow:hidden; border:1px solid var(--border);">
                <div style="width:100%; height:${pct}%; background:${col}; transition:height 0.3s ease;"></div>
              </div>
              <span class="text-[9.5px] font-bold mono" style="color:var(--ink);">${idx + 1}</span>
            </div>`;
        }).join('');

        bodyEl.innerHTML = `
          <div class="p-4 sm:p-5 space-y-4">
            <div class="p-3 rounded-lg space-y-1" style="background:var(--bg-inset); border:1px solid var(--border);">
              <div class="text-[10.5px] font-bold uppercase tracking-wider" style="color:var(--violet);">แหล่งสุ่มปัจจุบัน (Active Entropy Source)</div>
              <div class="text-sm font-bold" style="color:var(--ink);">${srcLabel}</div>
              <div class="text-xs" style="color:var(--ink-dim);">Entropy Pool สำรอง: <strong class="mono">${st.poolBytes} bytes</strong> · ผสม XOR + SHA-256 + Rejection Sampling (0% Modulo Bias)</div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div class="p-2.5 rounded-lg" style="background:var(--surface); border:1px solid var(--border);">
                <div class="text-[10px] uppercase" style="color:var(--ink-dim);">ทอยทั้งหมด</div>
                <div class="text-base font-bold mono" style="color:var(--ink);">${st.totalRolls}</div>
              </div>
              <div class="p-2.5 rounded-lg" style="background:var(--surface); border:1px solid var(--border);">
                <div class="text-[10px] uppercase" style="color:var(--ink-dim);">ทอย d20</div>
                <div class="text-base font-bold mono" style="color:var(--violet);">${st.d20Total}</div>
              </div>
              <div class="p-2.5 rounded-lg" style="background:var(--surface); border:1px solid var(--border);">
                <div class="text-[10px] uppercase" style="color:var(--ink-dim);">ค่าเฉลี่ย d20</div>
                <div class="text-base font-bold mono" style="color:var(--arcane);">${st.d20Mean} <span class="text-[10px] font-normal" style="color:var(--ink-dim);">/ 10.5</span></div>
              </div>
              <div class="p-2.5 rounded-lg" style="background:var(--surface); border:1px solid var(--border);">
                <div class="text-[10px] uppercase" style="color:var(--ink-dim);">Chi-Square (χ²)</div>
                <div class="text-base font-bold mono" style="color:var(--ink);">${st.d20ChiSquare}</div>
              </div>
            </div>

            <div class="p-3 rounded-lg" style="background:var(--surface); border:1px solid var(--border);">
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-xs font-bold" style="color:var(--ink);">กราฟการกระจายตัวของหน้าลูกเต๋า d20 (1–20)</span>
                <span class="text-[10.5px] font-semibold" style="color:#047857;">${st.verdict}</span>
              </div>
              <div class="grid gap-1" style="grid-template-columns: repeat(10, minmax(0, 1fr));">
                ${barsHtml}
              </div>
            </div>
          </div>`;
      } catch (e) {
        bodyEl.innerHTML = `<div class="p-5 text-center text-xs" style="color:var(--rose);">ไม่สามารถโหลดสถิติ RNG ได้</div>`;
      }
    }
    socket.on('dice_rolled', (entry) => {
      prependDiceEntry(entry);
      const pending = window.__pendingDiceRoll;
      let triggeredSpecial3D = false;

      // ป๊อป 2D Banner มุมขวาล่างบนหน้าเว็บหลักทุกครั้งที่มีคนทอย (จะได้เห็นแม้เลื่อนดู Party อยู่ด้านบน)
      // และป๊อป 3D Alert กลางจอเมื่อได้ Nat 20, Champion 19 (Attack), Nat 1, หรือแต้มสูงสุดของเต๋าใดๆ
      if (window.Crit3D) {
        window.Crit3D.show2DToast(entry);
        triggeredSpecial3D = window.Crit3D.triggerFromEntry(entry, { soundEnabled: isSoundEnabled() });
      }

      if (pending && entry.clientRollId && entry.clientRollId === pending.id) {
        window.__pendingDiceRoll = null;
        if (triggeredSpecial3D) {
          // ถ้าติด 3D Critical / Max Alert แล้ว ปิดหน้าต่างเต๋าปกติเพื่อไม่ให้ซ้อนกัน
          closeDice3DOverlay();
          return;
        }
        const r = (entry.rolls && entry.rolls[0]) || null;
        const label = r ? String(r.total) : '?';
        let faceValues = null;
        if (r && r.values && r.values.length) {
          faceValues = pending.sides === 100
            ? splitD100Faces(r.values[0])
            : [dieValueToFaceLabel(pending.sides, r.values[0])];
        }
        settleDiceSpin(label, entry.isCrit, entry.isFumble, faceValues);
      }
    });

    window.__lastRollerName = localStorage.getItem('dm-dashboard-roller-name') || '';
    (function restoreRollerName() {
      const nameInput = document.getElementById('dice-roller-name');
      if (nameInput && window.__lastRollerName) nameInput.value = window.__lastRollerName;
    })();

    function rollDice(sides, evt) {
      if (!window.__room) { openRoomModal(); return; } // กันเผื่อ: ต้อง join ห้องก่อนถึงจะทอยได้

      const nameInput = document.getElementById('dice-roller-name');
      const labelInput = document.getElementById('dice-roll-label');
      const countInput = document.getElementById('dice-count');
      const modifierInput = document.getElementById('dice-modifier');

      const roller = (nameInput.value || '').trim() || 'Anonymous';
      localStorage.setItem('dm-dashboard-roller-name', roller);

      const count = Math.min(Math.max(parseInt(countInput.value, 10) || 1, 1), 20);
      const modifier = parseInt(modifierInput.value, 10) || 0;
      const label = (labelInput.value || '').trim();

      // เอฟเฟกต์เขย่าปุ่มที่กด
      evt?.target?.classList?.add('is-rolling');
      setTimeout(() => evt?.target?.classList?.remove('is-rolling'), 500);

      // เปิดโมเดลลูกเต๋า 3 มิติแล้วเริ่มหมุน รอผลจริงจาก server มาสรุปผล
      const clientRollId = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      window.__pendingDiceRoll = null;
      socket.emit('roll_dice', { roller, sides, count, modifier, label, clientRollId });
    }

    // ============================================================
    // 🎲 3D Dice model — เต๋าหมุนจริงตอนทอย (Three.js)
    // ============================================================
    let __dice3d = null; // { renderer, scene, camera, mesh, container }
    let __diceSpinRAF = null;

    function ensureDice3DScene() {
      if (__dice3d || typeof THREE === 'undefined') return __dice3d;
      const container = document.getElementById('dice-3d-canvas-wrap');
      if (!container) return null;
      const w = container.clientWidth || 220, h = container.clientHeight || 220;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
      camera.position.set(0, 1.4, 5.2);
      camera.lookAt(0, 0, 0);

      scene.add(new THREE.AmbientLight(0x6b6078, 1.05));
      const key = new THREE.DirectionalLight(0xfff4dd, 1.45);
      key.position.set(3.5, 5.5, 4.5);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xff9b42, 0.95);
      rim.position.set(-4.5, -2.5, -2.5);
      scene.add(rim);
      const fill = new THREE.PointLight(0x7cc8ff, 0.75, 18);
      fill.position.set(-2.5, 2.8, 4.0);
      scene.add(fill);

      __dice3d = { renderer, scene, camera, mesh: null, container };
      return __dice3d;
    }

    // รูปทรงลูกเต๋า D&D แท้ทั้ง 6 แบบ (รวม d10 ทรง Pentagonal Trapezohedron 10 หน้าว่าวจริง ไม่ใช่ทรงกรวย)
    function createTrueD10Geometry() {
      const H = 1.45;
      const R = 1.24;
      const yBelt = 0.16;
      const top = [0, H, 0];
      const bot = [0, -H, 0];
      const upper = [];
      const lower = [];
      for (let k = 0; k < 5; k++) {
        const aU = (k * 2 * Math.PI) / 5;
        const aL = aU + Math.PI / 5;
        upper.push([R * Math.cos(aU), yBelt, R * Math.sin(aU)]);
        lower.push([R * Math.cos(aL), -yBelt, R * Math.sin(aL)]);
      }
      const positions = [];
      const uvs = [];
      const pushTriOutward = (a, b, c) => {
        const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
        const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
        const nx = aby * acz - abz * acy;
        const ny = abz * acx - abx * acz;
        const nz = abx * acy - aby * acx;
        const cx = (a[0] + b[0] + c[0]) / 3;
        const cy = (a[1] + b[1] + c[1]) / 3;
        const cz = (a[2] + b[2] + c[2]) / 3;
        if (nx * cx + ny * cy + nz * cz < 0) {
          positions.push(...a, ...c, ...b);
        } else {
          positions.push(...a, ...b, ...c);
        }
        uvs.push(0.5, 1, 0, 0.35, 1, 0.35);
      };
      for (let k = 0; k < 5; k++) {
        const kn = (k + 1) % 5;
        // Upper kite: (top, upper[k], lower[k], upper[kn])
        pushTriOutward(top, upper[k], lower[k]);
        pushTriOutward(top, lower[k], upper[kn]);
        // Lower kite: (bot, lower[k], upper[kn], lower[kn])
        pushTriOutward(bot, lower[k], upper[kn]);
        pushTriOutward(bot, upper[kn], lower[kn]);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return geo;
    }

    const DICE_GEOMETRY = {
      4:   () => new THREE.TetrahedronGeometry(1.52),
      6:   () => new THREE.BoxGeometry(1.68, 1.68, 1.68),
      8:   () => new THREE.OctahedronGeometry(1.48),
      10:  () => createTrueD10Geometry(),
      12:  () => new THREE.DodecahedronGeometry(1.34),
      20:  () => new THREE.IcosahedronGeometry(1.42),
    };

    // สร้างลายผิวลูกเต๋าแฟนตาซี (Procedural Canvas Texture) แคชตามชื่อสกิน
    const __diceSkinTexCache = {};
    function getDiceSkinTexture(skinKey, skin) {
      if (__diceSkinTexCache[skinKey]) return __diceSkinTexCache[skinKey];
      const size = 256;
      const c = document.createElement('canvas');
      c.width = size; c.height = size;
      const g = c.getContext('2d');

      // พื้นฐาน Gradient ไล่เฉด
      const grad = g.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, skin.texA || '#2a1610');
      grad.addColorStop(0.5, skin.texB || '#5c1810');
      grad.addColorStop(1, skin.texC || '#1c0b08');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);

      if (skinKey === 'dragonfire') {
        // ลายเกล็ดมังกร + เส้นลาวาทอง
        g.strokeStyle = 'rgba(255, 165, 45, 0.35)';
        g.lineWidth = 2;
        for (let y = 0; y <= size + 32; y += 26) {
          for (let x = -24; x <= size + 24; x += 32) {
            const ox = (Math.floor(y / 26) % 2) * 16;
            g.beginPath(); g.arc(x + ox, y, 16, 0, Math.PI); g.stroke();
          }
        }
      } else if (skinKey === 'tiamat') {
        // ประกาย 5 สีมังกรห้าเศียร (แดง-น้ำเงิน-เขียว-ดำ-ขาว)
        const cols = ['rgba(239,68,68,0.42)', 'rgba(59,130,246,0.42)', 'rgba(34,197,94,0.38)', 'rgba(255,255,255,0.28)'];
        cols.forEach((col, i) => {
          const rg = g.createRadialGradient((i * 75 + 35) % size, (i * 95 + 50) % size, 10, (i * 75 + 35) % size, (i * 95 + 50) % size, 110);
          rg.addColorStop(0, col); rg.addColorStop(1, 'transparent');
          g.fillStyle = rg; g.fillRect(0, 0, size, size);
        });
      } else if (skinKey === 'arcane') {
        // ละอองดาวดาราจักรเวทมนตร์
        for (let i = 0; i < 95; i++) {
          const x = (i * 73) % size, y = (i * 137) % size;
          const r = (i % 3) + 0.7;
          g.fillStyle = i % 4 === 0 ? 'rgba(103,232,249,0.85)' : 'rgba(233,213,255,0.6)';
          g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        }
      } else if (skinKey === 'obsidian') {
        // รอยร้าวทอง Kintsugi บนหินออบซิเดียนดำ
        g.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        g.lineWidth = 2.5;
        [[0,40,90,110,180,80,256,150],[30,256,115,170,195,210,256,90],[120,0,145,85,80,165,160,256]].forEach(pts => {
          g.beginPath(); g.moveTo(pts[0], pts[1]);
          for (let j = 2; j < pts.length; j += 2) g.lineTo(pts[j], pts[j+1]);
          g.stroke();
        });
      } else if (skinKey === 'emerald' || skinKey === 'bloodruby') {
        // ลายหินอ่อนอัญมณีโปร่งแสง
        g.strokeStyle = skinKey === 'emerald' ? 'rgba(167,243,208,0.28)' : 'rgba(254,202,202,0.28)';
        g.lineWidth = 4;
        for (let i = 0; i < 9; i++) {
          g.beginPath(); g.moveTo(0, i * 32);
          g.bezierCurveTo(80, i * 32 + 24, 170, i * 32 - 22, size, i * 32 + 10);
          g.stroke();
        }
      } else if (skinKey === 'ivory') {
        // ลายหินอ่อนงาช้างโบราณ
        g.strokeStyle = 'rgba(120, 82, 48, 0.16)';
        g.lineWidth = 2;
        for (let i = 0; i < 14; i++) {
          g.beginPath(); g.moveTo((i * 23) % size, 0); g.lineTo((i * 41 + 60) % size, size); g.stroke();
        }
      } else {
        // Mithril brushed steel lines
        g.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        g.lineWidth = 1;
        for (let y = 0; y < size; y += 3) {
          g.beginPath(); g.moveTo(0, y); g.lineTo(size, y); g.stroke();
        }
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.needsUpdate = true;
      __diceSkinTexCache[skinKey] = tex;
      return tex;
    }

    // สกินลูกเต๋าแฟนตาซีระดับพรีเมียม (8 ธีม D&D)
    const DICE_SKINS = {
      dragonfire: {
        label: 'เกล็ดมังกรไฟ (Dragonfire)',
        texA: '#7f1d1d', texB: '#3b0a0a', texC: '#1a0505',
        colors: { 4: 0xc22b2b, 6: 0xb82424, 8: 0xd13824, 10: 0xa81c1c, 12: 0xc93b1e, 20: 0xb91c1c, 100: 0x991b1b },
        emissive: 0x3b0b04, metalness: 0.45, roughness: 0.28, flatShading: true, transparent: false, opacity: 1,
        edgeColor: 0xfbbf24, edgeOpacity: 0.85,
        glow: 'rgba(255, 170, 40, 0.95)', ink: '#fef08a', inkCore: '#fffbeb'
      },
      tiamat: {
        label: 'มังกรห้าเศียร (Tiamat)',
        texA: '#1e1b4b', texB: '#4c0519', texC: '#064e3b',
        colors: { 4: 0x9333ea, 6: 0x2563eb, 8: 0xdc2626, 10: 0x16a34a, 12: 0xd97706, 20: 0xb91c1c, 100: 0x7c3aed },
        emissive: 0x1f0a2e, metalness: 0.58, roughness: 0.22, flatShading: true, transparent: false, opacity: 1,
        edgeColor: 0xfde047, edgeOpacity: 0.9,
        glow: 'rgba(250, 204, 21, 0.95)', ink: '#fef9c3', inkCore: '#ffffff'
      },
      arcane: {
        label: 'ดาราจักรเวท (Astral)',
        texA: '#1e1b4b', texB: '#312e81', texC: '#0f172a',
        colors: { 4: 0x4f46e5, 6: 0x3b82f6, 8: 0x6366f1, 10: 0x4338ca, 12: 0x7c3aed, 20: 0x3730a3, 100: 0x5b21b6 },
        emissive: 0x171447, metalness: 0.35, roughness: 0.18, flatShading: true, transparent: true, opacity: 0.92,
        edgeColor: 0x67e8f9, edgeOpacity: 0.88,
        glow: 'rgba(56, 189, 248, 0.95)', ink: '#cffafe', inkCore: '#ffffff'
      },
      obsidian: {
        label: 'ออบซิเดียนทอง (Obsidian)',
        texA: '#1c1917', texB: '#0c0a09', texC: '#292524',
        colors: { 4: 0x292524, 6: 0x1c1917, 8: 0x262626, 10: 0x1c1917, 12: 0x292524, 20: 0x18181b, 100: 0x1c1917 },
        emissive: 0x1c1304, metalness: 0.72, roughness: 0.16, flatShading: true, transparent: false, opacity: 1,
        edgeColor: 0xfacc15, edgeOpacity: 0.92,
        glow: 'rgba(250, 204, 21, 0.95)', ink: '#fde047', inkCore: '#fef9c3'
      },
      emerald: {
        label: 'หยกเอลฟ์ (Elven Jade)',
        texA: '#065f46', texB: '#047857', texC: '#022c22',
        colors: { 4: 0x10b981, 6: 0x059669, 8: 0x10b981, 10: 0x047857, 12: 0x14b8a6, 20: 0x059669, 100: 0x047857 },
        emissive: 0x052e1e, metalness: 0.25, roughness: 0.14, flatShading: true, transparent: true, opacity: 0.86,
        edgeColor: 0xfde68a, edgeOpacity: 0.85,
        glow: 'rgba(110, 231, 183, 0.92)', ink: '#fef3c7', inkCore: '#ffffff'
      },
      bloodruby: {
        label: 'ทับทิมโลหิต (Blood Ruby)',
        texA: '#9f1239', texB: '#4c0519', texC: '#881337',
        colors: { 4: 0xe11d48, 6: 0xbe123c, 8: 0xe11d48, 10: 0x9f1239, 12: 0xbe123c, 20: 0xbe123c, 100: 0x9f1239 },
        emissive: 0x3b0412, metalness: 0.22, roughness: 0.1, flatShading: true, transparent: true, opacity: 0.82,
        edgeColor: 0xfecdd3, edgeOpacity: 0.9,
        glow: 'rgba(251, 113, 133, 0.95)', ink: '#ffe4e6', inkCore: '#ffffff'
      },
      ivory: {
        label: 'งาช้างโบราณ (Ancient Bone)',
        texA: '#f5ebd6', texB: '#e3d0ab', texC: '#d4bc8e',
        colors: { 4: 0xf2e4c9, 6: 0xede0c4, 8: 0xf2e4c9, 10: 0xe8d7b5, 12: 0xf2e4c9, 20: 0xefe1c4, 100: 0xe8d7b5 },
        emissive: 0x1a1208, metalness: 0.08, roughness: 0.45, flatShading: true, transparent: false, opacity: 1,
        edgeColor: 0x7c2d12, edgeOpacity: 0.72,
        glow: 'rgba(153, 27, 27, 0.65)', ink: '#7f1d1d', inkCore: '#450a0a'
      },
      mithril: {
        label: 'เหล็กมิธริล (Mithril)',
        texA: '#cbd5e1', texB: '#64748b', texC: '#94a3b8',
        colors: { 4: 0x94a3b8, 6: 0xcbd5e1, 8: 0x94a3b8, 10: 0x94a3b8, 12: 0xcbd5e1, 20: 0xb0bec5, 100: 0x94a3b8 },
        emissive: 0x0c243b, metalness: 0.92, roughness: 0.18, flatShading: true, transparent: false, opacity: 1,
        edgeColor: 0x7dd3fc, edgeOpacity: 0.85,
        glow: 'rgba(56, 189, 248, 0.95)', ink: '#e0f2fe', inkCore: '#ffffff'
      }
    };
    const DICE_SKIN_DEFAULT = 'dragonfire';
    function getDiceSkin() {
      return DICE_SKINS[window.__diceSkin] || DICE_SKINS[DICE_SKIN_DEFAULT];
    }
    // จำสกินที่ DM เลือกไว้ต่อเครื่อง (localStorage) เหมือนชื่อผู้ทอย
    window.__diceSkin = (function loadSavedDiceSkin() {
      let saved = null;
      try { saved = localStorage.getItem('dm-dashboard-dice-skin'); } catch (e) {}
      return (saved && DICE_SKINS[saved]) ? saved : DICE_SKIN_DEFAULT;
    })();
    function onDiceSkinChange(select) {
      const key = (select && select.value) || DICE_SKIN_DEFAULT;
      window.__diceSkin = DICE_SKINS[key] ? key : DICE_SKIN_DEFAULT;
      try { localStorage.setItem('dm-dashboard-dice-skin', window.__diceSkin); } catch (e) {}
    }
    (function restoreDiceSkinSelect() {
      const sel = document.getElementById('dice-skin-select');
      if (sel) sel.value = window.__diceSkin;
    })();
    // ตัวเลขบนแต่ละหน้า ต่อชนิดลูกเต๋า (d10 นับ 0-9 ตามธรรมเนียมลูกเต๋าจริง, 0 แทน 10)
    const DICE_FACE_LABELS = {
      4:  ['1','2','3','4'],
      6:  ['1','2','3','4','5','6'],
      8:  ['1','2','3','4','5','6','7','8'],
      10: ['0','1','2','3','4','5','6','7','8','9'],
      12: ['1','2','3','4','5','6','7','8','9','10','11','12'],
      20: Array.from({ length: 20 }, (_, i) => String(i + 1)),
    };
    // d100 = ทอย d10 สองลูกพร้อมกัน: ลูกหนึ่งเป็นหลักสิบ (00,10,20...90) อีกลูกเป็นหลักหน่วย (0-9)
    const DICE_FACE_LABELS_TENS = ['00','10','20','30','40','50','60','70','80','90'];

    // สร้าง texture ตัวเลขจาก canvas ไว้แปะเป็น sprite บนกึ่งกลางแต่ละหน้าของลูกเต๋า
    // ขนาดหน้าโดยประมาณของลูกเต๋าแต่ละแบบ ใช้กำหนดขนาดป้ายเลขให้พอดีกับหน้าจริง
    const DICE_FACE_PLANE_SIZE = { 4: 1.5, 6: 1.1, 8: 0.95, 10: 0.68, 12: 0.68, 20: 0.68 };

    // สร้าง "ป้ายตัวเลข" เป็น mesh ระนาบ (ไม่ใช่ sprite) ติดเข้ากับผิวลูกเต๋าโดยตรง
    // ข้อดีเทียบกับ sprite เดิม: จะหมุนไปพร้อมกับตัวลูกเต๋าเสมอ (sprite หันเข้ากล้องตลอดเวลา
    // ทำให้เลขหลุดลอยไม่ติดผิว เห็นเลขทุกหน้าพร้อมกันแม้หน้านั้นจะหันหนีกล้องไปแล้ว) และไม่มี
    // แผ่นวงกลมพื้นหลังลอยอยู่หน้าลูกเต๋าอีกต่อไป — ตัวเลขจะดูเหมือนสลัก/พิมพ์ติดผิวจริง
    function makeNumberPlane(text, faceSize, skin) {
      const res = 256;
      const canvas = document.createElement('canvas');
      canvas.width = res; canvas.height = res;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, res, res);
      const fontSize = text.length > 2 ? 96 : (text.length === 2 ? 124 : 142);
      ctx.font = `800 ${fontSize}px Cinzel, Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = skin.glow;
      ctx.shadowBlur = 22;
      ctx.fillStyle = skin.ink;
      ctx.fillText(text, res / 2, res / 2 + 4);
      ctx.shadowBlur = 0;
      ctx.fillStyle = skin.inkCore || '#ffffff';
      ctx.fillText(text, res / 2, res / 2 + 4);
      // ขีดเส้นใต้เลข 6 และ 9 ตามมาตรฐานลูกเต๋า D&D จริง
      if (text === '6' || text === '9') {
        ctx.fillStyle = skin.inkCore || '#ffffff';
        ctx.fillRect(res / 2 - 34, res / 2 + 62, 68, 8);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.needsUpdate = true;
      const mat = new THREE.MeshBasicMaterial({
        map: tex, transparent: true, depthWrite: false, side: THREE.FrontSide,
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(faceSize, faceSize), mat);
      plane.renderOrder = 2;
      return plane;
    }

    // หากลุ่มสามเหลี่ยมที่ normal ทิศทางเดียวกัน (คลี่ mesh หลายเหลี่ยมออกเป็น "หน้า" จริง)
    // แล้วปักตัวเลขไว้กึ่งกลางแต่ละหน้า โดยหันป้ายให้ขนานไปกับผิวหน้านั้นพอดี (ไม่ใช่หันเข้ากล้องตลอด)
    // — ใช้ได้กับทุกทรงที่ DICE_GEOMETRY สร้าง
    function attachFaceNumbers(mesh, geo, labels, skipNearAxisNormal, faceSize, skin) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      g.computeVertexNormals();
      const pos = g.attributes.position;
      const norm = g.attributes.normal;
      const triCount = pos.count / 3;
      const groups = []; // { normal: Vector3, center: Vector3, count }

      for (let i = 0; i < triCount; i++) {
        const a = i * 3, b = a + 1, c = a + 2;
        const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3;
        const cy = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
        const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
        const nx = (norm.getX(a) + norm.getX(b) + norm.getX(c)) / 3;
        const ny = (norm.getY(a) + norm.getY(b) + norm.getY(c)) / 3;
        const nz = (norm.getZ(a) + norm.getZ(b) + norm.getZ(c)) / 3;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        const n = { x: nx / nLen, y: ny / nLen, z: nz / nLen };

        // ข้ามฝาบน/ล่างของทรงกระบอก (d10) ที่ไม่ใช่หน้าตัวเลขจริง
        if (skipNearAxisNormal && Math.abs(n.y) > 0.9) continue;

        let match = null;
        for (const grp of groups) {
          const dot = grp.normal.x * n.x + grp.normal.y * n.y + grp.normal.z * n.z;
          if (dot > 0.985) { match = grp; break; }
        }
        if (match) {
          match.center.x += cx; match.center.y += cy; match.center.z += cz;
          match.count += 1;
        } else {
          groups.push({ normal: { x: n.x, y: n.y, z: n.z }, center: { x: cx, y: cy, z: cz }, count: 1 });
        }
      }

      // เรียงกลุ่มตามมุมรอบแกน Y ให้เลขเรียงสม่ำเสมอรอบลูกเต๋า
      groups.forEach(grp => {
        grp.center.x /= grp.count; grp.center.y /= grp.count; grp.center.z /= grp.count;
        grp.angle = Math.atan2(grp.normal.z, grp.normal.x);
      });
      groups.sort((p, q) => p.angle - q.angle);

      const planeNormal = new THREE.Vector3(0, 0, 1);
      groups.forEach((grp, idx) => {
        const label = labels[idx % labels.length];
        const plane = makeNumberPlane(label, faceSize, skin);
        const n = new THREE.Vector3(grp.normal.x, grp.normal.y, grp.normal.z).normalize();
        // ยกป้ายออกจากผิวแค่นิดเดียว (กัน z-fighting) แล้วหันป้ายให้ขนานกับผิวหน้านั้น
        plane.position.set(
          grp.center.x + n.x * 0.03,
          grp.center.y + n.y * 0.03,
          grp.center.z + n.z * 0.03
        );
        plane.quaternion.setFromUnitVectors(planeNormal, n);
        mesh.add(plane);

        // จำทิศทาง normal ของแต่ละหน้า (ในระบบพิกัดท้องถิ่นของลูกเต๋า) ไว้คู่กับเลขหน้านั้น
        // เพื่อใช้คำนวณมุมหมุนตอน "หยุด" ให้หน้าที่ทอยได้หันเข้ากล้องพอดี
        mesh.userData.faceNormals = mesh.userData.faceNormals || {};
        mesh.userData.faceNormals[label] = { x: grp.normal.x, y: grp.normal.y, z: grp.normal.z };
      });
    }

    function buildDieMesh(sides, labels, skipCaps, colorOverride) {
      const skinKey = DICE_SKINS[window.__diceSkin] ? window.__diceSkin : DICE_SKIN_DEFAULT;
      const skin = getDiceSkin();
      const geoFn = DICE_GEOMETRY[sides] || DICE_GEOMETRY[20];
      const geo = geoFn();
      const skinTex = getDiceSkinTexture(skinKey, skin);
      const mat = new THREE.MeshStandardMaterial({
        color: colorOverride != null ? colorOverride : (skin.colors[sides] || skin.colors[20]),
        map: skinTex,
        emissive: skin.emissive || 0x000000,
        emissiveIntensity: 0.42,
        metalness: skin.metalness,
        roughness: skin.roughness,
        flatShading: skin.flatShading,
        transparent: !!skin.transparent,
        opacity: skin.opacity != null ? skin.opacity : 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: skin.edgeColor, transparent: true, opacity: skin.edgeOpacity })
      );
      mesh.add(wire);
      const faceSize = DICE_FACE_PLANE_SIZE[sides] || 0.68;
      attachFaceNumbers(mesh, geo, labels, false, faceSize, skin);
      return mesh;
    }


    function spawnDiceMesh(sides) {
      const d = ensureDice3DScene();
      if (!d) return null;
      (d.meshes || []).forEach(m => {
        d.scene.remove(m);
        m.geometry.dispose();
        m.material.dispose();
      });
      d.meshes = [];

      if (sides === 100) {
        // d100 = ลูกหลักสิบ + ลูกหลักหน่วย วางเคียงกัน หมุนอิสระต่อกัน เหมือนทอย d10 สองลูกจริง
        const skin = getDiceSkin();
        const tensMesh = buildDieMesh(10, DICE_FACE_LABELS_TENS, true, skin.colors[100]);
        tensMesh.position.set(-1.05, 0, 0);
        tensMesh.scale.setScalar(0.72);
        const unitsMesh = buildDieMesh(10, DICE_FACE_LABELS[10], true, skin.colors[100]);
        unitsMesh.position.set(1.05, 0, 0);
        unitsMesh.scale.setScalar(0.72);
        d.scene.add(tensMesh);
        d.scene.add(unitsMesh);
        d.meshes = [tensMesh, unitsMesh];
      } else {
        const labels = DICE_FACE_LABELS[sides] || DICE_FACE_LABELS[20];
        const mesh = buildDieMesh(sides, labels, sides === 10);
        d.scene.add(mesh);
        d.meshes = [mesh];
      }
      d.mesh = d.meshes[0];
      return d.meshes;
    }

    // สุ่มความเร็ว/ทิศทางการหมุนต่อแกน (x/y/z) ในช่วงที่ดูเป็นธรรมชาติ — เรียกใหม่ทุกครั้งที่เริ่มทอย
    // ไม่ใช้ค่าคงที่ตายตัวอีกต่อไป เพื่อให้แต่ละรอบทอย "สปิน" ไม่เหมือนกันเป๊ะๆ
    function randomSpinVelocity() {
      const sign = () => (Math.random() < 0.5 ? -1 : 1);
      const spread = (min, max) => min + Math.random() * (max - min);
      return {
        x: spread(3.6, 7.6) * sign(),
        y: spread(2.8, 6.2) * sign(),
        z: spread(2.2, 5.4) * sign()
      };
    }

    function startDiceSpin(sides) {
      const d = ensureDice3DScene();
      if (!d) return;
      const meshes = spawnDiceMesh(sides);
      if (!meshes || !meshes.length) return;
      if (__diceSpinRAF) cancelAnimationFrame(__diceSpinRAF);
      // สุ่ม velocity ต่อแกนให้ลูกเต๋าแต่ละลูกอิสระต่อกัน (คงที่ตลอดรอบหมุนนี้ ไม่สุ่มซ้ำทุกเฟรมเพื่อไม่ให้ดูสั่นกระตุก)
      const velocities = meshes.map(() => randomSpinVelocity());
      let last = performance.now();
      function tick(now) {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        meshes.forEach((mesh, i) => {
          const v = velocities[i];
          mesh.rotation.x += dt * v.x;
          mesh.rotation.y += dt * v.y;
          mesh.rotation.z += dt * v.z;
        });
        d.renderer.render(d.scene, d.camera);
        __diceSpinRAF = requestAnimationFrame(tick);
      }
      __diceSpinRAF = requestAnimationFrame(tick);
    }

    // แปลงค่าที่ทอยได้ (1..sides) ให้เป็น "เลขบนหน้า" ตามธรรมเนียมลูกเต๋าจริง
    // (d10 หน้าเลข 0 หมายถึง 10 — ไม่มีหน้าเลข 10 บนลูกเต๋าจริง)
    function dieValueToFaceLabel(sides, value) {
      if (sides === 10 && value === 10) return '0';
      return String(value);
    }

    // แตกผลทอย d100 (1-100) ออกเป็นหน้าลูกหลักสิบ + หลักหน่วย ตามธรรมเนียมลูกเต๋าเปอร์เซ็นต์จริง
    // (00 + 0 = 100 เป็นกรณีพิเศษที่ใช้กันทั่วไป)
    function splitD100Faces(value) {
      const unitsDigit = value % 10;
      let tensDigit = value - unitsDigit;
      if (tensDigit === 100) tensDigit = 0;
      const tensLabel = tensDigit === 0 ? '00' : String(tensDigit);
      return [tensLabel, String(unitsDigit)];
    }

    // คำนวณ quaternion ที่จะหมุนลูกเต๋าให้ "หน้า" ที่ตรงกับผลทอยหันเข้าหากล้องพอดี
    // (บวกหมุนรอบแกนเดียวกันแบบสุ่มเพิ่ม เพื่อความเป็นธรรมชาติ โดยไม่กระทบว่าหน้าไหนหันเข้ากล้อง)
    function computeSettleQuaternion(mesh, targetLabel, camera) {
      const normals = mesh.userData && mesh.userData.faceNormals;
      const n = normals && normals[targetLabel];
      if (!n) return null;
      const localNormal = new THREE.Vector3(n.x, n.y, n.z).normalize();
      const camDir = camera.position.clone().normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(localNormal, camDir);
      const spin = new THREE.Quaternion().setFromAxisAngle(camDir, Math.random() * Math.PI * 2);
      return spin.multiply(q);
    }

    // แปลง (finalLabel/isCrit/isFumble) ให้เป็นการโชว์ผลสรุป + เสียง + ปิดโมเดลอัตโนมัติ (ใช้ท้ายสุดของ sequence)
    function finishDiceSettle(finalLabel, isCrit, isFumble) {
      const resultEl = document.getElementById('dice-3d-result');
      if (resultEl) {
        resultEl.textContent = finalLabel;
        resultEl.className = 'dice-3d-result show' + (isCrit ? ' is-crit' : '') + (isFumble ? ' is-fumble' : '');
      }
      playCue(isCrit ? 'heal' : (isFumble ? 'dmg' : 'turn'));
      // ปิดโมเดลให้อัตโนมัติหลังโชว์ผลสักพัก
      clearTimeout(window.__dice3dAutoCloseTimer);
      window.__dice3dAutoCloseTimer = setTimeout(closeDice3DOverlay, 2600);
    }

    // ชุด easing curve ให้เลือกสุ่ม — แต่ละรอบทอยจะ "รู้สึก" ไม่เหมือนกัน ไม่ใช่ ease-out cubic ตายตัวทุกครั้ง
    const DICE_EASES = {
      cubic: (t) => 1 - Math.pow(1 - t, 3),
      quart: (t) => 1 - Math.pow(1 - t, 4),
      quint: (t) => 1 - Math.pow(1 - t, 5),
      expo: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
      sine: (t) => Math.sin((t * Math.PI) / 2),
      quad: (t) => 1 - (1 - t) * (1 - t)
    };
    function pickDiceEase(keys) {
      const pool = keys || Object.keys(DICE_EASES);
      return DICE_EASES[pool[Math.floor(Math.random() * pool.length)]];
    }

    // "ยกกำลัง" quaternion จาก qFrom ไปทาง qTo ด้วยพารามิเตอร์ t — รองรับ t นอกช่วง [0,1] ด้วย
    // (t=0 คือ qFrom, t=1 คือ qTo, t>1 คือหมุนเลยจุดหมายไปตามทิศเดิม = overshoot, t<0 คือถอยหลัง)
    // ใช้แทน THREE.Quaternion.slerp ตรงๆ เพราะ slerp ปกติรองรับแค่ t ใน [0,1]
    function quatPow(qFrom, qTo, t) {
      const conjFrom = new THREE.Quaternion(-qFrom.x, -qFrom.y, -qFrom.z, qFrom.w);
      const diff = conjFrom.multiply(qTo); // qFrom^-1 * qTo
      let dx = diff.x, dy = diff.y, dz = diff.z, dw = diff.w;
      if (dw < 0) { dx = -dx; dy = -dy; dz = -dz; dw = -dw; } // เอาเส้นทางสั้นสุดเสมอ
      const wClamped = Math.min(1, Math.max(-1, dw));
      const halfAngle = Math.acos(wClamped);
      const sinHalf = Math.sqrt(Math.max(0, 1 - wClamped * wClamped));
      let ax = 1, ay = 0, az = 0;
      if (sinHalf > 1e-6) { ax = dx / sinHalf; ay = dy / sinHalf; az = dz / sinHalf; }
      const scaledHalf = halfAngle * t;
      const scaledQuat = new THREE.Quaternion(
        ax * Math.sin(scaledHalf),
        ay * Math.sin(scaledHalf),
        az * Math.sin(scaledHalf),
        Math.cos(scaledHalf)
      );
      return qFrom.clone().multiply(scaledQuat);
    }

    // เล่นแอนิเมชันหมุนแบบ dt-based (สะสมความเร็วเชิงมุมต่อเฟรม) เป็นเวลา durationMs แล้ว resolve
    function runChaosBurst(meshes, durationMs) {
      const d = __dice3d;
      return new Promise((resolve) => {
        const vel = meshes.map(() => randomSpinVelocity());
        const t0 = performance.now();
        let last = t0;
        function tick(now) {
          const dt = Math.min((now - last) / 1000, 0.05);
          last = now;
          const elapsed = now - t0;
          const decay = 1 - 0.35 * Math.min(1, elapsed / durationMs); // ผ่อนท้าย burst กันกระตุกตอนต่อ phase ถัดไป
          meshes.forEach((mesh, i) => {
            const v = vel[i];
            mesh.rotation.x += dt * v.x * decay;
            mesh.rotation.y += dt * v.y * decay;
            mesh.rotation.z += dt * v.z * decay;
          });
          d.renderer.render(d.scene, d.camera);
          if (elapsed < durationMs) {
            __diceSpinRAF = requestAnimationFrame(tick);
          } else {
            resolve();
          }
        }
        __diceSpinRAF = requestAnimationFrame(tick);
      });
    }

    // เล่นแอนิเมชันแบบ t-based (interpolate ด้วย quatPow ระหว่าง qFrom/qTo ในช่วงพารามิเตอร์ [tStart, tEnd])
    // ใช้ได้ทั้งช่วง converge ปกติ (0→1) และช่วง bounce/overshoot (เช่น 1→1.07→0.97→1)
    function runQuatTween(meshes, qFromArr, qToArr, durationMs, easeFn, tStart, tEnd) {
      const d = __dice3d;
      return new Promise((resolve) => {
        const t0 = performance.now();
        function tick(now) {
          const t = Math.min(1, (now - t0) / durationMs);
          const k = easeFn(t);
          const val = tStart + (tEnd - tStart) * k;
          meshes.forEach((mesh, i) => {
            mesh.quaternion.copy(quatPow(qFromArr[i], qToArr[i], val));
          });
          d.renderer.render(d.scene, d.camera);
          if (t < 1) {
            __diceSpinRAF = requestAnimationFrame(tick);
          } else {
            resolve();
          }
        }
        __diceSpinRAF = requestAnimationFrame(tick);
      });
    }

    // ทอยเต๋า = sequence หลาย phase ที่สุ่มทั้งจำนวน/จังหวะ/เส้นโค้งทุกครั้งที่ทอย ไม่มีอะไรตายตัวเลย:
    //   1) หมุนป่วนแบบสุ่มจริง 1-3 "burst" ต่อกัน (จำนวน burst, ความเร็ว, ระยะเวลาแต่ละ burst สุ่มหมด — ให้จังหวะ เร่ง-ผ่อน-เร่งอีกที)
    //   2) ค่อยๆ ปรับเข้าหน้าที่ถูกต้อง ด้วย easing curve ที่สุ่มเลือกจาก DICE_EASES
    //   3) หมุนเลยเป้าไปนิดแล้วดีดกลับ (overshoot/bounce) เหมือนเต๋ากระดอนจริง จำนวนครั้ง+แอมพลิจูดสุ่ม แล้วค่อยหยุดนิ่งที่ผลจริง
    async function settleDiceSpin(finalLabel, isCrit, isFumble, faceValues) {
      const d = __dice3d;
      if (!d || !d.meshes || !d.meshes.length) return;
      if (__diceSpinRAF) cancelAnimationFrame(__diceSpinRAF);
      const meshes = d.meshes;

      const endQuats = meshes.map((mesh, i) => {
        const label = faceValues && faceValues[i] != null ? String(faceValues[i]) : null;
        const targeted = label ? computeSettleQuaternion(mesh, label, d.camera) : null;
        if (targeted) return targeted;
        // กันพัง: ถ้าหาไม่เจอว่าหน้าไหนตรงผล ก็หมุนสุ่มแบบเดิมไปก่อน
        const euler = new THREE.Euler(
          mesh.rotation.x + Math.PI * 2 + Math.random() * 2.5,
          mesh.rotation.y + Math.PI * 3 + Math.random() * 2.5,
          mesh.rotation.z + Math.PI * 1.5 + Math.random() * 2.5
        );
        return new THREE.Quaternion().setFromEuler(euler);
      });

      // --- Phase 1: หมุนป่วนแบบสุ่มจริง เป็น 1-3 burst จังหวะไม่เท่ากัน (สุ่มใหม่ทุกครั้งที่ทอย) ---
      const numBursts = 1 + Math.floor(Math.random() * 3);
      for (let b = 0; b < numBursts; b++) {
        const burstDur = 140 + Math.random() * 220; // ~140-360ms ต่อ burst
        await runChaosBurst(meshes, burstDur);
      }

      // --- Phase 2: ค่อยๆ ปรับเข้าหน้าที่ถูกต้อง ด้วย easing curve ที่สุ่มเลือกทุกครั้ง ---
      const qFrom = meshes.map((mesh) => mesh.quaternion.clone());
      const approachEase = pickDiceEase();
      const approachDur = 420 + Math.random() * 260; // ~420-680ms
      await runQuatTween(meshes, qFrom, endQuats, approachDur, approachEase, 0, 1);

      // --- Phase 3: หมุนเลยเป้าไปนิดแล้วดีดกลับ (bounce/overshoot) เหมือนเต๋ากระดอนจริงก่อนหยุดนิ่ง ---
      const numBounces = 1 + Math.floor(Math.random() * 3); // 1-3 ครั้ง
      let amp = 0.05 + Math.random() * 0.05; // แอมพลิจูดเริ่มต้นสุ่ม ~0.05-0.10 (สัดส่วนของมุมทั้งหมด)
      let curT = 1;
      for (let i = 0; i < numBounces; i++) {
        const nextT = 1 + amp;
        const hopDur = 70 + Math.random() * 90;
        const hopEase = pickDiceEase(['sine', 'quad']); // เส้นโค้งนุ่มๆ ให้ความรู้สึกสปริง
        await runQuatTween(meshes, qFrom, endQuats, hopDur, hopEase, curT, nextT);
        curT = nextT;
        amp *= -0.42; // แอมพลิจูดลดลงและสลับทิศทุกครั้ง (ดีดกลับ-ดีดไป เหมือนของจริง)
      }
      const finalHopDur = 70 + Math.random() * 60;
      await runQuatTween(meshes, qFrom, endQuats, finalHopDur, DICE_EASES.quad, curT, 1);
      meshes.forEach((mesh, i) => mesh.quaternion.copy(endQuats[i])); // snap ให้ตรงเป้าเป๊ะ กันคลาดจากการสะสม float

      finishDiceSettle(finalLabel, isCrit, isFumble);
    }


    function openDice3DOverlay(sides) {
      const overlay = document.getElementById('dice-3d-overlay');
      if (!overlay) return;
      clearTimeout(window.__dice3dAutoCloseTimer);
      overlay.classList.add('show');
      const typeEl = document.getElementById('dice-3d-type');
      if (typeEl) typeEl.textContent = 'd' + sides;
      const resultEl = document.getElementById('dice-3d-result');
      if (resultEl) { resultEl.textContent = ''; resultEl.className = 'dice-3d-result'; }
      // รอ 1 เฟรมให้ overlay แสดงผลก่อน ค่อยวัดขนาด container (กัน canvas ได้ size 0)
      requestAnimationFrame(() => startDiceSpin(sides));
    }

    function closeDice3DOverlay() {
      const overlay = document.getElementById('dice-3d-overlay');
      if (overlay) overlay.classList.remove('show');
      if (__diceSpinRAF) cancelAnimationFrame(__diceSpinRAF);
      clearTimeout(window.__dice3dAutoCloseTimer);
    }

    // ============================================================
    // Floating navbar — โผล่มาตอนเลื่อนลงผ่าน header, หายไปตอนเลื่อนกลับขึ้นบนสุด
    // ============================================================
    function jumpTo(evt, sectionId) {
      evt.preventDefault();
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return false;
    }
    function jumpToTop() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    (function setupFloatingNav() {
      const nav = document.getElementById('floating-nav');
      if (!nav) return;
      const sectionIds = ['party-section', 'dice-log-section', 'combat-log-section', 'initiative-section'];
      const threshold = 260; // ประมาณความสูงของ header — เลื่อนผ่านจุดนี้แล้ว nav ค่อยโผล่

      let ticking = false;
      function updateNav() {
        const y = window.scrollY || window.pageYOffset;
        nav.classList.toggle('is-visible', y > threshold);

        // ไฮไลต์ลิงก์ของ section ที่กำลังมองอยู่
        let activeId = null;
        for (const id of sectionIds) {
          const el = document.getElementById(id);
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          if (rect.top <= 140 && rect.bottom > 140) { activeId = id; break; }
        }
        nav.querySelectorAll('.floating-nav-link[href]').forEach(link => {
          link.classList.toggle('active-section', link.getAttribute('href') === `#${activeId}`);
        });
        ticking = false;
      }
      window.addEventListener('scroll', () => {
        if (!ticking) {
          requestAnimationFrame(updateNav);
          ticking = true;
        }
      }, { passive: true });
      updateNav();
    })();

    // ============================================================
    // 🛡️ Phase 2: Local 5e Standalone Mode, 1-Click DDB Importer & DM PIN
    // ============================================================
    window.__dataMode = 'ddb';
    window.__localCount = 0;
    window.__hasDmPin = false;

    function updateLocalModePill() {
      const btn = document.getElementById('local-mode-btn');
      const lbl = document.getElementById('local-mode-label');
      if (!btn || !lbl) return;
      if (window.__dataMode === 'local') {
        lbl.textContent = 'LOCAL 5e';
        btn.style.borderColor = '#059669';
        btn.style.color = '#047857';
        btn.style.background = 'rgba(16, 185, 129, 0.14)';
      } else {
        lbl.textContent = 'DDB LIVE';
        btn.style.borderColor = 'var(--gold)';
        btn.style.color = 'var(--arcane)';
        btn.style.background = '';
      }
    }

    async function callDmProtectedApi(url, bodyObj) {
      let pin = '';
      let res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyObj)
      });
      let data = await res.json().catch(() => ({}));
      if (res.status === 403 && data.requiresPin) {
        pin = prompt('🔒 กรุณาใส่ DM PIN เพื่อยืนยันคำสั่งนี้:');
        if (pin === null) return null;
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-dm-pin': pin },
          body: JSON.stringify({ ...bodyObj, pin })
        });
        data = await res.json().catch(() => ({}));
      }
      if (!res.ok) {
        alert('❌ ' + (data.error || 'ดำเนินการไม่สำเร็จ'));
        return null;
      }
      return data;
    }

    async function importDdbToLocal() {
      if (!confirm('นำเข้าข้อมูลตัวละครทั้งหมดจาก D&D Beyond (2014/2024) มาเก็บในเครื่อง และเปิดโหมด Local 5e ทันที?')) return;
      const out = await callDmProtectedApi('/api/local/import-ddb', {});
      if (out && out.success) {
        window.__dataMode = 'local';
        window.__localCount = out.count;
        updateLocalModePill();
        closeStatModal();
        alert(`✅ นำเข้าตัวละคร ${out.count} ตัวสำเร็จ! ตอนนี้ระบบอยู่ในโหมด LOCAL 5e (กดแก้ HP / Spell Slots / สกิลคลาสเองในเว็บได้เลย)`);
      }
    }

    async function switchDataMode(mode) {
      const out = await callDmProtectedApi('/api/local/mode', { mode });
      if (out && out.success) {
        window.__dataMode = out.mode;
        updateLocalModePill();
        openLocalModeModal();
      }
    }

    async function saveDmPinSetting() {
      const inp = document.getElementById('dm-pin-new-input');
      if (!inp) return;
      const newPin = inp.value.trim();
      const out = await callDmProtectedApi('/api/local/pin', { newPin });
      if (out && out.success) {
        window.__hasDmPin = !!out.hasPin;
        alert(out.hasPin ? '🔒 ตั้งรหัส DM PIN เรียบร้อยแล้ว!' : '🔓 ยกเลิก DM PIN เรียบร้อยแล้ว');
        openLocalModeModal();
      }
    }

    function openLocalModeModal() {
      const backdrop = document.getElementById('stat-modal-backdrop');
      const titleEl = document.getElementById('stat-modal-title');
      const bodyEl = document.getElementById('stat-modal-body');
      if (!backdrop || !titleEl || !bodyEl) return;
      window.__statModalBackAction = null;
      const box = backdrop.querySelector('.modal-box');
      if (box) box.style.maxWidth = '560px';

      const isLocal = window.__dataMode === 'local';
      titleEl.innerHTML = `${dndIco('shield', 16)} Local 5e Standalone & DM PIN`;
      bodyEl.innerHTML = `
        <div class="p-4 sm:p-5 space-y-4">
          <div class="p-3.5 rounded-lg space-y-2" style="background:var(--bg-inset); border:1px solid var(--border);">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase tracking-wider" style="color:var(--ink-dim);">สถานะระบบปัจจุบัน</span>
              <span class="badge font-bold" style="color:${isLocal ? '#047857' : 'var(--arcane)'}; border-color:${isLocal ? '#059669' : 'var(--gold)'};">
                ${isLocal ? 'LOCAL 5e (อิสระจาก DDB)' : 'D&D BEYOND LIVE'}
              </span>
            </div>
            <div class="text-xs leading-relaxed" style="color:var(--ink-dim);">
              ${isLocal
                ? `กำลังใช้ข้อมูลในเครื่อง (${window.__localCount} ตัวละคร) กดแก้ HP, Spell Slots, Rage, Action Surge, Sorcery Points, Bardic Inspiration, Channel Divinity, Death Saves และ Conditions บนการ์ดได้เลย (เซฟถาวรลงดิสก์ + ยิง 3D & OBS ทันที!)`
                : `กำลังดึงข้อมูลสดจาก D&D Beyond · กดปุ่มด้านล่างเพื่อดูดข้อมูลตัวละครทั้ง 6 คนเข้ามาเก็บในเครื่องแบบ 1 คลิกแล้วปลดแอกจาก DDB ได้ทันที`}
            </div>
            <div class="flex flex-wrap gap-2 pt-1">
              <button type="button" onclick="importDdbToLocal()" class="btn btn-arcane px-3 py-1.5 text-xs">📥 นำเข้าจาก D&D Beyond (1-Click)</button>
              ${isLocal
                ? `<button type="button" onclick="switchDataMode('ddb')" class="btn-ghost px-3 py-1.5 text-xs">สลับกลับไป DDB Live</button>`
                : (window.__localCount > 0 ? `<button type="button" onclick="switchDataMode('local')" class="btn btn-violet px-3 py-1.5 text-xs">เปิดใช้โหมด LOCAL 5e</button>` : '')}
            </div>
          </div>

          <div class="p-3.5 rounded-lg space-y-2" style="background:var(--surface); border:1px solid var(--border);">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase tracking-wider" style="color:var(--ink);">🔒 DM PIN Lock</span>
              <span class="text-[10.5px] font-semibold" style="color:${window.__hasDmPin ? '#047857' : 'var(--ink-dim)'};">${window.__hasDmPin ? 'เปิดล็อกอยู่' : 'ยังไม่ได้ตั้ง PIN'}</span>
            </div>
            <div class="text-xs" style="color:var(--ink-dim);">ตั้งรหัส PIN เฉพาะ DM สำหรับล็อกการสลับโหมด, นำเข้า/ลบตัวละคร, ตั้งค่า API และปุ่มใหญ่ของ DM (ปล่อยว่างแล้วกดบันทึกเพื่อปลดล็อก)</div>
            <div class="flex items-center gap-2 pt-1">
              <input id="dm-pin-new-input" type="password" maxlength="32" placeholder="ตั้งรหัส DM PIN ใหม่ (เช่น 1234)..." class="flex-1 px-2.5 py-1.5 text-xs rounded" style="background:var(--bg-inset); border:1px solid var(--border); color:var(--ink);" />
              <button type="button" onclick="saveDmPinSetting()" class="btn btn-violet px-3 py-1.5 text-xs shrink-0">บันทึก PIN</button>
            </div>
          </div>
        </div>`;
      backdrop.classList.remove('hidden');
    }

    function localAdjustHp(charId, delta) {
      if (!window.__room) { openRoomModal(); return; }
      socket.emit('local_hp_update', { charId: String(charId), delta: Number(delta) || 0 });
    }
    function editLocalHp(charId) {
      if (!window.__room) { openRoomModal(); return; }
      const char = (window.__lastCharacters || []).find(c => String(c.id) === String(charId));
      if (!char) return;
      const raw = prompt(`แก้ HP ของ ${char.name} (ใส่ตัวเลข เช่น 35 หรือ 35/40 หรือ +10 / -8):`, `${char.hp}/${char.maxHp}`);
      if (raw === null) return;
      const s = raw.trim();
      if (/^[+-]\d+$/.test(s)) {
        socket.emit('local_hp_update', { charId: String(charId), delta: parseInt(s, 10) });
      } else if (/^\d+\s*\/\s*\d+$/.test(s)) {
        const [hp, maxHp] = s.split('/').map(n => parseInt(n.trim(), 10));
        socket.emit('local_hp_update', { charId: String(charId), hp, maxHp });
      } else if (/^\d+$/.test(s)) {
        socket.emit('local_hp_update', { charId: String(charId), hp: parseInt(s, 10) });
      }
    }
    function localToggleSpellSlot(charId, level, pipIndex) {
      if (!window.__room) { openRoomModal(); return; }
      socket.emit('local_spell_slot_toggle', { charId: String(charId), level: Number(level), pipIndex: Number(pipIndex) });
    }
    function localToggleClassRes(charId, resKey, pipIndex = 0) {
      if (!window.__room) { openRoomModal(); return; }
      socket.emit('local_class_res_toggle', { charId: String(charId), resKey, pipIndex: Number(pipIndex) || 0 });
    }
    function localUpdateDeathSave(charId, type, idx, currentCount) {
      if (!window.__room) { openRoomModal(); return; }
      const nextCount = (idx + 1 === currentCount) ? idx : (idx + 1);
      socket.emit('local_death_save_update', { charId: String(charId), type, count: nextCount });
    }
    function localToggleCondition(charId, condName) {
      if (!window.__room) { openRoomModal(); return; }
      socket.emit('local_condition_toggle', { charId: String(charId), condition: condName });
    }
    function openLocalConditionPicker(charId) {
      const char = (window.__lastCharacters || []).find(c => String(c.id) === String(charId));
      if (!char) return;
      const allConds = ['Blinded', 'Charmed', 'Deafened', 'Frightened', 'Grappled', 'Incapacitated', 'Invisible', 'Paralyzed', 'Petrified', 'Poisoned', 'Prone', 'Restrained', 'Stunned', 'Unconscious'];
      const curSet = new Set((char.conditions || []).map(c => String(typeof c === 'string' ? c : c?.name || '').toLowerCase()));
      const backdrop = document.getElementById('stat-modal-backdrop');
      const box = backdrop.querySelector('.modal-box');
      if (box) box.style.maxWidth = '500px';
      window.__statModalBackAction = null;
      document.getElementById('stat-modal-title').innerHTML = `Conditions · ${escHtml(char.name)}`;
      document.getElementById('stat-modal-body').innerHTML = `
        <div class="p-4 flex flex-wrap gap-2">
          ${allConds.map(cn => {
            const on = curSet.has(cn.toLowerCase());
            return `<button type="button" onclick="localToggleCondition('${charId}', '${cn}'); this.classList.toggle('btn-violet'); this.classList.toggle('btn-ghost');" class="btn ${on ? 'btn-violet' : 'btn-ghost'} px-2.5 py-1 text-xs">${cn}</button>`;
          }).join('')}
        </div>`;
      backdrop.classList.remove('hidden');
    }

    // ============================================================
    // 🏕️ Phase 3: Short Rest & Long Rest Modals (Custom Table Rules)
    // ============================================================
    function openShortRestModal(forceSongOfRest = false) {
      if (window.__dataMode !== 'local') {
        alert('กรุณากดปุ่ม "DDB LIVE" ด้านบนเพื่อนำเข้าตัวละครและเปิดโหมด LOCAL 5e ก่อนใช้ Short Rest ในเว็บครับ');
        openLocalModeModal();
        return;
      }
      const chars = window.__lastCharacters || [];
      if (chars.length === 0) return;

      const backdrop = document.getElementById('stat-modal-backdrop');
      const box = backdrop.querySelector('.modal-box');
      if (box) box.style.maxWidth = '580px';
      window.__statModalBackAction = null;

      const bardWithSong = chars.find(c => c?.ddbClassResources?.songOfRest);
      const songDie = bardWithSong?.ddbClassResources?.songOfRest?.dieSides || 6;
      const wizardWithAR = chars.find(c => c?.ddbClassResources?.arcaneRecovery && c.ddbClassResources.arcaneRecovery.used === 0);
      let arOptionsHtml = '';
      if (wizardWithAR && Array.isArray(wizardWithAR.ddbSpellSlots)) {
        const usedSlots = wizardWithAR.ddbSpellSlots.filter(s => s && !s.isPact && s.used > 0);
        const highestLv = Math.max(0, ...wizardWithAR.ddbSpellSlots.map(s => Number(s.level) || 0));
        arOptionsHtml = `
          <div class="p-3 rounded-lg space-y-1.5" style="background:rgba(2,132,199,0.08); border:1px solid #0284c7;">
            <div class="text-xs font-bold" style="color:#0369a1;">Arcane Recovery (${escHtml(wizardWithAR.name)} · เลือกฟื้นได้ถึง Lv.${highestLv})</div>
            ${usedSlots.length > 0
              ? `<select id="sr-arcane-rec-select" data-char-id="${wizardWithAR.id}" class="w-full px-2.5 py-1.5 text-xs rounded" style="background:var(--surface); border:1px solid var(--border); color:var(--ink);">
                   <option value="">-- ยังไม่ใช้ Arcane Recovery รอบนี้ --</option>
                   ${usedSlots.map(s => `<option value="${s.level}">ฟื้นช่องเวท Level ${s.level} (+1 ช่อง · ปัจจุบันเหลือ ${s.remaining}/${s.max})</option>`).join('')}
                 </select>`
              : `<div class="text-[11px]" style="color:var(--ink-dim);">ช่องเวทของ ${escHtml(wizardWithAR.name)} ยังเต็มอยู่ทุกเลเวล</div>`}
          </div>`;
      }

      const charChecksHtml = chars.map(c => {
        const healAmt = Math.floor((Number(c.maxHp) || 1) / 2);
        const nextHp = Math.min(c.maxHp, (Number(c.hp) || 0) + healAmt);
        return `
          <label class="flex items-center justify-between gap-2 p-2 rounded cursor-pointer" style="background:var(--surface); border:1px solid var(--border);">
            <span class="flex items-center gap-2 text-xs font-semibold" style="color:var(--ink);">
              <input type="checkbox" class="sr-char-cb" value="${c.id}" checked />
              ${escHtml(c.name)}
            </span>
            <span class="mono text-[11px]" style="color:#047857;">${c.hp}/${c.maxHp} → ${nextHp}/${c.maxHp} (+${healAmt})</span>
          </label>`;
      }).join('');

      document.getElementById('stat-modal-title').innerHTML = `${dndIco('flame', 16)} Short Rest (พักสั้น · ตามดุลยพินิจ DM)`;
      document.getElementById('stat-modal-body').innerHTML = `
        <div class="p-4 sm:p-5 space-y-3.5">
          <div class="text-xs p-2.5 rounded-lg" style="background:var(--bg-inset); border:1px solid var(--border); color:var(--ink-dim);">
            ฟื้น HP ทันทีด้วยสูตร <strong style="color:var(--ink);">Current HP + ⌊MaxHP / 2⌋</strong> และฟื้นสกิล Short Rest (Action Surge, Second Wind, Xin Zhao E/R, Bardic Inspiration, Channel Divinity, Pact Slots)
          </div>

          <div class="space-y-1.5">${charChecksHtml}</div>

          ${bardWithSong ? `
          <label class="flex items-center gap-2 p-2.5 rounded-lg cursor-pointer" style="background:rgba(217,119,6,0.1); border:1px solid #d97706;">
            <input id="sr-song-of-rest-cb" type="checkbox" ${(forceSongOfRest || true) ? 'checked' : ''} />
            <span class="text-xs font-bold" style="color:#b45309;">บรรเลง Song of Rest ของ ${escHtml(bardWithSong.name)} (Short Rest + อนิเมชั่นกองไฟ 3D ทั้งเว็บและ OBS)</span>
          </label>` : ''}

          ${arOptionsHtml}

          <div class="flex justify-end gap-2 pt-1">
            <button type="button" onclick="closeStatModal()" class="btn-ghost px-3 py-1.5 text-xs">ยกเลิก</button>
            <button type="button" onclick="confirmShortRest()" class="btn btn-arcane px-4 py-1.5 text-xs">ยืนยัน Short Rest</button>
          </div>
        </div>`;
      backdrop.classList.remove('hidden');
    }

    async function confirmShortRest() {
      const charIds = [...document.querySelectorAll('.sr-char-cb:checked')].map(el => el.value);
      if (charIds.length === 0) { alert('เลือกอย่างน้อย 1 ตัวละคร'); return; }
      const songCb = document.getElementById('sr-song-of-rest-cb');
      const includeSongOfRest = !!(songCb && songCb.checked);
      const arSel = document.getElementById('sr-arcane-rec-select');
      const arcaneRecoveryPlan = (arSel && arSel.value)
        ? { charId: arSel.getAttribute('data-char-id'), level: parseInt(arSel.value, 10) }
        : null;

      try {
        const res = await fetch('/api/local/short-rest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ charIds, includeSongOfRest, arcaneRecoveryPlan, room: window.__room || '' })
        });
        const data = await res.json();
        if (!res.ok) { alert('❌ ' + (data.error || 'Short Rest ไม่สำเร็จ')); return; }
        closeStatModal();
      } catch (e) {
        alert('❌ เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
      }
    }

    async function triggerPartyLongRest() {
      if (window.__dataMode !== 'local') {
        alert('กรุณากดปุ่ม "DDB LIVE" ด้านบนเพื่อนำเข้าตัวละครและเปิดโหมด LOCAL 5e ก่อนใช้ Long Rest ในเว็บครับ');
        openLocalModeModal();
        return;
      }
      if (!confirm('ยืนยัน Long Rest ทั้งปาร์ตี้?\n(ฟื้น HP เต็ม 100%, Spell Slots เต็ม, Rage, Action Surge, Sorcery Points, Arcane Recovery, Inspiration, Channel Divinity, Lucky 3/3 และถุงมือเหล็ก 3/3)')) return;
      const out = await callDmProtectedApi('/api/local/long-rest', { room: window.__room || '' });
      if (out && out.success) {
        alert('✅ Long Rest สำเร็จ! ฟื้นพลังทั้งปาร์ตี้เต็ม 100% (อย่าลืมให้ Calder ทอย Portent 2d20 ใหม่ประจำวันนะครับ!)');
      }
    }

    socket.on('campaign_update', (data) => {
      if (data && data.dataMode) {
        window.__dataMode = data.dataMode;
        window.__localCount = Number(data.localCount) || 0;
        window.__hasDmPin = !!data.hasDmPin;
        updateLocalModePill();
      }
      if (data && data.characters) {
        lastSyncTime = Date.now();
        updateSyncIndicator();
        renderCharacters(data.characters);
        refreshPlayerSelect(data.characters);
        syncTrackerPlayerNames(data.characters);
      }
      if (data && data.partyInventory) {
        renderDdbPartyInventoryBox(data.partyInventory);
      }
      if (data && data.combatLog) {
        renderCombatLog(data.combatLog);
      }
    });

    // ============================================================
    // Combat Log panel
    // ============================================================
    window.__lastLogIds = window.__lastLogIds || new Set();
    function renderCombatLog(entries) {
      const list = document.getElementById('combat-log-list');
      if (!entries || entries.length === 0) return;
      const isFirstLoad = window.__lastLogIds.size === 0;
      const newOnes = entries.filter(e => !window.__lastLogIds.has(e.id));

      list.innerHTML = [...entries].reverse().map(e => `
        <div class="log-entry"><span class="log-time">${e.round}</span>${e.text}</div>
      `).join('');

      entries.forEach(e => window.__lastLogIds.add(e.id));

      if (!isFirstLoad) {
        newOnes.forEach(e => {
          if (e.text.includes('💥')) playCue('dmg');
          else if (e.text.includes('💚')) playCue('heal');
          else if (e.text.includes('⚠️')) playCue('condition');
        });
      }
    }

    // โหลดข้อมูลล่าสุดทันทีตอนเปิดหน้า (ไม่ต้องรอรอบ poll แรก)
    fetch('/api/campaign')
      .then(r => r.json())
      .then(data => {
        if (data.characters && data.characters.length > 0) {
          renderCharacters(data.characters);
          refreshPlayerSelect(data.characters);
          syncTrackerPlayerNames(data.characters);
          lastSyncTime = Date.now();
          updateSyncIndicator();
        }
        if (data.combatLog) renderCombatLog(data.combatLog);
      })
      .catch(() => {});

    // ============================================================
    // Sound cues (generated tones, no audio files needed)
    // ============================================================
    function getSoundVolume() {
      const saved = localStorage.getItem('dm-dashboard-volume');
      const v = saved !== null ? parseFloat(saved) : 0.7;
      return Number.isNaN(v) ? 0.7 : Math.max(0, Math.min(1, v));
    }
    function onVolumeChange(percentVal) {
      const pct = Math.max(0, Math.min(100, parseInt(percentVal, 10) || 0));
      const vol = pct / 100;
      try { localStorage.setItem('dm-dashboard-volume', String(vol)); } catch (e) {}
      if (window.Crit3D && window.Crit3D.setVolume) window.Crit3D.setVolume(vol);
      const readout = document.getElementById('volume-readout');
      if (readout) readout.textContent = `${pct}%`;
      if (window.__appMasterGain && window.__audioCtx) {
        window.__appMasterGain.gain.setTargetAtTime(vol, window.__audioCtx.currentTime, 0.02);
      }
    }
    (function initVolumeSlider() {
      const vol = getSoundVolume();
      const pct = Math.round(vol * 100);
      const slider = document.getElementById('volume-slider');
      const readout = document.getElementById('volume-readout');
      if (slider) slider.value = pct;
      if (readout) readout.textContent = `${pct}%`;
      if (window.Crit3D && window.Crit3D.setVolume) window.Crit3D.setVolume(vol);
    })();

    function isSoundEnabled() { return localStorage.getItem('dm-dashboard-sound') !== 'off' && getSoundVolume() > 0; }
    function toggleSound() {
      const enabled = isSoundEnabled();
      localStorage.setItem('dm-dashboard-sound', enabled ? 'off' : 'on');
      const btn = document.getElementById('sound-toggle-btn');
      btn.innerHTML = dndIco(enabled ? 'mute' : 'volume', 14);
      btn.classList.toggle('is-muted', enabled);
    }
    (function initSoundBtn() {
      const btn = document.getElementById('sound-toggle-btn');
      if (!btn) return;
      const enabled = isSoundEnabled();
      btn.innerHTML = dndIco(enabled ? 'volume' : 'mute', 14);
      btn.classList.toggle('is-muted', !enabled);
    })();

    let __audioCtx = null;

    // เสียง "รับพรน้ำมนต์" — ใช้ร่วมกันทั้งการ์ด Party (playCue) และแถว Initiative (playTone)
    // ประกอบด้วย 3 ชั้น: หยดน้ำกระเซ็น (noise ผ่าน bandpass) + ระฆังศักดิ์สิทธิ์ไล่โน้ตขึ้น + ประกายฟุ้งปิดท้าย
    function playHolyWaterCue(ctx, now) {
      // 1) หยดน้ำมนต์กระเซ็น
      const bufferSize = Math.floor(ctx.sampleRate * 0.18);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(3200, now);
      bandpass.frequency.exponentialRampToValueAtTime(1100, now + 0.16);
      bandpass.Q.value = 1.3;
      const splashGain = ctx.createGain();
      splashGain.gain.setValueAtTime(0.0001, now);
      splashGain.gain.exponentialRampToValueAtTime(0.13, now + 0.015);
      splashGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      noise.connect(bandpass).connect(splashGain).connect(ctx.destination);
      noise.start(now); noise.stop(now + 0.2);

      // 2) ระฆังศักดิ์สิทธิ์ไล่โน้ตขึ้นแบบนุ่มนวล ให้ความรู้สึกเหมือนได้รับพร
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const t = now + 0.06 + i * 0.09;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.13, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.75);
      });

      // 3) ประกาย/ละอองน้ำมนต์ฟุ้งปิดท้าย
      [1568, 2093].forEach((freq, i) => {
        const t = now + 0.28 + i * 0.1;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.6);
      });
    }

    // เสียง "โดนตี" — ใช้ร่วมกันทั้งการ์ด Party (playCue) และแถว Initiative (playTone)
    // ประกอบด้วย 2 ชั้น: แรงกระแทกทึบ (thud โน้ตต่ำดิ่งลงเร็วๆ) + เสียงกระแทก/รอยแตกสั้นๆ (noise กรอง lowpass)
    function playHitCue(ctx, now) {
      // 1) แรงกระแทกทึบ
      const thud = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(160, now);
      thud.frequency.exponentialRampToValueAtTime(55, now + 0.12);
      thudGain.gain.setValueAtTime(0.0001, now);
      thudGain.gain.exponentialRampToValueAtTime(0.22, now + 0.012);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      thud.connect(thudGain).connect(ctx.destination);
      thud.start(now); thud.stop(now + 0.18);

      // 2) เสียงกระแทก/รอยแตกสั้นๆ ให้ความรู้สึกหนักแน่นเหมือนโดนตี
      const bufferSize = Math.floor(ctx.sampleRate * 0.09);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(1600, now);
      lowpass.frequency.exponentialRampToValueAtTime(400, now + 0.08);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.2, now + 0.006);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      noise.connect(lowpass).connect(noiseGain).connect(ctx.destination);
      noise.start(now); noise.stop(now + 0.1);
    }

    // เสียง "โดนตีหนัก" (ดาเมจ > 10) — ใช้ร่วมกันทั้งการ์ด Party, แถว Initiative, และมอนสเตอร์
    // หนักกว่า playHitCue ปกติ: thud ลึก+ดังกว่า, มี sub-bass รัมเบิล, เสียงแตกคมกว่า, และ stinger เสียงแตกไม่ลงรอยกันสั้นๆ
    function playHeavyHitCue(ctx, now) {
      // 1) แรงกระแทกทึบ ลึกและดังกว่าเวอร์ชันปกติ
      const thud = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thud.type = 'sawtooth';
      thud.frequency.setValueAtTime(190, now);
      thud.frequency.exponentialRampToValueAtTime(35, now + 0.22);
      thudGain.gain.setValueAtTime(0.0001, now);
      thudGain.gain.exponentialRampToValueAtTime(0.38, now + 0.015);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      thud.connect(thudGain).connect(ctx.destination);
      thud.start(now); thud.stop(now + 0.34);

      // 2) ซับเบสรัมเบิล ให้ความรู้สึก "หนัก" ของแรงกระแทก
      const rumble = ctx.createOscillator();
      const rumbleGain = ctx.createGain();
      rumble.type = 'sine';
      rumble.frequency.setValueAtTime(55, now);
      rumbleGain.gain.setValueAtTime(0.0001, now);
      rumbleGain.gain.exponentialRampToValueAtTime(0.22, now + 0.02);
      rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      rumble.connect(rumbleGain).connect(ctx.destination);
      rumble.start(now); rumble.stop(now + 0.42);

      // 3) เสียงกระแทก/แตกคมและดังกว่าเวอร์ชันปกติ
      const bufferSize = Math.floor(ctx.sampleRate * 0.14);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.2);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(2600, now);
      lowpass.frequency.exponentialRampToValueAtTime(300, now + 0.12);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.34, now + 0.006);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      noise.connect(lowpass).connect(noiseGain).connect(ctx.destination);
      noise.start(now); noise.stop(now + 0.16);

      // 4) Stinger เสียงเสียดสีไม่ลงรอยกันสั้นๆ ปิดท้าย ให้ความรู้สึก "โดนหนักมาก"
      [95, 101].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + 0.02);
        gain.gain.setValueAtTime(0.0001, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.09, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + 0.02); osc.stop(now + 0.3);
      });
    }

    function playCue(kind) {
      if (!isSoundEnabled()) return;
      try {
        __audioCtx = __audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        const ctx = __audioCtx;
        const now = ctx.currentTime;
        if (kind === 'heal') { playHolyWaterCue(ctx, now); return; }
        if (kind === 'hit') { playHitCue(ctx, now); return; }
        if (kind === 'heavyhit') { playHeavyHitCue(ctx, now); return; }
        const patterns = {
          dmg: [{ f: 180, t: 0, d: 0.15 }],
          condition: [{ f: 440, t: 0, d: 0.08 }, { f: 330, t: 0.08, d: 0.12 }],
          turn: [{ f: 520, t: 0, d: 0.08 }, { f: 780, t: 0.09, d: 0.12 }]
        };
        (patterns[kind] || patterns.turn).forEach(note => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = kind === 'dmg' ? 'sawtooth' : 'sine';
          osc.frequency.value = note.f;
          gain.gain.setValueAtTime(0.0001, now + note.t);
          gain.gain.exponentialRampToValueAtTime(0.15, now + note.t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + note.t + note.d);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now + note.t);
          osc.stop(now + note.t + note.d + 0.02);
        });
      } catch (e) { /* audio not available, ignore */ }
    }

    // ============================================================
    // Quick HP adjust on Party card (local nudge; overwritten by next DDB sync)
    // ============================================================
    function quickHpAdjust(charId, delta) {
      if (!window.__lastCharacters) return;
      const char = window.__lastCharacters.find(c => String(c.id) === String(charId));
      if (!char) return;
      char.hp = Math.max(0, Math.min(char.maxHp, char.hp + delta));
      renderCharacters(window.__lastCharacters);
      if (typeof syncTrackerPlayerNames === 'function') syncTrackerPlayerNames(window.__lastCharacters);
    }

    // เก็บ HP ครั้งก่อนหน้าไว้เทียบ เพื่อเล่นแอนิเมชันโดนตี/ฮีลบนการ์ด
    window.__prevHpMap = window.__prevHpMap || {};

    function renderCharacters(characters) {
      const grid = document.getElementById('character-grid');
      const hiddenTray = document.getElementById('hidden-players-tray');
      window.__lastCharacters = characters;
      const hiddenSet = getHiddenSet();
      const orderedCharacters = applySavedOrder(characters);
      const visibleCharacters = orderedCharacters.filter(c => !hiddenSet.has(String(c.id)));
      const hiddenCharacters = orderedCharacters.filter(c => hiddenSet.has(String(c.id)));

      hiddenTray.innerHTML = hiddenCharacters.map(c => `
        <span class="hidden-chip">${escHtml(c.name)} <button onclick="unhideCard('${c.id}')">show</button></span>
      `).join('');

      if (visibleCharacters.length === 0) {
        grid.innerHTML = `<div class="text-center py-10 col-span-full" style="color:var(--ink-dim);">${characters.length === 0 ? 'Awaiting word from D&D Beyond…' : 'All party cards are hidden. Reveal one from the tray above.'}</div>`;
        return;
      }

      const htmlString = visibleCharacters.map(char => {
        const hpPercent = (char.hp / char.maxHp) * 100;
        let fillClass = 'hp-healthy';
        if (hpPercent <= 25) fillClass = 'hp-critical';
        else if (hpPercent <= 50) fillClass = 'hp-hurt';

        const initials = char.name.substring(0, 2).toUpperCase();
        const avatar = char.avatarUrl ? `<img src="${char.avatarUrl}" class="w-full h-full object-cover rounded-full">` : initials;

        const conditionsHtml = renderConditionBadges(char.conditions);

        const CLASS_ACCENT = {
          'Barbarian': '#e35d5d', 'Bard': '#c77edb', 'Cleric': '#e0d27a', 'Druid': '#6fbf73',
          'Fighter': '#a3a9b8', 'Monk': '#7ad0c8', 'Paladin': '#d8c17a', 'Ranger': '#5fae7a',
          'Rogue': '#7a7f91', 'Sorcerer': '#e3745d', 'Warlock': '#9b6fd0', 'Wizard': '#6f9ad0'
        };
        const accentColor = CLASS_ACCENT[char.class] || 'var(--border)';

        const isInvOpen = openInventories.has(char.id.toString());
        const invDisplayClass = isInvOpen ? '' : 'hidden';
        const btnLabel = isInvOpen ? 'Hide inventory' : 'Show inventory';
        window.__itemDetailRegistry = window.__itemDetailRegistry || {};
        const cardInvDetails = Array.isArray(char.inventoryDetails) && char.inventoryDetails.length > 0
          ? char.inventoryDetails
          : null;
        const inventoryListHtml = cardInvDetails
          ? cardInvDetails.map((it, idx) => {
              const regKey = `card-${char.id}-${idx}`;
              window.__itemDetailRegistry[regKey] = { ...it, owner: char.name };
              return `<button type="button" onclick="openItemDetailModal('${regKey}')" class="w-full text-left flex justify-between items-center py-1.5 border-b text-xs cursor-pointer hover:brightness-95" style="border-color:var(--border); color:${it.magic ? 'var(--emerald)' : 'var(--ink)'};" title="คลิกเพื่ออ่านรายละเอียดไอเท็มภาษาไทย"><span class="truncate pr-2">${escHtml(it.name)}</span><span class="mono text-[11px] shrink-0" style="color:var(--ink-dim);">×${it.qty || 1}</span></button>`;
            }).join('')
          : `<div class="py-1.5 text-xs" style="color:var(--ink-dim);">No items in inventory</div>`;

        // เทียบ HP กับรอบก่อนหน้า เพื่อเลือกแอนิเมชันของการ์ด และเลขลอยดาเมจ/ฮีล
        const prevHp = window.__prevHpMap[char.id];
        let animClass = '';
        let hpDelta = 0;
        if (prevHp !== undefined && prevHp !== char.hp) {
          hpDelta = char.hp - prevHp;
          animClass = hpDelta < 0 ? 'card-hit' : 'card-heal';
        }
        // เล่นเสียง "รับพรน้ำมนต์" ตอนฮีลปกติ (ไม่ใช่ตอนฟื้นจาก 0 HP ซึ่งมีเสียง revive ของตัวเองอยู่แล้ว)
        const isReviveTransition = prevHp !== undefined && prevHp <= 0 && char.hp > 0;
        if (animClass === 'card-heal' && !isReviveTransition) playCue('heal');
        // เล่นเสียง "โดนตี" ตอนโดนดาเมจปกติ (ไม่ใช่ตอนร่วงลง 0 ซึ่งมีเสียง dmg/down ของตัวเองอยู่แล้ว)
        // ถ้าดาเมจมากกว่า 10 ให้เล่นเสียง "โดนตีหนัก" ที่รุนแรงกว่าแทน
        const isWentDownTransition = prevHp !== undefined && prevHp > 0 && char.hp <= 0;
        if (animClass === 'card-hit' && !isWentDownTransition) {
          playCue(Math.abs(hpDelta) > 10 ? 'heavyhit' : 'hit');
        }

        // ---- Down / Death save / Revive state (มาจาก HP กับ deathSaves ของ D&D Beyond) ----
        window.__prevFailMap = window.__prevFailMap || {};
        window.__justDiedIds = window.__justDiedIds || new Set();
        window.__justRevivedIds = window.__justRevivedIds || new Set();
        window.__justWentDownIds = window.__justWentDownIds || new Set();

        const deathSaves = char.deathSaves || { success: 0, fail: 0 };
        const prevFail = window.__prevFailMap[char.id];
        const isDown = char.hp <= 0;
        const isDead = isDown && deathSaves.fail >= 3;

        // เพิ่งล้มลงไป 0 HP (ยังไม่ตาย แค่เริ่ม dying)
        if (prevHp !== undefined && prevHp > 0 && char.hp <= 0 && !window.__justWentDownIds.has(char.id)) {
          window.__justWentDownIds.add(char.id);
          playCue('dmg');
          setTimeout(() => {
            window.__justWentDownIds.delete(char.id);
            if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
          }, 1700);
        }
        if (isDown && prevFail !== undefined && prevFail < 3 && deathSaves.fail >= 3 && !window.__justDiedIds.has(char.id)) {
          window.__justDiedIds.add(char.id);
          playCue('dmg');
          setTimeout(() => {
            window.__justDiedIds.delete(char.id);
            if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
          }, 1700);
        }
        if (prevHp !== undefined && prevHp <= 0 && char.hp > 0 && !window.__justRevivedIds.has(char.id)) {
          window.__justRevivedIds.add(char.id);
          playCue('heal');
          setTimeout(() => {
            window.__justRevivedIds.delete(char.id);
            if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
          }, 1800);
        }
        window.__prevHpMap[char.id] = char.hp;
        window.__prevFailMap[char.id] = deathSaves.fail;

        const justDied = window.__justDiedIds.has(char.id);
        const justRevived = window.__justRevivedIds.has(char.id);
        const justWentDown = window.__justWentDownIds.has(char.id);
        const cardStateClass = `${isDead ? 'is-dead' : (isDown ? 'is-down' : '')} ${(justDied || justWentDown) ? 'just-fell' : ''} ${justRevived ? 'card-revive' : ''}`;
        const skullBurst = justDied ? `<span class="skull-pop text-2xl absolute top-3 right-12">💀</span>` : '';
        const reviveSparkle = justRevived ? `<span class="card-revive-sparkle">✨</span>` : '';
        const flashOverlay = (justDied || justWentDown) ? `<div class="flash-overlay"></div>` : '';
        const downOrDeadBanner = justDied
          ? `<div class="down-banner absolute top-1 right-4 text-sm" style="color:var(--rose-bright);">☠ DEAD</div>`
          : (justWentDown ? `<div class="down-banner absolute top-1 right-4 text-sm" style="color:var(--rose-bright);">⚠ DOWN!</div>`
          : (justRevived ? `<div class="revive-banner absolute top-1 right-4 text-sm" style="color:var(--emerald-bright);">✨ REVIVED!</div>` : ''));

        let deathSaveSection = '';
        if (isDown) {
          const isLocal = window.__dataMode === 'local';
          const successPips = [0, 1, 2].map(i => `<span ${isLocal ? `onclick="localUpdateDeathSave('${char.id}', 'success', ${i}, ${deathSaves.success})" style="cursor:pointer;"` : ''} class="death-pip ${deathSaves.success > i ? 'success-on' : ''}">✓</span>`).join('');
          const failPips = [0, 1, 2].map(i => `<span ${isLocal ? `onclick="localUpdateDeathSave('${char.id}', 'fail', ${i}, ${deathSaves.fail})" style="cursor:pointer;"` : ''} class="death-pip ${deathSaves.fail > i ? 'fail-on' : ''}">✕</span>`).join('');
          const statusLabel = isDead
            ? `<span class="badge" style="background:rgba(226,112,138,0.15); color:var(--rose-bright); border-color:var(--rose);">DEAD</span>`
            : `<span class="badge" style="background:rgba(226,112,138,0.15); color:var(--rose-bright); border-color:var(--rose);">DOWN · DYING</span>`;
          deathSaveSection = `
            <div class="mb-4 p-3" style="border:1px solid var(--rose); border-radius:10px; background:rgba(226,112,138,0.06);">
              <div class="flex items-center justify-between mb-2">${statusLabel}<span class="hint-text text-[10px]" style="color:var(--ink-dim);">${isLocal ? 'คลิกติ๊ก Death Saves ได้เลย' : 'synced from D&D Beyond'}</span></div>
              <div class="flex items-center justify-between text-xs">
                <span style="color:var(--ink-dim);">Success ${successPips}</span>
                <span style="color:var(--ink-dim);">Fail ${failPips}</span>
              </div>
            </div>`;
        }

        const spellSectionHtml = renderSpellSlotSection(char);
        const spellCastHtml = renderSpellCastSection(char);
        const familiarHtml = renderFamiliarSection(char);
        const fateDiceHtml = renderFateDiceSection(char);
        const heldHandsHtml = renderHeldHandsSection(char);
        const turnEconHtml = renderTurnEconomyBar(char);
        const acOverride = getAcOverride(char.id);
        const baseDisplayAc = acOverride !== null ? acOverride : char.ac;
        const speedOverride = getSpeedOverride(char.id);
        const displaySpeed = speedOverride !== null ? speedOverride : (char.speed || 30);
        const hasShieldBuff = !!shieldBuffMap[String(char.id)];
        const displayAc = hasShieldBuff ? (Number(baseDisplayAc) || 0) + 5 : baseDisplayAc;
        const shieldBannerHtml = hasShieldBuff ? `
          <button type="button" onclick="toggleArcaneShield('${char.id}', false)" class="arcane-shield-pill mb-3" title="คลิกเพื่อปิดโล่เวท Shield (+5 AC)">
            <span class="inline-flex items-center gap-1.5">${dndIco('shield', 13)} ARCANE SHIELD (+5 AC)</span>
            <span class="text-[10px] opacity-80">✕ ปิด</span>
          </button>` : '';
        const isCritical = hpPercent > 0 && hpPercent <= 25 && !isDown;

        return `
        <div class="char-card card p-5 ${animClass} ${isCritical ? 'is-critical' : ''} ${hasShieldBuff ? 'has-arcane-shield' : ''} ${cardStateClass}" draggable="true" data-char-id="${char.id}" data-hp-delta="${hpDelta}"
            style="border-left-color: ${accentColor};"
            ondragstart="handleDragStart(event, '${char.id}')" ondragend="handleDragEnd(event)"
            ondragover="handleDragOver(event)" ondragleave="handleDragLeave(event)" ondrop="handleDrop(event, '${char.id}')">
            ${flashOverlay}
            ${skullBurst}
            ${reviveSparkle}
            ${downOrDeadBanner}
            <div class="flex items-start justify-between gap-2 mb-3 char-avatar-block">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                    <div class="w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm overflow-hidden shrink-0"
                         style="background:#1c120a; border:2px solid var(--gold); color:var(--gold);">
                        ${avatar}
                    </div>
                    <div class="min-w-0 flex-1">
                        <h2 class="heading font-bold text-base leading-tight truncate" title="${escHtml(char.name)}" style="color:var(--ink);">${escHtml(char.name)}</h2>
                        <p class="text-xs mt-0.5 leading-snug break-words" style="color:var(--ink-dim);">${escHtml(char.classSummary || `${char.class} · Lv ${char.level}`)}</p>
                    </div>
                </div>
                <button onclick="hideCard('${char.id}')" class="icon-btn shrink-0" title="ซ่อนการ์ดนี้">${ICON_EYE_OFF}</button>
            </div>

            <div class="flex items-center gap-2 mb-4">
                <button onclick="openActionSheetModal('${char.id}')" class="btn btn-arcane px-2.5 py-1 text-[11px] inline-flex items-center gap-1" title="ดู Action / Bonus Action / Reaction และไอเท็มที่ใช้ได้">${dndIco('book', 12)} Actions</button>
                <button onclick='openStatModal("savingThrows", ${JSON.stringify(char).replace(/'/g, "&apos;")})' class="card-icon-btn" title="Saving Throws (คลิกทอยได้)">${dndIco('shield', 15)}</button>
                <button onclick='openStatModal("abilityChecks", ${JSON.stringify(char).replace(/'/g, "&apos;")})' class="card-icon-btn" title="Ability Checks (คลิกทอยได้)">${dndIco('target', 15)}</button>
                <button onclick='openOriginSidebar(${JSON.stringify(char).replace(/'/g, "&apos;")})' class="card-icon-btn" title="Where are you from">${dndIco('scroll', 15)}</button>
                ${window.__dataMode === 'local' ? `<button onclick="window.CharBuilder && window.CharBuilder.open('${char.id}')" class="card-icon-btn ml-auto" title="แก้ไขชีทตัวละคร / Level Up / เวท / ไอเท็ม">${dndIco('edit', 14)}</button>` : ''}
            </div>

            <div class="flex justify-between items-end mb-1.5">
                <span class="text-xs flex items-center gap-1" style="color:var(--ink-dim);">${dndIco('heart', 13)} HP</span>
                <span ${window.__dataMode === 'local' ? `onclick="editLocalHp('${char.id}')" style="color:var(--ink);cursor:pointer;text-decoration:underline dotted;" title="คลิกเพื่อพิมพ์ HP ตรงๆ (เช่น 35 หรือ -8 หรือ +10)"` : `style="color:var(--ink);"`} class="mono font-bold text-base">${char.hp} <span class="text-xs font-normal" style="color:var(--ink-dim);">/ ${char.maxHp}${char.tempHp > 0 ? ` (+${char.tempHp})` : ''}</span></span>
            </div>
            <div class="hp-track ${window.__dataMode === 'local' ? 'mb-2' : 'mb-4'}"><div class="hp-fill ${fillClass}" style="width:${Math.max(0, hpPercent)}%"></div></div>
            ${window.__dataMode === 'local' ? `
            <div class="flex items-center justify-between gap-1 mb-3">
              <div class="flex items-center gap-1">
                <button type="button" onclick="localAdjustHp('${char.id}', -5)" class="btn-ghost px-1.5 py-0.5 text-[10px] mono font-bold" style="color:var(--rose);">-5</button>
                <button type="button" onclick="localAdjustHp('${char.id}', -1)" class="btn-ghost px-1.5 py-0.5 text-[10px] mono font-bold" style="color:var(--rose);">-1</button>
                <button type="button" onclick="localAdjustHp('${char.id}', 1)" class="btn-ghost px-1.5 py-0.5 text-[10px] mono font-bold" style="color:#047857;">+1</button>
                <button type="button" onclick="localAdjustHp('${char.id}', 5)" class="btn-ghost px-1.5 py-0.5 text-[10px] mono font-bold" style="color:#047857;">+5</button>
              </div>
              <button type="button" onclick="openLocalConditionPicker('${char.id}')" class="btn-ghost px-1.5 py-0.5 text-[10px]" title="เพิ่ม/ลบ Condition 5e">+ Cond</button>
            </div>` : ''}
            ${deathSaveSection}
            <div class="grid grid-cols-3 gap-1.5 text-center mb-3 stat-strip" style="${hasShieldBuff ? 'border-color:#0ea5e9; background:rgba(14,165,233,0.1);' : ''}">
                <div class="flex flex-col relative">
                    <div class="flex items-center justify-center gap-1">
                        <div class="mono font-bold" style="color:${hasShieldBuff ? '#0284c7' : 'var(--ink)'};">${displayAc}${hasShieldBuff ? '<span class="text-[10px] ml-0.5" style="color:#0ea5e9;">(+5)</span>' : ''}</div>
                        <button onclick="editAc('${char.id}', ${char.ac})" class="icon-btn" style="width:16px;height:16px;font-size:10px;" title="แก้ AC เอง">${ICON_EDIT}</button>
                    </div>
                    <div class="text-[10px] uppercase" style="color:var(--ink-dim);">AC${acOverride !== null ? ' <span title="ตั้งค่าเอง ไม่ใช้ค่าคำนวณอัตโนมัติ" style=\'color:var(--arcane-bright);\'>✍️</span>' : ''}</div>
                </div>
                <div class="flex flex-col relative">
                    <div class="flex items-center justify-center gap-1">
                        <div class="mono font-bold" style="color:var(--ink);">${displaySpeed}<span class="text-[10px] font-normal ml-0.5" style="color:var(--ink-dim);">ft</span></div>
                        <button onclick="editSpeed('${char.id}', ${char.speed || 30})" class="icon-btn" style="width:16px;height:16px;font-size:10px;" title="แก้ Speed เอง">${ICON_EDIT}</button>
                    </div>
                    <div class="text-[10px] uppercase" style="color:var(--ink-dim);">SPEED${speedOverride !== null ? ' <span title="ตั้งค่าเอง ไม่ใช้ค่าอัตโนมัติ" style=\'color:var(--arcane-bright);\'>✍️</span>' : ''}</div>
                </div>
                <div class="flex flex-col"><div class="mono font-bold" style="color:var(--ink);">${char.gold}</div><div class="text-[10px] uppercase" style="color:var(--ink-dim);">GOLD</div></div>
            </div>
            ${shieldBannerHtml}
            <div>${turnEconHtml}</div>
            <div>${heldHandsHtml}</div>
            <div>${fateDiceHtml}</div>
            <div>${familiarHtml}</div>
            <div>${spellCastHtml}</div>
            <div>${spellSectionHtml}</div>

            <div class="flex flex-wrap gap-1 mb-4 min-h-[20px]">${conditionsHtml}</div>
            <button onclick="toggleInventory('${char.id}')" class="btn w-full py-2 flex items-center justify-center gap-2 text-sm">
                ${ICON_INVENTORY} <span id="btn-text-${char.id}">${btnLabel}</span>
            </button>
            <div id="inv-${char.id}" class="${invDisplayClass} mt-4 pt-3 border-t max-h-48 overflow-y-auto" style="border-color:var(--border);">
                ${inventoryListHtml}
            </div>
        </div>`;
      }).join('');

      grid.innerHTML = htmlString;
      if (grid.classList.contains('fit-all')) updateFitAllColumnCount();
      if (typeof renderDdbPartyTreasury === 'function') renderDdbPartyTreasury();

      // สร้างเลขดาเมจ/ฮีลลอยขึ้นเหนือการ์ดที่ HP เปลี่ยน
      grid.querySelectorAll('.char-card[data-hp-delta]').forEach(cardEl => {
        const delta = parseInt(cardEl.getAttribute('data-hp-delta'), 10) || 0;
        if (delta === 0) return;
        const span = document.createElement('span');
        span.className = `float-number ${delta < 0 ? 'dmg' : 'heal'}`;
        span.textContent = delta < 0 ? `${delta}` : `+${delta}`;
        cardEl.appendChild(span);
        setTimeout(() => span.remove(), 1200);
      });

      // ล้าง class แอนิเมชันหลังเล่นจบ ป้องกันเล่นซ้ำตอน re-render โดยไม่มีการเปลี่ยน HP จริง
      setTimeout(() => {
        document.querySelectorAll('.card-hit, .card-heal').forEach(el => el.classList.remove('card-hit', 'card-heal'));
      }, 1200);
    }

    function toggleInventory(charId) {
      const invContainer = document.getElementById(`inv-${charId}`);
      const btnText = document.getElementById(`btn-text-${charId}`);
      if (openInventories.has(charId)) {
        invContainer.classList.add('hidden'); btnText.innerText = 'Show inventory'; openInventories.delete(charId);
      } else {
        invContainer.classList.remove('hidden'); btnText.innerText = 'Hide inventory'; openInventories.add(charId);
      }
    }

    // ============================================================
    // Saving Throws / Ability Checks popup
    // ============================================================
    window.__statRollAdvMode = 'normal'; // 'normal' | 'adv' | 'disadv'
    function setStatRollAdvMode(mode) {
      window.__statRollAdvMode = ['adv', 'disadv'].includes(mode) ? mode : 'normal';
      document.querySelectorAll('.stat-adv-btn').forEach(btn => {
        const active = btn.getAttribute('data-mode') === window.__statRollAdvMode;
        btn.classList.toggle('btn-violet', active);
        btn.classList.toggle('btn-ghost', !active);
      });
    }
    function rollCharacterCheck(charName, checkLabel, modifier) {
      if (!window.__room) { openRoomModal(); return; }
      const advMode = window.__statRollAdvMode === 'normal' ? null : window.__statRollAdvMode;
      const tag = advMode === 'adv' ? ' (ADV)' : (advMode === 'disadv' ? ' (DISADV)' : '');
      socket.emit('roll_dice', {
        roller: charName,
        sides: 20,
        count: 1,
        modifier: parseInt(modifier, 10) || 0,
        label: `${checkLabel}${tag}`,
        advMode
      });
    }

    function openStatModal(kind, char) {
      const backdrop = document.getElementById('stat-modal-backdrop');
      const title = document.getElementById('stat-modal-title');
      const body = document.getElementById('stat-modal-body');
      window.__statModalBackAction = null;
      const box = backdrop.querySelector('.modal-box');
      if (box) box.style.maxWidth = '500px';

      const safeName = escHtml(char.name).replace(/'/g, "\\'");
      const advBar = `
        <div class="flex items-center justify-between gap-2 px-4 py-2.5 border-b" style="border-color:var(--border); background:var(--bg-inset);">
          <span class="text-[11px] font-bold" style="color:var(--ink-dim);">คลิกแถวเพื่อทอย d20 ทันที</span>
          <div class="flex items-center gap-1">
            <button type="button" data-mode="normal" onclick="setStatRollAdvMode('normal')" class="btn stat-adv-btn ${window.__statRollAdvMode === 'normal' ? 'btn-violet' : 'btn-ghost'} px-2 py-0.5 text-[10px]">Normal</button>
            <button type="button" data-mode="adv" onclick="setStatRollAdvMode('adv')" class="btn stat-adv-btn ${window.__statRollAdvMode === 'adv' ? 'btn-violet' : 'btn-ghost'} px-2 py-0.5 text-[10px]">ADV</button>
            <button type="button" data-mode="disadv" onclick="setStatRollAdvMode('disadv')" class="btn stat-adv-btn ${window.__statRollAdvMode === 'disadv' ? 'btn-violet' : 'btn-ghost'} px-2 py-0.5 text-[10px]">DISADV</button>
          </div>
        </div>`;

      if (kind === 'savingThrows') {
        title.innerHTML = `${dndIco('shield', 16)} ${escHtml(char.name)} · Saving Throws`;
        const abilities = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
        body.innerHTML = advBar + abilities.map(ab => {
          const st = (char.savingThrows && char.savingThrows[ab]) || { modifier: 0, proficient: false };
          const abTitle = ab.charAt(0).toUpperCase() + ab.slice(1);
          return `
            <div class="stat-row cursor-pointer hover:opacity-85" onclick="rollCharacterCheck('${safeName}', '${abTitle} Save', ${st.modifier})" title="คลิกเพื่อทอย ${abTitle} Saving Throw">
              <span style="color:var(--ink);"><span class="prof-dot ${st.proficient ? 'on' : ''}"></span>${abTitle}</span>
              <span class="mono font-bold inline-flex items-center gap-1.5" style="color:var(--ink);">${formatInitBonus(st.modifier)} <span class="text-[10px]" style="color:var(--violet);">d20</span></span>
            </div>`;
        }).join('');
      } else {
        title.innerHTML = `${dndIco('target', 16)} ${escHtml(char.name)} · Ability Checks`;
        const skills = char.abilityChecks || [];
        body.innerHTML = advBar + skills.map(sk => {
          const safeLbl = escHtml(sk.label).replace(/'/g, "\\'");
          return `
            <div class="stat-row cursor-pointer hover:opacity-85" onclick="rollCharacterCheck('${safeName}', '${safeLbl}', ${sk.modifier})" title="คลิกเพื่อทอย ${escHtml(sk.label)}">
              <span style="color:var(--ink);">
                <span class="prof-dot ${sk.expertise ? 'expert' : (sk.proficient ? 'on' : '')}"></span>${escHtml(sk.label)}
                <span class="text-xs" style="color:var(--ink-dim);"> (${sk.ability.slice(0,3).toUpperCase()})</span>
              </span>
              <span class="mono font-bold inline-flex items-center gap-1.5" style="color:var(--ink);">${formatInitBonus(sk.modifier)} <span class="text-[10px]" style="color:var(--violet);">d20</span></span>
            </div>`;
        }).join('');
      }

      backdrop.classList.remove('hidden');
    }
    function closeStatModal() {
      if (typeof __statModalBackAction === 'function') {
        const goBack = __statModalBackAction;
        __statModalBackAction = null;
        goBack();
        return;
      }
      __prepModalCharId = null;
      const backdrop = document.getElementById('stat-modal-backdrop');
      if (backdrop) {
        const box = backdrop.querySelector('.modal-box');
        if (box) box.style.maxWidth = '';
        backdrop.classList.add('hidden');
      }
    }

    // ============================================================
    // Origin sidebar ("Where are you from")
    // ============================================================
    function openOriginSidebar(char) {
      const body = document.getElementById('origin-sidebar-body');
      const o = char.origin || {};
      body.innerHTML = `
        <div class="mb-5">
          <div class="text-xs uppercase mb-1" style="color:var(--ink-dim);">Character</div>
          <div class="heading text-lg" style="color:var(--ink);">${char.name}</div>
        </div>
        <div class="mb-5">
          <div class="text-xs uppercase mb-1" style="color:var(--ink-dim);">Race</div>
          <div style="color:var(--arcane-bright);">${o.race || 'Unknown'}</div>
        </div>
        <div class="mb-5">
          <div class="text-xs uppercase mb-1" style="color:var(--ink-dim);">Background</div>
          <div style="color:var(--violet-bright);">${o.background || 'Unknown'}</div>
        </div>
        <div class="mb-5">
          <div class="text-xs uppercase mb-1" style="color:var(--ink-dim);">Alignment</div>
          <div style="color:var(--gold);">${o.alignment || 'Unknown'}</div>
        </div>
        ${o.backstory ? `<div class="mb-5">
          <div class="text-xs uppercase mb-1" style="color:var(--ink-dim);">Notes</div>
          <div class="text-sm leading-relaxed" style="color:var(--ink);">${o.backstory}</div>
        </div>` : ''}
      `;
      document.getElementById('origin-sidebar').classList.add('open');
      document.getElementById('origin-backdrop').classList.add('open');
    }
    function closeOriginSidebar() {
      document.getElementById('origin-sidebar').classList.remove('open');
      document.getElementById('origin-backdrop').classList.remove('open');
    }

    // ============================================================
    // 📖 Action / Bonus Action / Reaction & Special Items Cheat Sheet Modal
    // ============================================================
    function rollFromAbilitySheet(roller, sides, count, modifier, label) {
      if (!window.__room) { openRoomModal(); return; }
      socket.emit('roll_dice', { roller, sides, count, modifier, label });
    }

    function openActionSheetModal(charId) {
      const chars = window.__lastCharacters || [];
      let targetChar = null;
      if (charId) {
        targetChar = chars.find(c => String(c.id) === String(charId));
      }
      if (!targetChar && chars.length > 0) {
        targetChar = chars[0];
      }
      if (!targetChar && window.CharacterAbilities && window.CharacterAbilities.CHARACTER_SHEETS.length > 0) {
        const first = window.CharacterAbilities.CHARACTER_SHEETS[0];
        targetChar = { id: first.match, name: first.displayName, classSummary: first.subtitle, inventoryDetails: [] };
      }
      if (!targetChar) return;

      renderActionSheetTabs(chars, targetChar);
      renderActionSheetContent(targetChar);
      document.getElementById('action-sheet-backdrop').classList.remove('hidden');
    }

    function closeActionSheetModal() {
      document.getElementById('action-sheet-backdrop').classList.add('hidden');
    }

    function renderActionSheetTabs(chars, activeChar) {
      const tabsEl = document.getElementById('action-sheet-tabs');
      if (!tabsEl) return;
      const list = chars.length > 0
        ? chars
        : (window.CharacterAbilities ? window.CharacterAbilities.CHARACTER_SHEETS.map(s => ({ id: s.match, name: s.displayName })) : []);

      tabsEl.innerHTML = list.map(c => {
        const isActive = String(c.id) === String(activeChar.id) || String(c.name) === String(activeChar.name);
        return `<button onclick="openActionSheetModal('${String(c.id).replace(/'/g, "\\'")}')" class="btn ${isActive ? 'btn-arcane' : ''} px-3 py-1 text-xs">${c.name}</button>`;
      }).join('');
    }

    function lookupTraitThai(name, rawDesc) {
      if (window.__descLang === 'en') return rawDesc || '';
      const db = (window.CharacterAbilities && window.CharacterAbilities.TRAIT_TH_DB) || {};
      const key = String(name || '').trim().toLowerCase();
      if (db[key]) return db[key];
      // เช็กชื่อก่อนเครื่องหมาย · (เช่น "Criminal / Spy · Criminal Contact")
      const baseKey = key.split('·')[0].trim();
      if (db[baseKey]) return db[baseKey];
      if (rawDesc && __clientSpellThCache[rawDesc]) return __clientSpellThCache[rawDesc];
      return rawDesc || '';
    }

    function renderActionSheetContent(char) {
      window.__activeActionSheetChar = char;
      const body = document.getElementById('action-sheet-body');
      const titleEl = document.getElementById('action-sheet-title');
      if (!body || !window.CharacterAbilities) return;

      const sheet = window.CharacterAbilities.findSheetForChar(char);
      if (titleEl) {
        titleEl.innerHTML = `${dndIco('book', 18)} ${sheet.displayName} <span class="text-xs font-normal" style="color:var(--ink-dim);">· ${char.classSummary || sheet.subtitle}</span>`;
      }

      const esc = (s) => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      const renderList = (items, emptyText) => {
        if (!items || items.length === 0) return `<div class="text-xs" style="color:var(--ink-dim);">${emptyText}</div>`;
        return items.map(it => {
          const rollHtml = it.rollBtn
            ? `<div class="mt-2"><button onclick="rollFromAbilitySheet('${esc(sheet.displayName).replace(/'/g, "\\'")}', ${it.rollBtn.sides}, ${it.rollBtn.count}, ${it.rollBtn.modifier}, '${esc(it.rollBtn.label).replace(/'/g, "\\'")}')" class="btn btn-arcane px-2.5 py-1 text-[11px] inline-flex items-center gap-1">${dndIco('d20', 12)} ทอย ${it.rollBtn.count}d${it.rollBtn.sides}</button></div>`
            : '';
          return `
            <div class="action-item-card p-2.5">
              <div class="flex items-start justify-between gap-2 mb-1">
                <strong class="text-xs leading-snug" style="color:var(--ink);">${esc(it.name)}</strong>
                ${it.tag ? `<span class="badge" style="font-size:9px;padding:1px 6px;color:var(--ink-dim);">${esc(it.tag)}</span>` : ''}
              </div>
              <p class="text-xs leading-relaxed" style="color:var(--ink-dim);">${esc(it.desc)}</p>
              ${rollHtml}
            </div>`;
        }).join('');
      };

      const tinkerHtml = sheet.tinkerArm ? `
        <div class="action-col p-4 space-y-3" style="border-color:var(--gold);">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="heading text-sm flex items-center gap-1.5" style="color:var(--arcane);">${dndIco('gear', 15)} แขนกลประดิษฐ์ (Tinker's Arm · Homebrew)</div>
              <div class="text-[11px] mt-0.5" style="color:var(--ink-dim);">Bonus Action → ทอย 1d6 วัดดวง (3 ครั้ง / Long Rest)</div>
            </div>
            <button onclick="rollFromAbilitySheet('Calder', 6, 1, 0, 'Tinker Arm (1d6)')" class="btn btn-arcane px-3 py-1.5 text-xs inline-flex items-center gap-1.5">${dndIco('d20', 13)} ทอย 1d6 แขนกล</button>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
            ${sheet.tinkerArm.table.map(row => `
              <div class="action-item-card p-2.5" style="border-left:4px solid ${row.bad ? 'var(--rose)' : 'var(--emerald)'};">
                <div class="flex items-center justify-between gap-2 mb-1">
                  <span class="mono font-bold text-xs" style="color:${row.bad ? 'var(--rose)' : 'var(--emerald)'};">d6 = ${row.d6} · ${esc(row.title)}</span>
                  <span class="badge" style="font-size:9px;padding:1px 6px;color:${row.bad ? 'var(--rose)' : 'var(--emerald)'};border-color:${row.bad ? 'var(--rose)' : 'var(--emerald)'};">${row.bad ? 'ผลร้าย' : 'ผลดี'}</span>
                </div>
                <p class="text-xs leading-relaxed" style="color:var(--ink-dim);">${esc(row.desc)}</p>
              </div>
            `).join('')}
          </div>
          <ul class="text-[11px] space-y-1 pl-4 list-disc" style="color:var(--ink-dim);">
            ${sheet.tinkerArm.rules.map(r => `<li>${esc(r)}</li>`).join('')}
          </ul>
        </div>` : '';

      const itemsHtml = (sheet.detectedItems && sheet.detectedItems.length > 0) ? `
        <div class="action-col p-3.5 space-y-2">
          <div class="action-col-head text-xs uppercase font-bold tracking-wider flex items-center gap-1.5" style="color:var(--violet);">
            ${dndIco('sparkle', 13)} ไอเท็มพิเศษ &amp; ของเวทที่ใช้งานได้ (Synced from D&amp;D Beyond)
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
            ${sheet.detectedItems.map(it => `
              <div class="action-item-card p-2.5">
                <div class="flex items-center justify-between gap-2 mb-1">
                  <strong class="text-xs" style="color:var(--ink);">${esc(it.name)}</strong>
                  <span class="badge" style="font-size:9px;padding:1px 6px;color:var(--violet);border-color:var(--violet);">${esc(it.tag || it.cost || 'Item')}</span>
                </div>
                <p class="text-xs leading-relaxed" style="color:var(--ink-dim);">${esc(it.desc)}</p>
              </div>
            `).join('')}
          </div>
        </div>` : '';

      // Feats จริงจาก D&D Beyond + Class/Homebrew Specials (แปลไทยเป็น Base, สลับ EN ได้จากปุ่ม TH/EN ด้านบน)
      const pendingTranslateTexts = [];
      const prepDesc = (name, rawDesc, fallbackTh) => {
        const out = lookupTraitThai(name, rawDesc);
        if (window.__descLang === 'th' && rawDesc && out === rawDesc && !/[\u0E00-\u0E7F]/.test(rawDesc)) {
          pendingTranslateTexts.push(rawDesc);
        }
        return out || fallbackTh;
      };

      // แยก FEATS ที่ตัวละครเลือกมาโดยเฉพาะ (พร้อม Tag ที่มา เช่น Lv.1 Variant Human / Lv.4 Feat)
      const raceStr = String((char.origin && char.origin.race) || '');
      const isVarHuman = /variant\s*human/i.test(raceStr);
      const ddbFeats = Array.isArray(char.feats) ? char.feats.map((f, idx) => {
        let tag = f.sourceTag || 'Feat · DDB';
        if (tag === 'Feat · DDB') {
          if (/hero'?s journey|dark bargain/i.test(f.name || '')) tag = 'Campaign Boon';
          else if (isVarHuman && idx === 0) tag = 'Lv.1 Variant Human';
          else tag = 'Lv.4 Feat';
        }
        return {
          name: f.name,
          tag,
          desc: prepDesc(f.name, f.desc, 'ดึงอัตโนมัติจากชีต D&D Beyond')
        };
      }) : [];

      // เฉพาะ Xin Zhao ที่มีทั้ง Great Weapon Master และ Polearm Master (กันตกหล่นถ้าใน DDB ใส่ไม่ครบ)
      if (/xin zhao/i.test(char.name || '') || String(char.id) === '157476494') {
        const hasPam = ddbFeats.some(f => /polearm master/i.test(f.name || ''));
        if (!hasPam) {
          ddbFeats.push({
            name: 'Polearm Master',
            tag: 'Lv.1 Variant Human',
            desc: prepDesc('Polearm Master', 'Bonus Action butt-end strike (1d4 + STR) and Reaction strike when enemies enter your reach.', '')
          });
        }
      }

      // กรองไม่ให้ Class Traits ไปซ้ำกับช่อง Feat ด้านบน
      const classTraits = (sheet.specials || []).filter(sp => !/^feat:/i.test(String(sp.name || '').trim()));

      // Background & Racial Traits จริงจาก D&D Beyond
      const bgInfo = char.backgroundInfo || {};
      const bgCards = [];
      if (bgInfo.name && bgInfo.name !== 'Unknown') {
        const bgTitle = bgInfo.featureName ? `${bgInfo.name} · ${bgInfo.featureName}` : bgInfo.name;
        bgCards.push({
          name: bgTitle,
          tag: 'Background · LIVE DDB',
          desc: prepDesc(bgInfo.name, bgInfo.featureDesc, `ภูมิหลังของตัวละคร: ${bgInfo.name}`)
        });
      } else if (char.origin && char.origin.background && char.origin.background !== 'Unknown') {
        bgCards.push({
          name: char.origin.background,
          tag: 'Background · LIVE DDB',
          desc: prepDesc(char.origin.background, '', `ภูมิหลังของตัวละคร: ${char.origin.background}`)
        });
      }
      const racialCards = Array.isArray(char.racialTraits) ? char.racialTraits.map(rt => ({
        name: rt.name,
        tag: `${(char.origin && char.origin.race) || 'Race'} · DDB`,
        desc: prepDesc(rt.name, rt.desc, 'ความสามารถประจำเผ่าพันธุ์จาก D&D Beyond')
      })) : [];
      const allBgAndRace = [...bgCards, ...racialCards];

      // ถ้ายังมีคำอธิบาย D&D Beyond อื่นๆ ที่ไม่อยู่ในพจนานุกรมไทย ให้แปลผ่าน /api/translate-th อัตโนมัติแล้วรีเฟรช
      if (pendingTranslateTexts.length > 0 && window.__descLang === 'th') {
        const uniquePending = [...new Set(pendingTranslateTexts)].slice(0, 6);
        Promise.all(uniquePending.map(txt =>
          fetch('/api/translate-th', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: txt })
          }).then(r => r.json()).then(d => {
            if (d && d.translated && !d.fallback) __clientSpellThCache[txt] = d.translated;
          }).catch(() => {})
        )).then(() => {
          if (window.__activeActionSheetChar === char && window.__descLang === 'th' && !document.getElementById('action-sheet-backdrop')?.classList.contains('hidden')) {
            renderActionSheetContent(char);
          }
        });
      }

      const std = window.CharacterAbilities.STANDARD_DND_ACTIONS || { actions: [], other: [] };
      const standardHtml = `
        <details class="action-col p-3.5" style="border-top:3px solid var(--border-strong);">
          <summary class="cursor-pointer select-none action-col-head text-xs uppercase font-bold tracking-wider flex items-center justify-between gap-2" style="color:var(--ink);">
            <span class="inline-flex items-center gap-1.5">${dndIco('book', 14)} ท่าพื้นฐาน D&amp;D 5e ที่ทุกคนทำได้ (Ready, Dodge, Dash, Help, Hide, Study ฯลฯ)</span>
            <span class="badge" style="font-size:9px;padding:1px 7px;color:var(--ink-dim);">คลิกเปิด / ปิด</span>
          </summary>
          <div class="mt-3 space-y-3">
            <div>
              <div class="text-[11px] font-bold uppercase tracking-wider mb-1.5" style="color:var(--rose);">Standard Actions (ใช้ 1 Action)</div>
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                ${renderList(std.actions, '')}
              </div>
            </div>
            <div>
              <div class="text-[11px] font-bold uppercase tracking-wider mb-1.5" style="color:var(--arcane);">Bonus Action · Reaction · Movement · Free</div>
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                ${renderList(std.other, '')}
              </div>
            </div>
          </div>
        </details>`;

      body.innerHTML = `
        ${sheet.note ? `<div class="p-3 rounded text-xs font-medium" style="background:var(--surface-inset); border:1.5px solid var(--gold); color:var(--ink);">${esc(sheet.note)}</div>` : ''}

        <!-- แถว 1: Action / Bonus Action / Reaction -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          <div class="action-col p-3.5 space-y-2" style="border-top:4px solid var(--rose);">
            <div class="action-col-head text-xs uppercase font-bold tracking-wider flex items-center gap-1.5" style="color:var(--rose);">
              ${dndIco('swords', 14)} ACTION (แอคชั่นหลัก)
            </div>
            ${renderList(sheet.actions, 'ไม่มีรายการ')}
          </div>

          <div class="action-col p-3.5 space-y-2" style="border-top:4px solid var(--gold);">
            <div class="action-col-head text-xs uppercase font-bold tracking-wider flex items-center gap-1.5" style="color:var(--arcane);">
              ${dndIco('bolt', 14)} BONUS ACTION (โบนัสแอคชั่น)
            </div>
            ${renderList(sheet.bonusActions, 'ไม่มีรายการ')}
          </div>

          <div class="action-col p-3.5 space-y-2" style="border-top:4px solid #2b6cb0;">
            <div class="action-col-head text-xs uppercase font-bold tracking-wider flex items-center gap-1.5" style="color:#2b6cb0;">
              ${dndIco('shield', 14)} REACTION (รีแอคชั่น)
            </div>
            ${renderList(sheet.reactions, 'ไม่มีรายการ')}
          </div>
        </div>

        <!-- แถว 2: ช่อง FEAT แยกชัดเจน พร้อม Tag ที่มา (Lv.1 Variant Human / Lv.4 Feat) -->
        <div class="action-col p-3.5 space-y-2" style="border-top:4px solid var(--gold);">
          <div class="action-col-head text-xs uppercase font-bold tracking-wider flex items-center gap-1.5" style="color:var(--arcane);">
            ${dndIco('sparkle', 14)} FEATS ประจำตัว (${ddbFeats.length} รายการ · แยกตามแหล่งที่มา)
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
            ${renderList(ddbFeats, 'ยังไม่ได้เลือก Feat ใน D&D Beyond')}
          </div>
        </div>

        <!-- แถว 3: Class Traits & Passives + Background & Racial Traits -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <div class="action-col p-3.5 space-y-2" style="border-top:4px solid var(--emerald);">
            <div class="action-col-head text-xs uppercase font-bold tracking-wider flex items-center gap-1.5" style="color:var(--emerald);">
              ${dndIco('shield', 14)} CLASS TRAITS &amp; PASSIVES (สกิลติดตัวประจำคลาส)
            </div>
            ${renderList(classTraits, 'ไม่มีรายการเพิ่มเติม')}
          </div>

          <div class="action-col p-3.5 space-y-2" style="border-top:4px solid var(--violet);">
            <div class="action-col-head text-xs uppercase font-bold tracking-wider flex items-center gap-1.5" style="color:var(--violet);">
              ${dndIco('scroll', 14)} BACKGROUND &amp; RACIAL TRAITS (ภูมิหลัง &amp; เผ่าพันธุ์)
            </div>
            ${renderList(allBgAndRace, 'รอ sync ข้อมูล Background จาก D&D Beyond')}
          </div>
        </div>

        ${tinkerHtml}

        ${itemsHtml}

        ${standardHtml}
      `;
    }

    // ============================================================
    // Manual AC override (ซิงค์ทุกคนในห้องเดียวกัน + จำใน localStorage)
    // ============================================================
    let acOverrideMap = {};
    function getAcOverrideKey(charId) { return `dm-dashboard-ac-override-${charId}`; }
    function getAcOverride(charId) {
      const id = String(charId);
      if (Object.prototype.hasOwnProperty.call(acOverrideMap, id)) {
        const n = parseInt(acOverrideMap[id], 10);
        return Number.isFinite(n) ? n : null;
      }
      const raw = localStorage.getItem(getAcOverrideKey(id));
      if (raw === null || raw === '') return null;
      const n = parseInt(raw, 10);
      return Number.isFinite(n) ? n : null;
    }
    function editAc(charId, autoAc) {
      const id = String(charId);
      const current = getAcOverride(id);
      const input = prompt(`ใส่ค่า AC ที่ถูกต้องของตัวละครนี้\n(ค่าที่คำนวณอัตโนมัติ: ${autoAc})\nเว้นว่างไว้แล้วกด OK เพื่อกลับไปใช้ค่าอัตโนมัติ`, current !== null ? String(current) : String(autoAc));
      if (input === null) return; // ยกเลิก
      const trimmed = input.trim();
      let val = null;
      if (trimmed === '') {
        delete acOverrideMap[id];
        localStorage.removeItem(getAcOverrideKey(id));
      } else {
        const n = parseInt(trimmed, 10);
        if (!Number.isFinite(n)) { alert('กรุณาใส่ตัวเลข'); return; }
        val = n;
        acOverrideMap[id] = n;
        localStorage.setItem(getAcOverrideKey(id), String(n));
      }
      if (window.__room) {
        socket.emit('ac_override_update', { charId: id, ac: val });
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }
    socket.on('ac_overrides_init', (serverMap) => {
      if (serverMap && typeof serverMap === 'object') {
        acOverrideMap = { ...serverMap };
        Object.entries(acOverrideMap).forEach(([cid, val]) => {
          if (Number.isFinite(parseInt(val, 10))) {
            try { localStorage.setItem(getAcOverrideKey(cid), String(val)); } catch (e) {}
          }
        });
        if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
      }
    });

    // Manual Speed override (ซิงค์ทุกคนในห้องเดียวกัน + จำใน localStorage)
    let speedOverrideMap = {};
    function getSpeedOverrideKey(charId) { return `dm-dashboard-speed-override-${charId}`; }
    function getSpeedOverride(charId) {
      const id = String(charId);
      if (Object.prototype.hasOwnProperty.call(speedOverrideMap, id)) {
        const n = parseInt(speedOverrideMap[id], 10);
        return Number.isFinite(n) ? n : null;
      }
      const raw = localStorage.getItem(getSpeedOverrideKey(id));
      if (raw === null || raw === '') return null;
      const n = parseInt(raw, 10);
      return Number.isFinite(n) ? n : null;
    }
    function editSpeed(charId, autoSpeed) {
      const id = String(charId);
      const current = getSpeedOverride(id);
      const input = prompt(`ใส่ค่า Speed (ft.) ของตัวละครนี้\n(ค่าที่คำนวณอัตโนมัติ: ${autoSpeed} ft.)\nเว้นว่างไว้แล้วกด OK เพื่อกลับไปใช้ค่าอัตโนมัติ`, current !== null ? String(current) : String(autoSpeed));
      if (input === null) return;
      const trimmed = input.trim();
      let val = null;
      if (trimmed === '') {
        delete speedOverrideMap[id];
        localStorage.removeItem(getSpeedOverrideKey(id));
      } else {
        const n = parseInt(trimmed, 10);
        if (!Number.isFinite(n) || n < 0 || n > 300) { alert('กรุณาใส่ตัวเลข 0-300'); return; }
        val = n;
        speedOverrideMap[id] = n;
        localStorage.setItem(getSpeedOverrideKey(id), String(n));
      }
      if (window.__room) {
        socket.emit('speed_override_update', { charId: id, speed: val });
      }
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }
    socket.on('speed_overrides_init', (serverMap) => {
      if (serverMap && typeof serverMap === 'object') {
        speedOverrideMap = { ...serverMap };
        Object.entries(speedOverrideMap).forEach(([cid, val]) => {
          if (Number.isFinite(parseInt(val, 10))) {
            try { localStorage.setItem(getSpeedOverrideKey(cid), String(val)); } catch (e) {}
          }
        });
        if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
      }
    });

    // ============================================================
    // Manual Spell Slot tracker (ตั้งเองต่อตัวละคร ไม่ได้ sync จาก DDB)
    // ============================================================
    function getSpellKey(charId) { return `dm-dashboard-spellslots-${charId}`; }
    function getSpellConfig(charId) {
      try { return JSON.parse(localStorage.getItem(getSpellKey(charId))) || []; } catch { return []; }
    }
    function saveSpellConfig(charId, config) {
      localStorage.setItem(getSpellKey(charId), JSON.stringify(config));
    }
    function getSpellHiddenKey(charId) { return `dm-dashboard-spellslots-hidden-${charId}`; }
    function isSpellSectionHidden(charId, hasDdbSlots) {
      const stored = localStorage.getItem(getSpellHiddenKey(charId));
      // ถ้ามี Spell Slots จริงจาก D&D Beyond ให้เปิดแสดงให้อัตโนมัติเป็นค่าเริ่มต้น
      if (stored === null) return !hasDdbSlots;
      return stored === '1';
    }
    function toggleSpellSectionHidden(charId, hasDdbSlots) {
      const hidden = isSpellSectionHidden(charId, hasDdbSlots);
      localStorage.setItem(getSpellHiddenKey(charId), hidden ? '0' : '1');
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }

    function renderSpellSlotSection(char) {
      const manualConfig = getSpellConfig(char.id);
      const ddbSlots = Array.isArray(char.ddbSpellSlots) ? char.ddbSpellSlots : [];
      const hasDdbSlots = ddbSlots.length > 0;
      const usingDdb = manualConfig.length === 0 && hasDdbSlots;
      const config = usingDdb ? ddbSlots : manualConfig;

      // ถ้าเป็นคลาส Barbarian ให้แสดง RAGE SLOTS แทนช่อง Spell Slot!
      window.__prevSlotRemMap = window.__prevSlotRemMap || {};
      const barbMaxRages = getBarbarianMaxRages(char);
      if (barbMaxRages > 0 && !hasDdbSlots && manualConfig.length === 0) {
        const r = getCharRage(char);
        const rem = Math.max(0, r.max - r.used);
        const rageKey = `${char.id}-rage`;
        const prevRem = window.__prevSlotRemMap[rageKey];
        window.__prevSlotRemMap[rageKey] = rem;

        const pips = Array.from({ length: r.max }, (_, i) => {
          const isAvail = i < rem;
          let animCls = '';
          let delayStyle = '';
          if (prevRem !== undefined && rem < prevRem && i >= rem && i < prevRem) {
            animCls = 'pip-just-spent';
          } else if (prevRem !== undefined && rem > prevRem && i >= prevRem && i < rem) {
            animCls = 'pip-just-restored';
            delayStyle = `style="animation-delay:${(i - prevRem) * 110}ms;"`;
          }
          const isLocal = window.__dataMode === 'local';
          const clickAttr = isLocal ? `onclick="localToggleClassRes('${char.id}', 'rage', ${i})"` : '';
          return `<span ${clickAttr} class="rage-pip ${isAvail ? 'avail' : 'spent'} ${animCls}" style="cursor:${isLocal ? 'pointer' : 'default'};${delayStyle ? delayStyle.replace(/^style="|"$/g, '') : ''}" title="${isLocal ? (isAvail ? 'คลิกเพื่อเปิด RAGE!' : 'คลิกเพื่อคืน Rage Slot') : (isAvail ? 'พร้อมใช้งาน' : 'ใช้ไปแล้ว')}">${isAvail ? '✦' : ''}</span>`;
        }).join('');
        return `
          <div class="mb-4 p-2.5 rounded-lg rage-panel ${r.active ? 'is-raging' : ''}">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] uppercase font-bold inline-flex items-center gap-1" style="color:${r.active ? '#ff6a00' : 'var(--rose)'};">${dndIco('swords', 12)} RAGE SLOTS ${r.isLiveDdb ? '<span class="badge" style="font-size:9px;padding:1px 5px;color:var(--emerald);border-color:var(--emerald);">LIVE</span>' : ''}</span>
              <span class="mono text-xs font-bold" style="color:var(--rose);">${rem}/${r.max}</span>
            </div>
            <div class="flex items-center gap-1.5">${pips}</div>
          </div>`;
      }

      // ถ้าเป็นคลาส Fighter ให้แสดง ACTION SURGE & SECOND WIND SLOTS (LIVE จาก D&D Beyond)
      if (char.ddbFighter && (char.ddbFighter.actionSurge || char.ddbFighter.secondWind)) {
        const renderFighterRow = (label, slotObj, keySuffix, pipClass) => {
          if (!slotObj) return '';
          const rem = Math.max(0, slotObj.max - slotObj.used);
          const fKey = `${char.id}-fighter-${keySuffix}`;
          const prevRem = window.__prevSlotRemMap[fKey];
          window.__prevSlotRemMap[fKey] = rem;

          const pips = Array.from({ length: slotObj.max }, (_, i) => {
            const isAvail = i < rem;
            let animCls = '';
            let delayStyle = '';
            if (prevRem !== undefined && rem < prevRem && i >= rem && i < prevRem) {
              animCls = 'pip-just-spent';
            } else if (prevRem !== undefined && rem > prevRem && i >= prevRem && i < rem) {
              animCls = 'pip-just-restored';
              delayStyle = `style="animation-delay:${(i - prevRem) * 110}ms;"`;
            }
            const isLocal = window.__dataMode === 'local';
            const resKey = keySuffix === 'as' ? 'actionSurge' : 'secondWind';
            const clickAttr = isLocal ? `onclick="localToggleClassRes('${char.id}', '${resKey}', ${i})"` : '';
            return `<span ${clickAttr} class="fighter-pip ${pipClass} ${isAvail ? 'avail' : 'spent'} ${animCls}" style="cursor:${isLocal ? 'pointer' : 'default'};${delayStyle ? delayStyle.replace(/^style="|"$/g, '') : ''}" title="${isLocal ? `คลิกสลับใช้/คืน ${label}` : `${label} (${rem}/${slotObj.max})`}">${isAvail ? '✦' : ''}</span>`;
          }).join('');

          return `
            <div class="flex items-center justify-between gap-2 mb-1.5 last:mb-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[11px] font-semibold" style="color:var(--ink-dim); min-width:86px;">${label}</span>
                ${pips}
              </div>
              <span class="mono text-[11px] font-bold" style="color:${rem === 0 ? 'var(--rose)' : 'var(--arcane)'};">${rem}/${slotObj.max}</span>
            </div>`;
        };

        const xinCustomHtml = String(char.id) === XIN_ZHAO_CHAR_ID ? `
          <div class="mt-2.5 pt-2.5 border-t" style="border-color:var(--border);">
            <div class="flex items-center justify-between mb-1.5">
              <span class="text-[10px] uppercase font-bold tracking-wider" style="color:var(--arcane);">Xin Zhao Skills (คลิกสลับใช้/คืน)</span>
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <button type="button" onclick="rollFromAbilitySheet('Xin Zhao', 4, 1, 3, 'Passive Attack Heal')" class="xin-skill-btn is-passive" title="Passive Attack (3 ฮิต): CON Save ไม่ผ่าน Knock Up Speed=0 + ฮีล 1d4+3 (คลิกเพื่อทอยฮีล!)">
                <img src="/assets/xin-passive.png" alt="Passive" class="xin-skill-img" />
                <span class="xin-skill-key">P</span>
                <span class="xin-skill-label">3-Hit</span>
              </button>
              <button type="button" onclick="toggleXinSkill('dashUsed')" class="xin-skill-btn ${xinSkillState.dashUsed ? 'is-used' : 'is-ready'}" title="Dash Attack (1/Short Rest): พุ่งโจมตีศัตรูระยะ 15 ฟุต · คลิกสลับสถานะใช้แล้ว/พร้อมใช้">
                <img src="/assets/xin-dash.png" alt="Dash Attack" class="xin-skill-img" />
                <span class="xin-skill-key">E</span>
                <span class="xin-skill-label">${xinSkillState.dashUsed ? 'USED' : 'Dash'}</span>
              </button>
              <button type="button" onclick="toggleXinSkill('ultUsed')" class="xin-skill-btn ${xinSkillState.ultUsed ? 'is-used' : 'is-ready'}" title="Crescent Guard (1/Short Rest): เลือก 1 ตัวในวง ปัดตัวอื่นออก 20 ฟุต + นอก 20 ฟุตโจมตีไม่เข้า 2 เทิร์น · คลิกสลับสถานะ">
                <img src="/assets/xin-ult.png" alt="Crescent Guard" class="xin-skill-img" />
                <span class="xin-skill-key">R</span>
                <span class="xin-skill-label">${xinSkillState.ultUsed ? 'USED' : 'Ult'}</span>
              </button>
            </div>
          </div>` : '';

        const fighterBlockHtml = `
          <div class="mb-4 p-2.5 rounded-lg fighter-panel">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] uppercase font-bold inline-flex items-center gap-1" style="color:var(--arcane);">${dndIco('bolt', 12)} FIGHTER SLOTS <span class="badge" style="font-size:9px;padding:1px 5px;color:var(--emerald);border-color:var(--emerald);">LIVE</span></span>
            </div>
            ${renderFighterRow('Action Surge', char.ddbFighter.actionSurge, 'as', 'pip-surge')}
            ${renderFighterRow('Second Wind', char.ddbFighter.secondWind, 'sw', 'pip-wind')}
            ${xinCustomHtml}
          </div>`;

        if (!hasDdbSlots && manualConfig.length === 0) {
          return fighterBlockHtml;
        }
        // ถ้าเป็น Fighter Multiclass ที่มี Spell Slot ด้วย (เช่น Eldritch Knight) แสดงคู่กันเลย!
        char.__fighterBlockHtml = fighterBlockHtml;
      } else {
        char.__fighterBlockHtml = '';
      }

      // ตัวละครที่ไม่มี Spell Slot (และไม่ใช่ Barbarian/Fighter) และไม่ได้ตั้ง manual ไว้
      if (!hasDdbSlots && manualConfig.length === 0) {
        return `
          <div class="mb-4 px-2.5 py-1.5 rounded flex items-center justify-between text-[11px]" style="background:var(--surface-inset); border:1px dashed var(--border); color:var(--ink-dim);">
            <span class="inline-flex items-center gap-1">${dndIco('wand', 12)} ไม่มี Spell Slot</span>
          </div>`;
      }

      const hidden = isSpellSectionHidden(char.id, hasDdbSlots);
      const totalLeft = config.reduce((s, l) => s + Math.max(0, l.max - l.used), 0);
      const totalMax = config.reduce((s, l) => s + l.max, 0);

      if (hidden) {
        return `<div class="mb-4"><button onclick="toggleSpellSectionHidden('${char.id}', ${hasDdbSlots})" class="btn-ghost text-xs px-2.5 py-1 inline-flex items-center gap-1.5">${ICON_EYE} Spell slots (${totalLeft}/${totalMax})</button></div>`;
      }

      const levelsHtml = config.map((lvl, idx) => {
        const remaining = Math.max(0, lvl.max - lvl.used);
        const slotKey = `${char.id}-spell-${lvl.isPact ? 'p' : 's'}${lvl.level}`;
        const prevRem = window.__prevSlotRemMap[slotKey];
        window.__prevSlotRemMap[slotKey] = remaining;

        const boxes = Array.from({ length: lvl.max }, (_, i) => {
          const isRemaining = i < remaining;
          let animCls = '';
          let delayStyle = '';
          if (prevRem !== undefined && remaining < prevRem && i >= remaining && i < prevRem) {
            animCls = 'pip-just-spent';
          } else if (prevRem !== undefined && remaining > prevRem && i >= prevRem && i < remaining) {
            animCls = 'pip-just-restored';
            delayStyle = `style="animation-delay:${(i - prevRem) * 110}ms;"`;
          }
          const isLocal = window.__dataMode === 'local';
          const clickAttr = isLocal
            ? `onclick="localToggleSpellSlot('${char.id}', ${lvl.level}, ${i})"`
            : (usingDdb ? '' : `onclick="toggleSpellBox('${char.id}', ${idx}, ${i})"`);
          return `<span class="spell-checkbox ${isRemaining ? 'used' : ''} ${animCls}" style="cursor:${(isLocal || !usingDdb) ? 'pointer' : 'default'};${delayStyle ? delayStyle.replace(/^style="|"$/g, '') : ''}" ${clickAttr} title="${isLocal ? (isRemaining ? `คลิกเพื่อร่ายเวท Lv.${lvl.level}` : `คลิกเพื่อคืนช่อง Lv.${lvl.level}`) : (usingDdb ? `เหลือ ${remaining}/${lvl.max} (Live D&D Beyond)` : 'คลิกเพื่อสลับใช้/คืนสล็อต')}">${isRemaining ? '✦' : ''}</span>`;
        }).join('');
        const tag = lvl.isPact ? `Pact ${lvl.level}` : `Lv ${lvl.level}`;
        const delBtn = usingDdb ? '' : `<button onclick="removeSpellLevel('${char.id}', ${idx})" class="text-xs ml-1" style="color:var(--rose-bright);" title="ลบเลเวลนี้">✕</button>`;
        return `
          <div class="spell-box-row mb-1.5 justify-between">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-xs mono w-11 font-semibold" style="color:var(--ink-dim);">${tag}</span>
              ${boxes}
            </div>
            <div class="flex items-center gap-1">
              <span class="mono text-[11px] font-bold" style="color:${remaining === 0 ? 'var(--rose)' : 'var(--violet)'};">${remaining}/${lvl.max}</span>
              ${delBtn}
            </div>
          </div>`;
      }).join('');

      return `
        ${char.__fighterBlockHtml || ''}
        <div class="mb-4 p-2.5 rounded-lg spell-panel">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[11px] uppercase font-bold inline-flex items-center gap-1" style="color:var(--ink-dim);">${dndIco('wand', 12)} Spell Slots ${usingDdb ? '<span class="badge" style="font-size:9px;padding:1px 5px;margin-left:3px;color:var(--emerald);border-color:var(--emerald);">LIVE</span>' : '(manual)'}</span>
            <button onclick="toggleSpellSectionHidden('${char.id}', ${hasDdbSlots})" class="text-xs inline-flex items-center" style="color:var(--ink-dim);" title="ซ่อนส่วนนี้">${ICON_EYE_OFF}</button>
          </div>
          ${levelsHtml}
        </div>`;
    }

    function addSpellLevel(charId) {
      const levelInput = document.getElementById(`spell-level-input-${charId}`);
      const maxInput = document.getElementById(`spell-max-input-${charId}`);
      const level = parseInt(levelInput.value);
      const max = parseInt(maxInput.value);
      if (!level || level < 1 || level > 9) { alert('ใส่ Spell Level ระหว่าง 1-9'); return; }
      if (!max || max < 1) { alert('ใส่จำนวน Slot อย่างน้อย 1'); return; }

      const config = getSpellConfig(charId);
      const existingIdx = config.findIndex(l => l.level === level);
      if (existingIdx >= 0) {
        config[existingIdx].max = max;
        config[existingIdx].used = Math.min(config[existingIdx].used, max);
      } else {
        config.push({ level, max, used: 0 });
        config.sort((a, b) => a.level - b.level);
      }
      saveSpellConfig(charId, config);
      levelInput.value = ''; maxInput.value = '';
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }

    function removeSpellLevel(charId, idx) {
      const config = getSpellConfig(charId);
      config.splice(idx, 1);
      saveSpellConfig(charId, config);
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }

    function toggleSpellBox(charId, idx, boxIndex) {
      const config = getSpellConfig(charId);
      const lvl = config[idx];
      if (!lvl) return;
      // กดกล่องแล้วสลับว่าใช้ไปถึงกล่องนี้หรือยัง (คลิกกล่องที่ N -> ตั้ง used = N+1 ถ้ายังไม่ใช้ หรือ N ถ้ากดซ้ำเพื่อคืนสล็อต)
      lvl.used = (lvl.used === boxIndex + 1) ? boxIndex : boxIndex + 1;
      saveSpellConfig(charId, config);
      if (window.__lastCharacters) renderCharacters(window.__lastCharacters);
    }

    // ============================================================
    // INITIATIVE TRACKER
    // ============================================================
    // combatants: [{ id, type:'player'|'monster', name, avatarUrl, initiative,
    //                maxHp, hp, deathSaves:{success,fail}, isDead, isDown, hpRevealed }]
    const TRACKER_KEY = 'dm-dashboard-initiative-tracker';
    let combatants = [];
    let currentTurnIndex = 0;
    let roundNumber = 1;

    (function loadTrackerState() {
      try {
        const saved = JSON.parse(localStorage.getItem(TRACKER_KEY));
        if (saved && Array.isArray(saved.combatants)) {
          combatants = saved.combatants;
          currentTurnIndex = saved.currentTurnIndex || 0;
          roundNumber = saved.roundNumber || 1;
        }
      } catch (e) { console.warn('Could not load saved tracker state', e); }
    })();

    function persistTracker() {
      const state = { combatants, currentTurnIndex, roundNumber };
      localStorage.setItem(TRACKER_KEY, JSON.stringify(state));
      // ส่งสถานะขึ้นเซิร์ฟเวอร์ให้ทุกคนที่อยู่ "รหัสห้องเดียวกัน" เห็นการเปลี่ยนแปลงนี้ทันที
      // (ถ้ายังไม่ได้ join ห้อง จะยังทำงานได้ตามปกติ แค่ไม่ sync ข้ามเครื่อง)
      if (window.__room) {
        socket.emit('tracker_update', state);
      }
    }

    // เอาสถานะที่ได้รับจากเซิร์ฟเวอร์ (จากคนอื่นในห้องเดียวกัน หรือตอนเพิ่ง join ห้อง) มาใช้แทนของเครื่องตัวเอง
    // ไม่เรียก persistTracker() ต่อ เพราะไม่งั้นจะส่งกลับขึ้นเซิร์ฟเวอร์วนไปเรื่อยๆ โดยไม่จำเป็น
    function applyRemoteTrackerState(state) {
      if (!state || !Array.isArray(state.combatants)) return;
      combatants = state.combatants;
      currentTurnIndex = state.currentTurnIndex || 0;
      roundNumber = state.roundNumber || 1;
      try { localStorage.setItem(TRACKER_KEY, JSON.stringify(state)); } catch (e) {}
      const roundEl = document.getElementById('round-counter');
      if (roundEl) roundEl.innerText = roundNumber;
      renderInitiative();
      refreshPlayerSelect(window.__lastCharacters || []);
    }

    // ตอนเพิ่ง join ห้อง: ถ้าห้องนั้นมีสถานะอยู่แล้วในเซิร์ฟเวอร์ (คนอื่นตั้งไว้ก่อน) ให้ใช้อันนั้นแทนของเครื่องเรา
    // แต่ถ้าห้องยังว่างเปล่า (ไม่มีใครตั้งอะไรมาก่อน) และเรามีข้อมูลอยู่ในเครื่องแล้ว ก็ดันขึ้นไปให้เป็นสถานะกลางของห้อง
    socket.on('tracker_init', (state) => {
      if (state && Array.isArray(state.combatants) && state.combatants.length > 0) {
        applyRemoteTrackerState(state);
      } else if (combatants.length > 0) {
        persistTracker();
      }
    });

    // คนอื่นในห้องแก้ Tracker (HP, condition, adv/disadv, เทิร์น ฯลฯ) — sync มาให้เห็นแบบ real-time
    socket.on('tracker_update', (state) => {
      applyRemoteTrackerState(state);
    });

    function showTrackerError(msg) {
      const el = document.getElementById('tracker-form-error');
      el.innerText = msg;
      if (msg) setTimeout(() => { if (el.innerText === msg) el.innerText = ''; }, 3500);
    }

    window.__lastPlayerSelectSignature = window.__lastPlayerSelectSignature || '';
    function refreshPlayerSelect(characters) {
      const select = document.getElementById('add-player-select');
      const existingIds = new Set(combatants.filter(c => c.type === 'player').map(c => c.refId));
      const available = (characters || []).filter(c => !existingIds.has(String(c.id)));

      const signature = available.map(c => `${c.id}:${c.name}`).join('|');
      if (signature === window.__lastPlayerSelectSignature) return; // ไม่มีอะไรเปลี่ยน ไม่ต้องรื้อ DOM ทิ้ง

      // กันไม่ให้รื้อ dropdown ทิ้งขณะที่คนกำลังเปิด/โฟกัสมันอยู่พอดี (ถึงแม้เนื้อหาจะเปลี่ยนก็ตาม)
      // จะรอไปอัปเดตรอบถัดไปแทน ไม่ขัดจังหวะตอนกำลังจะกดเลือก
      if (document.activeElement === select) return;

      window.__lastPlayerSelectSignature = signature;

      if (available.length === 0) {
        select.innerHTML = `<option value="">— no players available —</option>`;
        return;
      }
      select.innerHTML = `<option value="">— choose a player —</option>` +
        available.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    }

    function syncTrackerPlayerNames(characters) {
      let changed = false;
      combatants.forEach(c => {
        if (c.type === 'player') {
          const match = characters.find(ch => String(ch.id) === c.refId);
          if (match) {
            if (c.name !== match.name || c.avatarUrl !== match.avatarUrl) changed = true;
            c.name = match.name;
            c.avatarUrl = match.avatarUrl;

            // sync conditions จาก Party card เข้ามาด้วย เพื่อให้ Initiative row โชว์ไอคอน/อนิเมชันเดียวกัน
            const matchConditions = match.conditions || [];
            const prevConditionsSig = (c.conditions || []).join('|');
            const newConditionsSig = matchConditions.join('|');
            if (prevConditionsSig !== newConditionsSig) {
              c.conditions = [...matchConditions];
              changed = true;
            }

            // ให้ Initiative Order วิ่งตาม HP/maxHP ของ Party card เสมอ
            // (รวมถึงตอนกด Quick adjust หรือค่าจริงจาก D&D Beyond เปลี่ยน)
            if (typeof match.hp === 'number' && (c.hp !== match.hp || c.maxHp !== match.maxHp)) {
              const wasAlive = c.hp > 0;
              const prevHpVal = c.hp;
              c.hp = match.hp;
              c.maxHp = match.maxHp;
              changed = true;

              if (wasAlive && c.hp <= 0) {
                // เพิ่งร่วงลง 0 — เล่นอนิเมชัน/เสียง DOWN เหมือนกดปุ่ม damage เอง
                triggerDeathEvent(c);
              } else if (!wasAlive && c.hp > 0) {
                // ฟื้นจาก 0 กลับมา — เคลียร์สถานะ down/dead ทิ้ง แล้วเล่นเสียงชุบชีวิต
                c.isDown = false;
                c.isDead = false;
                if (c.deathSaveSource !== 'ddb') c.deathSaves = { success: 0, fail: 0 };
                playTone('revive');
              } else {
                c.isDown = c.hp <= 0;
                // ฮีลปกติ (ยังไม่ตกลง 0 ทั้งก่อนและหลัง) — เล่นเสียง "รับพรน้ำมนต์"
                if (c.hp > prevHpVal) playTone('heal');
                // โดนดาเมจปกติ (ยังไม่ร่วงลง 0) — เล่นเสียงโดนตี (หนักขึ้นถ้าดาเมจ > 10)
                else if (c.hp < prevHpVal) playTone((prevHpVal - c.hp) > 10 ? 'heavyhit' : 'hit');
              }
            }

            // ถ้า D&D Beyond มี field deathSaves จริง ให้ sync ค่ามาแทนที่การกดเอง (DM เท่านั้นที่ถูกต้อง 100%)
            if (match.deathSaves && match.deathSaves.source === 'ddb') {
              if (c.deathSaves.success !== match.deathSaves.success || c.deathSaves.fail !== match.deathSaves.fail) {
                c.deathSaves = { success: match.deathSaves.success, fail: match.deathSaves.fail };
                c.deathSaveSource = 'ddb';
                changed = true;
              }
              // สำคัญ: D&D Beyond ไม่ล้างค่า death save checkbox ให้อัตโนมัติตอน HP กลับมาปกติ
              // (ต้องกดล้างเองในชีท) ค่า fail>=3 ที่ได้มาจึง "ค้าง" จากเหตุการณ์ก่อนได้
              // ต้องเช็ค HP <= 0 ด้วยเสมอ ไม่งั้นจะตั้ง isDead=true ทั้งที่ตัวละครยังไม่ตายจริง
              if (c.hp <= 0 && c.deathSaves.fail >= 3 && !c.isDead) {
                c.isDead = true;
                playTone('dead');
                changed = true;
              }
            }

            // Safety net: ถ้า HP จริงจาก D&D Beyond ยังมากกว่า 0 (ตัวละครยังไม่ตายจริง)
            // ให้บังคับเคลียร์สถานะ DEAD/DOWN ที่ค้างอยู่ทิ้งเสมอ ไม่ว่ารอบ poll นี้ HP
            // จะเปลี่ยนหรือไม่ก็ตาม — กันเคส DEAD ค้างจากการกด death-save fail ด้วยมือ
            // ตอนทดสอบ หรือ HP กลับมาปกติแต่ไม่เคยผ่านรอบที่ hp เปลี่ยนแบบ 0 -> บวก
            if (typeof match.hp === 'number' && match.hp > 0 && (c.isDead || c.isDown)) {
              c.isDead = false;
              c.isDown = false;
              if (c.deathSaveSource !== 'ddb') c.deathSaves = { success: 0, fail: 0 };
              changed = true;
            }
          }
        }
      });
      if (changed) { persistTracker(); renderInitiative(); }
    }

    function onPlayerSelectChange() {
      const select = document.getElementById('add-player-select');
      const initInput = document.getElementById('add-player-init');
      const char = (window.__lastCharacters || []).find(c => String(c.id) === String(select.value));
      if (char && typeof char.initiativeBonus === 'number' && !initInput.value) {
        // เดา initiative ให้อัตโนมัติจาก DEX bonus จริง (DM ยังปรับเองได้ก่อนกด Add)
        initInput.placeholder = `แนะนำ: ทอย 1d20${formatInitBonus(char.initiativeBonus)}`;
      }
    }

    function addPlayerToTracker() {
      const select = document.getElementById('add-player-select');
      const initInput = document.getElementById('add-player-init');
      const charId = select.value;

      if (!charId) { showTrackerError('เลือกเพลเยอจากรายการก่อนค่ะ'); return; }

      const char = (window.__lastCharacters || []).find(c => String(c.id) === String(charId));
      if (!char) { showTrackerError('ไม่พบข้อมูลตัวละครนี้ ลองรีเฟรชหน้าเว็บ'); return; }

      combatants.push({
        id: 'p-' + charId + '-' + Date.now(),
        refId: String(charId),
        type: 'player',
        name: char.name,
        avatarUrl: char.avatarUrl,
        initiative: parseInt(initInput.value) || 0,
        maxHp: char.maxHp,
        hp: char.hp,
        conditions: char.conditions ? [...char.conditions] : [],
        deathSaves: { success: char.deathSaves?.success || 0, fail: char.deathSaves?.fail || 0 },
        deathSaveSource: char.deathSaves?.source || 'none',
        isDead: false,
        isDown: char.hp <= 0,
        advState: null // null | 'adv' | 'disadv'
      });

      initInput.value = '';
      select.value = '';
      persistTracker();
      renderInitiative();
      refreshPlayerSelect(window.__lastCharacters || []);
    }

    function toggleMonsterHpVisibility() {
      const input = document.getElementById('add-monster-hp');
      const btn = document.getElementById('monster-hp-eye-btn');
      const hidden = input.type === 'password';
      input.type = hidden ? 'text' : 'password';
      btn.innerHTML = hidden ? ICON_EYE_OFF : ICON_EYE;
    }

    // ============================================================
    // 🐉 Open5e SRD Monster Quick-Search
    // ============================================================
    let __monsterSearchTimer = null;
    let __monsterSearchCache = [];

    function hideMonsterDropdown() {
      const dd = document.getElementById('monster-search-dropdown');
      if (dd) dd.classList.add('hidden');
    }

    function onMonsterSearchInput(query) {
      const q = String(query || '').trim();
      const dd = document.getElementById('monster-search-dropdown');
      if (!dd) return;
      if (__monsterSearchTimer) clearTimeout(__monsterSearchTimer);
      if (q.length < 2) {
        dd.classList.add('hidden');
        return;
      }
      __monsterSearchTimer = setTimeout(async () => {
        try {
          dd.innerHTML = `<div class="monster-dd-item" style="color:var(--ink-dim);">กำลังค้นหา "${q}"…</div>`;
          dd.classList.remove('hidden');
          const res = await fetch(`/api/monsters?q=${encodeURIComponent(q)}`);
          const data = await res.json();
          __monsterSearchCache = data.results || [];
          if (__monsterSearchCache.length === 0) {
            dd.innerHTML = `<div class="monster-dd-item" style="color:var(--ink-dim);">ไม่พบใน SRD 5e (พิมพ์ชื่อและ HP เองได้เลย)</div>`;
            return;
          }
          dd.innerHTML = __monsterSearchCache.map((m, idx) => `
            <button type="button" class="monster-dd-item" onclick="pickOpen5eMonster(${idx})">
              <span class="font-semibold" style="color:var(--ink);">${m.name}</span>
              <span class="mono text-[11px]" style="color:var(--ink-dim);">CR ${m.cr} · HP ${m.hp} · AC ${m.ac} · DEX ${m.dexMod >= 0 ? '+' : ''}${m.dexMod}</span>
            </button>
          `).join('');
        } catch (err) {
          dd.classList.add('hidden');
        }
      }, 280);
    }

    function pickOpen5eMonster(idx) {
      const m = __monsterSearchCache[idx];
      if (!m) return;
      const nameInput = document.getElementById('add-monster-name');
      const hpInput = document.getElementById('add-monster-hp');
      const initInput = document.getElementById('add-monster-init');
      if (nameInput) nameInput.value = m.name;
      if (hpInput) hpInput.value = m.hp;
      // สุ่มทอย 1d20 + DEX mod ให้เลยอัตโนมัติ (DM แก้ตัวเลขเองทีหลังได้)
      if (initInput) initInput.value = (1 + Math.floor(Math.random() * 20)) + m.dexMod;
      hideMonsterDropdown();
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#monster-search-dropdown') && e.target.id !== 'add-monster-name') {
        hideMonsterDropdown();
      }
    });

    function addMonsterToTracker() {
      const nameInput = document.getElementById('add-monster-name');
      const hpInput = document.getElementById('add-monster-hp');
      const initInput = document.getElementById('add-monster-init');
      const name = nameInput.value.trim();
      const maxHp = parseInt(hpInput.value);

      if (!name) { showTrackerError('ใส่ชื่อมอนสเตอร์ก่อนค่ะ'); return; }
      if (!maxHp || maxHp <= 0) { showTrackerError('ใส่ Max HP ให้ถูกต้อง (มากกว่า 0)'); return; }

      combatants.push({
        id: 'm-' + Date.now(),
        type: 'monster',
        name,
        initiative: parseInt(initInput.value) || 0,
        maxHp,
        hp: maxHp,
        isDead: false,
        isDown: false,
        hpRevealed: false,
        conditions: [],
        advState: null // null | 'adv' | 'disadv'
      });

      nameInput.value = ''; hpInput.value = ''; initInput.value = '';
      hpInput.type = 'password';
      document.getElementById('monster-hp-eye-btn').innerHTML = ICON_EYE;
      persistTracker();
      renderInitiative();
    }

    function removeCombatant(id) {
      combatants = combatants.filter(c => c.id !== id);
      persistTracker();
      renderInitiative();
      refreshPlayerSelect(window.__lastCharacters || []);
    }

    function updateInitiative(id, value) {
      const c = combatants.find(x => x.id === id);
      if (c) { c.initiative = parseInt(value) || 0; persistTracker(); renderInitiative(); }
    }

    // มอนสเตอร์: HP ถูกซ่อนไว้เป็นค่าเริ่มต้น ปรับผ่านช่องกรอกลับ (masked)
    function applyMonsterDamage(id, isHeal) {
      const c = combatants.find(x => x.id === id);
      if (!c) return;
      const input = document.getElementById(`dmg-input-${id}`);
      const amount = parseInt(input.value) || 0;
      if (amount === 0) return;

      const wasAlive = c.hp > 0;
      c.hp = isHeal ? Math.min(c.maxHp, c.hp + amount) : Math.max(0, c.hp - amount);
      input.value = '';

      // ฮีลกลับมาเกิน 0 HP แล้ว ต้องล้างสถานะ "ล้ม"/"ตาย" (กรอบแดง) ทิ้งด้วย เหมือนฝั่งเพลเยอร์
      if (isHeal && c.hp > 0) { c.isDown = false; c.isDead = false; }

      if (wasAlive && c.hp <= 0) triggerDeathEvent(c);
      else if (!wasAlive && c.hp > 0) playTone('revive');
      else if (isHeal) playTone('heal');
      else playTone(amount > 10 ? 'heavyhit' : 'hit');
      persistTracker();
      renderInitiative();
    }

    // เพลเยอ: HP แสดงปกติ ปรับผ่านช่องกรอกธรรมดา
    function applyPlayerDamage(id, isHeal) {
      const c = combatants.find(x => x.id === id);
      if (!c) return;
      const input = document.getElementById(`dmg-input-${id}`);
      const amount = parseInt(input.value) || 0;
      if (amount === 0) return;

      const wasAlive = c.hp > 0;
      if (isHeal) {
        c.hp = Math.min(c.maxHp, c.hp + amount);
        if (c.hp > 0) { c.isDown = false; c.deathSaves = { success: 0, fail: 0 }; }
      } else {
        c.hp = Math.max(0, c.hp - amount);
      }
      input.value = '';

      if (wasAlive && c.hp <= 0) {
        c.isDown = true;
        triggerDeathEvent(c);
      } else if (!wasAlive && c.hp > 0) {
        playTone('revive');
      } else if (isHeal) {
        playTone('heal');
      } else {
        playTone(amount > 10 ? 'heavyhit' : 'hit');
      }
      persistTracker();
      renderInitiative();
    }

    function togglePip(id, kind, index) {
      const c = combatants.find(x => x.id === id);
      if (!c || c.type !== 'player') return;
      if (c.deathSaveSource === 'ddb') {
        showTrackerError('ค่านี้ sync มาจาก D&D Beyond โดยตรง แก้จากหน้าชีทตัวละครแทนนะ');
        return;
      }
      const current = c.deathSaves[kind];
      c.deathSaves[kind] = (current === index + 1) ? index : index + 1;

      if (c.deathSaves.fail >= 3) {
        c.isDead = true;
        playTone('dead');
      } else if (c.deathSaves.success >= 3) {
        c.isDown = false;
      }
      persistTracker();
      renderInitiative();
    }

    function toggleHpReveal(id) {
      const c = combatants.find(x => x.id === id);
      if (c) { c.hpRevealed = !c.hpRevealed; renderInitiative(); }
    }

    // ============================================================
    // Advantage / Disadvantage — ติดที่ตัวใครก็ได้ (player หรือ monster)
    // กดซ้ำที่ปุ่มเดิม = ปิด, กดปุ่มตรงข้าม = สลับฝั่งทันที (ไม่ใช้พร้อมกัน)
    // ============================================================
    function toggleAdvState(id, state) {
      const c = combatants.find(x => x.id === id);
      if (!c) return;
      const turningOn = c.advState !== state;
      c.advState = turningOn ? state : null;

      if (turningOn) {
        playTone(state === 'adv' ? 'advantage' : 'disadvantage');
      }
      persistTracker();
      renderInitiative();
    }

    // ============================================================
    // Condition ของมอนสเตอร์ — DM ใส่เองได้ตรงจากรายการ condition ทั้งหมดใน D&D 5e
    // ============================================================
    function addMonsterCondition(id, conditionName) {
      if (!conditionName) return;
      const c = combatants.find(x => x.id === id);
      if (!c) return;
      c.conditions = c.conditions || [];

      let entryText = conditionName;
      if (conditionName === 'Exhaustion') {
        const level = prompt('Exhaustion level เท่าไหร่? (1-6)', '1');
        if (level === null) return;
        const n = Math.min(Math.max(parseInt(level, 10) || 1, 1), 6);
        entryText = `Exhaustion (Level ${n})`;
        // มี Exhaustion อยู่แล้วให้แทนที่ตัวเก่า ไม่ใช่เพิ่มซ้ำ
        c.conditions = c.conditions.filter(x => !x.startsWith('Exhaustion'));
      } else if (c.conditions.includes(conditionName)) {
        return; // มีอยู่แล้ว ไม่เพิ่มซ้ำ
      }

      c.conditions.push(entryText);
      persistTracker();
      renderInitiative();
    }

    function removeMonsterCondition(id, conditionText) {
      const c = combatants.find(x => x.id === id);
      if (!c || !c.conditions) return;
      c.conditions = c.conditions.filter(x => x !== conditionText);
      persistTracker();
      renderInitiative();
    }

    function triggerDeathEvent(c) {
      c.isDown = true;
      playTone('down');
      c._justDied = true;
      setTimeout(() => { c._justDied = false; renderInitiative(); }, 1700);
    }

    // ให้ DM คลิกไอคอนมอนสเตอร์เพื่อมาร์กว่า "ตาย" เอง — เล่นอนิเมชัน/เสียงเดียวกับตอน
    // เพลเยอร์ Death save fail ครบ 3 ครั้ง (skull-pop, flash-overlay, ป้าย DEAD, เสียง dead)
    function toggleMonsterDead(id) {
      const c = combatants.find(x => x.id === id);
      if (!c || c.type !== 'monster') return;

      if (c.isDead) {
        // คลิกซ้ำ = ชุบชีวิตกลับมา
        c.isDead = false;
        c.isDown = c.hp <= 0;
        playTone('revive');
      } else {
        c.isDead = true;
        c.isDown = true;
        playTone('dead');
        c._justDied = true;
        setTimeout(() => { c._justDied = false; renderInitiative(); }, 1700);
      }
      persistTracker();
      renderInitiative();
    }

    function nextTurn() {
      if (combatants.length === 0) return;
      const sorted = [...combatants].sort((a, b) => b.initiative - a.initiative);
      currentTurnIndex++;
      if (currentTurnIndex >= sorted.length) {
        currentTurnIndex = 0;
        roundNumber++;
        document.getElementById('round-counter').innerText = roundNumber;
      }
      persistTracker();
      renderInitiative();
      playCue('turn');
      setTimeout(() => {
        const activeEl = document.querySelector('#initiative-list .active-turn');
        if (activeEl) activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
    }

    function resetTracker() {
      if (!confirm('รีเซ็ต Initiative Tracker ทั้งหมด? (ลบมอนสเตอร์ทั้งหมด, ล้างเลือด/Death save ของทุกคน)')) return;
      combatants = [];
      currentTurnIndex = 0;
      roundNumber = 1;
      document.getElementById('round-counter').innerText = 1;
      persistTracker();
      renderInitiative();
      refreshPlayerSelect(window.__lastCharacters || []);
    }

    // ---- Web Audio: synthesized stings (ไม่ต้องพึ่งไฟล์เสียงภายนอก) ----
    let audioCtx = null;
    function getAudioCtx() {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      return audioCtx;
    }
    function playTone(kind) {
      if (typeof isSoundEnabled === 'function' && !isSoundEnabled()) return;
      try {
        const ctx = getAudioCtx();
        const now = ctx.currentTime;
        if (kind === 'down') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(300, now);
          osc.frequency.exponentialRampToValueAtTime(90, now + 0.7);
          gain.gain.setValueAtTime(0.16, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now); osc.stop(now + 0.85);
        } else if (kind === 'dead') {
          [261.6, 220, 174.6].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + i * 0.3);
            gain.gain.setValueAtTime(0.001, now + i * 0.3);
            gain.gain.exponentialRampToValueAtTime(0.2, now + i * 0.3 + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.3 + 0.9);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now + i * 0.3); osc.stop(now + i * 0.3 + 1);
          });
        } else if (kind === 'revive') {
          // เสียงชุบชีวิต — ไล่โน้ตขึ้นแบบสดใส สื่อถึงการฟื้นคืนชีพ
          [392, 523.25, 659.25, 783.99].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.11);
            gain.gain.setValueAtTime(0.001, now + i * 0.11);
            gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.11 + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.5);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now + i * 0.11); osc.stop(now + i * 0.11 + 0.55);
          });
        } else if (kind === 'heal') {
          // เสียงฮีล — เหมือนได้รับพรน้ำมนต์ (ใช้ตัวสังเคราะห์เดียวกับการ์ด Party)
          playHolyWaterCue(ctx, now);
        } else if (kind === 'hit') {
          // เสียงโดนตี — ใช้ตัวสังเคราะห์เดียวกับการ์ด Party
          playHitCue(ctx, now);
        } else if (kind === 'heavyhit') {
          // เสียงโดนตีหนัก (ดาเมจ > 10) — ใช้ตัวสังเคราะห์เดียวกับการ์ด Party
          playHeavyHitCue(ctx, now);
        } else if (kind === 'advantage') {
          // เสียงติด Advantage — ไล่โน้ตขึ้น 2 โน้ตแบบเบาสดใส (สื่อถึง "ได้เปรียบ")
          [523.25, 659.25].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + i * 0.09);
            gain.gain.setValueAtTime(0.001, now + i * 0.09);
            gain.gain.exponentialRampToValueAtTime(0.16, now + i * 0.09 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.3);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now + i * 0.09); osc.stop(now + i * 0.09 + 0.32);
          });
        } else if (kind === 'disadvantage') {
          // เสียงติด Disadvantage — โน้ตร่วงลง แบบหน่วงๆ (สื่อถึง "เสียเปรียบ")
          [440, 349.2].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now + i * 0.12);
            gain.gain.setValueAtTime(0.001, now + i * 0.12);
            gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.12 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.4);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now + i * 0.12); osc.stop(now + i * 0.12 + 0.42);
          });
        }
      } catch (e) { /* audio not available, ignore silently */ }
    }

    // เก็บ HP ครั้งก่อนหน้าของแต่ละ combatant ใน Initiative Tracker ไว้เทียบ
    // เพื่อเล่นแอนิเมชันโดนตี/ฮีล/ชุบชีวิต ที่ทำขึ้นมาโดยเฉพาะสำหรับแถว Initiative
    // (init-heal-burst / init-revive-burst — ริง, แสงกวาด, สปาร์ค — ไม่ใช่แค่ glow เบาๆ แบบเดิม)
    window.__prevInitHpMap = window.__prevInitHpMap || {};
    window.__prevInitDownMap = window.__prevInitDownMap || {};
    window.__justRevivedInitIds = window.__justRevivedInitIds || new Set();

    function renderInitiative() {
      const list = document.getElementById('initiative-list');

      if (combatants.length === 0) {
        list.innerHTML = `<div style="color:var(--ink-dim);" class="text-center py-10">The battle has not yet begun. Add your party and foes above.</div>`;
        return;
      }

      const sorted = [...combatants].sort((a, b) => b.initiative - a.initiative);
      if (currentTurnIndex >= sorted.length) currentTurnIndex = 0;

      list.innerHTML = sorted.map((c, idx) => {
        const isActive = idx === currentTurnIndex;
        const rowStateClass = c.isDead ? 'is-dead' : (c.isDown ? 'is-down' : '');
        const justDiedClass = c._justDied ? 'just-fell' : '';

        // ---- ตรวจจับ "เพิ่งชุบชีวิต" ของแถว Initiative (จาก down/dead -> ปกติ) ----
        // ครอบคลุมทั้งกรณี death save success ครบ 3, ปั๊ม HP กลับมาจาก <=0, และ toggleMonsterDead()
        const wasDownOrDead = window.__prevInitDownMap[c.id];
        const isDownOrDeadNow = !!(c.isDead || c.isDown);
        if (wasDownOrDead && !isDownOrDeadNow && !window.__justRevivedInitIds.has(c.id)) {
          window.__justRevivedInitIds.add(c.id);
          setTimeout(() => {
            window.__justRevivedInitIds.delete(c.id);
            renderInitiative();
          }, 1900);
        }
        window.__prevInitDownMap[c.id] = isDownOrDeadNow;
        const justRevivedInit = window.__justRevivedInitIds.has(c.id);

        const skullBurst = c._justDied ? `<span class="skull-pop text-2xl">💀</span>` : (c.isDead ? `<span class="text-2xl">💀</span>` : '');
        const advFxClass = c.advState === 'adv' ? 'has-advantage' : (c.advState === 'disadv' ? 'has-disadvantage' : '');
        const advBadge = c.advState === 'adv'
          ? `<span class="badge adv-badge-adv" title="Advantage">⬆ ADV</span>`
          : (c.advState === 'disadv' ? `<span class="badge adv-badge-disadv" title="Disadvantage">⬇ DISADV</span>` : '');
        const advToggle = `
          <div class="adv-toggle-group">
            <button onclick="toggleAdvState('${c.id}','adv')" class="adv-btn adv-btn-up ${c.advState === 'adv' ? 'is-on' : ''}" title="Toggle Advantage">⬆ ADV</button>
            <button onclick="toggleAdvState('${c.id}','disadv')" class="adv-btn adv-btn-down ${c.advState === 'disadv' ? 'is-on' : ''}" title="Toggle Disadvantage">⬇ DISADV</button>
          </div>`;
        const reviveSparkle = justRevivedInit ? `<span class="init-revive-sparkle">✨</span>` : '';
        const flashOverlay = c._justDied ? `<div class="flash-overlay"></div>` : '';
        const downBanner = justRevivedInit
          ? `<div class="init-revive-label absolute top-1 right-4 text-sm" style="color:var(--emerald-bright);">✨ REVIVED!</div>`
          : (c._justDied
            ? `<div class="down-banner absolute top-1 right-4 text-sm" style="color:var(--rose-bright);">${c.isDead ? '☠ DEAD' : '⚠ DOWN!'}</div>`
            : '');

        // เทียบ HP กับรอบก่อนหน้า เพื่อเล่นเอฟเฟกต์โดนตี/ฮีล/ชุบชีวิตบนแถว
        // (revive ใช้เอฟเฟกต์แรงสุด > heal ใช้ init-heal-burst แบบใหม่ที่มีริง+แสงกวาด > hit ใช้ของเดิม)
        const prevInitHp = window.__prevInitHpMap[c.id];
        let rowFxClass = '';
        let hpDelta = 0;
        if (prevInitHp !== undefined && prevInitHp !== c.hp) hpDelta = c.hp - prevInitHp;
        if (justRevivedInit) {
          rowFxClass = 'init-revive-burst';
        } else if (hpDelta !== 0) {
          rowFxClass = hpDelta < 0 ? 'card-hit' : 'init-heal-burst';
        }
        window.__prevInitHpMap[c.id] = c.hp;

        let hpSection = '';
        if (c.type === 'player') {
          // เพลเยอ: แสดง HP ปกติ เห็นค่าเต็ม ๆ
          const hpPercent = c.maxHp > 0 ? (c.hp / c.maxHp) * 100 : 0;
          let fillClass = 'hp-healthy';
          if (hpPercent <= 25) fillClass = 'hp-critical';
          else if (hpPercent <= 50) fillClass = 'hp-hurt';

          hpSection = `
            <div class="flex items-center gap-2">
              <div class="flex-1 min-w-[110px]">
                <div class="flex justify-between text-xs mb-1"><span style="color:var(--ink-dim);">HP</span>
                  <span class="mono" style="color:var(--ink);">${c.hp} / ${c.maxHp}</span></div>
                <div class="hp-track"><div class="hp-fill ${fillClass}" style="width:${Math.max(0,hpPercent)}%"></div></div>
              </div>
              <input id="dmg-input-${c.id}" type="number" placeholder="0"
                class="w-16 px-2 py-1 text-sm mono text-center" title="จำนวน HP ที่จะปรับ" />
              <button onclick="applyPlayerDamage('${c.id}', false)" class="btn btn-rose px-2 py-1 text-xs">Damage</button>
              <button onclick="applyPlayerDamage('${c.id}', true)" class="btn btn-emerald px-2 py-1 text-xs">Heal</button>
            </div>
            ${c.conditions && c.conditions.length > 0 ? `<div class="flex flex-wrap gap-1 mt-2">${renderConditionBadges(c.conditions)}</div>` : ''}`;
        } else {
          // มอนสเตอร์: ซ่อน HP ไว้เป็นค่าเริ่มต้น มีปุ่มตาให้ DM เปิดดูเองได้
          const hpLabel = c.hpRevealed ? `${c.hp} / ${c.maxHp}` : '?? / ??';
          const hpPercent = c.maxHp > 0 ? (c.hp / c.maxHp) * 100 : 0;
          const barFillStyle = c.hpRevealed
            ? `width:${Math.max(0,hpPercent)}%; background: linear-gradient(90deg, var(--emerald), var(--rose-bright));`
            : `width:100%;`;
          const barClass = c.hpRevealed ? '' : 'mystery-fill';

          hpSection = `
            <div class="flex items-center gap-2">
              <div class="flex-1 min-w-[110px]">
                <div class="flex justify-between text-xs mb-1">
                  <span style="color:var(--ink-dim);">HP <button onclick="toggleHpReveal('${c.id}')" class="ml-1 inline-flex items-center" title="แสดง/ซ่อน HP (DM เท่านั้น)">${c.hpRevealed ? ICON_EYE_OFF : ICON_EYE}</button></span>
                  <span class="mono" style="color:var(--ink);">${hpLabel}</span>
                </div>
                <div class="hp-track"><div class="hp-fill ${barClass}" style="${barFillStyle}"></div></div>
              </div>
              <input id="dmg-input-${c.id}" type="password" inputmode="numeric" placeholder="●●"
                class="w-14 px-2 py-1 text-sm mono text-center" title="ใส่จำนวน (ซ่อนไว้ขณะพิมพ์)" />
              <button onclick="applyMonsterDamage('${c.id}', false)" class="btn btn-rose px-2 py-1 text-xs">Damage</button>
              <button onclick="applyMonsterDamage('${c.id}', true)" class="btn btn-emerald px-2 py-1 text-xs">Heal</button>
            </div>
            <div class="flex flex-wrap items-center gap-1 mt-2">
              ${renderConditionBadges(c.conditions, c.id)}
              <select onchange="addMonsterCondition('${c.id}', this.value); this.value='';" class="px-2 py-1 text-xs" style="max-width:140px;" title="ใส่ condition ให้มอนสเตอร์">
                <option value="">+ Condition</option>
                ${Object.keys(CONDITION_META).map(name => `<option value="${name}">${CONDITION_META[name]} ${name}</option>`).join('')}
              </select>
            </div>`;
        }

        let deathSaveSection = '';
        if (c.type === 'player' && c.hp <= 0) {
          const successPips = [0,1,2].map(i => `<span class="death-pip ${c.deathSaves.success > i ? 'success-on' : ''}" onclick="togglePip('${c.id}','success',${i})">✓</span>`).join('');
          const failPips = [0,1,2].map(i => `<span class="death-pip ${c.deathSaves.fail > i ? 'fail-on' : ''}" onclick="togglePip('${c.id}','fail',${i})">✕</span>`).join('');
          const statusLabel = c.isDead ? `<span class="badge" style="background:rgba(226,112,138,0.15); color:var(--rose-bright); border-color:var(--rose);">DEAD</span>`
            : (c.deathSaves.success >= 3 ? `<span class="badge" style="background:rgba(111,214,184,0.15); color:var(--emerald-bright); border-color:var(--emerald);">STABILIZED</span>`
            : `<span class="badge" style="background:rgba(216,193,122,0.12); color:var(--gold); border-color:rgba(216,193,122,0.4);">DYING</span>`);
          deathSaveSection = `
            <div class="mt-3 pt-3 border-t flex flex-wrap items-center gap-4" style="border-color:var(--border);">
              ${statusLabel}
              <div class="flex items-center gap-1.5"><span class="text-xs mr-1" style="color:var(--emerald-bright);">Success</span>${successPips}</div>
              <div class="flex items-center gap-1.5"><span class="text-xs mr-1" style="color:var(--rose-bright);">Fail</span>${failPips}</div>
              <span class="hint-text">${c.deathSaveSource === 'ddb' ? '🔗 synced from D&D Beyond sheet' : '✍️ tracked manually by DM'}</span>
            </div>`;
        }

        const typeTagClass = c.type === 'player' ? 'type-tag-player' : 'type-tag-monster';
        const typeTagLabel = c.type === 'player' ? 'PLAYER' : 'MONSTER';
        const monsterDeadToggle = c.type === 'monster'
          ? ` onclick="toggleMonsterDead('${c.id}')" style="background:#0c1120; border:1px solid var(--violet); cursor:pointer;" title="${c.isDead ? 'คลิกเพื่อชุบชีวิต' : 'คลิกเพื่อมาร์กว่าตาย'}"`
          : ` style="background:#0c1120; border:1px solid var(--violet);"`;
        const avatar = (c.type === 'player' && c.avatarUrl)
          ? `<img src="${c.avatarUrl}" class="w-10 h-10 rounded-full object-cover" style="border:1px solid var(--violet);">`
          : `<div class="w-10 h-10 rounded-full flex items-center justify-center text-lg"${monsterDeadToggle}>${c.type === 'player' ? '🧙' : '🐉'}</div>`;

        return `
        <div class="init-row ${isActive ? 'active-turn' : ''} ${rowStateClass} ${justDiedClass} ${rowFxClass} ${advFxClass} p-4" data-combatant-id="${c.id}" data-hp-delta="${hpDelta}" data-combatant-type="${c.type}">
          ${flashOverlay}
          ${downBanner}
          ${reviveSparkle}
          <div class="flex items-center gap-4 flex-wrap">
            <div class="init-badge">
              <input type="number" value="${c.initiative}" onchange="updateInitiative('${c.id}', this.value)"
                class="w-full h-full bg-transparent text-center border-0 mono font-bold" style="color:var(--violet-bright);" />
            </div>
            ${avatar}
            <div class="flex-1 min-w-[140px]">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="heading font-bold" style="color:var(--ink);">${c.name}</span>
                <span class="badge ${typeTagClass}" style="border-color:var(--border);">${typeTagLabel}</span>
                ${advBadge}
                ${skullBurst}
                ${isActive ? '<span class="text-xs" style="color:var(--arcane-bright);">✨ current turn</span>' : ''}
              </div>
              ${advToggle}
            </div>
            <div class="flex-1 min-w-[260px] max-w-sm">${hpSection}</div>
            <button onclick="removeCombatant('${c.id}')" class="icon-btn" title="Remove">✕</button>
          </div>
          ${deathSaveSection}
        </div>`;
      }).join('');

      // เลขดาเมจ/ฮีลลอยขึ้นเหนือแถว Initiative เหมือนที่การ์ด Party มี
      // (มอนสเตอร์: ไม่โชว์ตัวเลขจริง เพราะ HP ถูกซ่อนไว้เป็นความลับของ DM — โชว์แค่ "-Damage"/"+Heal" แทน)
      list.querySelectorAll('.init-row[data-hp-delta]').forEach(rowEl => {
        const delta = parseInt(rowEl.getAttribute('data-hp-delta'), 10) || 0;
        if (delta === 0) return;
        const isMonster = rowEl.getAttribute('data-combatant-type') === 'monster';
        const span = document.createElement('span');
        span.className = `float-number ${delta < 0 ? 'dmg' : 'heal'}`;
        if (isMonster) {
          span.textContent = delta < 0 ? '-Damage' : '+Heal';
          span.classList.add('float-number-masked');
        } else {
          span.textContent = delta < 0 ? `${delta}` : `+${delta}`;
        }
        rowEl.appendChild(span);
        setTimeout(() => span.remove(), 1200);
      });

      setTimeout(() => {
        list.querySelectorAll('.card-hit, .init-heal-burst, .init-revive-burst').forEach(el => {
          el.classList.remove('card-hit', 'init-heal-burst', 'init-revive-burst');
        });
      }, 2000);
    }

    // Init on load
    renderInitiative();

    // ---- "Fit all party cards on one screen" view (shrinks cards, hides nothing) ----
    function updateFitAllColumnCount() {
      const grid = document.getElementById('character-grid');
      const visibleCount = grid.querySelectorAll('.char-card').length || 5;
      grid.style.setProperty('--party-count', visibleCount);
    }
    function applyCompactView(isCompact) {
      const grid = document.getElementById('character-grid');
      const btn = document.getElementById('compact-toggle-btn');
      if (isCompact) {
        updateFitAllColumnCount();
        grid.classList.add('fit-all');
        btn.classList.add('is-on');
        btn.innerHTML = `${dndIco('grid', 13)} ดู Party ทั้งหมดในจอเดียว (เปิดอยู่)`;
      } else {
        grid.classList.remove('fit-all');
        btn.classList.remove('is-on');
        btn.innerHTML = `${dndIco('grid', 13)} ดู Party ทั้งหมดในจอเดียว`;
      }
    }
    function toggleCompactView() {
      const grid = document.getElementById('character-grid');
      const nowCompact = !grid.classList.contains('fit-all');
      applyCompactView(nowCompact);
      try { localStorage.setItem('partyCompactView', nowCompact ? '1' : '0'); } catch (e) {}
    }
    (function initCompactView() {
      let saved = '0';
      try { saved = localStorage.getItem('partyCompactView') || '0'; } catch (e) {}
      applyCompactView(saved === '1');
    })();