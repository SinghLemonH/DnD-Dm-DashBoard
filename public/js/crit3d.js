/* ============================================================
   Shared 3D Critical & Max Roll Pop-up Alert Engine
   Used by both Main Dashboard (index.html) and OBS Overlay (overlay.html)
   Supports: Nat 20, Fighter Champion 19 (Attack), Nat 1, and Max Die Roll (d4/d6/d8/d10/d12/d100)
   ============================================================ */
(function () {
  if (window.Crit3D) return;

  let audioCtx = null;
  let threeScene = null;
  let threeCam = null;
  let threeRenderer = null;
  let dieGroup = null;
  let faceSprite = null;
  let critAnimId = null;
  let critHideTimer = null;
  let initializedDom = false;

  function ensureStylesAndDom() {
    if (initializedDom) return;
    initializedDom = true;

    if (!document.getElementById('crit3d-styles')) {
      const style = document.createElement('style');
      style.id = 'crit3d-styles';
      style.textContent = `
        #crit-alert-stage {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.25s ease;
        }
        #crit-alert-stage.active { opacity: 1; }
        .crit-burst-wrap {
          position: relative;
          width: 340px;
          height: 290px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        @keyframes critRaysSpin {
          from { transform: rotate(0deg) scale(0.95); }
          to   { transform: rotate(360deg) scale(1.05); }
        }
        @keyframes critRingBlast {
          0%   { transform: scale(0.35); opacity: 0.95; border-width: 6px; }
          100% { transform: scale(1.75); opacity: 0; border-width: 1px; }
        }
        @keyframes critFumbleShake {
          0%, 100% { transform: translate(0, 0); }
          12% { transform: translate(-10px, 4px) rotate(-2deg); }
          25% { transform: translate(10px, -4px) rotate(2deg); }
          38% { transform: translate(-8px, -3px) rotate(-1.5deg); }
          52% { transform: translate(8px, 3px) rotate(1.5deg); }
          68% { transform: translate(-4px, 2px); }
          84% { transform: translate(4px, -2px); }
        }
        @keyframes critRibbonPop {
          0%   { opacity: 0; transform: translateY(18px) scale(0.75); }
          60%  { opacity: 1; transform: translateY(-4px) scale(1.04); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .crit-rays {
          position: absolute;
          width: 310px; height: 310px;
          border-radius: 50%;
          opacity: 0;
          animation: critRaysSpin 10s linear infinite;
        }
        #crit-alert-stage.mode-crit .crit-rays {
          opacity: 0.9;
          background: repeating-conic-gradient(from 0deg, rgba(255, 212, 82, 0.38) 0deg 14deg, transparent 14deg 30deg);
          -webkit-mask-image: radial-gradient(circle, black 25%, transparent 72%);
          mask-image: radial-gradient(circle, black 25%, transparent 72%);
        }
        #crit-alert-stage.mode-champion .crit-rays {
          opacity: 0.92;
          background: repeating-conic-gradient(from 0deg, rgba(255, 96, 48, 0.44) 0deg 12deg, rgba(255, 206, 84, 0.28) 12deg 18deg, transparent 18deg 30deg);
          -webkit-mask-image: radial-gradient(circle, black 25%, transparent 72%);
          mask-image: radial-gradient(circle, black 25%, transparent 72%);
        }
        #crit-alert-stage.mode-maxroll .crit-rays {
          opacity: 0.9;
          background: repeating-conic-gradient(from 0deg, rgba(72, 184, 255, 0.40) 0deg 12deg, rgba(255, 160, 64, 0.24) 12deg 18deg, transparent 18deg 30deg);
          -webkit-mask-image: radial-gradient(circle, black 25%, transparent 72%);
          mask-image: radial-gradient(circle, black 25%, transparent 72%);
        }
        #crit-alert-stage.mode-fumble .crit-rays {
          opacity: 0.88;
          background: radial-gradient(circle, rgba(190, 24, 24, 0.5) 0%, rgba(45, 5, 5, 0.25) 55%, transparent 74%);
          animation: none;
        }
        .crit-ring {
          position: absolute;
          width: 190px; height: 190px;
          border-radius: 50%;
          border: 4px solid #ffd452;
          opacity: 0;
        }
        #crit-alert-stage.active .crit-ring { animation: critRingBlast 0.95s cubic-bezier(.16,1,.3,1) forwards; }
        #crit-alert-stage.mode-champion .crit-ring { border-color: #ff7b3b; }
        #crit-alert-stage.mode-maxroll .crit-ring { border-color: #4ec3ff; }
        #crit-alert-stage.mode-fumble .crit-ring { border-color: #e03c3c; }
        #crit-3d-wrap {
          position: relative;
          z-index: 2;
          width: 260px;
          height: 260px;
        }
        #crit-alert-stage.mode-fumble #crit-3d-wrap {
          animation: critFumbleShake 0.65s ease-in-out 0.65s;
        }
        .crit-ribbon {
          position: relative;
          z-index: 3;
          margin-top: -18px;
          padding: 12px 28px;
          border-radius: 8px;
          text-align: center;
          border: 3px solid #f4c44e;
          background: linear-gradient(180deg, #321f0b, #1d1106);
          color: #ffe8a3;
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.72), 4px 4px 0 #0e0702;
          opacity: 0;
        }
        #crit-alert-stage.active .crit-ribbon {
          animation: critRibbonPop 0.42s cubic-bezier(.22,1,.36,1) 0.15s forwards;
        }
        #crit-alert-stage.mode-champion .crit-ribbon {
          border-color: #ff8c42;
          background: linear-gradient(180deg, #3d160c, #1f0a06);
          color: #ffd79a;
        }
        #crit-alert-stage.mode-maxroll .crit-ribbon {
          border-color: #54c5ff;
          background: linear-gradient(180deg, #0d263d, #071422);
          color: #d6f1ff;
        }
        #crit-alert-stage.mode-fumble .crit-ribbon {
          border-color: #d93838;
          background: linear-gradient(180deg, #380d0d, #1c0505);
          color: #ffb3b3;
        }
        .crit-title {
          font-family: 'Cinzel', Georgia, serif;
          font-weight: 900;
          font-size: 25px;
          letter-spacing: 0.08em;
          line-height: 1.15;
          text-shadow: 0 2px 10px rgba(0, 0, 0, 0.8);
        }
        .crit-subtitle {
          margin-top: 4px;
          font-size: 14px;
          font-weight: 700;
          opacity: 0.94;
        }
        .crit-formula {
          margin-top: 2px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 12px;
          opacity: 0.82;
        }
      `;
      document.head.appendChild(style);
    }

    if (!document.getElementById('crit-alert-stage')) {
      const stage = document.createElement('div');
      stage.id = 'crit-alert-stage';
      stage.innerHTML = `
        <div class="crit-burst-wrap">
          <div class="crit-rays"></div>
          <div class="crit-ring"></div>
          <div id="crit-3d-wrap"></div>
        </div>
        <div class="crit-ribbon">
          <div id="crit-title" class="crit-title">CRITICAL HIT!</div>
          <div id="crit-subtitle" class="crit-subtitle"></div>
          <div id="crit-formula" class="crit-formula"></div>
        </div>
      `;
      document.body.appendChild(stage);
    }
  }

  function getAudio(enabled) {
    if (!enabled) return null;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch (e) { return null; }
  }

  function playNat20Sound(enabled) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now + i * 0.09);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.001, now + i * 0.09);
      gain.gain.linearRampToValueAtTime(0.14, now + i * 0.09 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.9);
      osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      osc.start(now + i * 0.09); osc.stop(now + i * 0.09 + 0.95);
    });
    [1567.98, 2093.00].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.28 + i * 0.1);
      gain.gain.setValueAtTime(0.12, now + 0.28 + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + 0.28 + i * 0.1); osc.stop(now + 1.45);
    });
  }

  function playChampionCritSound(enabled) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;
    [1180, 1790, 2640].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.55);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.65);
    });
    [293.66, 440.00, 587.33, 739.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2000, now + 0.08);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + 0.08 + i * 0.05);
      gain.gain.setValueAtTime(0.11, now + 0.08 + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      osc.start(now + 0.08 + i * 0.05); osc.stop(now + 1.2);
    });
  }

  function playMaxRollSound(enabled) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;
    // Arcane dragon-lightning surge + crystalline chime
    [392.00, 587.33, 783.99, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.13, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.75);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + i * 0.06); osc.stop(now + i * 0.06 + 0.8);
    });
  }

  function playNat1Sound(enabled) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;
    [[220, 146.83], [155.56, 103.83]].forEach(([f1, f2], idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, now);
      osc.type = 'sawtooth';
      const t = now + idx * 0.22;
      osc.frequency.setValueAtTime(f1, t);
      osc.frequency.exponentialRampToValueAtTime(f2, t + 0.55);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.7);
    });
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.55);
    subGain.gain.setValueAtTime(0.28, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    sub.connect(subGain); subGain.connect(ctx.destination);
    sub.start(now); sub.stop(now + 0.65);
  }

  function makeNumberTexture(text, colorHex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = colorHex;
    const fontSize = String(text).length >= 3 ? 98 : 130;
    g.font = `900 ${fontSize}px "JetBrains Mono", monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,0.88)';
    g.shadowBlur = 12;
    g.fillText(String(text), 128, 134);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function buildGeometryForSides(sides) {
    switch (Number(sides)) {
      case 4:  return new THREE.TetrahedronGeometry(1.32, 0);
      case 6:  return new THREE.BoxGeometry(1.55, 1.55, 1.55);
      case 8:  return new THREE.OctahedronGeometry(1.24, 0);
      case 10:
      case 100: {
        const g = new THREE.OctahedronGeometry(1.22, 0);
        g.scale(1, 1.25, 1);
        return g;
      }
      case 12: return new THREE.DodecahedronGeometry(1.18, 0);
      default: return new THREE.IcosahedronGeometry(1.18, 0);
    }
  }

  function ensureThree() {
    if (threeRenderer || typeof THREE === 'undefined') return;
    ensureStylesAndDom();
    const wrap = document.getElementById('crit-3d-wrap');
    threeScene = new THREE.Scene();
    threeCam = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    threeCam.position.set(0, 0, 4.4);
    threeRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    threeRenderer.setSize(260, 260);
    threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    threeRenderer.setClearColor(0x000000, 0);
    wrap.appendChild(threeRenderer.domElement);

    const amb = new THREE.AmbientLight(0xffffff, 0.78);
    const key = new THREE.DirectionalLight(0xfff1cc, 1.35);
    key.position.set(3, 4, 5);
    const rim = new THREE.DirectionalLight(0xff9b54, 0.9);
    rim.position.set(-4, -2, 2);
    threeScene.add(amb, key, rim);
  }

  function show({ mode, sides = 20, dieNumber, title, roller, label, expr, total, soundEnabled = true }) {
    ensureStylesAndDom();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);

    if (dieGroup) {
      threeScene.remove(dieGroup);
      dieGroup = null;
    }

    const palettes = {
      fumble:   { body: 0x5c1111, edge: 0xff5a5a, text: '#ffcccc', defaultTitle: 'CRITICAL FAIL · NAT 1' },
      champion: { body: 0x8f2414, edge: 0xffcc4d, text: '#ffe699', defaultTitle: '⚔️ CHAMPION CRIT · 19!' },
      maxroll:  { body: 0x124e78, edge: 0x73dbff, text: '#e3f7ff', defaultTitle: `🔥 MAX ROLL · d${sides}!` },
      crit:     { body: 0xb87e14, edge: 0xfff0a6, text: '#fff7d6', defaultTitle: '✦ CRITICAL HIT · NAT 20 ✦' }
    };
    const palette = palettes[mode] || palettes.crit;

    dieGroup = new THREE.Group();
    const geo = buildGeometryForSides(sides);
    const mat = new THREE.MeshStandardMaterial({
      color: palette.body,
      roughness: 0.26,
      metalness: 0.65,
      flatShading: true
    });
    const mesh = new THREE.Mesh(geo, mat);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: palette.edge, linewidth: 2 })
    );
    dieGroup.add(mesh, edges);

    const spriteMat = new THREE.SpriteMaterial({
      map: makeNumberTexture(dieNumber, palette.text),
      transparent: true,
      depthTest: false
    });
    faceSprite = new THREE.Sprite(spriteMat);
    faceSprite.scale.set(1.15, 1.15, 1);
    faceSprite.position.set(0, 0, 1.28);
    dieGroup.add(faceSprite);
    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = `active mode-${mode}`;
    document.getElementById('crit-title').textContent = title || palette.defaultTitle;
    document.getElementById('crit-subtitle').textContent = `${roller || 'Adventurer'}${label ? ' : ' + label : ''}`;
    document.getElementById('crit-formula').textContent = `${expr || ''} = ${total}`;

    if (mode === 'fumble') playNat1Sound(soundEnabled);
    else if (mode === 'champion') playChampionCritSound(soundEnabled);
    else if (mode === 'maxroll') playMaxRollSound(soundEnabled);
    else playNat20Sound(soundEnabled);

    const start = performance.now();
    function tick(now) {
      const elapsed = (now - start) / 1000;
      const spinDecay = Math.max(0.015, Math.exp(-elapsed * 2.2) * 0.24);
      dieGroup.rotation.x += spinDecay;
      dieGroup.rotation.y += spinDecay * 1.35;
      const popScale = elapsed < 0.35
        ? 0.25 + 0.85 * Math.sin((elapsed / 0.35) * (Math.PI / 2))
        : 1 + Math.sin(elapsed * 3) * 0.03;
      dieGroup.scale.setScalar(popScale);
      faceSprite.material.opacity = elapsed > 0.42 ? Math.min(1, (elapsed - 0.42) * 3) : 0;
      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => {
        if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; }
      }, 300);
    }, 4200);
  }

  function parseSidesFromRoll(r) {
    if (r && r.sides) return Number(r.sides);
    const m = String((r && r.expr) || '').match(/d(\d+)/i);
    return m ? parseInt(m[1], 10) : 20;
  }

  function triggerFromEntry(entry, opts = {}) {
    if (!entry || !Array.isArray(entry.rolls) || entry.rolls.length === 0) return false;
    const soundEnabled = opts.soundEnabled !== false;

    const champRoll = entry.rolls.find(r => r.isChampionCrit);
    const critRoll = entry.rolls.find(r => r.isCrit);
    const fumbleRoll = entry.rolls.find(r => r.isFumble);
    const maxRoll = entry.rolls.find(r => {
      if (r.isMaxRoll) return true;
      const s = parseSidesFromRoll(r);
      return s > 0 && s !== 20 && Array.isArray(r.values) && r.values.some(v => v === s);
    });

    if (entry.isChampionCrit || champRoll) {
      const r = champRoll || entry.rolls[0];
      show({ mode: 'champion', sides: 20, dieNumber: 19, roller: entry.roller, label: entry.label, expr: r.expr, total: r.total, soundEnabled });
      return true;
    }
    if (entry.isCrit || critRoll) {
      const r = critRoll || entry.rolls[0];
      show({ mode: 'crit', sides: 20, dieNumber: 20, roller: entry.roller, label: entry.label, expr: r.expr, total: r.total, soundEnabled });
      return true;
    }
    if (entry.isFumble || fumbleRoll) {
      const r = fumbleRoll || entry.rolls[0];
      show({ mode: 'fumble', sides: 20, dieNumber: 1, roller: entry.roller, label: entry.label, expr: r.expr, total: r.total, soundEnabled });
      return true;
    }
    if (entry.isMaxRoll || maxRoll) {
      const r = maxRoll || entry.rolls[0];
      const sides = parseSidesFromRoll(r);
      const countMax = r.maxDieCount || (Array.isArray(r.values) ? r.values.filter(v => v === sides).length : 1);
      const title = countMax > 1 ? `🔥 MAX ROLL · ${countMax}× d${sides}!` : `🔥 MAX ROLL · d${sides}!`;
      show({ mode: 'maxroll', sides, dieNumber: sides, title, roller: entry.roller, label: entry.label, expr: r.expr, total: r.total, soundEnabled });
      return true;
    }
    return false;
  }

  window.Crit3D = { show, triggerFromEntry };
})();
