// Picks a random "camper on duty" (GIF + caption) and writes it into README.md
// between <!-- CAMPER:START --> and <!-- CAMPER:END -->.
// Runs from GitHub Actions every couple of hours, so the profile keeps changing.
// Usage: node scripts/camper.js            (random pick)
//        node scripts/camper.js nadeshiko  (force a character)
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const README = path.join(ROOT, 'README.md');
const GIF_DIR = path.join(ROOT, 'assets', 'gif');

// weight = how often the character shows up. Nadeshiko leads, obviously.
const CAMPERS = {
  nadeshiko: {
    name: 'Nadeshiko Kagamihara', icon: '✿', color: 'ff8fb5', weight: 40,
    lines: [
      'Fuji-san! Look, it\'s Fuji-san!',
      'Curry noodles taste ten times better outdoors. That\'s science.',
      'Big energy, bigger lunch. Today\'s build is powered by Nadeshiko.',
      'Packed the tent, packed the snacks, forgot nothing. Probably.',
      'Hot pot tonight! Everyone brings one ingredient.',
      'Camping with friends makes every bug feel smaller.',
      'Nadeshiko is cheering for this commit. Ganbare!',
    ],
  },
  rin: {
    name: 'Rin Shima', icon: '📖', color: '5fb3d9', weight: 16,
    lines: [
      'Rin is brewing. Nadeshiko is late again, bringing food for five.',
      'Solo camp, solo build, quiet focus.',
      'A good book, a warm drink and a long compile.',
      'Rode a scooter for hours for this view. Worth it.',
      'Wrapped in a scarf, reading the docs.',
    ],
  },
  chiaki: {
    name: 'Chiaki Ohgaki', icon: '🗺️', color: 'ff9f43', weight: 12,
    lines: [
      'Chiaki has a master plan. The budget does not.',
      'Outclub, assemble! Today\'s agenda: ship it.',
      'Planning the next trip and the next server at the same time.',
      'Chiaki says the infra is fine. Chiaki is shivering.',
    ],
  },
  aoi: {
    name: 'Aoi Inuyama', icon: '🍳', color: 'ffd36b', weight: 12,
    lines: [
      'Uso dayo~ (the bug is real though).',
      'Aoi is cooking. The UI smells great.',
      'Dutch oven pizza and pixel-perfect menus.',
      'Aoi swears this one is not a lie. Probably.',
    ],
  },
  ena: {
    name: 'Ena Saitou & Chikuwa', icon: '🐾', color: 'b8a4e3', weight: 10,
    lines: [
      'Ena and Chikuwa are on watchdog duty today.',
      'Chikuwa approved this commit. Woof.',
      'Ena is chilling. The bots are not.',
      'Texting from bed, still keeping the servers alive.',
    ],
  },
  club: {
    name: 'The whole club', icon: '△', color: 'ff8fb5', weight: 10,
    lines: [
      'The whole Outdoor Activities Club is here. Someone light the fire!',
      'Five campers, one campfire, zero merge conflicts.',
      'Club meeting: who forgot the tent pegs?',
    ],
  },
};

// time of day in Indonesia (WIB, UTC+7)
function timeTag(date = new Date()) {
  const h = (date.getUTCHours() + 7) % 24;
  if (h >= 5 && h < 10) return '🌅 Morning camp';
  if (h >= 10 && h < 15) return '☀️ Midday trail';
  if (h >= 15 && h < 19) return '🌇 Sunset hour';
  return '🌙 Night camp';
}

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];

function gifsFor(key) {
  const files = fs.readdirSync(GIF_DIR).filter((f) => f.startsWith(key + '-') && f.endsWith('.gif'));
  if (key === 'rin' && fs.existsSync(path.join(GIF_DIR, 'rinshima.gif'))) files.push('rinshima.gif');
  return files.sort();
}

function pickCharacter(force) {
  if (force && CAMPERS[force]) return force;
  const keys = Object.keys(CAMPERS).filter((k) => gifsFor(k).length);
  const total = keys.reduce((a, k) => a + CAMPERS[k].weight, 0);
  let r = Math.random() * total;
  for (const k of keys) { r -= CAMPERS[k].weight; if (r <= 0) return k; }
  return keys[0];
}

const readme = fs.readFileSync(README, 'utf8');
const START = '<!-- CAMPER:START -->';
const END = '<!-- CAMPER:END -->';
const i = readme.indexOf(START), j = readme.indexOf(END);
if (i < 0 || j < 0) throw new Error('CAMPER markers not found in README.md');
const current = readme.slice(i, j);

const key = pickCharacter(process.argv[2]);
const c = CAMPERS[key];
// avoid showing the exact same gif twice in a row
const options = gifsFor(key);
const fresh = options.filter((f) => !current.includes(`/gif/${f}`));
const gif = rand(fresh.length ? fresh : options);
const line = rand(c.lines);
const tag = timeTag();

const block = `${START}
<img src="./assets/gif/${gif}" width="100%" alt="${c.name} at the campsite">
<br>
<img src="https://img.shields.io/badge/${encodeURIComponent(tag)}-${encodeURIComponent(c.icon + ' ' + c.name).replace(/-/g, '--')}-${c.color}?style=flat-square&labelColor=221d42" alt="${tag}: ${c.name}">
<br>
<sub><i>${line}</i></sub>
`;

fs.writeFileSync(README, readme.slice(0, i) + block + readme.slice(j));
console.log(`camper on duty: ${c.name} (${gif}) | ${tag} | ${line}`);
