// Builds self-hosted, Yuru Camp themed GitHub stat cards into assets/svg/stats/.
// Runs in GitHub Actions (.github/workflows/stats.yml) with GITHUB_TOKEN.
// Without a token it falls back to the public REST API + public contribution page.
// Usage: GH_USER=gidsource node scripts/build-stats.js
const fs = require('fs');
const path = require('path');

const USER = process.env.GH_USER || 'gidsource';
const TOKEN = process.env.GITHUB_TOKEN || '';
const OUT = path.join(__dirname, '..', 'assets', 'svg', 'stats');
fs.mkdirSync(OUT, { recursive: true });

const FONT = "'Nunito','M PLUS Rounded 1c','Segoe UI','Helvetica Neue',Arial,sans-serif";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const UA = { 'User-Agent': 'campsite-stats' };

const LANG_COLORS = { JavaScript: '#f1e05a', TypeScript: '#3178c6', Lua: '#000080', Python: '#3572A5', HTML: '#e34c26', CSS: '#563d7c', 'C#': '#178600', PHP: '#4F5D95', PowerShell: '#012456', Shell: '#89e051', Batchfile: '#C1F12E', SCSS: '#c6538c', Vue: '#41b883' };
const PALETTE = ['#ff8fb5', '#5fb3d9', '#ff9f43', '#ffd36b', '#b8a4e3', '#7ee0a8', '#ff6b8b'];

// ---------------- data ----------------
async function gql(query, variables) {
  const r = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...UA, Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const j = await r.json();
  if (j.errors) throw new Error(JSON.stringify(j.errors));
  return j.data;
}

async function fromGraphQL() {
  const d = await gql(`query($login: String!) {
    user(login: $login) {
      followers { totalCount }
      pullRequests { totalCount }
      issues { totalCount }
      repositories(ownerAffiliations: OWNER, isFork: false, first: 100, privacy: PUBLIC) {
        totalCount
        nodes { name stargazerCount languages(first: 10, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name color } } } }
      }
      contributionsCollection {
        totalCommitContributions
        contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
      }
    }
  }`, { login: USER });
  const u = d.user;
  const langs = {};
  // the profile repo itself only holds generator scripts, so it is left out of "languages"
  for (const repo of u.repositories.nodes.filter((r) => r.name.toLowerCase() !== USER.toLowerCase())) for (const e of repo.languages.edges) {
    langs[e.node.name] = langs[e.node.name] || { size: 0, color: e.node.color };
    langs[e.node.name].size += e.size;
  }
  const days = u.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays).map((x) => ({ date: x.date, count: x.contributionCount }));
  return {
    stars: u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0),
    repos: u.repositories.totalCount,
    followers: u.followers.totalCount,
    commits: u.contributionsCollection.totalCommitContributions,
    prs: u.pullRequests.totalCount,
    langs, days,
  };
}

async function rest(url) {
  const r = await fetch(url, { headers: { ...UA, Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

async function scrapeCalendar() {
  const r = await fetch(`https://github.com/users/${USER}/contributions`, { headers: UA });
  const html = await r.text();
  const idToDate = {};
  for (const m of html.matchAll(/<td[^>]*>/g)) {
    const date = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(m[0]);
    const id = /\sid="([^"]+)"/.exec(m[0]);
    if (date && id) idToDate[id[1]] = date[1];
  }
  const counts = {};
  for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const date = idToDate[m[1]];
    if (!date) continue;
    const n = /^(\d+) contribution/.exec(m[2].trim());
    counts[date] = n ? +n[1] : 0;
  }
  return Object.values(idToDate).sort().map((date) => ({ date, count: counts[date] || 0 }));
}

async function fromREST() {
  const user = await rest(`https://api.github.com/users/${USER}`);
  const repos = (await rest(`https://api.github.com/users/${USER}/repos?per_page=100`)).filter((r) => !r.fork);
  const langs = {};
  for (const repo of repos.filter((r) => r.name.toLowerCase() !== USER.toLowerCase())) {
    const l = await rest(repo.languages_url);
    for (const [name, size] of Object.entries(l)) {
      langs[name] = langs[name] || { size: 0, color: LANG_COLORS[name] };
      langs[name].size += size;
    }
  }
  return {
    stars: repos.reduce((a, r) => a + r.stargazers_count, 0),
    repos: user.public_repos,
    followers: user.followers,
    commits: null,
    prs: null,
    langs,
    days: await scrapeCalendar(),
  };
}

// ---------------- helpers ----------------
function streaks(days) {
  let longest = 0, run = 0;
  for (const d of days) { run = d.count > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) current++;
    else if (i === days.length - 1) continue; // today not done yet
    else break;
  }
  return { longest, current };
}

const NADE = `<symbol id="nade" viewBox="-20 -20 40 40"><path id="petal" d="M0 0 C-7 -5 -8 -12 -6 -17 L-3.5 -14 L-1.5 -18.5 L0 -15 L1.5 -18.5 L3.5 -14 L6 -17 C8 -12 7 -5 0 0 Z"/><use href="#petal" transform="rotate(72)"/><use href="#petal" transform="rotate(144)"/><use href="#petal" transform="rotate(216)"/><use href="#petal" transform="rotate(288)"/><circle r="3.4" fill="#c2255c"/></symbol>`;
const BASE_STYLE = `text { font-family: ${FONT}; } @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }`;
const frame = (w, h) => `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18" fill="#1c1838" stroke="#ff8fb5" stroke-opacity=".7" stroke-width="1.5"/>
  <path d="M${w - 170} ${h - 1} L${w - 115} ${h - 52} L${w - 82} ${h - 26} L${w - 48} ${h - 70} L${w - 1} ${h - 22} L${w - 1} ${h - 19} A18 18 0 0 1 ${w - 19} ${h - 1} Z" fill="#ff8fb5" opacity=".06"/>`;
const title = (t, x = 26, y = 38) => `<use href="#nade" x="${x}" y="${y - 16}" width="20" height="20" fill="#ff8fb5"/><text x="${x + 28}" y="${y}" font-size="19" font-weight="800" fill="#ff8fb5">${esc(t)}</text>`;

// ---------------- cards ----------------
function statsCard(s, total, st) {
  const W = 495, H = 200;
  const level = Math.max(1, Math.floor(Math.sqrt(total / 3)) + 1);
  const nextAt = Math.pow(level, 2) * 3;
  const prevAt = Math.pow(level - 1, 2) * 3;
  const prog = Math.min(1, (total - prevAt) / Math.max(1, nextAt - prevAt));
  const rows = [
    ['#ffd36b', 'Stars collected', s.stars],
    ['#ff8fb5', 'Contributions (last year)', total],
    s.commits != null ? ['#5fb3d9', 'Commits this year', s.commits] : ['#5fb3d9', 'Active camp days', st.active],
    ['#ff9f43', 'Longest streak (days)', st.longest],
    ['#b8a4e3', 'Public repos', s.repos],
  ];
  const R = 42, C = 2 * Math.PI * R;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Campsite stats for ${USER}">
  <defs>${NADE}<style>${BASE_STYLE} .ring { animation: ring 1.6s ease-out; } @keyframes ring { from { stroke-dashoffset: ${C}; } }
  .fl { transform-box: fill-box; transform-origin: 50% 100%; animation: fl .9s ease-in-out infinite; } @keyframes fl { 50% { transform: scale(.92,1.1) } }</style></defs>
  ${frame(W, H)}
  ${title('Campsite Stats')}
  ${rows.map(([c, label, v], i) => `<g transform="translate(28 ${70 + i * 26})"><path d="M0 4 L6 -6 L12 4 Z" fill="${c}"/><text x="22" y="4" font-size="14" font-weight="700" fill="#dcd3f2">${esc(label)}:</text><text x="282" y="4" font-size="14" font-weight="800" fill="#fff4f8" text-anchor="end">${v}</text></g>`).join('\n  ')}
  <g transform="translate(${W - 92} 112)">
    <circle r="${R}" fill="none" stroke="#ff8fb5" stroke-opacity=".18" stroke-width="8"/>
    <circle class="ring" r="${R}" fill="none" stroke="#ff8fb5" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${(C * (1 - prog)).toFixed(1)}" transform="rotate(-90)"/>
    <path d="M-16 8 L0 -18 L16 8 Z" fill="#ff8fab"/><path d="M0 -8 L-5 8 L5 8 Z" fill="#ffe2a8"/>
    <path class="fl" d="M22 -2 C27 3 28 8 26 11 C24 14 18 14 17 11 C15 8 17 3 22 -2 Z" fill="#ff8a3d" transform="translate(-6 -4)"/>
    <text y="30" text-anchor="middle" font-size="13" font-weight="900" fill="#fff4f8">Lv. ${level}</text>
    <text y="${R + 26}" text-anchor="middle" font-size="11" font-weight="800" fill="#b8a4e3" letter-spacing="1.2">CAMP LEVEL</text>
  </g>
</svg>
`;
}

function langsCard(langs) {
  const W = 350, H = 200;
  const list = Object.entries(langs).sort((a, b) => b[1].size - a[1].size);
  const sum = list.reduce((a, [, v]) => a + v.size, 0) || 1;
  const top = list.slice(0, 6).map(([name, v], i) => ({ name, pct: (v.size / sum) * 100, color: PALETTE[i % PALETTE.length] }));
  let x = 26;
  const barW = W - 52;
  const bar = top.map((l) => { const w = (barW * l.pct) / 100; const r = `<rect x="${x.toFixed(1)}" y="56" width="${Math.max(w, 2).toFixed(1)}" height="10" fill="${l.color}"/>`; x += w; return r; }).join('');
  const items = top.map((l, i) => {
    const cx = 26 + (i % 2) * 156, cy = 96 + Math.floor(i / 2) * 30;
    return `<g><use href="#nade" x="${cx}" y="${cy - 11}" width="14" height="14" fill="${l.color}"/><text x="${cx + 20}" y="${cy}" font-size="13.5" font-weight="700" fill="#dcd3f2">${esc(l.name)} <tspan fill="#fff4f8" font-weight="800">${l.pct.toFixed(1)}%</tspan></text></g>`;
  }).join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Most used languages">
  <defs>${NADE}<clipPath id="bar"><rect x="26" y="56" width="${barW}" height="10" rx="5"/></clipPath><style>${BASE_STYLE}</style></defs>
  ${frame(W, H)}
  ${title('Favorite Snacks')}
  <g clip-path="url(#bar)">${bar || `<rect x="26" y="56" width="${barW}" height="10" fill="#2c2555"/>`}</g>
  ${items || `<text x="26" y="104" font-size="13.5" fill="#dcd3f2">No code in the pot yet</text>`}
</svg>
`;
}

function activityCard(days, total, st) {
  const W = 900, H = 210;
  const last = days.slice(-371);
  const max = Math.max(1, ...last.map((d) => d.count));
  const levels = ['#2a2350', '#5a2d5f', '#9c3f7e', '#e0679c', '#ff9ec0'];
  const lvl = (c) => (c === 0 ? 0 : Math.min(4, Math.ceil((c / max) * 4)));
  const cell = 12, gap = 3, x0 = 56, y0 = 72;
  const firstDow = last.length ? new Date(last[0].date + 'T00:00:00Z').getUTCDay() : 0;
  let cells = '', lastMonth = -1, best = null;
  const labels = [];
  last.forEach((d, i) => {
    const idx = i + firstDow;
    const col = Math.floor(idx / 7), row = idx % 7;
    const x = x0 + col * (cell + gap), y = y0 + row * (cell + gap);
    if (!best || d.count > best.count) best = { ...d, x, y };
    const L = lvl(d.count);
    cells += L === 4 ? `<use href="#nade" x="${x - 1}" y="${y - 1}" width="${cell + 2}" height="${cell + 2}" fill="${levels[4]}"><title>${d.date}: ${d.count}</title></use>`
      : `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3.5" fill="${levels[L]}"><title>${d.date}: ${d.count}</title></rect>`;
    const m = new Date(d.date + 'T00:00:00Z').getUTCMonth();
    if (m !== lastMonth && row === 0) {
      if (labels.length && x - labels[labels.length - 1].x < 34) labels.pop();
      labels.push({ x, m }); lastMonth = m;
    }
  });
  const months = labels.map((l) => `<text x="${l.x}" y="${y0 - 10}" font-size="11" font-weight="700" fill="#b8a4e3">${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][l.m]}</text>`).join('');
  const lb = W - 130;
  const legend = levels.map((c, i) => i === 4 ? `<use href="#nade" x="${lb + i * 16 - 1}" y="${H - 31}" width="14" height="14" fill="${c}"/>` : `<rect x="${lb + i * 16}" y="${H - 30}" width="12" height="12" rx="3" fill="${c}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Contribution calendar for the last year">
  <defs>${NADE}<style>${BASE_STYLE}</style></defs>
  ${frame(W, H)}
  ${title('Hiking Log')}
  <text x="${W - 26}" y="38" text-anchor="end" font-size="13" font-weight="700" fill="#dcd3f2"><tspan fill="#fff4f8" font-weight="900">${total}</tspan> contributions in the last year  ·  current streak <tspan fill="#fff4f8" font-weight="900">${st.current}</tspan>  ·  longest <tspan fill="#fff4f8" font-weight="900">${st.longest}</tspan></text>
  <g font-size="10" font-weight="700" fill="#8f84b3"><text x="22" y="${y0 + 1 * (cell + gap) + 9}">Mon</text><text x="22" y="${y0 + 3 * (cell + gap) + 9}">Wed</text><text x="22" y="${y0 + 5 * (cell + gap) + 9}">Fri</text></g>
  ${months}
  <g>${cells}</g>
  <text x="26" y="${H - 20}" font-size="11.5" font-weight="700" fill="#8f84b3">${best && best.count ? `Best day: ${best.date} (${best.count})` : 'The trail is quiet. Time to go camping.'}  ·  updated ${new Date().toISOString().slice(0, 10)}</text>
  <text x="${lb - 8}" y="${H - 20}" text-anchor="end" font-size="11" font-weight="700" fill="#8f84b3">Less</text>${legend}<text x="${lb + 86}" y="${H - 20}" font-size="11" font-weight="700" fill="#8f84b3">More</text>
</svg>
`;
}

(async () => {
  let s;
  if (TOKEN) {
    try { s = await fromGraphQL(); } catch (e) { console.warn('GraphQL failed, using REST fallback:', e.message); }
  }
  if (!s) s = await fromREST();
  const total = s.days.reduce((a, d) => a + d.count, 0);
  const st = { ...streaks(s.days), active: s.days.filter((d) => d.count > 0).length };
  fs.writeFileSync(path.join(OUT, 'stats.svg'), statsCard(s, total, st));
  fs.writeFileSync(path.join(OUT, 'langs.svg'), langsCard(s.langs));
  fs.writeFileSync(path.join(OUT, 'activity.svg'), activityCard(s.days, total, st));
  console.log(`stats: ${total} contributions, ${s.days.length} days, ${Object.keys(s.langs).length} languages, streak ${st.current}/${st.longest}`);
})().catch((e) => { console.error(e); process.exit(1); });
