// Generates the Yuru Camp themed SVGs used by README.md.
// Usage: node scripts/build-assets.js
// Edit the PROJECTS / CLUB arrays below, then run it again.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'svg');
fs.mkdirSync(path.join(OUT, 'cards'), { recursive: true });

const FONT = "'Nunito','M PLUS Rounded 1c','Segoe UI','Helvetica Neue',Arial,sans-serif";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// rough text wrap (average glyph width ~0.53em for this font stack)
function wrap(text, fontSize, maxWidth) {
  const maxChars = Math.floor(maxWidth / (fontSize * 0.5));
  const words = text.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (next.length > maxChars && cur) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}
const textWidth = (s, size) => s.length * size * 0.56;

// ---------- shared defs ----------
const NADE_SYMBOL = `
    <symbol id="nade" viewBox="-20 -20 40 40">
      <path id="petal" d="M0 0 C-7 -5 -8 -12 -6 -17 L-3.5 -14 L-1.5 -18.5 L0 -15 L1.5 -18.5 L3.5 -14 L6 -17 C8 -12 7 -5 0 0 Z"/>
      <use href="#petal" transform="rotate(72)"/>
      <use href="#petal" transform="rotate(144)"/>
      <use href="#petal" transform="rotate(216)"/>
      <use href="#petal" transform="rotate(288)"/>
      <circle r="3.4" fill="#c2255c"/>
    </symbol>`;

// icons drawn inside a 48x48 box, centred at (0,0)
const ICONS = {
  flower: (c) => `<use href="#nade" x="-24" y="-24" width="48" height="48" fill="${c}"/>`,
  book: (c) => `<g fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"><path d="M0 -10 C-8 -16 -18 -16 -22 -14 L-22 14 C-18 12 -8 12 0 18 C8 12 18 12 22 14 L22 -14 C18 -16 8 -16 0 -10 Z"/><path d="M0 -10 L0 18"/></g>`,
  glasses: (c) => `<g fill="none" stroke="${c}" stroke-width="3.2"><circle cx="-12" cy="2" r="9"/><circle cx="12" cy="2" r="9"/><path d="M-3 0 Q0 -4 3 0 M-21 0 L-24 -6 M21 0 L24 -6"/></g>`,
  pan: (c) => `<g><circle cx="-6" cy="2" r="15" fill="none" stroke="${c}" stroke-width="3.2"/><circle cx="-6" cy="2" r="9" fill="${c}" opacity=".35"/><rect x="8" y="-1" width="18" height="6" rx="3" fill="${c}"/><ellipse cx="-6" cy="2" rx="4" ry="3" fill="#fff6d8"/><circle cx="-6" cy="2" r="1.8" fill="#ffb02e"/></g>`,
  paw: (c) => `<g fill="${c}"><ellipse cx="0" cy="8" rx="11" ry="9"/><ellipse cx="-14" cy="-4" rx="4.5" ry="6"/><ellipse cx="-5" cy="-12" rx="4.5" ry="6"/><ellipse cx="5" cy="-12" rx="4.5" ry="6"/><ellipse cx="14" cy="-4" rx="4.5" ry="6"/></g>`,
  tent: (c) => `<g><path d="M-20 16 L0 -16 L20 16 Z" fill="${c}"/><path d="M0 -4 L-6 16 L6 16 Z" fill="#fff1cf"/></g>`,
  fire: (c) => `<g><path d="M0 -18 C10 -8 14 0 11 9 C8 16 -8 16 -11 9 C-14 0 -9 -8 0 -18 Z" fill="${c}"/><path d="M0 -4 C5 1 6 6 4 10 C2 13 -2 13 -4 10 C-6 6 -5 1 0 -4 Z" fill="#fff1a8"/><rect x="-14" y="14" width="28" height="4" rx="2" fill="#8a5a3c"/></g>`,
  lantern: (c) => `<g><path d="M-8 -16 Q0 -24 8 -16" fill="none" stroke="${c}" stroke-width="3"/><rect x="-11" y="-16" width="22" height="5" rx="2" fill="${c}"/><rect x="-9" y="-11" width="18" height="22" rx="5" fill="#fff1c4"/><rect x="-9" y="-11" width="18" height="22" rx="5" fill="none" stroke="${c}" stroke-width="3"/><rect x="-11" y="11" width="22" height="5" rx="2" fill="${c}"/><path d="M0 -5 C3 -1 3 3 0 5 C-3 3 -3 -1 0 -5 Z" fill="#ff9f43"/></g>`,
  window: (c) => `<g fill="none" stroke="${c}" stroke-width="3"><rect x="-20" y="-16" width="40" height="32" rx="5"/><path d="M-20 -6 L20 -6"/><circle cx="-14" cy="-11" r="1.5" fill="${c}"/><circle cx="-9" cy="-11" r="1.5" fill="${c}"/><path d="M-12 2 L-4 2 M-12 8 L6 8"/></g>`,
};

// ---------- the Outdoor Activities Club ----------
const CLUB = [
  { name: 'Rin Shima', role: 'Solo Builds', color: '#5fb3d9', icon: 'book',
    text: 'Big projects built solo, like Disbox: a cloud drive with its own desktop app.', quote: '"Solo camp is nice too."' },
  { name: 'Chiaki Ohgaki', role: 'Planning & Infra', color: '#ff9f43', icon: 'glasses',
    text: 'Servers, Caddy, Cloudflare, CDN and the master plan behind them.', quote: '"Outclub, assemble!"' },
  { name: 'Nadeshiko Kagamihara', role: 'Gameplay & Missions', color: '#ff8fb5', icon: 'flower', star: true,
    text: 'FiveM heists, missions and arcade games, ported to Lua with big energy and a full stomach.', quote: '"Fuji-san! And curry noodles!"', chips: ['Heists', 'Missions', 'Arcade'] },
  { name: 'Aoi Inuyama', role: 'UI Cooking', color: '#ffd36b', icon: 'pan',
    text: 'NUI, React and custom GTA-style UI, served warm and tidy.', quote: '"Uso dayo~"' },
  { name: 'Ena & Chikuwa', role: 'Bots & Watchdogs', color: '#b8a4e3', icon: 'paw',
    text: 'Discord bots and a watchdog that never sleeps (good boy).', quote: '"Woof!"' },
];

function clubSvg() {
  const W = 1200, H = 360;
  const small = { w: 206, h: 268 };
  const big = { w: 290, h: 330 };
  const gap = 18;
  const total = small.w * 4 + big.w + gap * 4;
  let x = (W - total) / 2;
  let cards = '';
  CLUB.forEach((m, i) => {
    const s = m.star ? big : small;
    const y = m.star ? 14 : 14 + (big.h - small.h) / 2 + 10;
    const pad = 18;
    const nameSize = m.star ? 21 : 17;
    const bodySize = m.star ? 14 : 12.5;
    const body = wrap(m.text, bodySize, s.w - pad * 2);
    const nameLines = wrap(m.name, nameSize, s.w - pad * 2);
    let ty = m.star ? 150 : 128;
    const parts = [];
    parts.push(`<rect width="${s.w}" height="${s.h}" rx="20" fill="#221d42" stroke="${m.color}" stroke-opacity="${m.star ? 1 : 0.55}" stroke-width="${m.star ? 3 : 1.5}"/>`);
    parts.push(`<path d="M0 20 A20 20 0 0 1 20 0 L${s.w - 20} 0 A20 20 0 0 1 ${s.w} 20 L${s.w} ${m.star ? 96 : 80} L0 ${m.star ? 96 : 80} Z" fill="${m.color}" opacity="${m.star ? 0.32 : 0.2}"/>`);
    // little mountains on the band
    parts.push(`<path d="M0 ${m.star ? 96 : 80} L${s.w * 0.25} ${m.star ? 70 : 60} L${s.w * 0.42} ${m.star ? 84 : 70} L${s.w * 0.62} ${m.star ? 58 : 50} L${s.w * 0.85} ${m.star ? 80 : 68} L${s.w} ${m.star ? 72 : 62} L${s.w} ${m.star ? 96 : 80} Z" fill="${m.color}" opacity="0.28"/>`);
    parts.push(`<g transform="translate(${s.w / 2} ${m.star ? 62 : 52}) scale(${m.star ? 1.25 : 1})" class="${m.star ? 'bob' : ''}">${ICONS[m.icon](m.color)}</g>`);
    if (m.star) {
      parts.push(`<g transform="translate(${s.w - 96} -12)"><rect width="104" height="26" rx="13" fill="#ff8fb5"/><text x="52" y="17.5" text-anchor="middle" font-size="11.5" font-weight="800" letter-spacing="1.4" fill="#3a1030">★ MY WAIFU</text></g>`);
    }
    nameLines.forEach((l, k) => { parts.push(`<text x="${pad}" y="${ty}" font-size="${nameSize}" font-weight="800" fill="#fff4f8">${esc(l)}</text>`); ty += nameSize + 4; });
    ty += 2;
    parts.push(`<text x="${pad}" y="${ty}" font-size="${m.star ? 13 : 11.5}" font-weight="800" letter-spacing="1.6" fill="${m.color}">${esc(m.role.toUpperCase())}</text>`);
    ty += m.star ? 26 : 22;
    body.forEach((l) => { parts.push(`<text x="${pad}" y="${ty}" font-size="${bodySize}" fill="#dcd3f2">${esc(l)}</text>`); ty += bodySize + 6; });
    if (m.chips) { let cx = pad; m.chips.forEach((ch) => { const w = textWidth(ch, 11.5) + 20; parts.push(`<g transform="translate(${cx} ${s.h - 74})"><rect width="${w}" height="24" rx="12" fill="${m.color}" opacity=".18"/><text x="${w / 2}" y="16" text-anchor="middle" font-size="11.5" font-weight="800" fill="${m.color}">${esc(ch)}</text></g>`); cx += w + 6; }); }
    parts.push(`<text x="${pad}" y="${s.h - 18}" font-size="${m.star ? 14 : 12}" font-style="italic" font-weight="700" fill="${m.color}">${esc(m.quote)}</text>`);
    const glow = m.star ? `<rect x="-6" y="-6" width="${s.w + 12}" height="${s.h + 12}" rx="26" fill="none" stroke="#ff8fb5" stroke-width="8" opacity="0.25" class="glow"/>` : '';
    cards += `\n  <g transform="translate(${x} ${y})">${glow}${parts.join('')}</g>`;
    x += s.w + gap;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Outdoor Activities Club: Nadeshiko, Rin, Chiaki, Aoi, Ena and Chikuwa, each mapped to a skill area">
  <title>The Outdoor Activities Club</title>
  <defs>${NADE_SYMBOL}
    <style>
      text { font-family: ${FONT}; }
      .bob { animation: bob 3s ease-in-out infinite; }
      @keyframes bob { 0%,100% { translate: 0 0 } 50% { translate: 0 -4px } }
      .glow { animation: glow 2.4s ease-in-out infinite; }
      @keyframes glow { 0%,100% { opacity: .15 } 50% { opacity: .5 } }
      @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
    </style>
  </defs>${cards}
</svg>
`;
}

// ---------- featured projects ----------
const CAT = {
  fivem: { label: 'FiveM', color: '#ff8fb5', icon: 'fire' },
  tools: { label: 'Tools', color: '#5fb3d9', icon: 'lantern' },
  ui: { label: 'UI / Web', color: '#ffd36b', icon: 'window' },
};
const PROJECTS = [
  { id: 'disbox', cat: 'tools', title: 'Disbox', status: 'Live',
    desc: 'Discord-powered cloud drive. WebDAV drive letter, a Dropbox-style Windows tray app with installer, real-time backup and a WhatsApp-style web chat.',
    tags: ['Node.js', 'React', 'C# / WinForms', 'WebView2', 'rclone'] },
  { id: 'paleto-heist', cat: 'fivem', title: 'Paleto Bay Heist', status: 'WIP',
    desc: 'Single-player heist mod rebuilt for FiveM. Solo or 4-player co-op, fully server-authoritative so the loot cannot be cheated.',
    tags: ['Lua', 'FiveM', 'C# decompile', 'Co-op'] },
  { id: 'internet', cat: 'fivem', title: 'iFruit Internet Browser', status: 'Live',
    desc: "The phone's in-game internet browser brought to FiveM in Lua, rebuilt from the original script and Scaleform movie logic.",
    tags: ['Lua', 'Scaleform', 'Reverse engineering'] },
  { id: 'arcade', cat: 'fivem', title: 'Arcade Cabinet Games', status: 'WIP',
    desc: 'Arcade cabinet mini-games rewritten in Lua from decompiled game scripts. First game playable, the rest on the trail.',
    tags: ['Lua', 'Natives', 'Game logic'] },
  { id: 'autoshop', cat: 'ui', title: 'Autoshop + AC.UI', status: 'Live',
    desc: 'Auto shop business with mission props and a custom GTA-style UI library that replaced ox_lib menus and notifications.',
    tags: ['Lua', 'NUI', 'HTML/CSS/JS', 'UI design'] },
  { id: 'missions', cat: 'fivem', title: 'Story Mission Pack', status: 'WIP',
    desc: 'A six-mission story arc ported to Lua: cutscenes, objectives and checkpoints running on a multiplayer server.',
    tags: ['Lua', 'FiveM', 'Mission scripting'] },
];

function cardSvg(p) {
  const W = 580, H = 200, pad = 26;
  const c = CAT[p.cat];
  const lines = wrap(p.desc, 14, W - pad * 2 - 10).slice(0, 3);
  let tagX = pad;
  const tags = p.tags.map((t) => {
    const w = textWidth(t, 12) + 22;
    const g = `<g transform="translate(${tagX} ${H - 44})"><rect width="${w}" height="24" rx="12" fill="${c.color}" opacity="0.16"/><text x="${w / 2}" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="${c.color}">${esc(t)}</text></g>`;
    tagX += w + 8;
    return g;
  }).join('');
  const statusColor = p.status === 'Live' ? '#7ee0a8' : '#ffd36b';
  const stW = textWidth(p.status, 11) + 30;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(p.title)}: ${esc(p.desc)}">
  <title>${esc(p.title)}</title>
  <defs>${NADE_SYMBOL}
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a2350"/><stop offset="1" stop-color="#1c1838"/></linearGradient>
    <style>text { font-family: ${FONT}; } .dot { animation: d 2s ease-in-out infinite; } @keyframes d { 50% { opacity: .3 } } @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }</style>
  </defs>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="22" fill="url(#bg)" stroke="${c.color}" stroke-opacity="0.45" stroke-width="1.5"/>
  <path d="M${W - 210} ${H - 1} L${W - 140} ${H - 70} L${W - 100} ${H - 36} L${W - 60} ${H - 92} L${W - 1} ${H - 30} L${W - 1} ${H - 23} A22 22 0 0 1 ${W - 23} ${H - 1} Z" fill="${c.color}" opacity="0.08"/>
  <g transform="translate(${pad + 22} ${pad + 22})"><circle r="24" fill="${c.color}" opacity="0.16"/>${ICONS[c.icon](c.color).replace('<g>', '<g transform="scale(.8)">')}</g>
  <text x="${pad + 60}" y="${pad + 18}" font-size="22" font-weight="800" fill="#fff4f8">${esc(p.title)}</text>
  <text x="${pad + 60}" y="${pad + 38}" font-size="11.5" font-weight="800" letter-spacing="1.6" fill="${c.color}">${esc(c.label.toUpperCase())}</text>
  <g transform="translate(${W - pad - stW} ${pad + 4})"><rect width="${stW}" height="24" rx="12" fill="${statusColor}" opacity="0.15"/><circle class="dot" cx="13" cy="12" r="4" fill="${statusColor}"/><text x="${stW / 2 + 6}" y="16.5" text-anchor="middle" font-size="11" font-weight="800" fill="${statusColor}">${esc(p.status.toUpperCase())}</text></g>
  ${lines.map((l, i) => `<text x="${pad}" y="${pad + 78 + i * 21}" font-size="14" fill="#dcd3f2">${esc(l)}</text>`).join('\n  ')}
  ${tags}
  <use href="#nade" x="${W - 44}" y="${H - 44}" width="24" height="24" fill="${c.color}" opacity="0.5"/>
</svg>
`;
}

// ---------- divider ----------
function dividerSvg() {
  const W = 1200, H = 44;
  const colors = ['#ff8fb5', '#5fb3d9', '#ff9f43', '#ffd36b', '#b8a4e3'];
  const flags = colors.map((c, i) => {
    const fx = 540 + i * 26;
    return `<path class="f f${i}" d="M${fx} 14 L${fx + 18} 14 L${fx + 9} 32 Z" fill="${c}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="divider">
  <defs>${NADE_SYMBOL}
    <style>.f { transform-box: fill-box; transform-origin: 50% 0; animation: w 2.4s ease-in-out infinite; } .f1{animation-delay:.4s}.f2{animation-delay:.8s}.f3{animation-delay:1.2s}.f4{animation-delay:1.6s} @keyframes w { 0%,100% { transform: rotate(-7deg) } 50% { transform: rotate(7deg) } } @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }</style>
  </defs>
  <path d="M40 22 L500 22" stroke="#ff8fb5" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round"/>
  <path d="M700 22 L1160 22" stroke="#ff8fb5" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round"/>
  <path d="M530 12 Q600 22 670 12" stroke="#b9a9d6" stroke-width="1.2" fill="none"/>
  ${flags}
  <use href="#nade" x="506" y="10" width="22" height="22" fill="#ff9ec0"/>
  <use href="#nade" x="672" y="10" width="22" height="22" fill="#ff9ec0"/>
</svg>
`;
}

// ---------- footer ----------
function footerSvg() {
  const W = 1200, H = 230;
  let stars = '';
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 46; i++) {
    stars += `<circle class="t${i % 3}" cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * 120).toFixed(0)}" r="${(0.8 + rnd() * 1.3).toFixed(1)}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Thanks for visiting the campsite. Mata ne!">
  <title>Mata ne!</title>
  <defs>${NADE_SYMBOL}
    <linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14112b"/><stop offset="0.7" stop-color="#2e2457"/><stop offset="1" stop-color="#4a3470"/></linearGradient>
    <radialGradient id="g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb35c" stop-opacity=".7"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></radialGradient>
    <clipPath id="r"><rect width="${W}" height="${H}" rx="24"/></clipPath>
    <style>
      text { font-family: ${FONT}; }
      .t0 { animation: tw 3s ease-in-out infinite; } .t1 { animation: tw 4.2s ease-in-out infinite 1s; } .t2 { animation: tw 2.4s ease-in-out infinite .5s; }
      @keyframes tw { 0%,100% { opacity: .2 } 50% { opacity: 1 } }
      .fl { transform-box: fill-box; transform-origin: 50% 100%; animation: fl .8s ease-in-out infinite; }
      @keyframes fl { 0%,100% { transform: scale(1,1) } 50% { transform: scale(.93,1.12) } }
      .shoot { animation: sh 7s ease-in infinite 2s; opacity: 0; }
      @keyframes sh { 0% { transform: translate(0,0); opacity: 0 } 3% { opacity: 1 } 12% { transform: translate(-260px,90px); opacity: 0 } 100% { opacity: 0 } }
      @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
    </style>
  </defs>
  <g clip-path="url(#r)">
    <rect width="${W}" height="${H}" fill="url(#n)"/>
    <g fill="#fff8e7">${stars}</g>
    <path class="shoot" d="M1000 30 l60 -20" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    <mask id="moon"><rect width="${W}" height="${H}" fill="#fff"/><circle cx="1092" cy="52" r="24" fill="#000"/></mask><circle cx="1080" cy="60" r="40" fill="#fff3d6" opacity=".08" mask="url(#moon)"/><circle cx="1080" cy="60" r="26" fill="#fff3d6" mask="url(#moon)"/>
    <path d="M0 200 C120 150 220 140 330 170 C420 120 520 110 600 150 C700 100 780 90 860 150 C960 130 1060 140 1200 180 L1200 ${H} L0 ${H} Z" fill="#231d45"/>
    <path d="M0 ${H - 14} C300 ${H - 30} 900 ${H - 30} 1200 ${H - 18} L1200 ${H} L0 ${H} Z" fill="#17142f"/>
    <circle cx="160" cy="${H - 30}" r="60" fill="url(#g)"/>
    <path d="M112 ${H - 16} L136 ${H - 56} L160 ${H - 16} Z" fill="#ff8fab"/><path d="M136 ${H - 44} L130 ${H - 16} L142 ${H - 16} Z" fill="#ffe2a8"/>
    <path class="fl" d="M182 ${H - 50} C192 ${H - 40} 194 ${H - 30} 191 ${H - 24} C188 ${H - 19} 176 ${H - 19} 173 ${H - 24} C170 ${H - 30} 173 ${H - 40} 182 ${H - 50} Z" fill="#ff8a3d"/>
    <path class="fl" d="M182 ${H - 38} C186 ${H - 34} 187 ${H - 29} 185 ${H - 26} C183 ${H - 24} 180 ${H - 24} 179 ${H - 26} C177 ${H - 29} 178 ${H - 34} 182 ${H - 38} Z" fill="#fff1a8"/>
    <g fill="#ff9ec0"><use href="#nade" x="980" y="${H - 44}" width="20" height="20"/><use href="#nade" x="1008" y="${H - 36}" width="16" height="16"/><use href="#nade" x="1030" y="${H - 46}" width="18" height="18"/></g>
    <text x="${W / 2}" y="92" text-anchor="middle" font-size="30" font-weight="800" fill="#fff4f8">Thanks for stopping by the campsite!</text>
    <text x="${W / 2}" y="126" text-anchor="middle" font-size="17" font-weight="700" fill="#ffb3cf">Grab a cup noodle, warm up by the fire, and come back anytime.  Mata ne △</text>
  </g>
</svg>
`;
}

fs.writeFileSync(path.join(OUT, 'club.svg'), clubSvg());
for (const p of PROJECTS) fs.writeFileSync(path.join(OUT, 'cards', `${p.id}.svg`), cardSvg(p));
fs.writeFileSync(path.join(OUT, 'divider.svg'), dividerSvg());
fs.writeFileSync(path.join(OUT, 'footer.svg'), footerSvg());
console.log('built:', ['club.svg', 'divider.svg', 'footer.svg', ...PROJECTS.map((p) => `cards/${p.id}.svg`)].join(', '));
