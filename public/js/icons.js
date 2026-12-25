/* ============================================================
   2D Medieval / D&D Ink-Style SVG Icon Library
   Replaces browser emojis with cohesive tabletop line-art icons
   ============================================================ */
(function () {
  const S = (paths, size = 16, cls = '') =>
    `<svg class="dnd-ico ${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

  const RAW = {
    dragon: `<path d="M3 18c1.5-2.5 2.5-5 2.5-8 0-2.5 1-4.5 2.5-6l1.5 2.2c1.5-.8 3.2-1.2 5-.8L17 3l-.5 3.5c2 .8 3.5 2.4 4.5 4.5l-3.5 1.2 2.5 1.8c-1.5 1.2-3.5 1.6-5.5 1.2l-1.5 1.8c1.2.8 2 1.8 2 3H6.5c.5-1.4.2-2.8-1-3.5L3 18Z"/><path d="M13.5 9.5 15 10l-1.2.8"/><path d="M8.5 11.5c1.5-.6 3-.6 4.5 0"/>`,
    shield: `<path d="M12 2 4 5v6c0 5.2 3.4 9.5 8 11 4.6-1.5 8-5.8 8-11V5l-8-3Z"/><path d="M12 6v12"/>`,
    target: `<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>`,
    scroll: `<path d="M8 4h11a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-1v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2h1V6a2 2 0 0 1 1-2Z"/><path d="M10 9h5M10 13h4"/>`,
    owl: `<path d="M5 7c0-2 1.5-3 3-3l2 1.5h4L16 4c1.5 0 3 1 3 3v7a7 7 0 0 1-14 0V7Z"/><circle cx="9.2" cy="10.2" r="1.8"/><circle cx="14.8" cy="10.2" r="1.8"/><path d="m12 12-1.2 1.8L12 15.2l1.2-1.4L12 12Z"/><path d="M8 18c1.2 1 2.5 1.5 4 1.5s2.8-.5 4-1.5"/>`,
    coins: `<ellipse cx="10" cy="8" rx="6" ry="3"/><path d="M4 8v4c0 1.7 2.7 3 6 3s6-1.3 6-3V8"/><path d="M4 12v4c0 1.7 2.7 3 6 3 2.2 0 4.1-.6 5.2-1.5"/><path d="M16 11c2.5.4 4 1.4 4 2.5v4c0 1.4-2 2.5-4.8 2.5"/>`,
    d20: `<path d="M12 2 21 8v8l-9 6-9-6V8l9-6Z"/><path d="M12 2v7M3 8l9 1 9-1M3 16l9-7 9 7M12 9v13"/>`,
    swords: `<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6M16 16l4 4M19 21l2-2"/><path d="M9.5 17.5 21 6V3h-3L6.5 14.5"/><path d="m11 19-6-6M8 16l-4 4M5 21l-2-2"/>`,
    map: `<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5Z"/><path d="M9 4v13.5M15 6.5V20"/>`,
    broadcast: `<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/><circle cx="12" cy="11" r="2"/>`,
    sync: `<path d="M21 12a9 9 0 0 0-15.5-6.3L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15.5 6.3L21 16"/><path d="M16 16h5v5"/>`,
    gear: `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z"/>`,
    moon: `<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>`,
    sun: `<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>`,
    volume: `<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>`,
    mute: `<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="m22 9-6 6M16 9l6 6"/>`,
    heart: `<path d="M12 20.5s-7-4.5-9-8.8C1.5 8.4 3.6 5 7 5c2 0 3.7 1.1 5 2.8C13.3 6.1 15 5 17 5c3.4 0 5.5 3.4 4 6.7-2 4.3-9 8.8-9 8.8Z"/>`,
    hands: `<path d="M7 11V6a1.5 1.5 0 0 1 3 0v4"/><path d="M10 10V5a1.5 1.5 0 0 1 3 0v5"/><path d="M13 10V6a1.5 1.5 0 0 1 3 0v5"/><path d="M16 11V8a1.5 1.5 0 0 1 3 0v6a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-2.7L4 14a1.5 1.5 0 0 1 2.4-1.8L7 13"/>`,
    handLeft: `<path d="M18 12V7a1.5 1.5 0 0 0-3 0v4M15 11V6a1.5 1.5 0 0 0-3 0v5M12 11V7a1.5 1.5 0 0 0-3 0v5M9 12V9a1.5 1.5 0 0 0-3 0v5a6 6 0 0 0 6 6h1a5 5 0 0 0 5-5v-3Z"/>`,
    handRight: `<path d="M6 12V7a1.5 1.5 0 0 1 3 0v4M9 11V6a1.5 1.5 0 0 1 3 0v5M12 11V7a1.5 1.5 0 0 1 3 0v5M15 12V9a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6h-1a5 5 0 0 1-5-5v-3Z"/>`,
    wand: `<path d="m15 4 5 5-12 12-5-5L15 4Z"/><path d="m12 7 5 5"/><path d="M5 3v3M3.5 4.5h3M19 14v3M17.5 15.5h3"/>`,
    bag: `<path d="M6 8h12l1.5 11a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M9 12h6"/>`,
    potion: `<path d="M9 3h6M10 3v5l-4.5 7.5A3 3 0 0 0 8.1 20h7.8a3 3 0 0 0 2.6-4.5L14 8V3"/><path d="M7.5 14h9"/>`,
    sparkle: `<path d="M12 2 14.5 9.5 22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>`,
    skull: `<circle cx="12" cy="10" r="7"/><path d="M8 16v4h8v-4"/><circle cx="9.5" cy="10" r="1.2" fill="currentColor"/><circle cx="14.5" cy="10" r="1.2" fill="currentColor"/><path d="M10 20v-2M14 20v-2"/>`,
    broom: `<path d="m19 3-8 8"/><path d="M11 11c-2.5 0-5 2-6 5l4 4c3-1 5-3.5 5-6l-3-3Z"/>`,
    link: `<path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7.1-7.1l-1.2 1.2"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7.1 7.1l1.2-1.2"/>`,
    edit: `<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3Z"/>`,
    up: `<path d="M12 19V5M5 12l7-7 7 7"/>`,
    grid: `<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>`,
    check: `<path d="M20 6 9 17l-5-5"/>`,
    hourglass: `<path d="M5 2h14M5 22h14M6 2v4a6 6 0 0 0 6 6 6 6 0 0 0 6-6V2M6 22v-4a6 6 0 0 1 6-6 6 6 0 0 1 6 6v4"/>`,
    door: `<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17"/><path d="M3 21h18"/><circle cx="15" cy="12" r="1" fill="currentColor"/>`,
    search: `<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>`,
    users: `<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5A5 5 0 0 1 21 20"/>`,
    bolt: `<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>`,
    book: `<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/><path d="M8 7h8M8 11h6"/>`,
    eye: `<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>`,
    gauntlet: `<path d="M6 12V6.5a1.5 1.5 0 0 1 3 0V10"/><path d="M9 10V4.5a1.5 1.5 0 0 1 3 0V10"/><path d="M12 10V5.5a1.5 1.5 0 0 1 3 0V10.5"/><path d="M15 10.5V7.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6H9.5A4.5 4.5 0 0 1 5 15.5V12h1Z"/><path d="M7.5 17.5h9"/><polygon points="12,12 13.7,14 12,16 10.3,14" fill="currentColor"/>`
  };

  function icon(name, size = 15, cls = '') {
    const p = RAW[name] || RAW.sparkle;
    return S(p, size, cls);
  }

  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-ico]').forEach(el => {
      const name = el.getAttribute('data-ico');
      const size = parseInt(el.getAttribute('data-ico-size') || '15', 10);
      el.innerHTML = icon(name, size);
    });
  }

  window.DnDIcons = { icon, hydrateIcons };
  document.addEventListener('DOMContentLoaded', () => hydrateIcons(document));
})();
