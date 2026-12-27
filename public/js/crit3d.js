/* ============================================================
   Shared 3D Critical & Max Roll Pop-up Alert Engine
   Used by both Main Dashboard (index.html) and OBS Overlay (overlay.html)
   Supports: Nat 20, Fighter Champion 19 (Attack), Nat 1, and Max Die Roll (d4/d6/d8/d10/d12/d100)
   ============================================================ */
(function () {
  if (window.Crit3D) return;

  let audioCtx = null;
  let masterGainNode = null;
  let masterVolume = 0.7;

  function setVolume(vol) {
    const v = Math.max(0, Math.min(1, Number(vol)));
    if (!Number.isNaN(v)) masterVolume = v;
    if (masterGainNode && audioCtx) {
      masterGainNode.gain.setTargetAtTime(masterVolume, audioCtx.currentTime, 0.02);
    }
  }
  function getVolume() { return masterVolume; }

  // โหลดระดับเสียงเริ่มต้นจาก localStorage (ถ้ามี)
  try {
    const savedVol = localStorage.getItem('dm-dashboard-volume');
    if (savedVol !== null && !Number.isNaN(parseFloat(savedVol))) {
      masterVolume = Math.max(0, Math.min(1, parseFloat(savedVol)));
    }
  } catch (e) {}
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
        #crit-alert-stage.mode-spell-t1 .crit-rays {
          opacity: 0.78;
          background: repeating-conic-gradient(from 0deg, rgba(94, 234, 212, 0.34) 0deg 15deg, transparent 15deg 36deg);
          -webkit-mask-image: radial-gradient(circle, black 22%, transparent 68%);
          mask-image: radial-gradient(circle, black 22%, transparent 68%);
        }
        #crit-alert-stage.mode-spell-t2 .crit-rays {
          opacity: 0.9;
          background: repeating-conic-gradient(from 0deg, rgba(167, 139, 250, 0.44) 0deg 12deg, rgba(56, 189, 248, 0.28) 12deg 18deg, transparent 18deg 30deg);
          -webkit-mask-image: radial-gradient(circle, black 25%, transparent 72%);
          mask-image: radial-gradient(circle, black 25%, transparent 72%);
        }
        #crit-alert-stage.mode-spell-t3 .crit-rays {
          opacity: 0.95;
          background: repeating-conic-gradient(from 0deg, rgba(251, 146, 60, 0.48) 0deg 10deg, rgba(250, 204, 21, 0.34) 10deg 16deg, transparent 16deg 26deg);
          -webkit-mask-image: radial-gradient(circle, black 26%, transparent 76%);
          mask-image: radial-gradient(circle, black 26%, transparent 76%);
        }
        #crit-alert-stage.mode-spell-t4 .crit-rays {
          opacity: 1;
          background: repeating-conic-gradient(from 0deg, rgba(255, 245, 200, 0.56) 0deg 8deg, rgba(244, 63, 94, 0.38) 8deg 14deg, rgba(56, 189, 248, 0.36) 14deg 18deg, transparent 18deg 24deg);
          -webkit-mask-image: radial-gradient(circle, black 30%, transparent 80%);
          mask-image: radial-gradient(circle, black 30%, transparent 80%);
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
        #crit-alert-stage.mode-spell-t1 .crit-ring { border-color: #5eead4; }
        #crit-alert-stage.mode-spell-t2 .crit-ring { border-color: #a78bfa; }
        #crit-alert-stage.mode-spell-t3 .crit-ring { border-color: #fb923c; }
        #crit-alert-stage.mode-spell-t4 .crit-ring { border-color: #fef08a; border-width: 6px; }
        #crit-alert-stage.mode-fumble .crit-ring { border-color: #e03c3c; }
        #crit-3d-wrap {
          position: relative;
          z-index: 2;
          width: 380px;
          height: 380px;
          margin: -60px;
          pointer-events: none;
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
        #crit-alert-stage.mode-spell-t1 .crit-ribbon {
          border-color: #5eead4;
          background: linear-gradient(180deg, #0d2b2a, #071918);
          color: #ccfbf1;
        }
        #crit-alert-stage.mode-spell-t2 .crit-ribbon {
          border-color: #a78bfa;
          background: linear-gradient(180deg, #21143d, #110924);
          color: #ede9fe;
        }
        #crit-alert-stage.mode-spell-t3 .crit-ribbon {
          border-color: #fb923c;
          background: linear-gradient(180deg, #3d180a, #1f0a04);
          color: #ffedd5;
        }
        #crit-alert-stage.mode-spell-t4 .crit-ribbon {
          border-color: #fef08a;
          background: linear-gradient(180deg, #3b1025, #14081c);
          color: #fef9c3;
          box-shadow: 0 0 36px rgba(254, 240, 138, 0.45), 0 14px 36px rgba(0, 0, 0, 0.8);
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
        /* ---- Shared 2D Bottom-Right Roll Toast (for Main Web Dashboard) ---- */
        #web-dice-toast-stack {
          position: fixed;
          bottom: 20px;
          right: 20px;
          z-index: 9000;
          display: flex;
          flex-direction: column;
          gap: 9px;
          width: 320px;
          max-width: calc(100vw - 28px);
          pointer-events: none;
        }
        @keyframes webToastIn {
          0%   { opacity: 0; transform: translateX(28px) scale(0.95); }
          100% { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes webToastOut {
          0%   { opacity: 1; transform: translateY(0) scale(1); }
          100% { opacity: 0; transform: translateY(-8px) scale(0.96); }
        }
        @keyframes webSpinDie2d {
          0%   { transform: rotate(-180deg) scale(0.72); }
          65%  { transform: rotate(20deg) scale(1.08); }
          100% { transform: rotate(0deg) scale(1); }
        }
        .web-roll-toast {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 10px 13px;
          border-radius: 8px;
          background: #f4e6c8;
          color: #26180d;
          border: 2.5px solid #4a2e16;
          border-left: 6px solid #c58f2b;
          box-shadow: 4px 4px 0 rgba(14, 8, 4, 0.72), 0 8px 20px rgba(0, 0, 0, 0.4);
          animation: webToastIn 0.26s cubic-bezier(.22,1,.36,1) forwards;
        }
        html[data-theme="midnight"] .web-roll-toast {
          background: #231810;
          color: #f4e7cf;
          border-color: #7c5832;
          border-left-color: #e0ad48;
        }
        .web-roll-toast.is-crit { border-color: #d9a028; border-left-color: #f2be42; background: linear-gradient(135deg, #fbf0cf, #f3dc9b); }
        html[data-theme="midnight"] .web-roll-toast.is-crit { background: linear-gradient(135deg, #322410, #23180c); }
        .web-roll-toast.is-maxroll { border-color: #2d88c4; border-left-color: #4ec3ff; background: linear-gradient(135deg, #e1f4ff, #c2e7fc); }
        html[data-theme="midnight"] .web-roll-toast.is-maxroll { background: linear-gradient(135deg, #102a40, #0a1b2b); }
        .web-roll-toast.is-fumble { border-color: #9e2626; border-left-color: #d43838; background: linear-gradient(135deg, #f5d8d4, #ecc0ba); }
        html[data-theme="midnight"] .web-roll-toast.is-fumble { background: linear-gradient(135deg, #331414, #210d0d); }
        .web-roll-toast.leaving { animation: webToastOut 0.42s ease-in forwards; }
        .web-toast-die {
          width: 42px; height: 42px;
          border-radius: 7px;
          border: 2px solid #5c3a1e;
          background: #2b1a0e;
          color: #f0c05a;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          animation: webSpinDie2d 0.5s cubic-bezier(.22,1,.36,1);
        }
        .web-roll-toast.is-crit .web-toast-die { background: #52340b; border-color: #f2be42; color: #ffe082; }
        .web-roll-toast.is-maxroll .web-toast-die { background: #0f3859; border-color: #4ec3ff; color: #b8ebff; }
        .web-roll-toast.is-fumble .web-toast-die { background: #4a1212; border-color: #e04f4f; color: #ff9e9e; }
        .web-toast-meta { flex: 1; min-width: 0; }
        .web-toast-head { display: flex; align-items: center; gap: 6px; margin-bottom: 2px; }
        .web-toast-name { font-family: 'Cinzel', Georgia, serif; font-weight: 800; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .web-toast-tag { font-family: 'JetBrains Mono', monospace; font-size: 9px; font-weight: 700; padding: 1px 5px; border-radius: 3px; background: rgba(74, 46, 22, 0.14); color: #6b4423; text-transform: uppercase; }
        html[data-theme="midnight"] .web-toast-tag { background: rgba(240, 192, 90, 0.16); color: #e0ad48; }
        .web-toast-sub { font-size: 11px; opacity: 0.84; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .web-toast-expr { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; opacity: 0.72; margin-top: 2px; }
        .web-toast-total { font-family: 'JetBrains Mono', monospace; font-weight: 800; font-size: 26px; line-height: 1; min-width: 40px; text-align: right; color: #3a200c; }
        html[data-theme="midnight"] .web-toast-total { color: #f5c969; }
        .web-roll-toast.is-crit .web-toast-total { color: #a66900; }
        html[data-theme="midnight"] .web-roll-toast.is-crit .web-toast-total { color: #ffe07d; }
        .web-roll-toast.is-maxroll .web-toast-total { color: #0e5f96; }
        html[data-theme="midnight"] .web-roll-toast.is-maxroll .web-toast-total { color: #7cd8ff; }
        .web-roll-toast.is-fumble .web-toast-total { color: #9e1b1b; }
        html[data-theme="midnight"] .web-roll-toast.is-fumble .web-toast-total { color: #ff7a7a; }
        /* Soft Mana Restore Toast */
        .web-roll-toast.is-mana {
          border-color: #2c8da8;
          border-left-color: #5eead4;
          background: linear-gradient(135deg, #dff6f7, #c2edf2);
        }
        html[data-theme="midnight"] .web-roll-toast.is-mana {
          background: linear-gradient(135deg, #0d2b33, #081c24);
        }
        .web-roll-toast.is-mana .web-toast-die {
          background: #0d3a45;
          border-color: #5eead4;
          color: #99f6e4;
          animation: none;
        }
        .web-roll-toast.is-mana .web-toast-total { color: #0e7490; font-size: 20px; }
        html[data-theme="midnight"] .web-roll-toast.is-mana .web-toast-total { color: #5eead4; }

        /* ---- Barbarian RAGE 3D Mode & Persistent Burning Fire Screen Border ---- */
        #crit-alert-stage.mode-rage .crit-rays {
          opacity: 1;
          background: repeating-conic-gradient(from 0deg, rgba(255, 68, 0, 0.56) 0deg 10deg, rgba(255, 196, 0, 0.36) 10deg 15deg, transparent 15deg 24deg);
          -webkit-mask-image: radial-gradient(circle, black 28%, transparent 78%);
          mask-image: radial-gradient(circle, black 28%, transparent 78%);
        }
        #crit-alert-stage.mode-rage .crit-ring { border-color: #ff4500; border-width: 6px; }
        #crit-alert-stage.mode-rage #crit-3d-wrap { animation: critFumbleShake 0.7s ease-in-out 0.1s; }
        #crit-alert-stage.mode-rage .crit-ribbon {
          border-color: #ff5722;
          background: linear-gradient(180deg, #4a0d05, #1c0301);
          color: #ffd6a5;
          box-shadow: 0 0 40px rgba(255, 69, 0, 0.65), 0 14px 36px rgba(0, 0, 0, 0.85);
        }

        @keyframes rageFireFlicker {
          0%, 100% {
            box-shadow:
              inset 0 0 38px 10px rgba(255, 60, 0, 0.62),
              inset 0 0 95px 18px rgba(185, 22, 0, 0.42),
              inset 0 -14px 48px 12px rgba(255, 165, 0, 0.52);
            opacity: 0.92;
          }
          35% {
            box-shadow:
              inset 0 0 48px 14px rgba(255, 90, 0, 0.72),
              inset 0 0 115px 24px rgba(205, 28, 0, 0.5),
              inset 0 -22px 62px 16px rgba(255, 195, 0, 0.62);
            opacity: 1;
          }
          70% {
            box-shadow:
              inset 0 0 32px 8px rgba(235, 45, 0, 0.56),
              inset 0 0 85px 14px rgba(165, 18, 0, 0.36),
              inset 0 -10px 40px 10px rgba(255, 140, 0, 0.46);
            opacity: 0.86;
          }
        }
        #rage-fire-border {
          position: fixed;
          inset: 0;
          z-index: 8800;
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.45s ease;
          border: 4px solid rgba(255, 92, 0, 0.85);
        }
        #rage-fire-border.active {
          opacity: 1;
          animation: rageFireFlicker 1.35s ease-in-out infinite;
        }
        .rage-fire-pill {
          position: fixed;
          top: 14px;
          left: 50%;
          transform: translateX(-50%);
          padding: 4px 14px;
          border-radius: 999px;
          background: linear-gradient(90deg, #5c0e04, #9e1b08, #5c0e04);
          border: 2px solid #ff9442;
          color: #ffe8b3;
          font-family: 'Cinzel', Georgia, serif;
          font-weight: 800;
          font-size: 12px;
          letter-spacing: 0.12em;
          box-shadow: 0 4px 18px rgba(255, 69, 0, 0.6);
        }

        /* Zen Calm Restore Toast */
        .web-roll-toast.is-zen {
          border-color: #3d8c62;
          border-left-color: #7cd4a4;
          background: linear-gradient(135deg, #e6f7ee, #d0f0df);
        }
        html[data-theme="midnight"] .web-roll-toast.is-zen {
          background: linear-gradient(135deg, #0f291c, #081a11);
        }
        .web-roll-toast.is-zen .web-toast-die {
          background: #143d28;
          border-color: #7cd4a4;
          color: #bbf7d0;
          animation: none;
        }
        .web-roll-toast.is-zen .web-toast-total { color: #1f6b43; font-size: 20px; }
        html[data-theme="midnight"] .web-roll-toast.is-zen .web-toast-total { color: #86efac; }

        /* Turn Economy Pop-up Alert Toast (Action / Bonus / Reaction) */
        .web-roll-toast.is-econ-action   { border-color: #9e1f1f; border-left-color: #d93838; }
        .web-roll-toast.is-econ-bonus    { border-color: #9c630c; border-left-color: #ebb038; }
        .web-roll-toast.is-econ-reaction { border-color: #1b4f94; border-left-color: #2f7ad1; }
        .web-roll-toast.is-econ-action .web-toast-die   { background: #5c1414; border-color: #ef4444; color: #fecaca; animation: none; }
        .web-roll-toast.is-econ-bonus .web-toast-die    { background: #4f3108; border-color: #f59e0b; color: #fde68a; animation: none; }
        .web-roll-toast.is-econ-reaction .web-toast-die { background: #102a52; border-color: #60a5fa; color: #bfdbfe; animation: none; }
        .web-roll-toast.is-econ-action .web-toast-total   { font-size: 13px; color: #b91c1c; }
        .web-roll-toast.is-econ-bonus .web-toast-total    { font-size: 13px; color: #a16207; }
        .web-roll-toast.is-econ-reaction .web-toast-total { font-size: 13px; color: #1d4ed8; }
        html[data-theme="midnight"] .web-roll-toast.is-econ-action .web-toast-total   { color: #fca5a5; }
        html[data-theme="midnight"] .web-roll-toast.is-econ-bonus .web-toast-total    { color: #fde68a; }
        html[data-theme="midnight"] .web-roll-toast.is-econ-reaction .web-toast-total { color: #93c5fd; }

        /* ---- 8 D&D Magic School 3D Stage Themes ---- */
        #crit-alert-stage.mode-school-evocation .crit-rays     { opacity: 0.96; background: repeating-conic-gradient(from 0deg, rgba(255, 87, 34, 0.5) 0deg 10deg, rgba(250, 204, 21, 0.34) 10deg 16deg, transparent 16deg 26deg); -webkit-mask-image: radial-gradient(circle, black 26%, transparent 76%); mask-image: radial-gradient(circle, black 26%, transparent 76%); }
        #crit-alert-stage.mode-school-evocation .crit-ring     { border-color: #ff6b2b; border-width: 5px; }
        #crit-alert-stage.mode-school-evocation .crit-ribbon   { border-color: #ff6b2b; background: linear-gradient(180deg, #471408, #1f0703); color: #ffedd5; box-shadow: 0 0 36px rgba(255, 87, 34, 0.55), 0 12px 32px rgba(0,0,0,0.8); }

        #crit-alert-stage.mode-school-abjuration .crit-rays    { opacity: 0.92; background: repeating-conic-gradient(from 0deg, rgba(56, 189, 248, 0.44) 0deg 12deg, rgba(224, 242, 254, 0.24) 12deg 18deg, transparent 18deg 30deg); -webkit-mask-image: radial-gradient(circle, black 24%, transparent 74%); mask-image: radial-gradient(circle, black 24%, transparent 74%); }
        #crit-alert-stage.mode-school-abjuration .crit-ring    { border-color: #38bdf8; border-width: 5px; }
        #crit-alert-stage.mode-school-abjuration .crit-ribbon  { border-color: #38bdf8; background: linear-gradient(180deg, #0b2942, #051321); color: #e0f2fe; box-shadow: 0 0 34px rgba(56, 189, 248, 0.5), 0 12px 32px rgba(0,0,0,0.8); }

        #crit-alert-stage.mode-school-divination .crit-rays    { opacity: 0.94; background: repeating-conic-gradient(from 0deg, rgba(251, 191, 36, 0.46) 0deg 12deg, rgba(129, 140, 248, 0.3) 12deg 18deg, transparent 18deg 30deg); -webkit-mask-image: radial-gradient(circle, black 25%, transparent 75%); mask-image: radial-gradient(circle, black 25%, transparent 75%); }
        #crit-alert-stage.mode-school-divination .crit-ring    { border-color: #fbbf24; border-width: 5px; }
        #crit-alert-stage.mode-school-divination .crit-ribbon  { border-color: #fbbf24; background: linear-gradient(180deg, #271f47, #110d24); color: #fef3c7; box-shadow: 0 0 34px rgba(251, 191, 36, 0.48), 0 12px 32px rgba(0,0,0,0.8); }

        #crit-alert-stage.mode-school-conjuration .crit-rays   { opacity: 0.94; background: repeating-conic-gradient(from 0deg, rgba(16, 185, 129, 0.46) 0deg 11deg, rgba(94, 234, 212, 0.28) 11deg 17deg, transparent 17deg 28deg); -webkit-mask-image: radial-gradient(circle, black 25%, transparent 76%); mask-image: radial-gradient(circle, black 25%, transparent 76%); }
        #crit-alert-stage.mode-school-conjuration .crit-ring   { border-color: #10b981; border-width: 5px; }
        #crit-alert-stage.mode-school-conjuration .crit-ribbon { border-color: #34d399; background: linear-gradient(180deg, #083326, #031a13); color: #d1fae5; box-shadow: 0 0 34px rgba(16, 185, 129, 0.5), 0 12px 32px rgba(0,0,0,0.8); }

        #crit-alert-stage.mode-school-enchantment .crit-rays   { opacity: 0.94; background: repeating-conic-gradient(from 0deg, rgba(236, 72, 153, 0.46) 0deg 12deg, rgba(216, 180, 254, 0.3) 12deg 18deg, transparent 18deg 30deg); -webkit-mask-image: radial-gradient(circle, black 24%, transparent 75%); mask-image: radial-gradient(circle, black 24%, transparent 75%); }
        #crit-alert-stage.mode-school-enchantment .crit-ring   { border-color: #ec4899; border-width: 5px; }
        #crit-alert-stage.mode-school-enchantment .crit-ribbon { border-color: #f472b6; background: linear-gradient(180deg, #42102c, #210717); color: #fce7f3; box-shadow: 0 0 34px rgba(236, 72, 153, 0.52), 0 12px 32px rgba(0,0,0,0.8); }

        #crit-alert-stage.mode-school-illusion .crit-rays      { opacity: 0.92; background: repeating-conic-gradient(from 0deg, rgba(139, 92, 246, 0.46) 0deg 12deg, rgba(103, 232, 249, 0.28) 12deg 18deg, transparent 18deg 30deg); -webkit-mask-image: radial-gradient(circle, black 24%, transparent 75%); mask-image: radial-gradient(circle, black 24%, transparent 75%); }
        #crit-alert-stage.mode-school-illusion .crit-ring      { border-color: #a78bfa; border-width: 5px; }
        #crit-alert-stage.mode-school-illusion .crit-ribbon    { border-color: #a78bfa; background: linear-gradient(180deg, #241347, #100824); color: #ede9fe; box-shadow: 0 0 34px rgba(139, 92, 246, 0.52), 0 12px 32px rgba(0,0,0,0.8); }

        #crit-alert-stage.mode-school-necromancy .crit-rays    { opacity: 0.94; background: repeating-conic-gradient(from 0deg, rgba(132, 204, 22, 0.44) 0deg 10deg, rgba(88, 28, 135, 0.36) 10deg 16deg, transparent 16deg 26deg); -webkit-mask-image: radial-gradient(circle, black 26%, transparent 76%); mask-image: radial-gradient(circle, black 26%, transparent 76%); }
        #crit-alert-stage.mode-school-necromancy .crit-ring    { border-color: #84cc16; border-width: 5px; }
        #crit-alert-stage.mode-school-necromancy .crit-ribbon  { border-color: #a3e635; background: linear-gradient(180deg, #1b290c, #0d0817); color: #ecfccb; box-shadow: 0 0 36px rgba(132, 204, 22, 0.45), 0 12px 32px rgba(0,0,0,0.85); }

        #crit-alert-stage.mode-school-transmutation .crit-rays { opacity: 0.94; background: repeating-conic-gradient(from 0deg, rgba(245, 158, 11, 0.46) 0deg 12deg, rgba(45, 212, 191, 0.3) 12deg 18deg, transparent 18deg 30deg); -webkit-mask-image: radial-gradient(circle, black 25%, transparent 75%); mask-image: radial-gradient(circle, black 25%, transparent 75%); }
        #crit-alert-stage.mode-school-transmutation .crit-ring { border-color: #f59e0b; border-width: 5px; }
        #crit-alert-stage.mode-school-transmutation .crit-ribbon { border-color: #fbbf24; background: linear-gradient(180deg, #3b2308, #141f1e); color: #fef3c7; box-shadow: 0 0 34px rgba(245, 158, 11, 0.48), 0 12px 32px rgba(0,0,0,0.8); }

        /* ---- Fighter ACTION SURGE (War-Stomp + UI Gravity Drop & Smooth Snap-back) & SECOND WIND ---- */
        #crit-alert-stage.mode-surge .crit-rays {
          opacity: 1;
          background: repeating-conic-gradient(from 0deg, rgba(250, 204, 21, 0.5) 0deg 9deg, rgba(255, 255, 255, 0.25) 9deg 14deg, transparent 14deg 24deg);
          -webkit-mask-image: radial-gradient(circle, black 26%, transparent 78%);
          mask-image: radial-gradient(circle, black 26%, transparent 78%);
        }
        #crit-alert-stage.mode-surge .crit-ring { border-color: #facc15; border-width: 6px; }
        #crit-alert-stage.mode-surge .crit-ribbon {
          border-color: #facc15;
          background: linear-gradient(180deg, #362807, #171003);
          color: #fef08a;
          box-shadow: 0 0 38px rgba(250, 204, 21, 0.55), 0 14px 36px rgba(0, 0, 0, 0.85);
        }
        #crit-alert-stage.mode-wind .crit-rays {
          opacity: 0.92;
          background: repeating-conic-gradient(from 0deg, rgba(52, 211, 153, 0.42) 0deg 14deg, rgba(167, 243, 208, 0.22) 14deg 20deg, transparent 20deg 32deg);
          -webkit-mask-image: radial-gradient(circle, black 24%, transparent 74%);
          mask-image: radial-gradient(circle, black 24%, transparent 74%);
        }
        #crit-alert-stage.mode-wind .crit-ring { border-color: #34d399; border-width: 5px; }
        #crit-alert-stage.mode-wind .crit-ribbon {
          border-color: #34d399;
          background: linear-gradient(180deg, #0b3324, #051a12);
          color: #d1fae5;
          box-shadow: 0 0 32px rgba(52, 211, 153, 0.45), 0 14px 36px rgba(0, 0, 0, 0.8);
        }

        /* UI Stomp Quake: ทุก Element บนหน้าจอโดนแรงกระทืบเท้าศึกจนเอียงตกแล้วเด้งกลับนิ่งอย่างทรงพลัง */
        @keyframes uiStompDropL {
          0%   { transform: translate3d(0, 0, 0) rotate(0deg); }
          14%  { transform: translate3d(-5px, 16px, 0) rotate(-2.2deg) scale(0.985); }
          32%  { transform: translate3d(4px, 9px, 0) rotate(1.4deg); }
          58%  { transform: translate3d(-2px, -4px, 0) rotate(-0.5deg) scale(1.008); }
          100% { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
        }
        @keyframes uiStompDropR {
          0%   { transform: translate3d(0, 0, 0) rotate(0deg); }
          14%  { transform: translate3d(6px, 18px, 0) rotate(2.4deg) scale(0.982); }
          34%  { transform: translate3d(-4px, 10px, 0) rotate(-1.5deg); }
          60%  { transform: translate3d(2px, -4px, 0) rotate(0.5deg) scale(1.008); }
          100% { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
        }
        body.stomp-quake .card:nth-child(odd),
        body.stomp-quake .panel:nth-child(odd),
        body.stomp-quake .tiamat-hero,
        body.stomp-quake .roll-card:nth-child(odd) {
          animation: uiStompDropL 0.92s cubic-bezier(.22, 1.25, .36, 1) both;
        }
        body.stomp-quake .card:nth-child(even),
        body.stomp-quake .panel:nth-child(even),
        body.stomp-quake .roll-card:nth-child(even) {
          animation: uiStompDropR 0.96s cubic-bezier(.22, 1.25, .36, 1) 0.03s both;
        }

        /* ---- Screen Shatter / Glass Crack Overlay on Action Surge 3D Impact ---- */
        @keyframes crackImpactFlash {
          0%   { opacity: 0; transform: scale(0.82); }
          10%  { opacity: 1; transform: scale(1.03); }
          22%  { opacity: 0.96; transform: scale(1); }
          78%  { opacity: 0.85; transform: scale(1); }
          100% { opacity: 0; transform: scale(1.04); }
        }
        #screen-crack-overlay {
          position: fixed;
          inset: 0;
          z-index: 9998;
          pointer-events: none;
          opacity: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          will-change: transform, opacity;
          background: radial-gradient(circle at 50% 50%, rgba(254, 240, 138, 0.28), rgba(255, 255, 255, 0.05) 35%, transparent 70%);
        }
        #screen-crack-overlay.shatter {
          animation: crackImpactFlash 2.6s cubic-bezier(.16, 1, .3, 1) forwards;
        }
        #screen-crack-overlay svg {
          width: 100vw;
          height: 100vh;
        }

        /* ---- Barbarian Rage: Ground-Smash Bruised Crater Overlay + Rapid Screen Shake ---- */
        @keyframes rageBruisePulse {
          0%   { opacity: 0.25; transform: scale(0.92); }
          18%  { opacity: 1; transform: scale(1.03); }
          100% { opacity: 0.78; transform: scale(1); }
        }
        @keyframes rageBruiseFade {
          0%   { opacity: 0.92; transform: scale(1); }
          100% { opacity: 0; transform: scale(1.04); }
        }
        @keyframes rageHitShake {
          0%   { transform: translate3d(0, 0, 0); }
          20%  { transform: translate3d(-11px, 9px, 0) rotate(-1.2deg); }
          45%  { transform: translate3d(10px, -7px, 0) rotate(1.1deg); }
          70%  { transform: translate3d(-6px, 5px, 0) rotate(-0.5deg); }
          100% { transform: translate3d(0, 0, 0) rotate(0deg); }
        }
        body.rage-hit-quake {
          animation: rageHitShake 0.24s cubic-bezier(.36,.07,.19,.97) both;
        }
        #rage-bruise-overlay {
          position: fixed;
          inset: 0;
          z-index: 9997;
          pointer-events: none;
          opacity: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          will-change: transform, opacity;
          background: radial-gradient(circle at 50% 50%, rgba(120, 16, 8, 0.44) 0%, rgba(45, 8, 4, 0.28) 38%, transparent 72%);
        }
        #rage-bruise-overlay.smash { animation: crackImpactFlash 2.4s cubic-bezier(.16, 1, .3, 1) forwards; }
        #rage-bruise-overlay svg {
          width: 100vw;
          height: 100vh;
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
    if (!enabled || masterVolume <= 0.001) return null;
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        masterGainNode = audioCtx.createGain();
        masterGainNode.gain.value = masterVolume;
        masterGainNode.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch (e) { return null; }
  }
  function audioDest(ctx) {
    return masterGainNode || ctx.destination;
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
      osc.connect(filter); filter.connect(gain); gain.connect(audioDest(ctx));
      osc.start(now + i * 0.09); osc.stop(now + i * 0.09 + 0.95);
    });
    [1567.98, 2093.00].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.28 + i * 0.1);
      gain.gain.setValueAtTime(0.12, now + 0.28 + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
      osc.connect(gain); gain.connect(audioDest(ctx));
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
      osc.connect(gain); gain.connect(audioDest(ctx));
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
      osc.connect(filter); filter.connect(gain); gain.connect(audioDest(ctx));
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
      osc.connect(gain); gain.connect(audioDest(ctx));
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
      osc.connect(filter); filter.connect(gain); gain.connect(audioDest(ctx));
      osc.start(t); osc.stop(t + 0.7);
    });
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.55);
    subGain.gain.setValueAtTime(0.28, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    sub.connect(subGain); subGain.connect(audioDest(ctx));
    sub.start(now); sub.stop(now + 0.65);
  }

  function makeNumberTexture(text, colorHex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = colorHex;
    const str = String(text);
    const fontSize = str.length >= 5 ? 62 : (str.length >= 3 ? 88 : 126);
    g.font = `900 ${fontSize}px "JetBrains Mono", monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,0.88)';
    g.shadowBlur = 12;
    g.fillText(str, 128, 134, 224);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createTrueD10Geometry() {
    const H = 1.38, R = 1.18, yBelt = 0.15;
    const top = [0, H, 0], bot = [0, -H, 0];
    const upper = [], lower = [];
    for (let k = 0; k < 5; k++) {
      const aU = (k * 2 * Math.PI) / 5;
      const aL = aU + Math.PI / 5;
      upper.push([R * Math.cos(aU), yBelt, R * Math.sin(aU)]);
      lower.push([R * Math.cos(aL), -yBelt, R * Math.sin(aL)]);
    }
    const positions = [];
    const pushTri = (a, b, c) => {
      const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
      const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
      const nx = aby * acz - abz * acy, ny = abz * acx - abx * acz, nz = abx * acy - aby * acx;
      const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, cz = (a[2] + b[2] + c[2]) / 3;
      if (nx * cx + ny * cy + nz * cz < 0) positions.push(...a, ...c, ...b);
      else positions.push(...a, ...b, ...c);
    };
    for (let k = 0; k < 5; k++) {
      const kn = (k + 1) % 5;
      pushTri(top, upper[k], lower[k]); pushTri(top, lower[k], upper[kn]);
      pushTri(bot, lower[k], upper[kn]); pushTri(bot, upper[kn], lower[kn]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    return geo;
  }

  function buildGeometryForSides(sides) {
    switch (Number(sides)) {
      case 4:  return new THREE.TetrahedronGeometry(1.32, 0);
      case 6:  return new THREE.BoxGeometry(1.55, 1.55, 1.55);
      case 8:  return new THREE.OctahedronGeometry(1.24, 0);
      case 10:
      case 100: return createTrueD10Geometry();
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
    threeRenderer.setSize(380, 380);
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

  // ============================================================
  // 🎲 SIGNATURE D&D TABLETOP WOODEN-TABLE DICE CLATTER AUDIO
  // Synced to the exact millisecond of each physical 3D bounce!
  // ============================================================
  function playTabletopDiceClatter(sides = 20, enabled = true) {
    const ctx = getAudio(enabled);
    if (!ctx) return;
    const dest = audioDest(ctx);
    const now = ctx.currentTime;

    // Heavier dice (d20/d12) sound deeper & fuller; lighter dice (d4/d6) sound crisper & higher
    const weightFactor = sides <= 6 ? 1.24 : (sides <= 10 ? 1.08 : 0.92);

    // Bounce timestamps (seconds) & relative impact energy matching the 3D parabolic physics!
    const bounces = [
      { t: 0.16, amp: 1.00, edgeDouble: true },
      { t: 0.44, amp: 0.68, edgeDouble: true },
      { t: 0.66, amp: 0.42, edgeDouble: false },
      { t: 0.81, amp: 0.24, edgeDouble: false },
      { t: 0.90, amp: 0.12, edgeDouble: false },
      { t: 0.97, amp: 0.06, edgeDouble: false }
    ];

    const triggerClack = (atTime, amp, pitchJitter) => {
      // 1) Crisp hard-resin click impulse (bandpass filtered noise, 14ms)
      const clickLen = Math.floor(ctx.sampleRate * 0.016);
      const clickBuf = ctx.createBuffer(1, clickLen, ctx.sampleRate);
      const cd = clickBuf.getChannelData(0);
      for (let i = 0; i < clickLen; i++) {
        cd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (clickLen * 0.22));
      }
      const clickSrc = ctx.createBufferSource();
      clickSrc.buffer = clickBuf;
      const cf = ctx.createBiquadFilter();
      cf.type = 'bandpass';
      cf.frequency.setValueAtTime((2850 * weightFactor) * pitchJitter, atTime);
      cf.Q.value = 2.6;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.42 * amp, atTime);
      clickSrc.connect(cf); cf.connect(cg); cg.connect(dest);
      clickSrc.start(atTime); clickSrc.stop(atTime + 0.02);

      // 2) Warm oak tabletop body knock (woody resonance)
      const wood = ctx.createOscillator();
      const wg = ctx.createGain();
      wood.type = 'triangle';
      const baseWood = (260 * weightFactor) * pitchJitter;
      wood.frequency.setValueAtTime(baseWood * 1.45, atTime);
      wood.frequency.exponentialRampToValueAtTime(baseWood * 0.65, atTime + 0.042);
      wg.gain.setValueAtTime(0.32 * amp, atTime);
      wg.gain.exponentialRampToValueAtTime(0.001, atTime + 0.052);
      wood.connect(wg); wg.connect(dest);
      wood.start(atTime); wood.stop(atTime + 0.056);
    };

    bounces.forEach((b, idx) => {
      const jitter = 0.94 + ((idx * 17) % 13) * 0.01;
      triggerClack(now + b.t, b.amp, jitter);
      // Secondary corner-edge micro-clack 22ms after main hit (makes it sound 100% like real plastic/resin dice!)
      if (b.edgeDouble) {
        triggerClack(now + b.t + 0.022, b.amp * 0.48, jitter * 1.12);
      }
    });
  }

  function show({ mode, sides = 20, dieNumber, title, roller, label, expr, total, rngSource = null, soundEnabled = true }) {
    ensureStylesAndDom();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);

    if (dieGroup) {
      threeScene.remove(dieGroup);
      dieGroup = null;
    }

    const isNormal = mode === 'normal';
    const SKIN_PALETTES = {
      dragonfire: { body: 0xb91c1c, emissive: 0x7f1d1d, edge: 0xfbbf24, text: '#fef3c7', metalness: 0.72, roughness: 0.22 },
      tiamat:     { body: 0x581c87, emissive: 0x991b1b, edge: 0xfde047, text: '#fef9c3', metalness: 0.78, roughness: 0.18 },
      arcane:     { body: 0x312e81, emissive: 0x4338ca, edge: 0x93c5fd, text: '#e0e7ff', metalness: 0.7, roughness: 0.2 },
      obsidian:   { body: 0x18181b, emissive: 0x27272a, edge: 0xf59e0b, text: '#fef08a', metalness: 0.88, roughness: 0.16 },
      emerald:    { body: 0x065f46, emissive: 0x047857, edge: 0x6ee7b7, text: '#d1fae5', metalness: 0.68, roughness: 0.22 },
      bloodruby:  { body: 0x881337, emissive: 0x9f1239, edge: 0xfda4af, text: '#ffe4e6', metalness: 0.74, roughness: 0.18 },
      frost:      { body: 0x0369a1, emissive: 0x0284c7, edge: 0xbae6fd, text: '#f0f9ff', metalness: 0.65, roughness: 0.15 },
      ivory:      { body: 0xe7d8b9, emissive: 0x785a28, edge: 0x7c2d12, text: '#2b1a0e', metalness: 0.3, roughness: 0.34 }
    };
    let activeSkinKey = 'dragonfire';
    try {
      const saved = (typeof window !== 'undefined' && window.__diceSkin) || localStorage.getItem('dm-dashboard-dice-skin');
      if (saved && SKIN_PALETTES[saved]) activeSkinKey = saved;
    } catch (e) {}
    const skinPal = SKIN_PALETTES[activeSkinKey] || SKIN_PALETTES.dragonfire;

    const palettes = {
      normal:   { body: skinPal.body, emissive: skinPal.emissive, edge: skinPal.edge, text: skinPal.text, metalness: skinPal.metalness, roughness: skinPal.roughness, defaultTitle: `d${sides} ROLL · ${total}` },
      fumble:   { body: 0x5c1111, emissive: 0x7f1d1d, edge: 0xff5a5a, text: '#ffcccc', metalness: 0.68, roughness: 0.24, defaultTitle: 'CRITICAL FAIL · NAT 1' },
      champion: { body: 0x8f2414, emissive: 0x991b1b, edge: 0xffcc4d, text: '#ffe699', metalness: 0.75, roughness: 0.2, defaultTitle: '⚔️ CHAMPION CRIT · 19!' },
      maxroll:  { body: 0x124e78, emissive: 0x0369a1, edge: 0x73dbff, text: '#e3f7ff', metalness: 0.72, roughness: 0.2, defaultTitle: `🔥 MAX ROLL · d${sides}!` },
      crit:     { body: 0xb87e14, emissive: 0x92400e, edge: 0xfff0a6, text: '#fff7d6', metalness: 0.82, roughness: 0.18, defaultTitle: '✦ CRITICAL HIT · NAT 20 ✦' }
    };
    const palette = palettes[mode] || palettes.crit;

    dieGroup = new THREE.Group();
    const dieBody = new THREE.Group();
    const geo = buildGeometryForSides(sides);
    const mat = new THREE.MeshStandardMaterial({
      color: palette.body,
      emissive: palette.emissive || 0x000000,
      emissiveIntensity: 0.35,
      roughness: palette.roughness ?? 0.24,
      metalness: palette.metalness ?? 0.65,
      flatShading: true
    });
    const mesh = new THREE.Mesh(geo, mat);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: palette.edge, linewidth: 2 })
    );
    dieBody.add(mesh, edges);
    dieGroup.add(dieBody);

    const spriteMat = new THREE.SpriteMaterial({
      map: makeNumberTexture(dieNumber, palette.text),
      transparent: true,
      depthTest: false
    });
    faceSprite = new THREE.Sprite(spriteMat);
    faceSprite.scale.set(1.18, 1.18, 1);
    faceSprite.position.set(0, 0, 1.32);
    dieGroup.add(faceSprite);
    threeScene.add(dieGroup);

    const rngTag = rngSource === 'quantum'
      ? ' · ⚛️ QUANTUM RNG'
      : (rngSource === 'atmospheric' ? ' · 🌩️ TRUE RNG' : '');
    const stage = document.getElementById('crit-alert-stage');
    stage.className = `active mode-${isNormal ? 'surge' : mode}`;
    document.getElementById('crit-title').textContent = title || palette.defaultTitle;
    document.getElementById('crit-subtitle').textContent = `${roller || 'Adventurer'}${label ? ' : ' + label : ''}${rngTag}`;
    document.getElementById('crit-formula').textContent = `${expr || ''} = ${total}`;

    // Always play signature D&D wooden-tabletop dice clatter synced to the 3D bounces!
    playTabletopDiceClatter(sides, soundEnabled);

    // Special dramatic fanfare plays right when the die settles on the rolled face (0.82s)!
    let fanfareFired = isNormal;

    const start = performance.now();
    // Parabolic 3-bounce tabletop throw physics (DDB-style across the screen!)
    function tick(now) {
      const elapsed = (now - start) / 1000;
      const floorY = -0.42;

      let posX = 0;
      let posY = 0;
      let posZ = 0.2;
      let spinRate = 0.012;

      if (elapsed < 0.16) {
        // Initial throw dropping onto the wooden table
        const t = elapsed / 0.16;
        posX = -2.65 + 1.05 * t;
        posY = 2.15 - (2.15 - floorY) * (t * t);
        posZ = -1.2 + 0.85 * t;
        spinRate = 0.28;
      } else if (elapsed < 0.44) {
        // Bounce 1 (high rebound)
        const t = (elapsed - 0.16) / 0.28;
        posX = -1.6 + 0.85 * t;
        posY = floorY + Math.sin(t * Math.PI) * 1.28;
        posZ = -0.35 + 0.35 * t;
        spinRate = 0.21 * (1 - 0.25 * t);
      } else if (elapsed < 0.66) {
        // Bounce 2 (medium rebound)
        const t = (elapsed - 0.44) / 0.22;
        posX = -0.75 + 0.5 * t;
        posY = floorY + Math.sin(t * Math.PI) * 0.62;
        posZ = 0.0 + 0.18 * t;
        spinRate = 0.14 * (1 - 0.35 * t);
      } else if (elapsed < 0.81) {
        // Bounce 3 (short settling hop)
        const t = (elapsed - 0.66) / 0.15;
        posX = -0.25 + 0.22 * t;
        posY = floorY + Math.sin(t * Math.PI) * 0.22;
        posZ = 0.18 + 0.06 * t;
        spinRate = 0.07 * (1 - 0.5 * t);
      } else {
        // Settled cleanly in center displaying the exact rolled number!
        const after = elapsed - 0.81;
        if (!fanfareFired) {
          fanfareFired = true;
          if (mode === 'fumble') playNat1Sound(soundEnabled);
          else if (mode === 'champion') playChampionCritSound(soundEnabled);
          else if (mode === 'maxroll') playMaxRollSound(soundEnabled);
          else playNat20Sound(soundEnabled);
        }
        const glide = Math.min(1, after / 0.22);
        const ease = 1 - Math.pow(1 - glide, 3);
        posX = -0.03 * (1 - ease);
        posY = floorY * (1 - ease) + Math.sin(after * 2.8) * 0.035;
        posZ = 0.24;
        spinRate = 0.01;
      }

      dieGroup.position.set(posX, posY, posZ);
      dieBody.rotation.x += spinRate;
      dieBody.rotation.y += spinRate * 1.32;
      dieBody.rotation.z += spinRate * 0.45;
      dieGroup.scale.setScalar(isNormal ? 0.94 : 1.06);
      faceSprite.material.opacity = elapsed > 0.72 ? Math.min(1, (elapsed - 0.72) * 4.5) : 0;

      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => {
        if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; }
      }, 300);
    }, isNormal ? 2900 : 4400);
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
      show({ mode: 'champion', sides: 20, dieNumber: 19, roller: entry.roller, label: entry.label, expr: r.expr, total: r.total, rngSource: entry.rngSource, soundEnabled });
      return true;
    }
    if (entry.isCrit || critRoll) {
      const r = critRoll || entry.rolls[0];
      show({ mode: 'crit', sides: 20, dieNumber: 20, roller: entry.roller, label: entry.label, expr: r.expr, total: r.total, rngSource: entry.rngSource, soundEnabled });
      return true;
    }
    if (entry.isFumble || fumbleRoll) {
      const r = fumbleRoll || entry.rolls[0];
      show({ mode: 'fumble', sides: 20, dieNumber: 1, roller: entry.roller, label: entry.label, expr: r.expr, total: r.total, rngSource: entry.rngSource, soundEnabled });
      return true;
    }
    if (entry.isMaxRoll || maxRoll) {
      const r = maxRoll || entry.rolls[0];
      const sides = parseSidesFromRoll(r);
      const countMax = r.maxDieCount || (Array.isArray(r.values) ? r.values.filter(v => v === sides).length : 1);
      const title = countMax > 1 ? `🔥 MAX ROLL · ${countMax}× d${sides}!` : `🔥 MAX ROLL · d${sides}!`;
      show({ mode: 'maxroll', sides, dieNumber: sides, title, roller: entry.roller, label: entry.label, expr: r.expr, total: r.total, rngSource: entry.rngSource, soundEnabled });
      return true;
    }
    // Normal roll -> DDB-style physical 3D throw & wooden-table bounce across the screen!
    const r0 = entry.rolls[0];
    const sides0 = parseSidesFromRoll(r0);
    const faceVal = (Array.isArray(r0.values) && r0.values.length === 1) ? r0.values[0] : r0.total;
    show({
      mode: 'normal',
      sides: sides0,
      dieNumber: faceVal,
      title: `${r0.total}`,
      roller: entry.roller,
      label: entry.label,
      expr: r0.expr,
      total: r0.total,
      rngSource: entry.rngSource,
      soundEnabled
    });
    return true;
  }

  const DICE_2D_SVGS = {
    4: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><polygon points="12,2.5 21.5,19.5 2.5,19.5"/><path d="M12 2.5 12 19.5"/><path d="M2.5 19.5 12 14.5 21.5 19.5"/></svg>',
    6: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><polygon points="12,2.5 20.5,7.2 20.5,16.8 12,21.5 3.5,16.8 3.5,7.2"/><path d="M12 12 20.5 7.2M12 12 3.5 7.2M12 12 12 21.5"/></svg>',
    8: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><polygon points="12,2 21,12 12,22 3,12"/><polygon points="12,2 17,12 12,22 7,12"/><path d="M3 12 21 12"/></svg>',
    10: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><polygon points="12,1.8 20.5,10.5 12,22.2 3.5,10.5"/><path d="M12 1.8 16.5 12.2 12 22.2 7.5 12.2 Z"/><path d="M3.5 10.5 7.5 12.2M20.5 10.5 16.5 12.2"/></svg>',
    12: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><polygon points="12,2 21,8.5 17.6,19.5 6.4,19.5 3,8.5"/><polygon points="12,6.2 16.6,9.5 14.8,15 9.2,15 7.4,9.5"/><path d="M12 2 12 6.2M21 8.5 16.6 9.5M17.6 19.5 14.8 15M6.4 19.5 9.2 15M3 8.5 7.4 9.5"/></svg>',
    20: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><polygon points="12,2 21,7.2 21,16.8 12,22 3,16.8 3,7.2"/><polygon points="12,6 18.2,16.2 5.8,16.2"/><path d="M12 2 12 6M21 7.2 12 6M3 7.2 12 6M21 16.8 18.2 16.2M3 16.8 5.8 16.2M12 22 18.2 16.2M12 22 5.8 16.2"/></svg>',
    100: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><polygon points="8,3 14,10.5 8,21 2,10.5"/><path d="M8 3 10.5 11.5 8 21 5.5 11.5 Z"/><polygon points="16,3 22,10.5 16,21 10,10.5"/><path d="M16 3 18.5 11.5 16 21 13.5 11.5 Z"/></svg>'
  };
  function get2DDieSvg(sides) {
    return DICE_2D_SVGS[Number(sides)] || DICE_2D_SVGS[20];
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
  }

  function show2DToast(entry) {
    if (!entry) return;
    ensureStylesAndDom();
    let stack = document.getElementById('web-dice-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'web-dice-toast-stack';
      document.body.appendChild(stack);
    }

    const first = (entry.rolls && entry.rolls[0]) || { expr: 'd20', total: 0, values: [] };
    const total = entry.rolls && entry.rolls.length > 1
      ? entry.rolls.map(r => r.total).join(' / ')
      : first.total;
    const exprText = (entry.rolls || [first]).map(r => {
      const vals = r.values && r.values.length ? ` [${r.values.join(', ')}]` : '';
      return `${r.expr}${vals}`;
    }).join(' · ');

    const isMax = !!entry.isMaxRoll && !entry.isCrit && !entry.isFumble;
    const badgeTag = entry.isChampionCrit ? '⚔️ CRIT 19'
      : (entry.isCrit ? '✨ NAT 20'
      : (entry.isFumble ? '💀 NAT 1'
      : (isMax ? '🔥 MAX' : (entry.source === 'ddb' ? 'D&D Beyond' : 'DM'))));

    const card = document.createElement('div');
    card.className = `web-roll-toast ${entry.isCrit ? 'is-crit' : ''} ${entry.isFumble ? 'is-fumble' : ''} ${isMax ? 'is-maxroll' : ''}`;
    card.innerHTML = `
      <div class="web-toast-die">${get2DDieSvg(parseSidesFromRoll(first))}</div>
      <div class="web-toast-meta">
        <div class="web-toast-head">
          <span class="web-toast-name">${escapeHtml(entry.roller || 'Adventurer')}</span>
          <span class="web-toast-tag">${badgeTag}</span>
        </div>
        ${entry.label ? `<div class="web-toast-sub">${escapeHtml(entry.label)}</div>` : ''}
        <div class="web-toast-expr">${escapeHtml(exprText)}</div>
      </div>
      <div class="web-toast-total">${escapeHtml(String(total))}</div>
    `;

    stack.appendChild(card);
    while (stack.children.length > 3) stack.firstElementChild.remove();

    setTimeout(() => {
      card.classList.add('leaving');
      setTimeout(() => card.remove(), 440);
    }, 5200);
  }

  function playSpellCastSound(level, enabled) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;
    const lv = Math.min(9, Math.max(1, parseInt(level, 10) || 1));

    // เสียงร่ายเวทไล่ระดับความอลังการตาม Spell Level (1 -> 9)
    const arpeggios = {
      1: [523.25, 659.25, 783.99],
      2: [523.25, 659.25, 783.99, 987.77],
      3: [392.00, 493.88, 587.33, 783.99, 987.77],
      4: [329.63, 440.00, 523.25, 659.25, 880.00],
      5: [261.63, 329.63, 392.00, 523.25, 659.25, 1046.50],
      6: [220.00, 277.18, 329.63, 440.00, 554.37, 880.00, 1108.73],
      7: [196.00, 246.94, 293.66, 392.00, 587.33, 783.99, 1174.66],
      8: [164.81, 207.65, 246.94, 329.63, 493.88, 659.25, 987.77, 1318.51],
      9: [130.81, 196.00, 261.63, 329.63, 392.00, 523.25, 659.25, 1046.50, 1567.98]
    };
    const notes = arpeggios[lv] || arpeggios[1];
    const step = lv >= 7 ? 0.055 : 0.07;
    const sustain = 0.65 + lv * 0.14;

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400 + lv * 220, now + i * step);
      osc.type = lv >= 5 ? 'sawtooth' : (lv >= 3 ? 'triangle' : 'sine');
      osc.frequency.setValueAtTime(freq, now + i * step);
      gain.gain.setValueAtTime(0.001, now + i * step);
      gain.gain.linearRampToValueAtTime(Math.min(0.14, 0.07 + lv * 0.008), now + i * step + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * step + sustain);
      osc.connect(filter); filter.connect(gain); gain.connect(audioDest(ctx));
      osc.start(now + i * step); osc.stop(now + i * step + sustain + 0.06);
    });

    // Lv.3+ เพิ่มแรงกระแทกพลังเวท (Sub-bass arcane boom) ยิ่งเวลสูงยิ่งทุ้มก้อง
    if (lv >= 3) {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(110 + lv * 5, now + 0.08);
      sub.frequency.exponentialRampToValueAtTime(Math.max(32, 62 - lv * 3), now + 0.55 + lv * 0.08);
      subGain.gain.setValueAtTime(Math.min(0.28, 0.10 + lv * 0.022), now + 0.08);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65 + lv * 0.1);
      sub.connect(subGain); subGain.connect(audioDest(ctx));
      sub.start(now + 0.08); sub.stop(now + 0.7 + lv * 0.1);
    }
  }

  function showSpellCast({ charName = 'Spellcaster', level = 1, isPact = false, remaining = 0, max = 1, soundEnabled = true }) {
    ensureStylesAndDom();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);

    if (dieGroup) {
      threeScene.remove(dieGroup);
      dieGroup = null;
    }

    const lv = Math.min(9, Math.max(1, parseInt(level, 10) || 1));
    const tier = lv >= 7 ? 4 : (lv >= 5 ? 3 : (lv >= 3 ? 2 : 1));
    const tierThemes = {
      1: { mode: 'spell-t1', core: 0x0f766e, edge: 0x5eead4, ring: 0x2dd4bf, text: '#ccfbf1', rings: 1, shards: 0, title: `SPELL CAST · LEVEL ${lv}` },
      2: { mode: 'spell-t2', core: 0x5b21b6, edge: 0xc4b5fd, ring: 0x38bdf8, text: '#ede9fe', rings: 2, shards: 4, title: `ARCANE SURGE · LEVEL ${lv}` },
      3: { mode: 'spell-t3', core: 0xb45309, edge: 0xfde047, ring: 0xf97316, text: '#fef3c7', rings: 3, shards: 6, title: `GRAND INVOCATION · LEVEL ${lv}` },
      4: { mode: 'spell-t4', core: 0x9f1239, edge: 0xfef08a, ring: 0x38bdf8, text: '#fef9c3', rings: 3, shards: 10, title: `MYTHIC SPELL · LEVEL ${lv}` }
    };
    const cfg = tierThemes[tier];

    dieGroup = new THREE.Group();
    const coreGeo = tier >= 4
      ? new THREE.IcosahedronGeometry(0.95, 1)
      : (tier === 3 ? new THREE.IcosahedronGeometry(0.92, 0) : (tier === 2 ? new THREE.DodecahedronGeometry(0.88, 0) : new THREE.OctahedronGeometry(0.85, 0)));
    const coreMat = new THREE.MeshStandardMaterial({
      color: cfg.core,
      emissive: cfg.core,
      emissiveIntensity: 0.35 + tier * 0.14,
      roughness: 0.2,
      metalness: 0.72,
      flatShading: true
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    const coreEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(coreGeo),
      new THREE.LineBasicMaterial({ color: cfg.edge })
    );
    const coreHolder = new THREE.Group();
    coreHolder.add(coreMesh, coreEdges);
    dieGroup.add(coreHolder);

    // วงแหวนเวท 3D หมุนสวนทางกัน (1 -> 3 วงตามระดับเลเวลเวท)
    const ringMeshes = [];
    for (let i = 0; i < cfg.rings; i++) {
      const rGeo = new THREE.TorusGeometry(1.18 + i * 0.2, 0.032 + tier * 0.005, 8, 40);
      const rMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? cfg.edge : cfg.ring, transparent: true, opacity: 0.9 });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.rotation.x = Math.PI / 2 + i * 0.55;
      rMesh.rotation.y = i * 0.7;
      dieGroup.add(rMesh);
      ringMeshes.push(rMesh);
    }

    // ผลึกพลังเวทโคจรรอบแกน (สำหรับเวท Lv.3+)
    const shardOrbit = new THREE.Group();
    if (cfg.shards > 0) {
      const sGeo = new THREE.OctahedronGeometry(0.11 + tier * 0.02, 0);
      const sMat = new THREE.MeshBasicMaterial({ color: cfg.edge });
      for (let i = 0; i < cfg.shards; i++) {
        const angle = (i / cfg.shards) * Math.PI * 2;
        const shard = new THREE.Mesh(sGeo, sMat);
        const radius = 1.48 + (i % 2) * 0.22;
        shard.position.set(Math.cos(angle) * radius, Math.sin(angle * 2) * 0.35, Math.sin(angle) * radius);
        shardOrbit.add(shard);
      }
      dieGroup.add(shardOrbit);
    }

    const spriteMat = new THREE.SpriteMaterial({
      map: makeNumberTexture(`Lv.${lv}`, cfg.text),
      transparent: true,
      depthTest: false
    });
    faceSprite = new THREE.Sprite(spriteMat);
    faceSprite.scale.set(1.12, 1.12, 1);
    faceSprite.position.set(0, 0, 1.38);
    dieGroup.add(faceSprite);
    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = `active mode-${cfg.mode}`;
    document.getElementById('crit-title').textContent = isPact ? `PACT MAGIC · LEVEL ${lv}` : cfg.title;
    document.getElementById('crit-subtitle').textContent = charName;
    document.getElementById('crit-formula').textContent = `Spell Slot Lv.${lv} · เหลือ ${remaining}/${max} ช่อง`;

    playSpellCastSound(lv, soundEnabled);

    const start = performance.now();
    const durationMs = 3400 + tier * 450;
    function tick(now) {
      const elapsed = (now - start) / 1000;
      const speedBoost = 1 + tier * 0.32;
      coreHolder.rotation.x += 0.025 * speedBoost;
      coreHolder.rotation.y += 0.036 * speedBoost;
      ringMeshes.forEach((rm, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        rm.rotation.z += dir * (0.03 + idx * 0.012) * speedBoost;
        rm.rotation.x += dir * 0.014 * speedBoost;
      });
      shardOrbit.rotation.y -= 0.045 * speedBoost;
      shardOrbit.rotation.x = Math.sin(elapsed * 2.5) * 0.22;

      const popScale = elapsed < 0.32
        ? 0.22 + 0.85 * Math.sin((elapsed / 0.32) * (Math.PI / 2))
        : (0.92 + tier * 0.04) + Math.sin(elapsed * (3 + tier)) * 0.04;
      dieGroup.scale.setScalar(popScale);
      faceSprite.material.opacity = elapsed > 0.25 ? Math.min(1, (elapsed - 0.25) * 3.5) : 0;
      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => {
        if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; }
      }, 300);
    }, durationMs);
  }

  // เสียงฟื้นฟูมานา "หวืดดด" ยาวๆ นุ่มๆ เหมือนเติมน้ำลงขวด (เบา ไม่ดังกระแทกหู)
  function playManaRestoreSound(enabled) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 1.65;

    // 1. Filtered noise sweep upward (เสียงไหล/เติมน้ำ หวืดดด ยาวๆ)
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(5.5, now);
    bp.frequency.setValueAtTime(220, now);
    bp.frequency.exponentialRampToValueAtTime(1450, now + dur * 0.88);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.16, now + 0.35);
    nGain.gain.linearRampToValueAtTime(0.11, now + dur * 0.78);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(bp); bp.connect(nGain); nGain.connect(audioDest(ctx));
    noise.start(now); noise.stop(now + dur + 0.05);

    // 2. Soft harmonic sine glide (เสียงเรืองแสงเติมพลังนุ่มๆ เบาๆ)
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(196, now);
    osc.frequency.exponentialRampToValueAtTime(587.33, now + dur * 0.9);
    oGain.gain.setValueAtTime(0.001, now);
    oGain.gain.linearRampToValueAtTime(0.055, now + 0.35);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(oGain); oGain.connect(audioDest(ctx));
    osc.start(now); osc.stop(now + dur + 0.05);
  }

  function showManaRestore({ charName = 'Spellcaster', totalRestored = 1, levelsRestored = [], soundEnabled = true }) {
    ensureStylesAndDom();
    playManaRestoreSound(soundEnabled);

    let stack = document.getElementById('web-dice-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'web-dice-toast-stack';
      document.body.appendChild(stack);
    }

    const lvText = Array.isArray(levelsRestored) && levelsRestored.length > 0
      ? `Lv.${levelsRestored.join(', ')}`
      : 'Spell Slots';
    const SVG_DROP = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>';

    const card = document.createElement('div');
    card.className = 'web-roll-toast is-mana';
    card.innerHTML = `
      <div class="web-toast-die">${SVG_DROP}</div>
      <div class="web-toast-meta">
        <div class="web-toast-head">
          <span class="web-toast-name">${escapeHtml(charName)}</span>
          <span class="web-toast-tag">MANA REFILL</span>
        </div>
        <div class="web-toast-sub">ฟื้นฟูช่องเวท (${escapeHtml(lvText)})</div>
      </div>
      <div class="web-toast-total">+${escapeHtml(String(totalRestored))}</div>
    `;

    stack.appendChild(card);
    while (stack.children.length > 3) stack.firstElementChild.remove();
    setTimeout(() => {
      card.classList.add('leaving');
      setTimeout(() => card.remove(), 440);
    }, 4200);
  }

  // ============================================================
  // 🔥 BARBARIAN RAGE: Metal Guitar Power Riff + Fire Roar + Primal Growl
  // ============================================================
  function makeDistortionCurve(amount) {
    const samples = 44100;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  function playRageMetalSound(enabled) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Heavy Metal distorted power-chord riff (E2 -> G2 -> A2 -> E2 chug!)
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(90);
    shaper.oversample = '2x';
    const cabFilter = ctx.createBiquadFilter();
    cabFilter.type = 'lowpass';
    cabFilter.frequency.setValueAtTime(2200, now);
    shaper.connect(cabFilter);
    cabFilter.connect(audioDest(ctx));

    const riff = [
      { f: 82.41, t: 0.00, d: 0.28 }, // E2
      { f: 82.41, t: 0.24, d: 0.22 }, // E2 chug
      { f: 98.00, t: 0.44, d: 0.26 }, // G2
      { f: 110.0, t: 0.68, d: 0.28 }, // A2
      { f: 82.41, t: 0.94, d: 0.95 }  // E2 sustain roar
    ];
    riff.forEach(n => {
      // Root + 5th power chord (x1.5)
      [n.f, n.f * 1.498, n.f * 2].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + n.t);
        g.gain.setValueAtTime(0.001, now + n.t);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.08, now + n.t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
        osc.connect(g); g.connect(shaper);
        osc.start(now + n.t); osc.stop(now + n.t + n.d + 0.05);
      });
    });

    // 2. Crackling Fire Ignition Whoosh (noise burst)
    const fireDur = 1.9;
    const fBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * fireDur), ctx.sampleRate);
    const fData = fBuf.getChannelData(0);
    for (let i = 0; i < fData.length; i++) {
      fData[i] = (Math.random() * 2 - 1) * (Math.random() > 0.985 ? 1.5 : 0.6);
    }
    const fireSrc = ctx.createBufferSource();
    fireSrc.buffer = fBuf;
    const fireBp = ctx.createBiquadFilter();
    fireBp.type = 'bandpass';
    fireBp.frequency.setValueAtTime(320, now);
    fireBp.frequency.exponentialRampToValueAtTime(980, now + 0.4);
    fireBp.frequency.exponentialRampToValueAtTime(240, now + fireDur);
    fireBp.Q.value = 1.4;
    const fireGain = ctx.createGain();
    fireGain.gain.setValueAtTime(0.001, now);
    fireGain.gain.linearRampToValueAtTime(0.24, now + 0.14);
    fireGain.gain.exponentialRampToValueAtTime(0.001, now + fireDur);
    fireSrc.connect(fireBp); fireBp.connect(fireGain); fireGain.connect(audioDest(ctx));
    fireSrc.start(now); fireSrc.stop(now + fireDur + 0.05);

    // 3. Primal Barbarian Roar (เสียงคำรามดังชัด ทรงพลัง 3 เลเยอร์: คอทุ้ม + ฟอร์แมนท์คำราม + ลมหายใจขู่)
    const roarStart = now + 0.18;
    const roarDur = 2.05;
    const roarShaper = ctx.createWaveShaper();
    roarShaper.curve = makeDistortionCurve(65);

    // Vocal formant filters ("AAAHHRRR!" resonance)
    const formant1 = ctx.createBiquadFilter();
    formant1.type = 'bandpass';
    formant1.frequency.setValueAtTime(520, roarStart);
    formant1.frequency.linearRampToValueAtTime(760, roarStart + 0.45);
    formant1.frequency.exponentialRampToValueAtTime(340, roarStart + roarDur);
    formant1.Q.value = 1.8;

    const formant2 = ctx.createBiquadFilter();
    formant2.type = 'bandpass';
    formant2.frequency.setValueAtTime(1180, roarStart);
    formant2.frequency.linearRampToValueAtTime(1520, roarStart + 0.45);
    formant2.frequency.exponentialRampToValueAtTime(680, roarStart + roarDur);
    formant2.Q.value = 2.4;

    const roarMaster = ctx.createGain();
    roarMaster.gain.setValueAtTime(0.001, roarStart);
    roarMaster.gain.linearRampToValueAtTime(0.52, roarStart + 0.22);
    roarMaster.gain.setValueAtTime(0.48, roarStart + 1.05);
    roarMaster.gain.exponentialRampToValueAtTime(0.001, roarStart + roarDur);

    roarShaper.connect(formant1);
    roarShaper.connect(formant2);
    formant1.connect(roarMaster);
    formant2.connect(roarMaster);
    roarMaster.connect(audioDest(ctx));

    // Deep chest growl + raspy upper throat
    [
      { f0: 118, fPeak: 162, fEnd: 58, gain: 0.42 },
      { f0: 215, fPeak: 285, fEnd: 108, gain: 0.28 }
    ].forEach(v => {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(v.f0, roarStart);
      osc.frequency.linearRampToValueAtTime(v.fPeak, roarStart + 0.42);
      osc.frequency.exponentialRampToValueAtTime(v.fEnd, roarStart + roarDur);
      lfo.frequency.value = 34; // เสียงสั่นลูกคอคำราม
      lfoG.gain.value = v.f0 * 0.14;
      lfo.connect(lfoG); lfoG.connect(osc.frequency);
      g.gain.value = v.gain;
      osc.connect(g); g.connect(roarShaper);
      lfo.start(roarStart); osc.start(roarStart);
      lfo.stop(roarStart + roarDur + 0.05); osc.stop(roarStart + roarDur + 0.05);
    });

    // Breathy vocal rasp noise layer (ให้ฟังเหมือนเสียงคำรามจริงๆ ไม่ใช่แค่ซินธ์)
    const rBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * roarDur), ctx.sampleRate);
    const rData = rBuf.getChannelData(0);
    for (let i = 0; i < rData.length; i++) rData[i] = (Math.random() * 2 - 1);
    const rSrc = ctx.createBufferSource();
    rSrc.buffer = rBuf;
    const rGain = ctx.createGain();
    rGain.gain.setValueAtTime(0.001, roarStart);
    rGain.gain.linearRampToValueAtTime(0.32, roarStart + 0.28);
    rGain.gain.exponentialRampToValueAtTime(0.001, roarStart + roarDur);
    rSrc.connect(rGain); rGain.connect(formant2);
    rSrc.start(roarStart); rSrc.stop(roarStart + roarDur + 0.05);
  }

  // ============================================================
  // 🌿 ZEN CALM RESTORE: เสียงผ่อนคลายใจเย็นที่สุดตอนได้ Rage Slot คืน
  // ============================================================
  function playZenCalmSound(enabled) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;
    // Soft pentatonic warm harp / singing bowl (C4 - E4 - G4 - B4 - D5) เบานุ่มๆ ผ่อนคลาย
    const notes = [261.63, 329.63, 392.00, 493.88, 587.33];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.22;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.065, t + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 2.2);
      osc.connect(gain); gain.connect(audioDest(ctx));
      osc.start(t); osc.stop(t + 2.3);
    });
  }

  function setRageFireBorder(active, charName) {
    ensureStylesAndDom();
    let el = document.getElementById('rage-fire-border');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rage-fire-border';
      el.innerHTML = `<div class="rage-fire-pill" id="rage-fire-label">RAGE ACTIVE</div>`;
      document.body.appendChild(el);
    }
    const lbl = document.getElementById('rage-fire-label');
    if (lbl && charName) lbl.textContent = `${charName.toUpperCase()} · RAGE ACTIVE`;
    el.classList.toggle('active', !!active);
  }

  let rageBruiseFadeTimer = null;
  function triggerRageGroundSmash(hitNum) {
    ensureStylesAndDom();
    let el = document.getElementById('rage-bruise-overlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rage-bruise-overlay';
      el.innerHTML = `
        <svg viewBox="0 0 1000 600" preserveAspectRatio="none" fill="none">
          <defs>
            <radialGradient id="rageBruiseGrad" cx="50%" cy="50%" r="42%">
              <stop offset="0%" stop-color="#1a0402" stop-opacity="0.72"/>
              <stop offset="35%" stop-color="#6b1008" stop-opacity="0.48"/>
              <stop offset="72%" stop-color="#3b0905" stop-opacity="0.18"/>
              <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <!-- รอยช้ำทุบพื้นดินตรงกลาง (Blunt crater bruise) -->
          <ellipse cx="500" cy="300" rx="250" ry="185" fill="url(#rageBruiseGrad)"/>
          <ellipse cx="500" cy="300" rx="110" ry="82" fill="rgba(20, 4, 2, 0.42)" stroke="#a82610" stroke-width="5" stroke-dasharray="28 14 18 10" opacity="0.82"/>
          <!-- รอยแตกดินหนาทึบแบบทุบพื้น (ไม่แตกเป็นเศษแก้วแหลม) -->
          <g stroke="#240704" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.88">
            <path d="M500,300 L445,252 L402,228 L355,185"/>
            <path d="M500,300 L562,258 L618,225 L665,190"/>
            <path d="M500,300 L578,325 L645,355 L702,382"/>
            <path d="M500,300 L465,368 L430,422 L392,468"/>
            <path d="M500,300 L418,328 L350,352 L292,380"/>
            <path d="M500,300 L516,226 L532,165"/>
          </g>
          <!-- ขอบเรืองแสงแดงส้มช้ำๆ ตามแนวรอยแตกพื้น -->
          <g stroke="#e04319" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.78">
            <path d="M500,300 L445,252 L402,228 L355,185"/>
            <path d="M500,300 L562,258 L618,225 L665,190"/>
            <path d="M500,300 L578,325 L645,355 L702,382"/>
            <path d="M500,300 L465,368 L430,422 L392,468"/>
            <path d="M500,300 L418,328 L350,352 L292,380"/>
            <path d="M500,300 L516,226 L532,165"/>
          </g>
          <!-- เศษดิน/รอยช้ำรอบๆ -->
          <g fill="#2b0804" opacity="0.65">
            <circle cx="430" cy="240" r="7"/>
            <circle cx="585" cy="245" r="9"/>
            <circle cx="615" cy="342" r="8"/>
            <circle cx="445" cy="382" r="10"/>
            <circle cx="385" cy="336" r="6"/>
          </g>
        </svg>
      `;
      document.body.appendChild(el);
    }
    if (rageBruiseFadeTimer) clearTimeout(rageBruiseFadeTimer);
    el.classList.remove('smash');
    void el.offsetWidth;
    el.classList.add('smash');
    triggerUiStompQuake();
    rageBruiseFadeTimer = setTimeout(() => el.classList.remove('smash'), 2500);
  }

  function playRageSlamThud(enabled, hitNum = 1) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;
    const power = 0.28 + hitNum * 0.08;
    // Heavy blunt ground-pound thud
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125 + hitNum * 12, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.24);
    g.gain.setValueAtTime(power, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
    osc.connect(g); g.connect(audioDest(ctx));
    osc.start(now); osc.stop(now + 0.32);

    // Earthy blunt crunch noise
    const dur = 0.22;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(380, now);
    lp.frequency.exponentialRampToValueAtTime(85, now + dur);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(power * 0.72, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(lp); lp.connect(ng); ng.connect(audioDest(ctx));
    src.start(now); src.stop(now + dur + 0.03);
  }

  function showRageBurst({ charName = 'Barbarian', remaining = 2, max = 3, soundEnabled = true }) {
    ensureStylesAndDom();
    ensureThree();
    setRageFireBorder(true, charName);
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);

    if (dieGroup) {
      threeScene.remove(dieGroup);
      dieGroup = null;
    }

    dieGroup = new THREE.Group();
    const faceGroup = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b, emissive: 0x7f1d1d, emissiveIntensity: 0.48,
      roughness: 0.35, metalness: 0.25
    });
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917, emissive: 0x450a0a, emissiveIntensity: 0.35,
      roughness: 0.3, metalness: 0.55
    });
    const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const mouthInnerMat = new THREE.MeshBasicMaterial({ color: 0x2a0404 });
    const fangMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.2, metalness: 0.1 });

    // Sculpted furious head
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.92, 22, 18), skinMat);
    skull.scale.set(0.95, 1.06, 0.88);
    faceGroup.add(skull);

    // Twin curved Berserker / Tiefling horns
    [-1, 1].forEach(side => {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.45, 0.68, 0.18),
        new THREE.Vector3(side * 0.88, 1.08, 0.05),
        new THREE.Vector3(side * 1.12, 1.48, -0.22)
      ]);
      const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 18, 0.12, 8, false), hornMat);
      faceGroup.add(horn);

      // Sharp V-angled angry eyebrows
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.18), hornMat);
      brow.position.set(side * 0.32, 0.34, 0.78);
      brow.rotation.z = -side * 0.38;
      faceGroup.add(brow);

      // Blazing furious glowing eyes
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.12), eyeGlowMat);
      eye.position.set(side * 0.32, 0.18, 0.8);
      eye.rotation.z = -side * 0.28;
      faceGroup.add(eye);
    });

    // Roaring fanged mouth (animated jaw opens wide on roar/impact!)
    const jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.34, 0.74);
    const mouthHole = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.18), mouthInnerMat);
    jawGroup.add(mouthHole);
    // Upper & lower fangs
    [-0.26, -0.1, 0.1, 0.26].forEach((fx, idx) => {
      const topFang = new THREE.Mesh(new THREE.ConeGeometry(idx === 0 || idx === 3 ? 0.075 : 0.055, idx === 0 || idx === 3 ? 0.2 : 0.13, 6), fangMat);
      topFang.rotation.x = Math.PI;
      topFang.position.set(fx, 0.14, 0.08);
      jawGroup.add(topFang);

      const botFang = new THREE.Mesh(new THREE.ConeGeometry(idx === 0 || idx === 3 ? 0.07 : 0.05, idx === 0 || idx === 3 ? 0.18 : 0.11, 6), fangMat);
      botFang.position.set(fx, -0.14, 0.08);
      jawGroup.add(botFang);
    });
    faceGroup.add(jawGroup);
    dieGroup.add(faceGroup);

    // วงแหวนเปลวไฟ 2 ชั้นรอบหน้าโกรธ
    const r1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.048, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xff6a00 })
    );
    const r2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.66, 0.032, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xffd000 })
    );
    r1.rotation.x = Math.PI / 2.6;
    r2.rotation.y = Math.PI / 4;
    dieGroup.add(r1, r2);
    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = 'active mode-rage';
    document.getElementById('crit-title').textContent = 'RAGE UNLEASHED!';
    document.getElementById('crit-subtitle').textContent = charName;
    document.getElementById('crit-formula').textContent = `Rage Slots · เหลือ ${remaining}/${max} ช่อง`;

    playRageMetalSound(soundEnabled);

    const start = performance.now();
    let impactFired = false;
    dieGroup.position.z = -1.8;

    function tick(now) {
      const elapsed = (now - start) / 1000;
      r1.rotation.z += 0.055;
      r2.rotation.z -= 0.042;
      r2.rotation.x += 0.02;

      // หน้าโกรธคำรามสั่นระริก + ปากอ้ากว้างตอนพุ่งชนจอ
      if (elapsed < 0.42) {
        const t = elapsed / 0.42;
        const easeOut = 1 - Math.pow(1 - t, 2);
        dieGroup.position.z = -1.6 - 1.5 * easeOut;
        dieGroup.scale.setScalar(0.5 + 0.3 * easeOut);
        faceGroup.rotation.y = Math.sin(elapsed * 22) * 0.08;
        jawGroup.scale.y = 0.65 + 0.35 * t;
      } else if (elapsed < 0.84) {
        const t = (elapsed - 0.42) / 0.42;
        const easeIn = t * t;
        dieGroup.position.z = -3.1 + 4.15 * easeIn;
        dieGroup.scale.setScalar(0.8 + 0.3 * easeIn);
        faceGroup.rotation.y = Math.sin(elapsed * 45) * 0.1;
        jawGroup.scale.y = 1.0 + 0.45 * easeIn;
      } else {
        if (!impactFired) {
          impactFired = true;
          triggerRageGroundSmash();
          playRageSlamThud(soundEnabled, 3);
        }
        const after = elapsed - 0.84;
        const recoil = Math.min(1, after / 0.62);
        const easeOut = 1 - Math.pow(1 - recoil, 3);
        dieGroup.position.z = 1.05 * (1 - easeOut);
        dieGroup.scale.setScalar(1.1 - 0.14 * easeOut + Math.sin(after * 9) * 0.025);
        // Roaring head shake & jaw roar pulse
        const roarShake = Math.exp(-after * 1.4) * 0.14;
        faceGroup.rotation.y = Math.sin(after * 34) * roarShake + Math.sin(after * 2.2) * 0.18;
        faceGroup.rotation.z = Math.cos(after * 28) * roarShake * 0.5;
        jawGroup.scale.y = 1.15 + Math.sin(after * 22) * 0.18 * Math.exp(-after * 0.9);
      }

      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setRageFireBorder(false);
      setTimeout(() => {
        if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; }
      }, 300);
    }, 4400);
  }

  function showRageCalmRestore({ charName = 'Barbarian', remaining = 3, max = 3, restored = true, soundEnabled = true }) {
    ensureStylesAndDom();
    playZenCalmSound(soundEnabled);

    let stack = document.getElementById('web-dice-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'web-dice-toast-stack';
      document.body.appendChild(stack);
    }
    const SVG_LEAF = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>';

    const card = document.createElement('div');
    card.className = 'web-roll-toast is-zen';
    card.innerHTML = `
      <div class="web-toast-die">${SVG_LEAF}</div>
      <div class="web-toast-meta">
        <div class="web-toast-head">
          <span class="web-toast-name">${escapeHtml(charName)}</span>
          <span class="web-toast-tag">${restored ? 'CALM & RESTORED' : 'RAGE ENDED'}</span>
        </div>
        <div class="web-toast-sub">${restored ? 'ใจเย็นลงแล้ว · ได้คืน Rage Slot' : 'สงบสติอารมณ์แล้ว (จบโหมด Rage)'}</div>
      </div>
      <div class="web-toast-total">${remaining}/${max}</div>
    `;
    stack.appendChild(card);
    while (stack.children.length > 3) stack.firstElementChild.remove();
    setTimeout(() => {
      card.classList.add('leaving');
      setTimeout(() => card.remove(), 440);
    }, 4500);
  }

  // ปลดล็อก Web Audio อัตโนมัติทันทีที่ผู้ใช้คลิกหรือกดปุ่มครั้งแรกบนหน้าเว็บ (แก้ Browser Autoplay Policy)
  function unlockAudioOnce() {
    try { getAudio(true); } catch (e) {}
    window.removeEventListener('pointerdown', unlockAudioOnce);
    window.removeEventListener('keydown', unlockAudioOnce);
  }
  window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
  window.addEventListener('keydown', unlockAudioOnce, { passive: true });

  // ============================================================
  // ⚡ FIGHTER ACTION SURGE: เสียงกระทืบเท้าศึกหนักหน่วง + แรงสั่น UI เบี้ยวตกแล้วเด้งกลับ
  // ============================================================
  function triggerScreenShatter() {
    ensureStylesAndDom();
    let el = document.getElementById('screen-crack-overlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'screen-crack-overlay';
      el.innerHTML = `
        <svg viewBox="0 0 1000 600" preserveAspectRatio="none" fill="none">
          <!-- Center impact core -->
          <polygon points="500,282 518,295 512,318 486,315 480,294" fill="rgba(255,250,220,0.45)" stroke="#fff7cc" stroke-width="2.5"/>
          <!-- Primary radial shatter cracks -->
          <g stroke="#fff8dc" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.95">
            <path d="M500,300 L440,220 L360,175 L250,90 L120,20"/>
            <path d="M500,300 L565,215 L650,155 L780,70 L940,15"/>
            <path d="M500,300 L610,285 L730,260 L875,275 L995,240"/>
            <path d="M500,300 L585,375 L695,435 L825,525 L960,590"/>
            <path d="M500,300 L470,405 L435,495 L380,595"/>
            <path d="M500,300 L395,355 L270,415 L145,495 L15,575"/>
            <path d="M500,300 L375,280 L235,245 L95,260 L5,215"/>
            <path d="M500,300 L515,180 L495,85 L525,5"/>
          </g>
          <!-- Secondary spiderweb fracture rings & branches -->
          <g stroke="#fde047" stroke-width="1.5" stroke-linecap="round" opacity="0.82">
            <path d="M440,220 L515,180 L565,215 L610,285 L585,375 L470,405 L395,355 L375,280 Z"/>
            <path d="M360,175 L495,85 L650,155 L730,260 L695,435 L435,495 L270,415 L235,245 Z"/>
            <path d="M360,175 L390,110 M650,155 L700,90 M730,260 L805,195 M585,375 L645,485 M395,355 L325,475 M375,280 L290,320"/>
          </g>
          <!-- Bright fracture shards -->
          <g fill="rgba(254,240,138,0.22)" stroke="#ffffff" stroke-width="1">
            <polygon points="440,220 515,180 500,300"/>
            <polygon points="565,215 610,285 500,300"/>
            <polygon points="470,405 395,355 500,300"/>
          </g>
        </svg>
      `;
      document.body.appendChild(el);
    }
    el.classList.remove('shatter');
    void el.offsetWidth;
    el.classList.add('shatter');
    setTimeout(() => el.classList.remove('shatter'), 2700);
  }

  function triggerUiStompQuake() {
    document.body.classList.remove('stomp-quake');
    void document.body.offsetWidth;
    document.body.classList.add('stomp-quake');
    setTimeout(() => document.body.classList.remove('stomp-quake'), 1100);
  }

  function playActionSurgeSound(enabled) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Massive Heavy Slam Impact (เสียงทุบหนักๆ แน่นๆ 2 เลเยอร์: Sub-bass + Body punch)
    const slamSub = ctx.createOscillator();
    const slamSubGain = ctx.createGain();
    slamSub.type = 'sine';
    slamSub.frequency.setValueAtTime(155, now);
    slamSub.frequency.exponentialRampToValueAtTime(24, now + 0.44);
    slamSubGain.gain.setValueAtTime(0.52, now);
    slamSubGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    slamSub.connect(slamSubGain); slamSubGain.connect(audioDest(ctx));
    slamSub.start(now); slamSub.stop(now + 0.65);

    const slamBody = ctx.createOscillator();
    const slamBodyGain = ctx.createGain();
    slamBody.type = 'triangle';
    slamBody.frequency.setValueAtTime(240, now);
    slamBody.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    slamBodyGain.gain.setValueAtTime(0.32, now);
    slamBodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    slamBody.connect(slamBodyGain); slamBodyGain.connect(audioDest(ctx));
    slamBody.start(now); slamBody.stop(now + 0.26);

    // 2. Heavy Blunt Impact Thud Noise (เสียงกระแทกหนักๆ ไม่แหลมเป็นแก้ว)
    const nDur = 0.42;
    const nBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * nDur), ctx.sampleRate);
    const nData = nBuf.getChannelData(0);
    for (let i = 0; i < nData.length; i++) nData[i] = (Math.random() * 2 - 1);
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(460, now);
    lp.frequency.exponentialRampToValueAtTime(85, now + nDur);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.38, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + nDur);
    nSrc.connect(lp); lp.connect(nGain); nGain.connect(audioDest(ctx));
    nSrc.start(now); nSrc.stop(now + nDur + 0.04);

    // 3. Epic Warrior War Horn (ซาว Horn นักรบทุ้มก้องทรงพลัง สั่งบุกศึก!)
    const hornStart = now + 0.08;
    const hornDur = 1.65;
    const hornVoices = [
      { f: 73.42,  gain: 0.18, scoop: -6 },   // D2 deep war-horn bass
      { f: 146.83, gain: 0.16, scoop: -10 },  // D3 main warrior horn
      { f: 147.85, gain: 0.11, scoop: -10 },  // D3 detuned chorus for huge brass ensemble
      { f: 220.00, gain: 0.13, scoop: -12 },  // A3 heroic 5th horn
      { f: 221.20, gain: 0.09, scoop: -12 }   // A3 detuned chorus
    ];
    hornVoices.forEach(v => {
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(v.f + v.scoop, hornStart);
      osc.frequency.exponentialRampToValueAtTime(v.f, hornStart + 0.16);
      filt.type = 'lowpass';
      filt.Q.value = 2.4;
      filt.frequency.setValueAtTime(320, hornStart);
      filt.frequency.exponentialRampToValueAtTime(1280, hornStart + 0.34);
      filt.frequency.exponentialRampToValueAtTime(620, hornStart + hornDur);
      g.gain.setValueAtTime(0.001, hornStart);
      g.gain.linearRampToValueAtTime(v.gain, hornStart + 0.18);
      g.gain.setValueAtTime(v.gain * 0.92, hornStart + 0.95);
      g.gain.exponentialRampToValueAtTime(0.001, hornStart + hornDur);
      osc.connect(filt); filt.connect(g); g.connect(audioDest(ctx));
      osc.start(hornStart); osc.stop(hornStart + hornDur + 0.06);
    });
  }

  // 💚 FIGHTER SECOND WIND: เสียงสูดลมหายใจฟื้นพลัง + คอร์ดมรกตสดชื่น
  function playSecondWindSound(enabled) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 1.25;

    // Wind breath whoosh
    const wBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const wData = wBuf.getChannelData(0);
    for (let i = 0; i < wData.length; i++) wData[i] = (Math.random() * 2 - 1);
    const wSrc = ctx.createBufferSource();
    wSrc.buffer = wBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3.2;
    bp.frequency.setValueAtTime(280, now);
    bp.frequency.exponentialRampToValueAtTime(1250, now + 0.65);
    bp.frequency.exponentialRampToValueAtTime(480, now + dur);
    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.001, now);
    wGain.gain.linearRampToValueAtTime(0.14, now + 0.28);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    wSrc.connect(bp); bp.connect(wGain); wGain.connect(audioDest(ctx));
    wSrc.start(now); wSrc.stop(now + dur + 0.05);

    // Warm revitalizing major chord (F4 - A4 - C5 - F5)
    [349.23, 440.0, 523.25, 698.46].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.12 + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
      osc.connect(g); g.connect(audioDest(ctx));
      osc.start(t); osc.stop(t + 1.2);
    });
  }

  // ⚔️ FIGHTER RESTORE: เสียงลับดาบ/พร้อมรบคมๆ สดชื่นตอนได้ Slot คืน
  function playFighterRestoreSound(enabled) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880.0, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.1;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      osc.connect(g); g.connect(audioDest(ctx));
      osc.start(t); osc.stop(t + 0.9);
    });
  }

  function showFighterSkill({ charName = 'Fighter', skill = 'action_surge', action = 'use', remaining = 0, max = 1, soundEnabled = true }) {
    ensureStylesAndDom();
    if (action === 'restore') {
      playFighterRestoreSound(soundEnabled);
      let stack = document.getElementById('web-dice-toast-stack');
      if (!stack) {
        stack = document.createElement('div');
        stack.id = 'web-dice-toast-stack';
        document.body.appendChild(stack);
      }
      const isAS = skill === 'action_surge';
      const SVG_SWORD = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6M16 16l4 4M19 21l2-2"/></svg>';
      const card = document.createElement('div');
      card.className = 'web-roll-toast is-zen';
      card.innerHTML = `
        <div class="web-toast-die">${SVG_SWORD}</div>
        <div class="web-toast-meta">
          <div class="web-toast-head">
            <span class="web-toast-name">${escapeHtml(charName)}</span>
            <span class="web-toast-tag">BATTLE READY</span>
          </div>
          <div class="web-toast-sub">ฟื้นฟู ${isAS ? 'Action Surge' : 'Second Wind'} พร้อมรบแล้ว</div>
        </div>
        <div class="web-toast-total">${remaining}/${max}</div>
      `;
      stack.appendChild(card);
      while (stack.children.length > 3) stack.firstElementChild.remove();
      setTimeout(() => { card.classList.add('leaving'); setTimeout(() => card.remove(), 440); }, 4200);
      return;
    }

    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);
    if (dieGroup) { threeScene.remove(dieGroup); dieGroup = null; }

    const isSurge = skill === 'action_surge';
    if (!isSurge) {
      playSecondWindSound(soundEnabled);
    }

    dieGroup = new THREE.Group();
    const coreHolder = new THREE.Group();
    let ring;
    let surgeShockRing = null;
    let windRibbons = null;
    let windPluses = [];

    if (isSurge) {
      // Sculpted 3D Champion War Greatsword plunging down and stabbing straight into the screen!
      const steelMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0, emissive: 0x94a3b8, emissiveIntensity: 0.25,
        metalness: 0.92, roughness: 0.16
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.45,
        metalness: 0.88, roughness: 0.18
      });
      const gripMat = new THREE.MeshStandardMaterial({
        color: 0x451a03, roughness: 0.8, metalness: 0.1
      });
      const edgeGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

      // Broad gleaming greatsword blade (pointing DOWN to stab into the screen)
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.95, 0.075), steelMat);
      blade.position.set(0, -0.35, 0);
      coreHolder.add(blade);

      // Glowing golden central fuller ridge
      const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.75, 0.095), edgeGlowMat);
      fuller.position.set(0, -0.3, 0);
      coreHolder.add(fuller);

      // Sharp greatsword tip pointing downward
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.225, 0.56, 4), steelMat);
      tip.rotation.x = Math.PI;
      tip.rotation.y = Math.PI / 4;
      tip.position.set(0, -1.6, 0);
      coreHolder.add(tip);

      // Ornate golden winged crossguard
      const guard = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 0.18), goldMat);
      guard.position.set(0, 0.62, 0);
      coreHolder.add(guard);
      const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), edgeGlowMat);
      guardGem.position.set(0, 0.62, 0.11);
      coreHolder.add(guardGem);

      // Leather-wrapped two-handed grip + faceted golden pommel
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.72, 10), gripMat);
      grip.position.set(0, 1.06, 0);
      coreHolder.add(grip);

      const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), goldMat);
      pommel.position.set(0, 1.48, 0);
      coreHolder.add(pommel);

      // Tilt blade dramatically so it stabs diagonally into the center of the screen!
      coreHolder.rotation.z = -0.28;
      coreHolder.rotation.x = 0.22;
      dieGroup.add(coreHolder);

      ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.1, 0.042, 8, 40),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0 })
      );
      ring.rotation.x = Math.PI / 2.2;
      ring.position.set(-0.35, -0.95, 0.25);
      dieGroup.add(ring);

      surgeShockRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.65, 0.075, 10, 44),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 })
      );
      surgeShockRing.position.set(-0.35, -0.95, 0.35);
      dieGroup.add(surgeShockRing);
      faceSprite = null;
    } else {
      // Sculpted 3D Warrior's Vital Heart + 3 Spiraling Emerald Wind Ribbons + Rising Vitality "+"
      const heartMat = new THREE.MeshStandardMaterial({
        color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.72,
        roughness: 0.18, metalness: 0.45
      });
      const goldTrimMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.35,
        roughness: 0.2, metalness: 0.85
      });
      const windMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.85 });

      // True 3D sculpted heart (2 upper lobes + lower pointed crystal cone)
      const leftLobe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), heartMat);
      leftLobe.position.set(-0.28, 0.24, 0);
      const rightLobe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), heartMat);
      rightLobe.position.set(0.28, 0.24, 0);
      const lowerTip = new THREE.Mesh(new THREE.ConeGeometry(0.64, 0.96, 16), heartMat);
      lowerTip.rotation.x = Math.PI;
      lowerTip.position.set(0, -0.34, 0);
      const heartRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.042, 10, 36), goldTrimMat);
      coreHolder.add(leftLobe, rightLobe, lowerTip, heartRing);
      dieGroup.add(coreHolder);

      // 3 spiraling 3D emerald wind ribbons sweeping upward around the beating heart
      windRibbons = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const baseA = (i / 3) * Math.PI * 2;
        const pts = [];
        for (let s = 0; s <= 16; s++) {
          const t = s / 16;
          const a = baseA + t * Math.PI * 1.9;
          const rad = 1.28 - t * 0.22 + Math.sin(t * Math.PI) * 0.18;
          pts.push(new THREE.Vector3(Math.cos(a) * rad, -1.05 + t * 2.15, Math.sin(a) * rad * 0.72));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        windRibbons.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.036, 8, false), windMat));
      }
      dieGroup.add(windRibbons);

      // Floating emerald-white "+" vitality sparkles riding the wind
      windPluses = Array.from({ length: 6 }, (_, idx) => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: makeNoteSpriteTexture('+', '#a7f3d0', '#10b981'),
          transparent: true, depthTest: false, opacity: 0
        }));
        sp.userData = { phase: idx / 6, angle: (idx / 6) * Math.PI * 2, radius: 1.05 + (idx % 2) * 0.25 };
        dieGroup.add(sp);
        return sp;
      });

      ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.36, 0.03, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.65 })
      );
      ring.rotation.x = Math.PI / 2.2;
      dieGroup.add(ring);
      faceSprite = null;
    }
    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = `active mode-${isSurge ? 'surge' : 'wind'}`;
    document.getElementById('crit-title').textContent = isSurge ? 'ACTION SURGE!' : 'SECOND WIND!';
    document.getElementById('crit-subtitle').textContent = charName;
    document.getElementById('crit-formula').textContent = `${isSurge ? 'Action Surge' : 'Second Wind'} · เหลือ ${remaining}/${max} ช่อง`;

    const start = performance.now();
    let impactFired = false;

    function tick(now) {
      const elapsed = (now - start) / 1000;

      if (isSurge) {
        // 1) 0 -> 0.36s: ชูดาบใหญ่ขึ้นสูงเหนือจอพร้อมง้างแทง
        // 2) 0.36 -> 0.68s: พุ่งปักลงมากลางจอเต็มแรง!
        // 3) 0.68s+: ปักจึก! จอแตก + เสียงทุบ & War Horn + ดาบสั่นสะเทือนค้างปักจอ!
        if (elapsed < 0.36) {
          const t = elapsed / 0.36;
          const easeOut = 1 - Math.pow(1 - t, 2);
          coreHolder.position.set(0.65, 2.4 - 0.35 * easeOut, -0.8);
          dieGroup.scale.setScalar(0.85 + 0.15 * easeOut);
        } else if (elapsed < 0.68) {
          const t = (elapsed - 0.36) / 0.32;
          const easeIn = t * t * t;
          coreHolder.position.set(0.65 * (1 - easeIn) + 0.08 * easeIn, 2.05 * (1 - easeIn) + 0.18 * easeIn, -0.8 + 1.25 * easeIn);
          dieGroup.scale.setScalar(1.0 + 0.08 * easeIn);
        } else {
          if (!impactFired) {
            impactFired = true;
            triggerScreenShatter();
            triggerUiStompQuake();
            playActionSurgeSound(soundEnabled);
          }
          const after = elapsed - 0.68;
          // Heavy metallic impact vibration while blade remains stabbed into screen!
          const vibDecay = Math.exp(-after * 4.2);
          const vib = Math.sin(after * 55) * 0.065 * vibDecay;
          coreHolder.position.set(0.08 + vib, 0.18, 0.45);
          coreHolder.rotation.z = -0.28 + Math.sin(after * 48) * 0.055 * vibDecay;
          coreHolder.rotation.y = Math.sin(after * 1.4) * 0.14;

          ring.rotation.z += 0.04;
          ring.material.opacity = Math.min(0.85, after * 2.5);
          if (surgeShockRing) {
            const st = Math.min(1, after / 0.65);
            surgeShockRing.scale.setScalar(0.6 + st * 2.9);
            surgeShockRing.material.opacity = Math.max(0, 0.95 * (1 - st));
          }
        }
      } else {
        // Warrior's "lub-dub" strong heartbeat + swirling emerald wind gust
        const beatCycle = (elapsed * 1.45) % 1;
        const lub = Math.exp(-Math.pow((beatCycle - 0.14) / 0.06, 2)) * 0.16;
        const dub = Math.exp(-Math.pow((beatCycle - 0.30) / 0.07, 2)) * 0.11;
        coreHolder.scale.setScalar(1.0 + lub + dub);
        coreHolder.rotation.y = Math.sin(elapsed * 1.6) * 0.38;
        if (windRibbons) {
          windRibbons.rotation.y += 0.065;
          windRibbons.position.y = Math.sin(elapsed * 2.5) * 0.1;
        }
        ring.rotation.z -= 0.035;
        ring.scale.setScalar(0.92 + Math.sin(elapsed * 3.2) * 0.1);
        windPluses.forEach(sp => {
          const p = (sp.userData.phase + elapsed * 0.45) % 1;
          const a = sp.userData.angle + elapsed * 2.4;
          const r = sp.userData.radius * (0.85 + p * 0.3);
          sp.position.set(Math.cos(a) * r, -0.8 + p * 1.9, Math.sin(a) * r * 0.65);
          sp.material.opacity = Math.sin(p * Math.PI);
          sp.scale.setScalar(0.32 + Math.sin(p * Math.PI) * 0.2);
        });
        const pop = elapsed < 0.34
          ? 0.25 + 0.78 * Math.sin((elapsed / 0.34) * (Math.PI / 2))
          : 1.0;
        dieGroup.scale.setScalar(pop);
      }

      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => { if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; } }, 300);
    }, 3900);
  }

  // เสียงเรียบง่ายชัดเจนแยกกัน 3 แบบสำหรับกดปุ่ม Action / Bonus / Reaction บนการ์ด
  function playTurnEconSound(slot, isUsed, enabled = true) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;
    if (slot === 'action') {
      // เสียงทุ้มนุ่มแน่นแบบเคาะไม้/กลองสั้นๆ (ดังชัดขึ้น)
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isUsed ? 360 : 260, now);
      osc.frequency.exponentialRampToValueAtTime(isUsed ? 185 : 440, now + 0.13);
      g.gain.setValueAtTime(0.46, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g); g.connect(audioDest(ctx));
      osc.start(now); osc.stop(now + 0.17);
    } else if (slot === 'bonus') {
      // เสียงป๊อปใสชัดเจน โทนสูงกว่า Action
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isUsed ? 660 : 540, now);
      osc.frequency.exponentialRampToValueAtTime(isUsed ? 490 : 800, now + 0.11);
      g.gain.setValueAtTime(0.38, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g); g.connect(audioDest(ctx));
      osc.start(now); osc.stop(now + 0.15);
    } else {
      // Reaction: เสียงติ๊กสะบัดคมๆ สองจังหวะชัดเจน
      [0, 0.06].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const f = isUsed ? (idx === 0 ? 940 : 700) : (idx === 0 ? 740 : 1020);
        osc.frequency.setValueAtTime(f, now + offset);
        g.gain.setValueAtTime(0.36, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.075);
        osc.connect(g); g.connect(audioDest(ctx));
        osc.start(now + offset); osc.stop(now + offset + 0.08);
      });
    }
  }

  function showTurnEconToast({ charName = 'Adventurer', slot = 'action', isUsed = true, resetChar = false, soundEnabled = true }) {
    ensureStylesAndDom();
    playTurnEconSound(resetChar ? 'bonus' : slot, !resetChar && isUsed, soundEnabled);

    let stack = document.getElementById('web-dice-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'web-dice-toast-stack';
      document.body.appendChild(stack);
    }

    const ICONS = {
      action: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6M16 16l4 4M19 21l2-2"/></svg>',
      bonus: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
      reaction: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
      reset: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>'
    };
    const NAMES = { action: 'Action', bonus: 'Bonus Action', reaction: 'Reaction' };

    const card = document.createElement('div');
    if (resetChar) {
      card.className = 'web-roll-toast is-zen';
      card.innerHTML = `
        <div class="web-toast-die">${ICONS.reset}</div>
        <div class="web-toast-meta">
          <div class="web-toast-head">
            <span class="web-toast-name">${escapeHtml(charName)}</span>
            <span class="web-toast-tag">TURN RESET</span>
          </div>
          <div class="web-toast-sub">คืนค่า Action · Bonus · Reaction ครบพร้อมใช้</div>
        </div>
        <div class="web-toast-total" style="font-size:13px;">READY</div>
      `;
    } else {
      const label = NAMES[slot] || 'Action';
      const toneClass = isUsed ? `is-econ-${slot}` : 'is-zen';
      card.className = `web-roll-toast ${toneClass}`;
      card.innerHTML = `
        <div class="web-toast-die">${ICONS[slot] || ICONS.action}</div>
        <div class="web-toast-meta">
          <div class="web-toast-head">
            <span class="web-toast-name">${escapeHtml(charName)}</span>
            <span class="web-toast-tag">${isUsed ? 'SPENT' : 'RESTORED'}</span>
          </div>
          <div class="web-toast-sub">${isUsed ? `จ่าย ${label} แล้ว` : `คืนค่า ${label} กลับมาพร้อมใช้`}</div>
        </div>
        <div class="web-toast-total">${isUsed ? 'USED' : 'READY'}</div>
      `;
    }

    stack.appendChild(card);
    while (stack.children.length > 3) stack.firstElementChild.remove();
    setTimeout(() => {
      card.classList.add('leaving');
      setTimeout(() => card.remove(), 420);
    }, 3200);
  }

  // ============================================================
  // ✨ SCHOOL-THEMED NAMED SPELL CAST (3D + เสียงแยกตาม 8 School of Magic)
  // ============================================================
  const SCHOOL_THEMES = {
    evocation:     { key: 'evocation',     label: 'Evocation',     core: 0xdc2626, edge: 0xfacc15, ring: 0xff6b2b, text: '#fef08a', geo: 'icosa' },
    abjuration:    { key: 'abjuration',    label: 'Abjuration',    core: 0x0284c7, edge: 0xe0f2fe, ring: 0x38bdf8, text: '#e0f2fe', geo: 'octa' },
    divination:    { key: 'divination',    label: 'Divination',    core: 0x6366f1, edge: 0xfef08a, ring: 0xfbbf24, text: '#fef9c3', geo: 'dodeca' },
    conjuration:   { key: 'conjuration',   label: 'Conjuration',   core: 0x059669, edge: 0x5eead4, ring: 0x10b981, text: '#d1fae5', geo: 'octa' },
    enchantment:   { key: 'enchantment',   label: 'Enchantment',   core: 0xdb2777, edge: 0xf5d0fe, ring: 0xec4899, text: '#fce7f3', geo: 'dodeca' },
    illusion:      { key: 'illusion',      label: 'Illusion',      core: 0x7c3aed, edge: 0x67e8f9, ring: 0xa78bfa, text: '#ede9fe', geo: 'icosa' },
    necromancy:    { key: 'necromancy',    label: 'Necromancy',    core: 0x3f6212, edge: 0xbef264, ring: 0x84cc16, text: '#ecfccb', geo: 'tetra' },
    transmutation: { key: 'transmutation', label: 'Transmutation', core: 0xd97706, edge: 0x5eead4, ring: 0xf59e0b, text: '#fef3c7', geo: 'box' }
  };

  function resolveSchoolTheme(school, charClass) {
    const s = String(school || '').trim().toLowerCase();
    for (const k of Object.keys(SCHOOL_THEMES)) {
      if (s.includes(k)) return SCHOOL_THEMES[k];
    }
    const c = String(charClass || '').toLowerCase();
    if (c.includes('cleric') || c.includes('paladin')) return SCHOOL_THEMES.abjuration;
    if (c.includes('bard')) return SCHOOL_THEMES.enchantment;
    if (c.includes('sorcerer')) return SCHOOL_THEMES.evocation;
    if (c.includes('wizard')) return SCHOOL_THEMES.divination;
    if (c.includes('warlock')) return SCHOOL_THEMES.necromancy;
    if (c.includes('druid') || c.includes('ranger')) return SCHOOL_THEMES.conjuration;
    if (c.includes('artificer')) return SCHOOL_THEMES.transmutation;
    return SCHOOL_THEMES.evocation;
  }

  function playSchoolSpellSound(schoolKey, level = 1, enabled = true) {
    const ctx = getAudio(enabled); if (!ctx) return;
    const now = ctx.currentTime;
    const lvBoost = 1 + Math.min(9, level) * 0.06;

    if (schoolKey === 'evocation') {
      // เสียงระเบิดพลังไฟ/สายฟ้าพุ่งแรง
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(160, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.45);
      sg.gain.setValueAtTime(0.36 * lvBoost, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      sub.connect(sg); sg.connect(audioDest(ctx));
      sub.start(now); sub.stop(now + 0.55);

      const dur = 0.85;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
      bp.frequency.setValueAtTime(420, now); bp.frequency.exponentialRampToValueAtTime(1600, now + 0.25); bp.frequency.exponentialRampToValueAtTime(240, now + dur);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now); ng.gain.linearRampToValueAtTime(0.28, now + 0.08); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp); bp.connect(ng); ng.connect(audioDest(ctx));
      src.start(now); src.stop(now + dur + 0.05);

      [293.66, 440, 587.33].forEach((f, i) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(f, now + 0.05 + i * 0.04);
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
        g.gain.setValueAtTime(0.11, now + 0.05 + i * 0.04); g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        osc.connect(lp); lp.connect(g); g.connect(audioDest(ctx));
        osc.start(now + 0.05 + i * 0.04); osc.stop(now + 1.0);
      });
    } else if (schoolKey === 'abjuration') {
      // เสียงกางโล่แก้วคริสตัลก้องกังวาน
      [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((f, i) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        const t = now + i * 0.055;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.14, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
        osc.connect(g); g.connect(audioDest(ctx));
        osc.start(t); osc.stop(t + 1.3);
      });
    } else if (schoolKey === 'divination') {
      // เสียงพิณทิพย์ไล่โน้ตลึกลับสว่างไสว
      [440, 554.37, 659.25, 880, 1108.73, 1318.51].forEach((f, i) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.type = 'sine';
        const t = now + i * 0.075;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.025); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3);
        osc.connect(g); g.connect(audioDest(ctx));
        osc.start(t); osc.stop(t + 1.35);
      });
    } else if (schoolKey === 'conjuration') {
      // เสียงเปิดประตูมิติวาร์ปดูดแล้วปุ้งออกมา
      const osc = ctx.createOscillator(); const g = ctx.createGain();
      osc.type = 'sawtooth';
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3.5;
      osc.frequency.setValueAtTime(95, now); osc.frequency.exponentialRampToValueAtTime(420, now + 0.45); osc.frequency.exponentialRampToValueAtTime(140, now + 1.0);
      bp.frequency.setValueAtTime(220, now); bp.frequency.exponentialRampToValueAtTime(1600, now + 0.5);
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.22, now + 0.2); g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      osc.connect(bp); bp.connect(g); g.connect(audioDest(ctx));
      osc.start(now); osc.stop(now + 1.1);
      [587.33, 880].forEach((f, i) => {
        const o2 = ctx.createOscillator(); const g2 = ctx.createGain();
        o2.type = 'triangle'; o2.frequency.setValueAtTime(f, now + 0.35 + i * 0.08);
        g2.gain.setValueAtTime(0.14, now + 0.35 + i * 0.08); g2.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
        o2.connect(g2); g2.connect(audioDest(ctx)); o2.start(now + 0.35 + i * 0.08); o2.stop(now + 1.2);
      });
    } else if (schoolKey === 'enchantment') {
      // เสียงมนต์สะกดหวานชวนฝันแบบคอร์ดลอย
      [392.0, 493.88, 587.33, 739.99, 987.77].forEach((f, i) => {
        const osc = ctx.createOscillator(); const lfo = ctx.createOscillator(); const lg = ctx.createGain(); const g = ctx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(f, now + i * 0.06);
        lfo.frequency.value = 5.5; lg.gain.value = 4;
        lfo.connect(lg); lg.connect(osc.frequency);
        g.gain.setValueAtTime(0.001, now + i * 0.06); g.gain.linearRampToValueAtTime(0.11, now + i * 0.06 + 0.14); g.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
        osc.connect(g); g.connect(audioDest(ctx));
        lfo.start(now + i * 0.06); osc.start(now + i * 0.06);
        lfo.stop(now + 1.5); osc.stop(now + 1.5);
      });
    } else if (schoolKey === 'illusion') {
      // เสียงภาพลวงตาพร่าเลือนลึกลับ
      [329.63, 333.5, 493.88, 498.2, 740].forEach((f, i) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.04);
        osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + 0.7);
        g.gain.setValueAtTime(0.001, now + i * 0.04); g.gain.linearRampToValueAtTime(0.10, now + 0.2); g.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
        osc.connect(g); g.connect(audioDest(ctx));
        osc.start(now + i * 0.04); osc.stop(now + 1.3);
      });
    } else if (schoolKey === 'necromancy') {
      // เสียงวิญญาณหลอนทุ้มต่ำคอร์ดไมเนอร์หม่น
      [110.0, 130.81, 164.81, 207.65].forEach((f, i) => {
        const osc = ctx.createOscillator(); const lp = ctx.createBiquadFilter(); const g = ctx.createGain();
        osc.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 540;
        osc.frequency.setValueAtTime(f, now + i * 0.07);
        osc.frequency.exponentialRampToValueAtTime(f * 0.92, now + 1.35);
        g.gain.setValueAtTime(0.001, now + i * 0.07); g.gain.linearRampToValueAtTime(0.14, now + 0.25); g.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
        osc.connect(lp); lp.connect(g); g.connect(audioDest(ctx));
        osc.start(now + i * 0.07); osc.stop(now + 1.5);
      });
    } else {
      // Transmutation: เสียงแปรธาตุโลหะ/คริสตัลไต่ระดับ
      [261.63, 392.0, 523.25, 659.25].forEach((f, i) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.07;
        osc.frequency.setValueAtTime(f * 0.85, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.15, t + 0.35);
        g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
        osc.connect(g); g.connect(audioDest(ctx));
        osc.start(t); osc.stop(t + 1.0);
      });
    }
  }

  // สร้างสัญลักษณ์ตราเวท (Arcane School Sigil Crest) แบบ 2D/3D แยกตามทั้ง 8 School of Magic (แทนรูปทรงเต๋า)
  function makeSchoolSigilTexture(schoolKey, primaryHex, glowHex) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    const cx = 256, cy = 256;
    g.clearRect(0, 0, 512, 512);

    // วงแหวนอักขระเวทพื้นหลัง
    const rad = g.createRadialGradient(cx, cy, 24, cx, cy, 220);
    rad.addColorStop(0, primaryHex + 'cc');
    rad.addColorStop(0.55, primaryHex + '44');
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rad;
    g.beginPath(); g.arc(cx, cy, 220, 0, Math.PI * 2); g.fill();

    // วงแหวนวงนอก 2 ชั้น + ขีดรูน 12 ทิศ
    g.strokeStyle = glowHex;
    g.shadowColor = primaryHex;
    g.shadowBlur = 22;
    g.lineWidth = 7;
    g.beginPath(); g.arc(cx, cy, 198, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, 174, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 176, cy + Math.sin(a) * 176);
      g.lineTo(cx + Math.cos(a) * 196, cy + Math.sin(a) * 196);
      g.stroke();
    }

    // วาดตราประจำแต่ละ School of Magic
    g.strokeStyle = glowHex;
    g.fillStyle = glowHex;
    g.lineWidth = 10;
    g.lineCap = 'round';
    g.lineJoin = 'round';

    if (schoolKey === 'evocation') {
      // เปลวเพลิงและดาวแฉก 8 ทิศ (Sunburst Flame)
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8 - Math.PI / 2;
        const r = i % 2 === 0 ? 142 : 62;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
      g.fillStyle = primaryHex + 'aa'; g.fill(); g.stroke();
      g.beginPath(); g.arc(cx, cy, 34, 0, Math.PI * 2); g.fillStyle = glowHex; g.fill();
    } else if (schoolKey === 'abjuration') {
      // โล่เวทมนตร์คุ้มกัน + กากบาทเกราะ
      g.beginPath();
      g.moveTo(cx, cy - 130);
      g.lineTo(cx + 108, cy - 82);
      g.lineTo(cx + 96, cy + 28);
      g.quadraticCurveTo(cx + 68, cy + 106, cx, cy + 142);
      g.quadraticCurveTo(cx - 68, cy + 106, cx - 96, cy + 28);
      g.lineTo(cx - 108, cy - 82);
      g.closePath();
      g.fillStyle = primaryHex + '88'; g.fill(); g.stroke();
      g.beginPath();
      g.moveTo(cx, cy - 90); g.lineTo(cx, cy + 98);
      g.moveTo(cx - 68, cy - 12); g.lineTo(cx + 68, cy - 12);
      g.stroke();
    } else if (schoolKey === 'divination') {
      // ดวงเนตรทิพย์แห่งการทำนาย (All-Seeing Eye)
      g.beginPath();
      g.moveTo(cx - 138, cy);
      g.quadraticCurveTo(cx, cy - 115, cx + 138, cy);
      g.quadraticCurveTo(cx, cy + 115, cx - 138, cy);
      g.closePath();
      g.fillStyle = primaryHex + '66'; g.fill(); g.stroke();
      g.beginPath(); g.arc(cx, cy, 48, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, 20, 0, Math.PI * 2); g.fillStyle = glowHex; g.fill();
      // รัศมีบน-ล่าง
      for (const ang of [-Math.PI / 2, -Math.PI / 3, -2 * Math.PI / 3, Math.PI / 2, Math.PI / 3, 2 * Math.PI / 3]) {
        g.beginPath();
        g.moveTo(cx + Math.cos(ang) * 95, cy + Math.sin(ang) * 95);
        g.lineTo(cx + Math.cos(ang) * 142, cy + Math.sin(ang) * 142);
        g.stroke();
      }
    } else if (schoolKey === 'conjuration') {
      // ประตูมิติอัญเชิญ (ดาวหกแฉก + วังวนพอร์ทัล)
      for (const dir of [-1, 1]) {
        g.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = (i * 2 * Math.PI) / 3 + (dir === 1 ? -Math.PI / 2 : Math.PI / 2);
          const x = cx + Math.cos(a) * 136, y = cy + Math.sin(a) * 136;
          if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.closePath(); g.stroke();
      }
      g.beginPath(); g.arc(cx, cy, 46, 0, Math.PI * 2);
      g.fillStyle = primaryHex + 'bb'; g.fill(); g.stroke();
    } else if (schoolKey === 'enchantment') {
      // ดอกบัวมนต์สะกด + คลื่นจิตใจ
      for (let i = 0; i < 6; i++) {
        g.save();
        g.translate(cx, cy);
        g.rotate((i * Math.PI) / 3);
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(46, -68, 0, -134);
        g.quadraticCurveTo(-46, -68, 0, 0);
        g.fillStyle = primaryHex + '66'; g.fill(); g.stroke();
        g.restore();
      }
      g.beginPath(); g.arc(cx, cy, 26, 0, Math.PI * 2); g.fillStyle = glowHex; g.fill();
    } else if (schoolKey === 'illusion') {
      // จันทร์เสี้ยวซ้อนภาพลวงตา + ดาวประกาย
      g.beginPath(); g.arc(cx - 14, cy, 110, 0.45, Math.PI * 2 - 0.45);
      g.arc(cx + 38, cy, 88, Math.PI * 2 - 0.65, 0.65, true);
      g.closePath();
      g.fillStyle = primaryHex + '99'; g.fill(); g.stroke();
      // ดาว 4 แฉกด้านขวา
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 54 : 18;
        const x = cx + 64 + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath(); g.fillStyle = glowHex; g.fill();
    } else if (schoolKey === 'necromancy') {
      // หัวกะโหลกวิญญาณเรืองแสง (Spectral Skull)
      g.beginPath();
      g.arc(cx, cy - 22, 86, Math.PI, 0);
      g.lineTo(cx + 76, cy + 44);
      g.lineTo(cx + 46, cy + 110);
      g.lineTo(cx - 46, cy + 110);
      g.lineTo(cx - 76, cy + 44);
      g.closePath();
      g.fillStyle = primaryHex + '88'; g.fill(); g.stroke();
      // เบ้าตาและจมูก
      g.fillStyle = '#090d06';
      g.beginPath(); g.arc(cx - 32, cy - 10, 22, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(cx + 32, cy - 10, 22, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(cx, cy + 18); g.lineTo(cx - 12, cy + 46); g.lineTo(cx + 12, cy + 46); g.closePath(); g.fill();
      // ฟัน
      g.beginPath();
      g.moveTo(cx - 22, cy + 78); g.lineTo(cx - 22, cy + 108);
      g.moveTo(cx, cy + 78); g.lineTo(cx, cy + 108);
      g.moveTo(cx + 22, cy + 78); g.lineTo(cx + 22, cy + 108);
      g.stroke();
    } else {
      // Transmutation: ตราแปรธาตุ Philosopher's Circle + Triangle + Square
      g.beginPath();
      g.moveTo(cx, cy - 134); g.lineTo(cx + 118, cy + 88); g.lineTo(cx - 118, cy + 88); g.closePath();
      g.fillStyle = primaryHex + '66'; g.fill(); g.stroke();
      g.strokeRect(cx - 56, cy - 28, 112, 112);
      g.beginPath(); g.arc(cx, cy + 28, 36, 0, Math.PI * 2); g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function showNamedSpellCast({ charName = 'Spellcaster', charClass = '', spellName = 'Spell', level = 0, school = 'Evocation', concentration = false, soundEnabled = true }) {
    ensureStylesAndDom();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);
    if (dieGroup) { threeScene.remove(dieGroup); dieGroup = null; }

    const theme = resolveSchoolTheme(school, charClass);
    playSchoolSpellSound(theme.key, level, soundEnabled);

    const primaryHex = '#' + theme.core.toString(16).padStart(6, '0');
    const sigilTex = makeSchoolSigilTexture(theme.key, primaryHex, theme.text);

    dieGroup = new THREE.Group();

    // เหรียญตราเวท 3D (Arcane Sigil Medallion) แทนรูปทรงลูกเต๋า!
    const sigilPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.55, 2.55),
      new THREE.MeshBasicMaterial({
        map: sigilTex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    const sigilHolder = new THREE.Group();
    sigilHolder.add(sigilPlane);
    dieGroup.add(sigilHolder);

    // วงแหวนเวท 3D หมุนสวนทางรอบตราเวท
    const r1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.032, 8, 48),
      new THREE.MeshBasicMaterial({ color: theme.ring })
    );
    const r2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.56, 0.022, 8, 48),
      new THREE.MeshBasicMaterial({ color: theme.edge })
    );
    r1.rotation.x = Math.PI / 2.6;
    r2.rotation.y = Math.PI / 3.2;
    dieGroup.add(r1, r2);
    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = `active mode-school-${theme.key}`;
    document.getElementById('crit-title').textContent = `${String(spellName).toUpperCase()}!`;
    document.getElementById('crit-subtitle').textContent = `${charName} · School of ${theme.label}`;
    document.getElementById('crit-formula').textContent = `${level === 0 ? 'Cantrip' : `Level ${level} Spell`}${concentration ? ' · CONCENTRATION' : ''}`;

    const start = performance.now();
    function tick(now) {
      const elapsed = (now - start) / 1000;
      // ตราเวทลอยหมุนพริ้วสวยงาม (หันหน้าโชว์สัญลักษณ์ชัดเจน ไม่เอียงจนมองไม่เห็น)
      sigilHolder.rotation.y = Math.sin(elapsed * 2.1) * 0.42;
      sigilHolder.rotation.z = theme.key === 'evocation' || theme.key === 'conjuration' ? elapsed * 0.55 : Math.sin(elapsed * 1.4) * 0.12;
      r1.rotation.z += theme.key === 'conjuration' ? 0.08 : 0.045;
      r1.rotation.y += 0.02;
      r2.rotation.z -= theme.key === 'conjuration' ? 0.07 : 0.035;
      r2.rotation.x += 0.022;
      const pop = elapsed < 0.36
        ? 0.22 + 0.85 * Math.sin((elapsed / 0.36) * (Math.PI / 2))
        : 1.0 + Math.sin(elapsed * 3.8) * 0.04;
      dieGroup.scale.setScalar(pop);
      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => { if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; } }, 300);
    }, 3800);
  }

  // ============================================================
  // ============================================================
  // 🎵 HARMONIC AUDIO: Bardic Inspiration (Harp Arpeggio + Pad) & Sorcery Point Surge
  // ============================================================
  function playBardicInspirationHarmony(isRestore = false, enabled = true) {
    const ctx = getAudio(enabled);
    if (!ctx) return;
    const dest = audioDest(ctx);
    const now = ctx.currentTime;

    // 1) Warm lowpass-filtered harmonic pad (Dmaj9: D4, A4, C#5, F#5)
    const padNotes = isRestore ? [293.66, 440.0, 587.33] : [293.66, 440.0, 554.37, 739.99];
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(1450, now);
    padFilter.connect(dest);

    padNotes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(isRestore ? 0.055 : 0.068, now + 0.35 + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (isRestore ? 1.85 : 2.65));
      osc.connect(g);
      g.connect(padFilter);
      osc.start(now);
      osc.stop(now + (isRestore ? 1.95 : 2.75));
    });

    // 2) Lush ascending celestial harp arpeggio (D Major 9 / Lydian shimmer)
    const arpNotes = isRestore
      ? [587.33, 554.37, 440.0, 369.99, 587.33]
      : [293.66, 369.99, 440.0, 554.37, 659.25, 739.99, 880.0, 1174.66];
    const step = isRestore ? 0.11 : 0.088;

    arpNotes.forEach((freq, idx) => {
      const t = now + idx * step;
      // Warm plucked harp fundamental
      const o1 = ctx.createOscillator();
      const g1 = ctx.createGain();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(freq, t);
      g1.gain.setValueAtTime(0.0001, t);
      g1.gain.linearRampToValueAtTime(0.16, t + 0.012);
      g1.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
      o1.connect(g1);
      g1.connect(dest);
      o1.start(t);
      o1.stop(t + 1.4);

      // Gentle chorus detuned sine + crystalline 2nd harmonic shimmer
      const o2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(freq * 2, t);
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.linearRampToValueAtTime(0.065, t + 0.01);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      o2.connect(g2);
      g2.connect(dest);
      o2.start(t);
      o2.stop(t + 1.0);
    });
  }

  function playSorceryPointSound(isRestore = false, enabled = true) {
    const ctx = getAudio(enabled);
    if (!ctx) return;
    const dest = audioDest(ctx);
    const now = ctx.currentTime;

    // Deep resonant arcane pulse
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isRestore ? 110 : 82, now);
    sub.frequency.exponentialRampToValueAtTime(isRestore ? 165 : 146.83, now + 0.45);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.2, now + 0.05);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
    sub.connect(sg);
    sg.connect(dest);
    sub.start(now);
    sub.stop(now + 1.0);

    // Fiery crystalline power-up chord (D4 -> A4 -> D5 -> F#5 -> A5)
    const notes = isRestore ? [392.0, 493.88, 587.33] : [293.66, 440.0, 587.33, 739.99, 880.0];
    notes.forEach((freq, i) => {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(isRestore ? 1600 : 2600, t);
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(isRestore ? 0.07 : 0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      osc.connect(filt);
      filt.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  function makeNoteSpriteTexture(symbol, fillColor, glowColor) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 18;
    ctx.fillStyle = fillColor;
    ctx.font = 'bold 82px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, 64, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // Sculpted 3D Golden Bardic Lyre + Orbiting Musical Notes
  function showBardicInspiration3D({ charName = 'Bard', dieSides = 8, remaining = 2, max = 3, isRestore = false, soundEnabled = true }) {
    ensureStylesAndDom();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);
    if (dieGroup) { threeScene.remove(dieGroup); dieGroup = null; }

    playBardicInspirationHarmony(isRestore, soundEnabled);

    dieGroup = new THREE.Group();
    const lyreGroup = new THREE.Group();

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.42,
      metalness: 0.88, roughness: 0.16
    });
    const amethystMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 0.72,
      metalness: 0.45, roughness: 0.15
    });
    const stringMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

    // Soundbox base
    const baseMesh = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), goldMat);
    baseMesh.scale.set(1.25, 0.72, 0.52);
    baseMesh.position.set(0, -0.78, 0);
    lyreGroup.add(baseMesh);

    const gemMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), amethystMat);
    gemMesh.position.set(0, -0.76, 0.22);
    lyreGroup.add(gemMesh);

    // Twin sculpted S-curved golden lyre arms
    [-1, 1].forEach(side => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.36, -0.74, 0),
        new THREE.Vector3(side * 0.78, -0.25, 0),
        new THREE.Vector3(side * 0.82, 0.38, 0),
        new THREE.Vector3(side * 0.56, 0.92, 0)
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.085, 10, false), goldMat);
      lyreGroup.add(arm);

      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), amethystMat);
      finial.position.set(side * 0.56, 0.96, 0);
      lyreGroup.add(finial);
    });

    // Ornate crossbar
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.32, 12), goldMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.78, 0);
    lyreGroup.add(bar);

    // 6 shimmering golden harp strings (each vibrates in sync with the ascending harp arpeggio!)
    const harpStrings = [];
    for (let i = 0; i < 6; i++) {
      const x = -0.35 + i * 0.14;
      const sMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.46, 6), sMat);
      str.position.set(x, 0.03, 0);
      str.userData = { baseX: x, pluckTime: i * 0.11 };
      lyreGroup.add(str);
      harpStrings.push(str);
    }

    dieGroup.add(lyreGroup);

    // Expanding harmonic soundwave rings
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.32, 0.032, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 })
    );
    ring1.rotation.x = Math.PI / 2.6;
    dieGroup.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.54, 0.024, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.72 })
    );
    ring2.rotation.x = -Math.PI / 3.2;
    ring2.rotation.y = Math.PI / 4;
    dieGroup.add(ring2);

    // Orbiting & gracefully rising musical notes floating off the harp strings
    const noteSymbols = ['♪', '♫', '♪', '✦', '♫', '♪', '✦', '♫'];
    const notes = noteSymbols.map((sym, idx) => {
      const col = idx % 2 === 0 ? '#fef08a' : '#e9d5ff';
      const glow = idx % 2 === 0 ? '#f59e0b' : '#a855f7';
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeNoteSpriteTexture(sym, col, glow),
        transparent: true, depthTest: false, opacity: 0
      }));
      sp.scale.set(0.48, 0.48, 1);
      sp.userData = {
        phase: idx / noteSymbols.length,
        angle: (idx / noteSymbols.length) * Math.PI * 2,
        radius: 0.95 + (idx % 3) * 0.28,
        swirl: 1.15 + (idx % 2) * 0.35
      };
      dieGroup.add(sp);
      return sp;
    });

    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = 'active mode-school-enchantment';
    document.getElementById('crit-title').textContent = isRestore
      ? `INSPIRATION RESTORED!`
      : `BARDIC INSPIRATION · +1d${dieSides}!`;
    document.getElementById('crit-subtitle').textContent = `${charName} · เหลือ ${remaining}/${max} ครั้ง`;
    document.getElementById('crit-formula').textContent = isRestore
      ? `ฟื้นฟูพลังแห่งเสียงดนตรีพร้อมใช้งาน (1d${dieSides})`
      : `มอบกำลังใจ +1d${dieSides} ให้เพื่อนร่วมทีม (Attack / Check / Save)`;

    const start = performance.now();
    function tick(now) {
      const elapsed = (now - start) / 1000;
      // Graceful bardic sway + gentle levitation (feels like strumming a floating celestial lyre)
      lyreGroup.rotation.y = Math.sin(elapsed * 1.9) * 0.45;
      lyreGroup.rotation.z = Math.sin(elapsed * 1.3) * 0.085;
      lyreGroup.position.y = Math.sin(elapsed * 2.2) * 0.11;
      gemMesh.scale.setScalar(1 + Math.sin(elapsed * 5.2) * 0.14);

      // Plucked string vibration synced to ascending harp arpeggio
      harpStrings.forEach(str => {
        const dt = elapsed - str.userData.pluckTime;
        if (dt >= 0 && dt < 0.75) {
          const decay = Math.exp(-dt * 5.2);
          str.position.x = str.userData.baseX + Math.sin(dt * 95) * 0.032 * decay;
          str.scale.set(1.8 * decay + 1, 1, 1.8 * decay + 1);
        } else {
          str.position.x = str.userData.baseX;
          str.scale.set(1, 1, 1);
        }
      });

      // Harmonic soundwave rings pulse gently outward
      const wave = (elapsed * 0.65) % 1;
      ring1.rotation.z += 0.018;
      ring1.scale.setScalar(0.92 + Math.sin(elapsed * 2.8) * 0.08);
      ring2.rotation.z -= 0.014;
      ring2.scale.setScalar(0.86 + wave * 0.34);
      ring2.material.opacity = Math.sin(wave * Math.PI) * 0.78;

      // Musical notes float upward in a graceful spiral and fade smoothly
      notes.forEach(sp => {
        const p = (sp.userData.phase + elapsed * 0.38) % 1;
        const a = sp.userData.angle + elapsed * sp.userData.swirl;
        const r = sp.userData.radius * (0.75 + p * 0.55);
        sp.position.set(Math.cos(a) * r, -0.85 + p * 2.05, Math.sin(a) * r * 0.65);
        sp.material.opacity = Math.sin(p * Math.PI);
        sp.scale.setScalar(0.36 + Math.sin(p * Math.PI) * 0.2);
      });

      const pop = elapsed < 0.42
        ? 0.2 + 0.85 * Math.sin((elapsed / 0.42) * (Math.PI / 2))
        : 1.0 + Math.sin(elapsed * 2.6) * 0.03;
      dieGroup.scale.setScalar(pop);
      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => { if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; } }, 300);
    }, 4000);
  }

  // Sculpted 3D Draconic Arcane Flame-Crystal Core + Astrolabe Rings (Sorcery Points)
  function showSorceryPoint3D({ charName = 'Sorcerer', remaining = 4, max = 5, isRestore = false, soundEnabled = true }) {
    ensureStylesAndDom();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);
    if (dieGroup) { threeScene.remove(dieGroup); dieGroup = null; }

    playSorceryPointSound(isRestore, soundEnabled);

    dieGroup = new THREE.Group();
    const coreGroup = new THREE.Group();

    const crystalGeo = new THREE.OctahedronGeometry(0.92, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: isRestore ? 0x0ea5e9 : 0xea580c,
      emissive: isRestore ? 0x0284c7 : 0xdc2626,
      emissiveIntensity: 0.72,
      metalness: 0.65,
      roughness: 0.14,
      flatShading: true
    });
    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    crystalMesh.scale.set(0.88, 1.25, 0.88);
    coreGroup.add(crystalMesh);
    coreGroup.add(new THREE.LineSegments(
      new THREE.EdgesGeometry(crystalGeo),
      new THREE.LineBasicMaterial({ color: isRestore ? 0xbae6fd : 0xfef08a })
    ));

    // Inner glowing core
    const innerOrb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.42, 1),
      new THREE.MeshBasicMaterial({ color: isRestore ? 0xe0f2fe : 0xfde047 })
    );
    coreGroup.add(innerOrb);
    dieGroup.add(coreGroup);

    // Twin counter-rotating golden astrolabe rings
    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(1.36, 0.04, 10, 44),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.5, metalness: 0.85, roughness: 0.2 })
    );
    ringA.rotation.x = Math.PI / 3;
    dieGroup.add(ringA);

    const ringB = new THREE.Mesh(
      new THREE.TorusGeometry(1.56, 0.03, 10, 44),
      new THREE.MeshStandardMaterial({ color: isRestore ? 0x38bdf8 : 0xf97316, emissive: isRestore ? 0x0ea5e9 : 0xea580c, emissiveIntensity: 0.65, metalness: 0.75, roughness: 0.2 })
    );
    ringB.rotation.y = Math.PI / 3;
    ringB.rotation.x = -Math.PI / 4;
    dieGroup.add(ringB);

    // 8 orbiting 3D flame-crystal shards
    const shardMat = new THREE.MeshStandardMaterial({
      color: isRestore ? 0x7dd3fc : 0xfb923c,
      emissive: isRestore ? 0x0ea5e9 : 0xea580c,
      emissiveIntensity: 0.8,
      metalness: 0.4,
      roughness: 0.2
    });
    const shards = [];
    for (let i = 0; i < 8; i++) {
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), shardMat);
      sh.scale.set(0.65, 1.6, 0.65);
      sh.userData = { angle: (i / 8) * Math.PI * 2, radius: 1.38 + (i % 2) * 0.22, yBase: (i % 2 === 0 ? 0.35 : -0.35) };
      dieGroup.add(sh);
      shards.push(sh);
    }

    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = `active ${isRestore ? 'mode-school-abjuration' : 'mode-school-evocation'}`;
    document.getElementById('crit-title').textContent = isRestore
      ? `SORCERY POINTS RESTORED!`
      : `SORCERY POINT · ${remaining}/${max}`;
    document.getElementById('crit-subtitle').textContent = `${charName} · Font of Magic`;
    document.getElementById('crit-formula').textContent = isRestore
      ? `ฟื้นฟูพลังเวทในสายเลือด (${remaining}/${max} แต้ม)`
      : `ดึงพลัง Metamagic / สร้างช่องเวท (เหลือ ${remaining}/${max} แต้ม)`;

    const start = performance.now();
    function tick(now) {
      const elapsed = (now - start) / 1000;
      // Phase 1 (0..0.38s): tight arcane energy charge-up -> Phase 2: fiery Metamagic burst expansion!
      const chargePhase = Math.min(1, elapsed / 0.38);
      const burstEase = elapsed < 0.38
        ? 0.55 + 0.55 * chargePhase
        : 1.0 + Math.exp(-(elapsed - 0.38) * 3.8) * 0.24 * Math.sin((elapsed - 0.38) * 14);

      coreGroup.rotation.y += elapsed < 0.38 ? 0.12 : 0.045;
      coreGroup.rotation.x = Math.sin(elapsed * 2.6) * 0.22;
      innerOrb.scale.setScalar(1.0 + Math.sin(elapsed * 13) * 0.16);

      ringA.rotation.z += 0.045;
      ringA.rotation.y += 0.022;
      ringA.scale.setScalar(burstEase);
      ringB.rotation.z -= 0.038;
      ringB.rotation.x += 0.025;
      ringB.scale.setScalar(burstEase * (0.98 + Math.sin(elapsed * 5) * 0.04));

      // Shards spiral inward on charge then flare out into a crackling vortex
      const shardSpread = elapsed < 0.38 ? (0.45 + chargePhase * 0.72) : (1.0 + Math.sin(elapsed * 3.5) * 0.08);
      shards.forEach((sh, i) => {
        const a = sh.userData.angle + elapsed * (elapsed < 0.38 ? 3.2 : 1.75);
        const r = sh.userData.radius * shardSpread;
        sh.position.set(
          Math.cos(a) * r,
          sh.userData.yBase * shardSpread + Math.sin(elapsed * 4.2 + i) * 0.32,
          Math.sin(a) * r * 0.75
        );
        sh.rotation.y += 0.1;
        sh.rotation.z = Math.sin(elapsed * 5 + i) * 0.35;
      });
      const pop = elapsed < 0.34
        ? 0.25 + 0.85 * Math.sin((elapsed / 0.34) * (Math.PI / 2))
        : 1.0 + Math.sin(elapsed * 4.2) * 0.035;
      dieGroup.scale.setScalar(pop);
      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => { if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; } }, 300);
    }, 3900);
  }

  // ============================================================
  // ⚙️ CALDER TINKER'S ARM: 3D Hextech Iron Gauntlet (Vi-style Charge & Slam)
  // ============================================================
  function playHextechGauntletSound(isRestore = false, enabled = true) {
    const ctx = getAudio(enabled);
    if (!ctx) return;
    const dest = audioDest(ctx);
    const now = ctx.currentTime;

    if (isRestore) {
      // Steam vent + smooth mechanical lock-in
      [330, 440, 587.33].forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + i * 0.08);
        g.gain.setValueAtTime(0.0001, now + i * 0.08);
        g.gain.linearRampToValueAtTime(0.11, now + i * 0.08 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.55);
        o.connect(g); g.connect(dest);
        o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.6);
      });
      return;
    }

    // 1) Hydraulic steam hiss during charge-up (bandpass white noise)
    const hissLen = Math.floor(ctx.sampleRate * 0.9);
    const hissBuf = ctx.createBuffer(1, hissLen, ctx.sampleRate);
    const hData = hissBuf.getChannelData(0);
    for (let i = 0; i < hissLen; i++) hData[i] = (Math.random() * 2 - 1) * 0.5;
    const hissSrc = ctx.createBufferSource();
    hissSrc.buffer = hissBuf;
    const hFilt = ctx.createBiquadFilter();
    hFilt.type = 'bandpass';
    hFilt.frequency.setValueAtTime(900, now);
    hFilt.frequency.exponentialRampToValueAtTime(3200, now + 0.85);
    hFilt.Q.value = 3.0;
    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.001, now);
    hGain.gain.linearRampToValueAtTime(0.13, now + 0.25);
    hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
    hissSrc.connect(hFilt); hFilt.connect(hGain); hGain.connect(dest);
    hissSrc.start(now); hissSrc.stop(now + 0.9);

    // 2) Metallic ratchet lock clicks (gear engaging)
    [0.05, 0.17, 0.30, 0.44, 0.58, 0.72].forEach((tOff, idx) => {
      const t = now + tOff;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(520 + idx * 110, t);
      o.frequency.exponentialRampToValueAtTime(190, t + 0.045);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 0.06);
    });

    // 3) Rising Vi-style Hextech turbine whine (dual oscillators sweeping up)
    [1, 1.5].forEach((mult, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1400, now);
      filt.frequency.exponentialRampToValueAtTime(4200, now + 0.88);
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(135 * mult, now);
      osc.frequency.exponentialRampToValueAtTime(640 * mult, now + 0.86);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.13 : 0.09, now + 0.65);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
      osc.connect(filt); filt.connect(g); g.connect(dest);
      osc.start(now); osc.stop(now + 0.95);
    });

    // 4) Heavy mechanical Hextech piston SLAM + discharge at t = 0.88s!
    const slamT = now + 0.88;
    const punch = ctx.createOscillator();
    const pg = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(165, slamT);
    punch.frequency.exponentialRampToValueAtTime(34, slamT + 0.42);
    pg.gain.setValueAtTime(0.42, slamT);
    pg.gain.exponentialRampToValueAtTime(0.001, slamT + 0.5);
    punch.connect(pg); pg.connect(dest);
    punch.start(slamT); punch.stop(slamT + 0.55);

    const clank = ctx.createOscillator();
    const cg = ctx.createGain();
    clank.type = 'triangle';
    clank.frequency.setValueAtTime(420, slamT);
    clank.frequency.exponentialRampToValueAtTime(110, slamT + 0.25);
    cg.gain.setValueAtTime(0.22, slamT);
    cg.gain.exponentialRampToValueAtTime(0.001, slamT + 0.3);
    clank.connect(cg); cg.connect(dest);
    clank.start(slamT); clank.stop(slamT + 0.32);
  }

  function showTinkerGauntlet3D({ charName = 'Calder', remaining = 2, max = 3, isRestore = false, soundEnabled = true }) {
    ensureStylesAndDom();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);
    if (dieGroup) { threeScene.remove(dieGroup); dieGroup = null; }

    playHextechGauntletSound(isRestore, soundEnabled);

    dieGroup = new THREE.Group();
    const fistGroup = new THREE.Group();

    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x475569, metalness: 0.88, roughness: 0.24
    });
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b, metalness: 0.9, roughness: 0.3
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd97706, emissive: 0x92400e, emissiveIntensity: 0.25,
      metalness: 0.86, roughness: 0.2
    });
    const hexCoreMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.95,
      metalness: 0.2, roughness: 0.1
    });

    // Armored forearm vambrace
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.36, 1.05, 10), ironMat);
    arm.position.set(0, -0.72, 0);
    fistGroup.add(arm);

    // Brass wrist collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.16, 12), brassMat);
    collar.position.set(0, -0.22, 0);
    fistGroup.add(collar);

    // Twin side hydraulic pistons (visibly pump during Vi-style charge!)
    const pistons = [];
    [-0.48, 0.48].forEach(xPos => {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.65, 10), darkSteelMat);
      sleeve.position.set(xPos, -0.78, 0.05);
      fistGroup.add(sleeve);

      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.65, 10), brassMat);
      rod.position.set(xPos, -0.45, 0.05);
      rod.userData = { baseY: -0.45 };
      fistGroup.add(rod);
      pistons.push(rod);
    });

    // Spinning brass clockwork gear on wrist
    const gearGroup = new THREE.Group();
    gearGroup.position.set(0, -0.55, 0.43);
    gearGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 18), brassMat));
    for (let i = 0; i < 8; i++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.08), brassMat);
      const a = (i / 8) * Math.PI * 2;
      tooth.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0);
      tooth.rotation.z = a;
      gearGroup.add(tooth);
    }
    fistGroup.add(gearGroup);

    // Massive armored palm / back-of-hand
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.86, 0.68), ironMat);
    palm.position.set(0, 0.28, 0);
    fistGroup.add(palm);

    // Glowing Hextech cyan core embedded in back of gauntlet
    const hexCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), hexCoreMat);
    hexCore.position.set(0, 0.26, 0.36);
    fistGroup.add(hexCore);
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 20), brassMat);
    coreRing.position.set(0, 0.26, 0.36);
    fistGroup.add(coreRing);

    // 4 clenched armored fingers + brass knuckle plate
    for (let i = 0; i < 4; i++) {
      const fx = -0.34 + i * 0.225;
      const finger = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.38, 0.56), darkSteelMat);
      finger.position.set(fx, 0.78, -0.05);
      fistGroup.add(finger);
      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), brassMat);
      knuckle.position.set(fx, 0.74, 0.24);
      fistGroup.add(knuckle);
    }
    // Armored thumb
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.26), ironMat);
    thumb.position.set(-0.56, 0.42, 0.22);
    thumb.rotation.z = -0.35;
    fistGroup.add(thumb);

    dieGroup.add(fistGroup);

    // Charging Hextech energy ring + shockwave ring
    const chargeRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.045, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    chargeRing.position.set(0, 0.25, 0);
    dieGroup.add(chargeRing);

    const shockRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.07, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0 })
    );
    shockRing.position.set(0, 0.25, 0.4);
    dieGroup.add(shockRing);

    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = 'active mode-school-transmutation';
    document.getElementById('crit-title').textContent = isRestore
      ? `GAUNTLET RECHARGED!`
      : `HEXTECH GAUNTLET · OVERDRIVE!`;
    document.getElementById('crit-subtitle').textContent = `${charName} · ถุงมือเหล็กเวทมนตร์ (${remaining}/${max})`;
    document.getElementById('crit-formula').textContent = isRestore
      ? `คืนชาร์จกลไกถุงมือเหล็กพร้อมใช้งาน (${remaining}/${max})`
      : `ชาร์จกลไกแขนกลเต็มกำลัง! (ทอย 1d6 วัดดวง · เหลือ ${remaining}/${max})`;

    const start = performance.now();
    function tick(now) {
      const elapsed = (now - start) / 1000;
      gearGroup.rotation.z -= elapsed < 0.88 ? 0.22 : 0.07;

      if (!isRestore && elapsed < 0.88) {
        // Vi-style Charge-Up: pull fist back, vibrate with hydraulic power, pistons compress, ring contracts!
        const p = elapsed / 0.88;
        const vib = Math.sin(elapsed * 70) * (0.02 + p * 0.045);
        fistGroup.position.set(vib, -0.1 * p, -0.55 * p);
        fistGroup.rotation.set(-0.22 * p, -0.35 + Math.sin(elapsed * 4) * 0.1, 0);
        pistons.forEach(r => { r.position.y = r.userData.baseY - 0.14 * p; });
        hexCore.scale.setScalar(0.9 + p * 0.55 + Math.sin(elapsed * 30) * 0.08);
        chargeRing.scale.setScalar(1.45 - p * 0.72);
        chargeRing.rotation.z += 0.12;
      } else if (!isRestore && elapsed < 1.35) {
        // Heavy forward Hextech punch-slam + expanding shockwave!
        const t = (elapsed - 0.88) / 0.47;
        const thrust = Math.sin(Math.min(1, t * 2.5) * Math.PI / 2);
        fistGroup.position.set(0, 0.08 * thrust, -0.55 + 1.15 * thrust);
        fistGroup.rotation.set(0.18 * thrust, -0.15, 0);
        pistons.forEach(r => { r.position.y = r.userData.baseY + 0.12 * thrust; });
        hexCore.scale.setScalar(1.45 - t * 0.35);
        chargeRing.material.opacity = Math.max(0, 0.85 * (1 - t * 1.4));
        shockRing.scale.setScalar(0.7 + t * 2.6);
        shockRing.material.opacity = Math.max(0, 0.95 * (1 - t));
      } else {
        // Heroic steady hover & gentle tilt
        fistGroup.position.set(0, Math.sin(elapsed * 2.5) * 0.07, 0.25);
        fistGroup.rotation.y = Math.sin(elapsed * 1.6) * 0.42;
        fistGroup.rotation.x = 0.08;
        hexCore.scale.setScalar(1.08 + Math.sin(elapsed * 6) * 0.1);
        chargeRing.material.opacity = 0;
        shockRing.material.opacity = 0;
      }

      const pop = elapsed < 0.28
        ? 0.3 + 0.72 * Math.sin((elapsed / 0.28) * (Math.PI / 2))
        : 1.0;
      dieGroup.scale.setScalar(pop);
      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => { if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; } }, 300);
    }, 4100);
  }

  // ============================================================
  // 📖 WIZARD ARCANE RECOVERY: 3D Flipping Spellbook Grimoire + Rising Mana
  // ============================================================
  function playArcaneRecoverySound(isRestore = false, enabled = true) {
    const ctx = getAudio(enabled);
    if (!ctx) return;
    const dest = audioDest(ctx);
    const now = ctx.currentTime;

    // 1) Crisp fluttering page-flip sounds (8 rapid page turns!)
    const flipCount = isRestore ? 3 : 8;
    for (let i = 0; i < flipCount; i++) {
      const t = now + 0.12 + i * 0.16;
      const len = Math.floor(ctx.sampleRate * 0.065);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let j = 0; j < len; j++) {
        const env = Math.sin((j / len) * Math.PI);
        d[j] = (Math.random() * 2 - 1) * env * 0.42;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(2400 + (i % 3) * 350, t);
      filt.Q.value = 1.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, t);
      src.connect(filt); filt.connect(g); g.connect(dest);
      src.start(t); src.stop(t + 0.07);
    }

    // 2) Ascending crystalline mana-recovery chime pouring from the grimoire
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((f, idx) => {
      const t = now + 0.22 + idx * 0.16;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 1.3);
    });
  }

  function showArcaneRecovery3D({ charName = 'Wizard', maxSlotLevels = 2, remaining = 0, max = 1, isRestore = false, soundEnabled = true }) {
    ensureStylesAndDom();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);
    if (dieGroup) { threeScene.remove(dieGroup); dieGroup = null; }

    playArcaneRecoverySound(isRestore, soundEnabled);

    dieGroup = new THREE.Group();
    const bookGroup = new THREE.Group();
    bookGroup.rotation.x = 0.42; // tilted toward viewer so open pages are clearly visible

    const coverMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a, emissive: 0x1d4ed8, emissiveIntensity: 0.3,
      metalness: 0.45, roughness: 0.35
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.35,
      metalness: 0.85, roughness: 0.18
    });
    const pageMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.18,
      roughness: 0.72, metalness: 0.05, side: THREE.DoubleSide
    });

    // Golden spine
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.48, 12), goldMat);
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0, -0.06, 0);
    bookGroup.add(spine);

    // Left & right open covers + thick page stacks
    [-1, 1].forEach(side => {
      const wing = new THREE.Group();
      wing.rotation.z = side * 0.22;
      const cov = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 1.52), coverMat);
      cov.position.set(side * 0.58, -0.04, 0);
      wing.add(cov);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.03, 1.56), goldMat);
      trim.position.set(side * 0.58, -0.075, 0);
      wing.add(trim);
      const block = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.14, 1.42), pageMat);
      block.position.set(side * 0.54, 0.06, 0);
      wing.add(block);
      bookGroup.add(wing);
    });

    // 7 individual 3D turning pages hinged at the spine (flipping rapidly right -> left!)
    const flipPages = [];
    for (let i = 0; i < 7; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0.14, 0);
      const pMesh = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.014, 1.38), pageMat);
      pMesh.position.set(0.51, 0, 0);
      pivot.add(pMesh);
      pivot.userData = { phase: i / 7 };
      bookGroup.add(pivot);
      flipPages.push(pivot);
    }
    dieGroup.add(bookGroup);

    // Rising sapphire arcane mana energy stream & floating rune sparkles pouring out of the book
    const manaSymbols = ['✦', '◈', '✧', '✦', '◈', '✧', '✦', '✧', '◈', '✦'];
    const manaSparks = manaSymbols.map((sym, idx) => {
      const col = idx % 2 === 0 ? '#7dd3fc' : '#fef08a';
      const glow = idx % 2 === 0 ? '#0ea5e9' : '#38bdf8';
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeNoteSpriteTexture(sym, col, glow),
        transparent: true, depthTest: false, opacity: 0
      }));
      sp.userData = {
        phase: idx / manaSymbols.length,
        angle: idx * 1.1,
        radius: 0.25 + (idx % 3) * 0.28
      };
      dieGroup.add(sp);
      return sp;
    });

    // Glowing arcane circle hovering above the open spellbook
    const manaRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.028, 10, 44),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 })
    );
    manaRing.rotation.x = Math.PI / 2;
    manaRing.position.set(0, 0.85, 0);
    dieGroup.add(manaRing);

    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = 'active mode-school-abjuration';
    document.getElementById('crit-title').textContent = isRestore
      ? `ARCANE RECOVERY READY!`
      : `ARCANE RECOVERY!`;
    document.getElementById('crit-subtitle').textContent = `${charName} · ศึกษาคัมภีร์ฟื้นพลังเวท`;
    document.getElementById('crit-formula').textContent = isRestore
      ? `รีเซ็ตสิทธิ์ Arcane Recovery พร้อมใช้งาน`
      : `เปิดคัมภีร์ฟื้นฟูช่องเวทระหว่าง Short Rest (รวมสูงสุด ${maxSlotLevels} Lv.)`;

    const start = performance.now();
    function tick(now) {
      const elapsed = (now - start) / 1000;
      bookGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.28;
      bookGroup.position.y = -0.25 + Math.sin(elapsed * 2.2) * 0.08;

      // Rapid smooth flipping pages from right (+0.22 rad) across arc to left (PI - 0.22 rad)
      flipPages.forEach(pivot => {
        const p = (pivot.userData.phase + elapsed * 1.15) % 1;
        const smoothP = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        pivot.rotation.z = 0.22 + smoothP * (Math.PI - 0.44);
      });

      // Mana sparkles rise out of the spine and swirl upward
      manaSparks.forEach(sp => {
        const p = (sp.userData.phase + elapsed * 0.58) % 1;
        const a = sp.userData.angle + elapsed * 2.2;
        const r = sp.userData.radius * (0.6 + p * 0.95);
        sp.position.set(Math.cos(a) * r, -0.05 + p * 1.65, Math.sin(a) * r * 0.6);
        sp.material.opacity = Math.sin(p * Math.PI);
        sp.scale.setScalar(0.28 + Math.sin(p * Math.PI) * 0.24);
      });

      manaRing.rotation.z += 0.032;
      manaRing.scale.setScalar(0.92 + Math.sin(elapsed * 3.5) * 0.08);

      const pop = elapsed < 0.36
        ? 0.25 + 0.78 * Math.sin((elapsed / 0.36) * (Math.PI / 2))
        : 1.0;
      dieGroup.scale.setScalar(pop);
      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => { if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; } }, 300);
    }, 4300);
  }

  // ============================================================
  // 💚 CLERIC LIFE DOMAIN: Channel Divinity Preserve Life
  // Omnidirectional 3D Emerald Aura Wave + All Party Cards Bounce with Red "+ + +"
  // ============================================================
  function playDivineHealWaveSound(isRestore = false, enabled = true) {
    const ctx = getAudio(enabled);
    if (!ctx) return;
    const dest = audioDest(ctx);
    const now = ctx.currentTime;

    // Sacred warm emerald-gold choir pad (G Major 9: G3, D4, F#4, A4, B4) — unhurried, radiant
    const padFreqs = isRestore ? [392.0, 493.88, 587.33] : [196.0, 293.66, 369.99, 440.0, 493.88];
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(1600, now);
    filt.connect(dest);

    padFreqs.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i % 2 === 0 ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.065, now + 0.55 + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      o.connect(g); g.connect(filt);
      o.start(now); o.stop(now + 3.3);
    });

    // Gentle ascending sacred bell wave
    const bells = isRestore ? [587.33, 783.99] : [392.0, 493.88, 587.33, 783.99, 987.77];
    bells.forEach((f, idx) => {
      const t = now + 0.15 + idx * 0.22;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.85);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 1.9);
    });
  }

  function ensureHealWaveCardCss() {
    if (document.getElementById('cd-heal-wave-style')) return;
    const st = document.createElement('style');
    st.id = 'cd-heal-wave-style';
    st.textContent = `
      @keyframes cdCardHealBounce {
        0%   { transform: translateY(0) scale(1); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        24%  { transform: translateY(-10px) scale(1.028); box-shadow: 0 0 0 3px rgba(52, 211, 153, 0.9), 0 0 28px rgba(16, 185, 129, 0.72); }
        55%  { transform: translateY(-4px) scale(1.012); box-shadow: 0 0 0 2px rgba(52, 211, 153, 0.65), 0 0 18px rgba(16, 185, 129, 0.5); }
        100% { transform: translateY(0) scale(1); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
      }
      .cd-card-heal-bounce {
        animation: cdCardHealBounce 1.45s cubic-bezier(0.22, 1, 0.36, 1) both !important;
        position: relative !important;
      }
      @keyframes cdRedPlusFloat {
        0%   { opacity: 0; transform: translate(-50%, 10px) scale(0.6); }
        18%  { opacity: 1; transform: translate(-50%, -6px) scale(1.18); }
        78%  { opacity: 1; transform: translate(-50%, -44px) scale(1.04); }
        100% { opacity: 0; transform: translate(-50%, -66px) scale(0.88); }
      }
      .cd-red-plus {
        position: absolute;
        top: 38%;
        z-index: 60;
        pointer-events: none;
        font-family: 'Inter', system-ui, sans-serif;
        font-size: 30px;
        font-weight: 900;
        line-height: 1;
        color: #ef4444;
        text-shadow: 0 0 10px rgba(239, 68, 68, 0.85), 0 2px 4px rgba(0, 0, 0, 0.85), -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff, 1px 1px 0 #fff;
        animation: cdRedPlusFloat 2.25s ease-out both;
      }
    `;
    document.head.appendChild(st);
  }

  function triggerPartyCardsHealWave() {
    ensureHealWaveCardCss();
    const cards = document.querySelectorAll('.char-card, .mini-card');
    cards.forEach((card, cardIdx) => {
      const delayMs = cardIdx * 110;
      setTimeout(() => {
        card.classList.remove('cd-card-heal-bounce');
        void card.offsetWidth;
        card.classList.add('cd-card-heal-bounce');
        setTimeout(() => card.classList.remove('cd-card-heal-bounce'), 1550);

        // Spawn 3 staggered bright RED "+" healing symbols rising clearly from each card
        const positions = [26, 50, 74];
        positions.forEach((leftPct, pIdx) => {
          setTimeout(() => {
            const plus = document.createElement('span');
            plus.className = 'cd-red-plus';
            plus.textContent = '+';
            plus.style.left = `${leftPct}%`;
            card.appendChild(plus);
            setTimeout(() => plus.remove(), 2350);
          }, pIdx * 230);
        });
      }, delayMs);
    });
  }

  function showChannelDivinityHeal3D({ charName = 'Ruby', healPool = 25, remaining = 0, max = 1, isRestore = false, soundEnabled = true }) {
    ensureStylesAndDom();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);
    if (dieGroup) { threeScene.remove(dieGroup); dieGroup = null; }

    playDivineHealWaveSound(isRestore, soundEnabled);
    if (!isRestore) triggerPartyCardsHealWave();

    dieGroup = new THREE.Group();
    const emblemGroup = new THREE.Group();

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.45,
      metalness: 0.85, roughness: 0.16
    });
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.85,
      metalness: 0.35, roughness: 0.15
    });

    // Central 3D Golden-Emerald Life Emblem (radiant sacred cross + emerald core)
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.35, 0.18), goldMat);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.28, 0.18), goldMat);
    hBar.position.set(0, 0.12, 0);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 10, 36), goldMat);
    halo.position.set(0, 0.12, 0);
    const lifeGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), emeraldMat);
    lifeGem.position.set(0, 0.12, 0.12);
    emblemGroup.add(vBar, hBar, halo, lifeGem);
    dieGroup.add(emblemGroup);

    // Translucent omnidirectional expanding emerald aura sphere
    const auraSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.7, 24, 20),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.26, wireframe: false })
    );
    dieGroup.add(auraSphere);

    // 4 calm omnidirectional expanding emerald wave rings (tilted in different 3D planes)
    const waveRings = [
      { rx: Math.PI / 2, ry: 0, phase: 0.0 },
      { rx: Math.PI / 2, ry: 0, phase: 0.33 },
      { rx: Math.PI / 2, ry: 0, phase: 0.66 },
      { rx: 0.25, ry: 0.3, phase: 0.18 }
    ].map(cfg => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(0.85, 0.042, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0 })
      );
      m.rotation.x = cfg.rx;
      m.rotation.y = cfg.ry;
      m.userData = { phase: cfg.phase };
      dieGroup.add(m);
      return m;
    });

    // Floating bright RED "+" healing symbols rising calmly around the emerald aura!
    const redPluses = Array.from({ length: 8 }, (_, idx) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeNoteSpriteTexture('+', '#ef4444', '#fca5a5'),
        transparent: true, depthTest: false, opacity: 0
      }));
      sp.userData = {
        phase: idx / 8,
        angle: (idx / 8) * Math.PI * 2,
        radius: 0.85 + (idx % 2) * 0.45
      };
      dieGroup.add(sp);
      return sp;
    });

    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = 'active mode-school-conjuration';
    document.getElementById('crit-title').textContent = isRestore
      ? `CHANNEL DIVINITY READY!`
      : `PRESERVE LIFE · +${healPool} HP!`;
    document.getElementById('crit-subtitle').textContent = `${charName} · Channel Divinity (Life Domain)`;
    document.getElementById('crit-formula').textContent = isRestore
      ? `ฟื้นฟู Channel Divinity พร้อมใช้งาน (${remaining}/${max})`
      : `คลื่นออร่าฟื้นฟูพลังชีวิตรอบทิศ แจกฮีลรวม ${healPool} HP ในระยะ 30 ฟุต!`;

    const start = performance.now();
    function tick(now) {
      const elapsed = (now - start) / 1000;
      // Calm, unhurried majestic rotation so every wave & red "+" is clearly visible
      emblemGroup.rotation.y = Math.sin(elapsed * 0.95) * 0.42;
      emblemGroup.position.y = Math.sin(elapsed * 1.5) * 0.08;
      lifeGem.scale.setScalar(1 + Math.sin(elapsed * 3.2) * 0.14);

      // Slow omnidirectional emerald wave expansion
      const sphP = (elapsed * 0.36) % 1;
      auraSphere.scale.setScalar(0.65 + sphP * 2.1);
      auraSphere.material.opacity = Math.sin(sphP * Math.PI) * 0.24;

      waveRings.forEach(r => {
        const p = (r.userData.phase + elapsed * 0.34) % 1;
        r.scale.setScalar(0.55 + p * 2.05);
        r.material.opacity = Math.sin(p * Math.PI) * 0.88;
      });

      // Calm rising bright RED "+" healing crosses
      redPluses.forEach(sp => {
        const p = (sp.userData.phase + elapsed * 0.28) % 1;
        const a = sp.userData.angle + elapsed * 0.45;
        const r = sp.userData.radius * (0.85 + p * 0.4);
        sp.position.set(Math.cos(a) * r, -0.75 + p * 1.9, Math.sin(a) * r * 0.6);
        sp.material.opacity = Math.sin(p * Math.PI);
        sp.scale.setScalar(0.42 + Math.sin(p * Math.PI) * 0.22);
      });

      const pop = elapsed < 0.48
        ? 0.25 + 0.78 * Math.sin((elapsed / 0.48) * (Math.PI / 2))
        : 1.0;
      dieGroup.scale.setScalar(pop);
      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => { if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; } }, 350);
    }, 4600);
  }

  // ============================================================
  // ============================================================
  // ============================================================
  // ============================================================
  // 🔱 XIN ZHAO (LoL): E Audacious Charge (Blue Spear Dash) & R Crescent Guard (360° Sweep + 20ft Golden Dome)
  // ============================================================
  function playXinSkillSound(skill = 'E', enabled = true) {
    const ctx = getAudio(enabled);
    if (!ctx) return;
    const dest = audioDest(ctx);
    const now = ctx.currentTime;

    if (skill === 'E') {
      // 1) Fast wind dash whoosh (bandpass noise sweep)
      const len = Math.floor(ctx.sampleRate * 0.52);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(500, now);
      filt.frequency.exponentialRampToValueAtTime(3400, now + 0.36);
      filt.Q.value = 2.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.28, now);
      src.connect(filt); filt.connect(g); g.connect(dest);
      src.start(now); src.stop(now + 0.54);

      // 2) Sharp metallic spear thrust + azure impact at t = 0.34s
      const hitT = now + 0.34;
      const thrust = ctx.createOscillator();
      const tg = ctx.createGain();
      thrust.type = 'sawtooth';
      thrust.frequency.setValueAtTime(680, hitT);
      thrust.frequency.exponentialRampToValueAtTime(140, hitT + 0.24);
      tg.gain.setValueAtTime(0.24, hitT);
      tg.gain.exponentialRampToValueAtTime(0.001, hitT + 0.28);
      thrust.connect(tg); tg.connect(dest);
      thrust.start(hitT); thrust.stop(hitT + 0.3);

      const impact = ctx.createOscillator();
      const ig = ctx.createGain();
      impact.type = 'sine';
      impact.frequency.setValueAtTime(160, hitT);
      impact.frequency.exponentialRampToValueAtTime(38, hitT + 0.32);
      ig.gain.setValueAtTime(0.42, hitT);
      ig.gain.exponentialRampToValueAtTime(0.001, hitT + 0.36);
      impact.connect(ig); ig.connect(dest);
      impact.start(hitT); impact.stop(hitT + 0.38);
      return;
    }

    // R: Crescent Guard — 360° Spear Sweep Whoosh + Demacian Golden Bell Knockback + Protective Dome Hum
    const sweepLen = Math.floor(ctx.sampleRate * 0.45);
    const sweepBuf = ctx.createBuffer(1, sweepLen, ctx.sampleRate);
    const sd = sweepBuf.getChannelData(0);
    for (let i = 0; i < sweepLen; i++) sd[i] = (Math.random() * 2 - 1) * Math.sin((i / sweepLen) * Math.PI);
    const sweepSrc = ctx.createBufferSource();
    sweepSrc.buffer = sweepBuf;
    const sf = ctx.createBiquadFilter();
    sf.type = 'bandpass';
    sf.frequency.setValueAtTime(1400, now);
    sf.frequency.exponentialRampToValueAtTime(420, now + 0.42);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.32, now);
    sweepSrc.connect(sf); sf.connect(sg); sg.connect(dest);
    sweepSrc.start(now); sweepSrc.stop(now + 0.46);

    // Resonant Demacian Golden Gong / Shockwave at t = 0.26s
    const gongT = now + 0.26;
    [130.81, 261.63, 392.0, 523.25, 783.99].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx === 0 ? 'sine' : (idx < 3 ? 'triangle' : 'sine');
      o.frequency.setValueAtTime(f, gongT);
      g.gain.setValueAtTime(0.0001, gongT);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.34 : 0.12, gongT + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, gongT + 2.3);
      o.connect(g); g.connect(dest);
      o.start(gongT); o.stop(gongT + 2.4);
    });
  }

  function buildDemacianSpearGroup() {
    const spear = new THREE.Group();
    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.28 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.42, metalness: 0.9, roughness: 0.16 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, emissive: 0x94a3b8, emissiveIntensity: 0.25, metalness: 0.92, roughness: 0.14 });
    const azureMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const tasselMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.35, roughness: 0.6 });

    // Long Demacian spear shaft (pointing along +Y)
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 2.35, 10), shaftMat);
    shaft.position.set(0, -0.35, 0);
    spear.add(shaft);

    // Ornate golden spear collar + twin winged guards
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.24, 10), goldMat);
    collar.position.set(0, 0.84, 0);
    spear.add(collar);
    [-1, 1].forEach(side => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.08), goldMat);
      wing.position.set(side * 0.2, 0.92, 0);
      wing.rotation.z = side * 0.55;
      spear.add(wing);
    });

    // Flowing crimson battle tassel
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 8), tasselMat);
    tassel.position.set(0, 0.6, 0.12);
    tassel.rotation.x = 0.35;
    spear.add(tassel);

    // Gleaming diamond spearhead + glowing Demacian azure crystal core
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.92, 4), steelMat);
    head.rotation.y = Math.PI / 4;
    head.position.set(0, 1.4, 0);
    spear.add(head);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), azureMat);
    gem.position.set(0, 1.06, 0.09);
    spear.add(gem);

    // Golden butt-cap
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 6), goldMat);
    cap.rotation.x = Math.PI;
    cap.position.set(0, -1.62, 0);
    spear.add(cap);

    return spear;
  }

  function showXinZhaoSkill3D({ skill = 'E', charName = 'Xin Zhao', soundEnabled = true } = {}) {
    ensureStylesAndDom();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);
    if (dieGroup) { threeScene.remove(dieGroup); dieGroup = null; }

    const isUlt = String(skill).toUpperCase() === 'R';
    playXinSkillSound(isUlt ? 'R' : 'E', soundEnabled);

    dieGroup = new THREE.Group();
    const spear = buildDemacianSpearGroup();
    const stage = document.getElementById('crit-alert-stage');

    if (!isUlt) {
      // === XIN ZHAO [E] AUDACIOUS CHARGE (Blue Wind Spear Dash!) ===
      const dashGroup = new THREE.Group();
      // Point spear forward-right diagonally like the LoL E icon!
      spear.rotation.z = -Math.PI * 0.34;
      spear.rotation.x = 0.35;
      dashGroup.add(spear);

      // Translucent azure wind-cone slipstream enveloping the spearhead
      const windCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.72, 2.25, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
      );
      windCone.rotation.z = -Math.PI * 0.34;
      windCone.rotation.x = 0.35;
      windCone.position.set(0.45, 0.32, 0.2);
      dashGroup.add(windCone);
      dieGroup.add(dashGroup);

      // Explosive azure impact shockwave rings
      const impactRing1 = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.065, 10, 44),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 })
      );
      const impactRing2 = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.045, 10, 44),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0 })
      );
      dieGroup.add(impactRing1, impactRing2);
      threeScene.add(dieGroup);

      stage.className = 'active mode-school-abjuration';
      document.getElementById('crit-title').textContent = 'AUDACIOUS CHARGE · [E]!';
      document.getElementById('crit-subtitle').textContent = `${charName} · พุ่งหอกทะลวงสายลม`;
      document.getElementById('crit-formula').textContent = 'พุ่งเข้าประชิดศัตรูระยะ 15 ฟุตพร้อมแทงทะลวง!';

      const start = performance.now();
      let hitFired = false;
      function tickE(now) {
        const elapsed = (now - start) / 1000;
        if (elapsed < 0.26) {
          const t = elapsed / 0.26;
          dashGroup.position.set(-2.4 + 0.25 * t, -1.2 + 0.15 * t, -1.4);
          dieGroup.scale.setScalar(0.7 + 0.25 * t);
        } else if (elapsed < 0.48) {
          // Blazing high-speed dash thrust!
          const t = (elapsed - 0.26) / 0.22;
          const easeIn = t * t * t;
          dashGroup.position.set(-2.15 + 2.45 * easeIn, -1.05 + 1.15 * easeIn, -1.4 + 2.15 * easeIn);
          dieGroup.scale.setScalar(0.95 + 0.16 * easeIn);
        } else {
          const after = elapsed - 0.48;
          if (!hitFired) {
            hitFired = true;
            triggerUiStompQuake();
          }
          const vib = Math.exp(-after * 6) * Math.sin(after * 65) * 0.07;
          dashGroup.position.set(0.3 + vib, 0.1 + vib * 0.5, 0.75 - Math.min(0.45, after * 0.5));
          windCone.rotation.y += 0.18;
          windCone.material.opacity = Math.max(0.12, 0.55 * Math.exp(-after * 1.4));

          const rt = Math.min(1, after / 0.65);
          impactRing1.scale.setScalar(0.6 + rt * 2.8);
          impactRing1.material.opacity = Math.max(0, 0.95 * (1 - rt));
          impactRing2.scale.setScalar(0.5 + rt * 2.1);
          impactRing2.material.opacity = Math.max(0, 0.9 * (1 - rt));
        }
        threeRenderer.render(threeScene, threeCam);
        critAnimId = requestAnimationFrame(tickE);
      }
      critAnimId = requestAnimationFrame(tickE);
    } else {
      // === XIN ZHAO [R] CRESCENT GUARD (360° Golden Spear Sweep + 20ft Invulnerable Barrier Dome!) ===
      const spinPivot = new THREE.Group();
      spear.rotation.z = Math.PI / 2;
      spear.position.set(0.45, 0, 0);
      spinPivot.add(spear);

      // Blazing 360° golden crescent slash arc trailing the sweeping spear
      const slashArc = new THREE.Mesh(
        new THREE.TorusGeometry(1.48, 0.16, 8, 48, Math.PI * 1.45),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.88 })
      );
      slashArc.rotation.x = Math.PI / 2;
      spinPivot.add(slashArc);
      spinPivot.rotation.x = 0.48; // tilt slightly so 360° sweep & dome look epic in 3D!
      dieGroup.add(spinPivot);

      // Translucent Demacian Golden-Azure Protective Barrier Dome (20 ft zone!)
      const domeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(1.22, 24, 18),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.42,
          transparent: true, opacity: 0, roughness: 0.15, metalness: 0.4
        })
      );
      const domeWire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.25, 2),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, wireframe: true, transparent: true, opacity: 0 })
      );
      dieGroup.add(domeMesh, domeWire);

      // Knockback golden perimeter ring blasting outward (20 ft knockback!)
      const knockRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.1, 0.085, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0 })
      );
      knockRing.rotation.x = Math.PI / 2 + 0.48;
      dieGroup.add(knockRing);
      threeScene.add(dieGroup);

      stage.className = 'active mode-surge';
      document.getElementById('crit-title').textContent = 'CRESCENT GUARD · [R]!';
      document.getElementById('crit-subtitle').textContent = `${charName} · กวัดหอกเปิดโดมป้องกัน 20 ฟุต`;
      document.getElementById('crit-formula').textContent = 'ปัดศัตรูออก 20 ฟุต · ศัตรูนอกระยะ 20 ฟุตโจมตีไม่เข้า 2 เทิร์น!';

      const start = performance.now();
      let sweepHit = false;
      function tickR(now) {
        const elapsed = (now - start) / 1000;
        if (elapsed < 0.58) {
          // Blazing 360° spear sweep!
          const t = elapsed / 0.58;
          const ease = 1 - Math.pow(1 - t, 3);
          spinPivot.rotation.y = ease * Math.PI * 2.4;
          slashArc.material.opacity = Math.sin(t * Math.PI) * 0.95;
          dieGroup.scale.setScalar(0.72 + 0.32 * ease);
          if (elapsed > 0.24 && !sweepHit) {
            sweepHit = true;
            triggerUiStompQuake();
          }
        } else {
          const after = elapsed - 0.58;
          spinPivot.rotation.y += 0.015;
          slashArc.material.opacity = Math.max(0, 0.45 * Math.exp(-after * 3));
        }

        // Knockback shockwave ring expands outward after 0.24s
        if (elapsed > 0.24) {
          const kt = Math.min(1, (elapsed - 0.24) / 0.72);
          knockRing.scale.setScalar(0.65 + kt * 2.45);
          knockRing.material.opacity = Math.max(0, 0.95 * (1 - kt));

          // Golden protective dome manifests & pulses majestically!
          const dt = Math.min(1, (elapsed - 0.24) / 0.45);
          const pulse = 1 + Math.sin(elapsed * 3.5) * 0.035;
          domeMesh.scale.setScalar((0.5 + 0.55 * dt) * pulse);
          domeMesh.material.opacity = dt * 0.26;
          domeWire.scale.setScalar((0.5 + 0.55 * dt) * pulse);
          domeWire.material.opacity = dt * 0.42;
          domeWire.rotation.y -= 0.012;
        }

        threeRenderer.render(threeScene, threeCam);
        critAnimId = requestAnimationFrame(tickR);
      }
      critAnimId = requestAnimationFrame(tickR);
    }

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => { if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; } }, 300);
    }, isUlt ? 4300 : 3700);
  }

  // 🦉🐻 OWLBEAR SHARED COMMAND: 3D Owlbear Leaping Out to Center Screen!
  // ============================================================
  function playOwlbearRoarSound(enabled = true) {
    const ctx = getAudio(enabled);
    if (!ctx) return;
    const dest = audioDest(ctx);
    const now = ctx.currentTime;

    // 1) Resonant Owl "HOOOOT" sweep (0.0 -> 0.32s)
    const hoot = ctx.createOscillator();
    const hg = ctx.createGain();
    hoot.type = 'triangle';
    hoot.frequency.setValueAtTime(440, now);
    hoot.frequency.exponentialRampToValueAtTime(290, now + 0.3);
    hg.gain.setValueAtTime(0.0001, now);
    hg.gain.linearRampToValueAtTime(0.24, now + 0.05);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    hoot.connect(hg); hg.connect(dest);
    hoot.start(now); hoot.stop(now + 0.36);

    // 2) Grizzly Bear ROAR growl (0.24 -> 1.15s)
    const roarT = now + 0.24;
    const roarOsc = ctx.createOscillator();
    const roarFilt = ctx.createBiquadFilter();
    roarFilt.type = 'lowpass';
    roarFilt.frequency.setValueAtTime(620, roarT);
    roarFilt.frequency.exponentialRampToValueAtTime(220, roarT + 0.85);
    const rg = ctx.createGain();
    roarOsc.type = 'sawtooth';
    roarOsc.frequency.setValueAtTime(138, roarT);
    roarOsc.frequency.exponentialRampToValueAtTime(62, roarT + 0.85);
    rg.gain.setValueAtTime(0.0001, roarT);
    rg.gain.linearRampToValueAtTime(0.26, roarT + 0.08);
    rg.gain.exponentialRampToValueAtTime(0.001, roarT + 0.92);
    roarOsc.connect(roarFilt); roarFilt.connect(rg); rg.connect(dest);
    roarOsc.start(roarT); roarOsc.stop(roarT + 0.96);

    // 3) Heavy Bear Landing THUD at t = 0.56s!
    const landT = now + 0.56;
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(135, landT);
    thud.frequency.exponentialRampToValueAtTime(32, landT + 0.34);
    tg.gain.setValueAtTime(0.45, landT);
    tg.gain.exponentialRampToValueAtTime(0.001, landT + 0.4);
    thud.connect(tg); tg.connect(dest);
    thud.start(landT); thud.stop(landT + 0.42);
  }

  function showOwlbearLeap3D({ soundEnabled = true } = {}) {
    ensureStylesAndDom();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);
    if (dieGroup) { threeScene.remove(dieGroup); dieGroup = null; }

    playOwlbearRoarSound(soundEnabled);

    dieGroup = new THREE.Group();
    const owlGroup = new THREE.Group();

    const furMat = new THREE.MeshStandardMaterial({ color: 0x784421, roughness: 0.78, metalness: 0.08 });
    const darkFurMat = new THREE.MeshStandardMaterial({ color: 0x45220e, roughness: 0.82, metalness: 0.08 });
    const featherMat = new THREE.MeshStandardMaterial({ color: 0xd6b88d, roughness: 0.65, metalness: 0.06 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.25, roughness: 0.28, metalness: 0.45 });
    const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    const clawMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.22, metalness: 0.35 });

    // Broad muscular bear torso + feathered chest ruff
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.86, 20, 16), furMat);
    torso.scale.set(1.08, 0.96, 0.88);
    torso.position.set(0, -0.35, 0);
    owlGroup.add(torso);

    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.76, 18, 14), featherMat);
    ruff.scale.set(1.04, 0.56, 0.86);
    ruff.position.set(0, 0.14, 0.14);
    owlGroup.add(ruff);

    // Iconic Owl Head + golden facial disc + twin ear tufts
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), furMat);
    head.scale.set(1.05, 0.95, 0.95);
    head.position.set(0, 0.62, 0.18);
    owlGroup.add(head);

    [-1, 1].forEach(side => {
      // Facial feather disc
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16), featherMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(side * 0.22, 0.66, 0.68);
      owlGroup.add(disc);

      // Glowing golden owl eyes + fierce pupils
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), eyeGlowMat);
      eye.position.set(side * 0.22, 0.67, 0.72);
      owlGroup.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), pupilMat);
      pupil.position.set(side * 0.22, 0.67, 0.82);
      owlGroup.add(pupil);

      // Fierce brow tuft + pointed owl ear tuft
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 6), darkFurMat);
      tuft.position.set(side * 0.44, 1.12, 0.16);
      tuft.rotation.z = -side * 0.45;
      owlGroup.add(tuft);
    });

    // Curved golden owl beak
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 6), beakMat);
    beak.rotation.x = Math.PI / 2 + 0.25;
    beak.position.set(0, 0.52, 0.86);
    owlGroup.add(beak);

    // Massive raised bear forepaws with 3 claws each (animated during leap!)
    const paws = [-1, 1].map(side => {
      const pawGrp = new THREE.Group();
      pawGrp.position.set(side * 0.82, 0.05, 0.35);
      const arm = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), darkFurMat);
      arm.scale.set(0.85, 1.15, 0.85);
      pawGrp.add(arm);
      [-0.12, 0, 0.12].forEach(cx => {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 5), clawMat);
        claw.rotation.x = Math.PI / 2.2;
        claw.position.set(cx, 0.12, 0.34);
        pawGrp.add(claw);
      });
      pawGrp.userData = { side };
      owlGroup.add(pawGrp);
      return pawGrp;
    });

    dieGroup.add(owlGroup);

    // Dust/impact shockwave ring on landing
    const landRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.065, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 })
    );
    landRing.rotation.x = Math.PI / 2.2;
    landRing.position.set(0, -0.85, 0.2);
    dieGroup.add(landRing);

    // Bursting feathers & forest sparkles on landing
    const feathers = Array.from({ length: 8 }, (_, idx) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeNoteSpriteTexture(idx % 2 === 0 ? '✦' : '✧', idx % 2 === 0 ? '#fde68a' : '#86efac', '#d97706'),
        transparent: true, depthTest: false, opacity: 0
      }));
      sp.userData = { angle: (idx / 8) * Math.PI * 2, speed: 1.4 + (idx % 3) * 0.4 };
      dieGroup.add(sp);
      return sp;
    });

    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = 'active mode-school-conjuration';
    document.getElementById('crit-title').textContent = 'OWLBEAR · ออกศึก!';
    document.getElementById('crit-subtitle').textContent = 'น้อง Owlbear · Shared Command (1 ครั้ง/รอบ)';
    document.getElementById('crit-formula').textContent = 'พุ่งกระโจนเข้าสู่สนามรบ! (+6 to hit · 2d8+3 / คำรามขู่ / ปกป้อง +3 AC)';

    const start = performance.now();
    let landFired = false;

    function tick(now) {
      const elapsed = (now - start) / 1000;
      if (elapsed < 0.56) {
        // Big parabolic leap UP from the bottom and FORWARD toward the center of the screen!
        const t = elapsed / 0.56;
        const arcY = -2.35 * (1 - t) + Math.sin(t * Math.PI) * 1.45;
        const arcZ = -2.6 + 3.25 * t;
        owlGroup.position.set(0, arcY, arcZ);
        owlGroup.rotation.x = -0.35 + t * 0.55;
        dieGroup.scale.setScalar(0.55 + 0.55 * t);
        paws.forEach(p => {
          p.position.y = 0.05 + Math.sin(t * Math.PI) * 0.42;
          p.rotation.z = -p.userData.side * 0.35;
        });
      } else {
        const after = elapsed - 0.56;
        if (!landFired) {
          landFired = true;
          triggerUiStompQuake();
        }
        // Heavy landing bounce squash-and-stretch + proud paw swipe!
        const bounce = Math.exp(-after * 5.2) * Math.sin(after * 18) * 0.14;
        owlGroup.position.set(0, Math.abs(bounce) * 0.65, 0.45);
        owlGroup.rotation.x = 0.08 + bounce * 0.5;
        owlGroup.rotation.y = Math.sin(after * 1.9) * 0.28;
        dieGroup.scale.set(1.04 - bounce * 0.45, 1.0 + bounce * 0.55, 1.04);
        paws.forEach(p => {
          p.position.y = 0.08 + Math.sin(after * 5 + p.userData.side) * 0.14;
          p.rotation.z = -p.userData.side * (0.18 + Math.sin(after * 6) * 0.15);
        });

        const rt = Math.min(1, after / 0.7);
        landRing.scale.setScalar(0.7 + rt * 2.5);
        landRing.material.opacity = Math.max(0, 0.88 * (1 - rt));

        feathers.forEach(sp => {
          const ft = Math.min(1, after / 1.4);
          const r = 0.55 + ft * sp.userData.speed;
          sp.position.set(Math.cos(sp.userData.angle) * r, -0.25 + Math.sin(ft * Math.PI) * 1.15, Math.sin(sp.userData.angle) * r * 0.5);
          sp.material.opacity = Math.sin(ft * Math.PI);
          sp.scale.setScalar(0.32 + Math.sin(ft * Math.PI) * 0.18);
        });
      }

      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => { if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; } }, 300);
    }, 4100);
  }

  // 🌙 BARD SONG OF REST: 3D Starlit Campfire + Crescent Moon + Cozy Lullaby
  // ============================================================
  function playSongOfRestLullaby(enabled = true) {
    const ctx = getAudio(enabled);
    if (!ctx) return;
    const dest = audioDest(ctx);
    const now = ctx.currentTime;

    // 1) Warm cozy Fmaj7 flute/pad drone
    const pad = [174.61, 261.63, 329.63, 349.23]; // F3, C4, E4, F4
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(980, now);
    filt.connect(dest);
    pad.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.06, now + 0.65 + i * 0.1);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.7);
      o.connect(g); g.connect(filt);
      o.start(now); o.stop(now + 3.8);
    });

    // 2) Gentle slow music-box / flute lullaby melody (F4 -> A4 -> C5 -> E5 -> D5 -> C5 -> A4)
    const melody = [349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0];
    melody.forEach((f, idx) => {
      const t = now + 0.18 + idx * 0.34;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.115, t + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 1.55);
    });
  }

  function showSongOfRest3D({ charName = 'Nepya', dieSides = 6, soundEnabled = true }) {
    ensureStylesAndDom();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);
    if (dieGroup) { threeScene.remove(dieGroup); dieGroup = null; }

    playSongOfRestLullaby(soundEnabled);

    dieGroup = new THREE.Group();
    const campGroup = new THREE.Group();

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85, metalness: 0.05 });
    const innerFlameMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const outerFlameMat = new THREE.MeshStandardMaterial({
      color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.85,
      transparent: true, opacity: 0.86, roughness: 0.3
    });
    const moonMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.65,
      metalness: 0.5, roughness: 0.2
    });

    // Crossed campfire logs
    [0.55, -0.55, 0].forEach((rotY, idx) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.32, 8), woodMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = rotY;
      log.position.set(0, -0.78 + (idx === 2 ? -0.05 : 0), idx === 2 ? 0.12 : 0);
      campGroup.add(log);
    });

    // Warm stone fire-pit ring
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), stoneMat);
      st.position.set(Math.cos(a) * 0.72, -0.84, Math.sin(a) * 0.58);
      campGroup.add(st);
    }

    // Breathing cozy campfire flames (3 soft tongues)
    const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.96, 8), outerFlameMat);
    flameOuter.position.set(0, -0.28, 0);
    const flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.64, 8), innerFlameMat);
    flameInner.position.set(0, -0.4, 0.05);
    const flameSide = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 7), outerFlameMat);
    flameSide.position.set(0.22, -0.48, 0.08);
    flameSide.rotation.z = -0.25;
    campGroup.add(flameOuter, flameInner, flameSide);

    // Floating 3D Golden Crescent Moon hovering peacefully above the campfire
    const moonGroup = new THREE.Group();
    moonGroup.position.set(0, 0.85, -0.15);
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 10, 32, Math.PI * 1.38), moonMat);
    crescent.rotation.z = Math.PI * 0.68;
    moonGroup.add(crescent);
    campGroup.add(moonGroup);

    // Soft glowing warm rest aura ring on the ground
    const groundRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.032, 8, 44),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.65 })
    );
    groundRing.rotation.x = Math.PI / 2;
    groundRing.position.set(0, -0.82, 0);
    campGroup.add(groundRing);

    dieGroup.add(campGroup);

    // 10 peaceful floating fireflies & warm healing heart/star embers rising slowly
    const fireflySyms = ['✦', '♥', '·', '✦', '✧', '♥', '·', '✦', '✧', '·'];
    const fireflies = fireflySyms.map((sym, idx) => {
      const col = sym === '♥' ? '#fda4af' : (idx % 2 === 0 ? '#fef08a' : '#86efac');
      const glow = sym === '♥' ? '#fb7185' : '#fbbf24';
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeNoteSpriteTexture(sym, col, glow),
        transparent: true, depthTest: false, opacity: 0
      }));
      sp.userData = {
        phase: idx / fireflySyms.length,
        angle: (idx / fireflySyms.length) * Math.PI * 2,
        radius: 0.45 + (idx % 4) * 0.28
      };
      dieGroup.add(sp);
      return sp;
    });

    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = 'active mode-school-abjuration';
    document.getElementById('crit-title').textContent = `SONG OF REST · +1d${dieSides} HP`;
    document.getElementById('crit-subtitle').textContent = `${charName} · บทเพลงพักผ่อนริมกองไฟ`;
    document.getElementById('crit-formula').textContent = `เพื่อนที่จ่าย Hit Dice ระหว่าง Short Rest ได้รับ HP ฟื้นฟูเพิ่ม +1d${dieSides}!`;

    const start = performance.now();
    function tick(now) {
      const elapsed = (now - start) / 1000;
      // Gentle cozy campfire flicker + slow moonlit sway
      campGroup.rotation.y = Math.sin(elapsed * 0.75) * 0.35;
      flameOuter.scale.set(1 + Math.sin(elapsed * 7) * 0.08, 1 + Math.sin(elapsed * 9.5) * 0.14, 1 + Math.cos(elapsed * 6) * 0.08);
      flameInner.scale.set(1 + Math.cos(elapsed * 11) * 0.09, 1 + Math.sin(elapsed * 12) * 0.16, 1);
      flameSide.scale.y = 1 + Math.sin(elapsed * 8.5 + 1) * 0.15;
      moonGroup.position.y = 0.85 + Math.sin(elapsed * 1.6) * 0.09;
      moonGroup.rotation.y = Math.sin(elapsed * 1.1) * 0.25;
      groundRing.scale.setScalar(0.95 + Math.sin(elapsed * 2.1) * 0.08);

      // Slow peaceful fireflies floating upward
      fireflies.forEach(sp => {
        const p = (sp.userData.phase + elapsed * 0.26) % 1;
        const a = sp.userData.angle + elapsed * 0.55;
        const r = sp.userData.radius * (0.8 + Math.sin(p * Math.PI) * 0.35);
        sp.position.set(Math.cos(a) * r, -0.65 + p * 2.1, Math.sin(a) * r * 0.65);
        sp.material.opacity = Math.sin(p * Math.PI);
        sp.scale.setScalar(0.28 + Math.sin(p * Math.PI) * 0.18);
      });

      const pop = elapsed < 0.48
        ? 0.25 + 0.78 * Math.sin((elapsed / 0.48) * (Math.PI / 2))
        : 1.0;
      dieGroup.scale.setScalar(pop);
      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      setTimeout(() => { if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; } }, 350);
    }, 4500);
  }

  // ⚖️ ACE ATTORNEY "OBJECTION!" REALITY-BENDING DICE (Portent & Lucky)
  // ============================================================
  function playObjectionSound(isPortent = true, enabled = true) {
    const ctx = getAudio(enabled);
    if (!ctx) return;
    const dest = audioDest(ctx);
    const now = ctx.currentTime;

    // 1) Heavy Courtroom Desk SLAM (thump + crisp slap)
    const slam = ctx.createOscillator();
    const sg = ctx.createGain();
    slam.type = 'sine';
    slam.frequency.setValueAtTime(150, now);
    slam.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    sg.gain.setValueAtTime(0.46, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    slam.connect(sg); sg.connect(dest);
    slam.start(now); slam.stop(now + 0.3);

    // Crisp slap noise burst
    const slapLen = Math.floor(ctx.sampleRate * 0.08);
    const slapBuf = ctx.createBuffer(1, slapLen, ctx.sampleRate);
    const sd = slapBuf.getChannelData(0);
    for (let i = 0; i < slapLen; i++) sd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (slapLen * 0.25));
    const slapSrc = ctx.createBufferSource();
    slapSrc.buffer = slapBuf;
    const slapGain = ctx.createGain();
    slapGain.gain.setValueAtTime(0.28, now);
    slapSrc.connect(slapGain); slapGain.connect(dest);
    slapSrc.start(now); slapSrc.stop(now + 0.085);

    // 2) Dramatic "OBJECTION!" Brass/Orchestra Hit + Reality-Warp Shimmer at t = 0.09s
    const hitT = now + 0.09;
    const chord = isPortent
      ? [220.0, 329.63, 440.0, 554.37, 659.25] // Heroic A Major brass fanfare
      : [261.63, 392.0, 523.25, 659.25, 783.99]; // Bright C Major brass hit
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(3600, hitT);
    filt.frequency.exponentialRampToValueAtTime(1100, hitT + 1.15);
    filt.connect(dest);

    chord.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx < 2 ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f * 0.96, hitT);
      o.frequency.exponentialRampToValueAtTime(f, hitT + 0.04);
      g.gain.setValueAtTime(0.0001, hitT);
      g.gain.linearRampToValueAtTime(idx < 2 ? 0.13 : 0.1, hitT + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, hitT + 1.25);
      o.connect(g); g.connect(filt);
      o.start(hitT); o.stop(hitT + 1.3);
    });

    // Reality-bending crystalline sparkle sweep
    [880, 1174.66, 1567.98].forEach((f, i) => {
      const t = hitT + 0.08 + i * 0.055;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 0.8);
    });
  }

  function ensureObjectionCss() {
    if (document.getElementById('objection-cutin-style')) return;
    const st = document.createElement('style');
    st.id = 'objection-cutin-style';
    st.textContent = `
      @keyframes objSlamIn {
        0%   { opacity: 0; transform: scale(2.4) rotate(-14deg); }
        38%  { opacity: 1; transform: scale(0.92) rotate(-5deg); }
        56%  { transform: scale(1.06) rotate(-7deg); }
        72%  { transform: scale(0.98) rotate(-6deg); }
        100% { opacity: 1; transform: scale(1) rotate(-6deg); }
      }
      @keyframes objShake {
        0%, 100% { transform: translate(0, 0); }
        15% { transform: translate(-10px, 6px); }
        30% { transform: translate(9px, -7px); }
        45% { transform: translate(-7px, -4px); }
        60% { transform: translate(6px, 5px); }
        75% { transform: translate(-4px, 2px); }
      }
      @keyframes objSpeedlinesSpin {
        0%   { opacity: 0.92; transform: translate(-50%, -50%) scale(0.9) rotate(0deg); }
        100% { opacity: 0.72; transform: translate(-50%, -50%) scale(1.12) rotate(12deg); }
      }
      @keyframes objFlashFade {
        0%   { opacity: 0.85; }
        100% { opacity: 0; }
      }
      #objection-cutin-layer {
        position: fixed;
        inset: 0;
        z-index: 9996;
        pointer-events: none;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        opacity: 0;
        transition: opacity 0.25s ease;
      }
      #objection-cutin-layer.show { opacity: 1; }
      #objection-cutin-layer.shaking { animation: objShake 0.42s ease-out; }
      .obj-white-flash {
        position: absolute;
        inset: 0;
        background: #fff;
        animation: objFlashFade 0.26s ease-out forwards;
      }
      .obj-speedlines {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 170vmax;
        height: 170vmax;
        background: repeating-conic-gradient(
          from 0deg,
          rgba(255, 255, 255, 0.24) 0deg 2.2deg,
          transparent 2.2deg 7.5deg
        );
        -webkit-mask-image: radial-gradient(circle, transparent 14%, black 46%);
        mask-image: radial-gradient(circle, transparent 14%, black 46%);
        animation: objSpeedlinesSpin 3.6s linear infinite;
      }
      .obj-burst-wrap {
        position: relative;
        width: min(560px, 90vw);
        margin-top: -150px;
        animation: objSlamIn 0.34s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        filter: drop-shadow(0 12px 26px rgba(0, 0, 0, 0.65));
      }
      .obj-burst-svg {
        width: 100%;
        height: auto;
        display: block;
      }
    `;
    document.head.appendChild(st);
  }

  let objectionHideTimer = null;
  function showObjectionDice3D({ kind = 'portent', charName = 'Calder', value = null, remaining = 2, max = 3, soundEnabled = true }) {
    ensureStylesAndDom();
    ensureObjectionCss();
    ensureThree();
    if (!threeRenderer) return;
    if (critAnimId) cancelAnimationFrame(critAnimId);
    if (critHideTimer) clearTimeout(critHideTimer);
    if (objectionHideTimer) clearTimeout(objectionHideTimer);
    if (dieGroup) { threeScene.remove(dieGroup); dieGroup = null; }

    const isPortent = kind === 'portent';
    playObjectionSound(isPortent, soundEnabled);

    // 1) Ace Attorney Jagged Manga Speech-Burst Cut-In ("OBJECTION!" style)
    let cutLayer = document.getElementById('objection-cutin-layer');
    if (cutLayer) cutLayer.remove();
    cutLayer = document.createElement('div');
    cutLayer.id = 'objection-cutin-layer';

    const mainWord = isPortent ? 'OBJECTION!' : 'LUCKY!';
    const wordFill = isPortent ? '#ef1919' : '#f59e0b';
    const wordShade = isPortent ? '#7f0909' : '#92400e';
    const burstStroke = isPortent ? '#111827' : '#291505';

    cutLayer.innerHTML = `
      <div class="obj-speedlines"></div>
      <div class="obj-white-flash"></div>
      <div class="obj-burst-wrap">
        <svg class="obj-burst-svg" viewBox="0 0 640 270" xmlns="http://www.w3.org/2000/svg">
          <!-- Jagged Ace Attorney Comic Burst -->
          <polygon
            points="58,64 128,82 142,20 218,64 272,10 330,62 414,16 446,72 544,28 532,96 626,112 546,162 608,224 494,206 472,262 396,214 334,264 280,210 198,258 176,198 72,232 108,162 18,130 98,104"
            fill="#ffffff" stroke="${burstStroke}" stroke-width="7" stroke-linejoin="miter"/>
          <!-- Bold 3D Extruded Comic Text Shadow -->
          <text x="326" y="168" text-anchor="middle"
            font-family="'Impact', 'Arial Black', 'Cinzel', sans-serif"
            font-weight="900" font-style="italic" font-size="94" letter-spacing="2"
            fill="${wordShade}" stroke="${burstStroke}" stroke-width="14" stroke-linejoin="round"
            transform="skewX(-10)">${mainWord}</text>
          <!-- Bold Red/Gold Comic Text Foreground -->
          <text x="319" y="160" text-anchor="middle"
            font-family="'Impact', 'Arial Black', 'Cinzel', sans-serif"
            font-weight="900" font-style="italic" font-size="94" letter-spacing="2"
            fill="${wordFill}" stroke="${burstStroke}" stroke-width="5" stroke-linejoin="round"
            transform="skewX(-10)">${mainWord}</text>
        </svg>
      </div>
    `;
    document.body.appendChild(cutLayer);
    requestAnimationFrame(() => {
      cutLayer.classList.add('show', 'shaking');
    });

    // 2) 3D Reality-Bending d20 Die slamming in from the side to OVERWRITE REALITY!
    dieGroup = new THREE.Group();
    const coreGeo = new THREE.IcosahedronGeometry(1.12, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: isPortent ? 0x3730a3 : 0xd97706,
      emissive: isPortent ? 0x4f46e5 : 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.16,
      metalness: 0.78,
      flatShading: true
    });
    const coreHolder = new THREE.Group();
    coreHolder.add(
      new THREE.Mesh(coreGeo, coreMat),
      new THREE.LineSegments(new THREE.EdgesGeometry(coreGeo), new THREE.LineBasicMaterial({ color: 0xfef08a }))
    );
    dieGroup.add(coreHolder);

    // Reality-shatter warp ring
    const warpRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.052, 10, 44),
      new THREE.MeshBasicMaterial({ color: isPortent ? 0xef4444 : 0xfef08a, transparent: true, opacity: 0.92 })
    );
    warpRing.rotation.x = Math.PI / 2.4;
    dieGroup.add(warpRing);

    const shockRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.08, 10, 44),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })
    );
    dieGroup.add(shockRing);

    const faceLabel = isPortent && value != null ? String(value) : '★';
    faceSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeNumberTexture(faceLabel, '#ffffff'),
      transparent: true, depthTest: false
    }));
    faceSprite.scale.set(1.36, 1.36, 1);
    faceSprite.position.set(0, 0, 1.44);
    dieGroup.add(faceSprite);
    threeScene.add(dieGroup);

    const stage = document.getElementById('crit-alert-stage');
    stage.className = `active ${isPortent ? 'mode-school-divination' : 'mode-surge'}`;
    document.getElementById('crit-title').textContent = isPortent
      ? `PORTENT · เปลี่ยนความจริงเป็น ${value}!`
      : `LUCKY · เปลี่ยนโชคชะตา! (${remaining}/${max})`;
    document.getElementById('crit-subtitle').textContent = `${charName} · ${isPortent ? 'School of Divination' : 'Lucky Feat'}`;
    document.getElementById('crit-formula').textContent = isPortent
      ? `ขอค้าน! แทนที่ผลทอย d20 ด้วยเลขทำนาย (${value}) ทันที!`
      : `ขอค้าน! จ่าย 1 Luck Point ทอย d20 ใหม่เปลี่ยนความเป็นจริง!`;

    const start = performance.now();
    function tick(now) {
      const elapsed = (now - start) / 1000;
      if (elapsed < 0.24) {
        // Rocket in diagonally like Phoenix Wright's pointing hand!
        const t = elapsed / 0.24;
        const easeOut = 1 - Math.pow(1 - t, 3);
        dieGroup.position.set(-3.2 * (1 - easeOut), -0.35 + 0.1 * easeOut, -1.2 + 1.5 * easeOut);
        dieGroup.scale.setScalar(0.55 + 0.62 * easeOut);
        coreHolder.rotation.y += 0.25;
        coreHolder.rotation.x += 0.14;
      } else {
        const after = elapsed - 0.24;
        const slamVib = Math.exp(-after * 6) * 0.12;
        dieGroup.position.set(Math.sin(after * 65) * slamVib, -0.25 + Math.sin(after * 3.2) * 0.06, 0.3);
        dieGroup.scale.setScalar(1.06 + Math.exp(-after * 5) * 0.12 + Math.sin(after * 4.5) * 0.025);
        coreHolder.rotation.y += 0.032;
        coreHolder.rotation.x += 0.014;
      }

      warpRing.rotation.z += 0.055;
      const shockP = Math.min(1, elapsed / 0.55);
      shockRing.scale.setScalar(0.8 + shockP * 2.6);
      shockRing.material.opacity = Math.max(0, 0.92 * (1 - shockP));
      faceSprite.material.opacity = elapsed > 0.14 ? Math.min(1, (elapsed - 0.14) * 5) : 0;

      threeRenderer.render(threeScene, threeCam);
      critAnimId = requestAnimationFrame(tick);
    }
    critAnimId = requestAnimationFrame(tick);

    critHideTimer = setTimeout(() => {
      stage.classList.remove('active');
      if (cutLayer) {
        cutLayer.classList.remove('show');
        objectionHideTimer = setTimeout(() => { if (cutLayer) cutLayer.remove(); }, 300);
      }
      setTimeout(() => { if (critAnimId) { cancelAnimationFrame(critAnimId); critAnimId = null; } }, 320);
    }, 3900);
  }

  // 🔮 FATE DICE ALERTS: Divination Portent (OBJECTION 3D), Lucky Feat (OBJECTION 3D), Bardic Inspiration (3D), Sorcery Points (3D), Gauntlet (3D), Arcane Recovery (3D), Channel Divinity (3D)
  // ============================================================
  function showFateDiceAlert({ kind = 'lucky', charName = 'Adventurer', value = null, remaining = 2, max = 3, soundEnabled = true }) {
    ensureStylesAndDom();
    if (kind === 'portent' && value != null) {
      showObjectionDice3D({ kind: 'portent', charName, value, remaining, max, soundEnabled });
      return;
    }

    if (kind === 'lucky') {
      showObjectionDice3D({ kind: 'lucky', charName, value: null, remaining, max, soundEnabled });
      return;
    }

    // Bard Song of Rest -> 3D Starlit Campfire + Crescent Moon + Cozy Lullaby
    if (kind === 'song_of_rest') {
      showSongOfRest3D({
        charName,
        dieSides: value || 6,
        soundEnabled
      });
      return;
    }

    // Bardic Inspiration -> Full 3D Sculpted Golden Lyre + Harmonic Harp Music (Web + OBS)
    if (kind === 'inspiration' || kind === 'inspiration_restore') {
      showBardicInspiration3D({
        charName,
        dieSides: value || 8,
        remaining,
        max,
        isRestore: kind === 'inspiration_restore',
        soundEnabled
      });
      return;
    }

    // Sorcery Points -> Full 3D Arcane Flame-Crystal Core + Surge Sound (Web + OBS)
    if (kind === 'sorcery' || kind === 'sorcery_restore') {
      showSorceryPoint3D({
        charName,
        remaining,
        max,
        isRestore: kind === 'sorcery_restore',
        soundEnabled
      });
      return;
    }

    // Wizard Arcane Recovery -> Full 3D Flipping Spellbook Grimoire + Rising Mana (Web + OBS)
    if (kind === 'arcane_recovery' || kind === 'arcane_recovery_restore') {
      showArcaneRecovery3D({
        charName,
        maxSlotLevels: value || 2,
        remaining,
        max,
        isRestore: kind === 'arcane_recovery_restore',
        soundEnabled
      });
      return;
    }

    // Cleric Life Domain Channel Divinity -> Calm 3D Omnidirectional Emerald Aura Wave + All Party Cards Bounce with Red "+ + +"
    if (kind === 'channel_divinity' || kind === 'channel_divinity_restore') {
      showChannelDivinityHeal3D({
        charName,
        healPool: value || 25,
        remaining,
        max,
        isRestore: kind === 'channel_divinity_restore',
        soundEnabled
      });
      return;
    }

    // Calder Magic Iron Gauntlet (Tinker's Arm) -> Full 3D Hextech Iron Gauntlet + Vi-style Charge Sound (Web + OBS)
    if (kind === 'gauntlet' || kind === 'gauntlet_restore') {
      showTinkerGauntlet3D({
        charName,
        remaining,
        max,
        isRestore: kind === 'gauntlet_restore',
        soundEnabled
      });
      return;
    }

    // Lucky Feat spend / restore Toast + chime
    playSchoolSpellSound(kind === 'lucky_restore' ? 'abjuration' : 'divination', 1, soundEnabled);
    let stack = document.getElementById('web-dice-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'web-dice-toast-stack';
      document.body.appendChild(stack);
    }
    const SVG_STAR = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
    const isRestore = kind === 'lucky_restore';
    const card = document.createElement('div');
    card.className = `web-roll-toast ${isRestore ? 'is-zen' : 'is-crit'}`;
    card.innerHTML = `
      <div class="web-toast-die">${SVG_STAR}</div>
      <div class="web-toast-meta">
        <div class="web-toast-head">
          <span class="web-toast-name">${escapeHtml(charName)}</span>
          <span class="web-toast-tag">${isRestore ? 'LUCKY RESTORED' : 'LUCKY FEAT'}</span>
        </div>
        <div class="web-toast-sub">${isRestore ? 'ฟื้นฟูแต้ม Lucky พร้อมใช้งาน' : 'จ่าย 1 Luck Point เพื่อทอย d20 ใหม่ / แทรกผลทอย!'}</div>
      </div>
      <div class="web-toast-total" style="font-size:18px;">${remaining}/${max}</div>
    `;
    stack.appendChild(card);
    while (stack.children.length > 3) stack.firstElementChild.remove();
    setTimeout(() => { card.classList.add('leaving'); setTimeout(() => card.remove(), 420); }, 3800);
  }

  window.Crit3D = {
    show, triggerFromEntry, show2DToast, showSpellCast, showManaRestore,
    showRageBurst, showRageCalmRestore, setRageFireBorder, showFighterSkill, triggerUiStompQuake,
    playTurnEconSound, showTurnEconToast, showNamedSpellCast, showFateDiceAlert,
    showBardicInspiration3D, showSorceryPoint3D, showTinkerGauntlet3D,
    showArcaneRecovery3D, showChannelDivinityHeal3D, showObjectionDice3D, showSongOfRest3D, showOwlbearLeap3D, showXinZhaoSkill3D, playTabletopDiceClatter, triggerPartyCardsHealWave, setVolume, getVolume
  };
})();
