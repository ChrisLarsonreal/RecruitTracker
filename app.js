"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Each dynasty is saved under its own key. The index lists them and remembers the last one opened.
const PREFIX = "recruittracker.", INDEX = PREFIX + "dynasties", OLD_KEY = PREFIX + "v1", TAB = PREFIX + "tab";
const dynKey = id => PREFIX + "d." + id;
let dyn = null, KEY = null; // the open dynasty
const POSITIONS = POSITION_GROUPS.flatMap(g => g[1]);
const groupOf = pos => (POSITION_GROUPS.find(g => g[1].includes(pos)) || [""])[0];

/* ---------- saved data ---------- */
const FIRST_SEASON = 2025; // College Football 26 dynasties open with the 2025 season
const defaults = () => ({
  version: 1,
  program: { name: "", label: "", primary: "#0f4d3a", secondary: "#f2b705", season: FIRST_SEASON + 1 }, // season here is the class being recruited
  clock: { season: FIRST_SEASON, stage: "pre", byes: [] },
  log: { units: {}, players: {} }, // who to show when logging a game. Anything not listed is shown.
  goats: {}, // your own picks on the GOATs page
  targets: {}, // how many players you want at each spot
  staff: [], // head coach and coordinators, past and present
  recruits: [],
  games: [], // shared by every recruit who played in them
  view: "cards",
  changed: 0, backup: 0, snooze: 0, // for the backup reminder
  titleSkips: [], // title awards you took off someone by hand
});
const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const num = (v, lo, hi) => { if (v === "" || v == null) return null; const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null; };
const str = (v, n) => typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, n) : "";

// Every recruit passes through here, whether typed in or restored from a file.
function cleanRecruit(r) {
  return {
    id: str(r.id, 60) || newId(),
    added: Number(r.added) || Date.now(),
    first: str(r.first, 30), last: str(r.last, 30),
    number: /^\d{1,2}$/.test(str(r.number, 2)) ? str(r.number, 2) : "",
    pos: POSITIONS.includes(r.pos) ? r.pos : "ATH",
    arch: str(r.arch, 40),
    stars: num(r.stars, 0, 5) || 0,
    ovr: num(r.ovr, 0, 99), natRank: num(r.natRank, 1, 99999), posRank: num(r.posRank, 1, 99999),
    dev: str(r.dev, 12), gem: str(r.gem, 8),
    city: str(r.city, 40), state: STATES[r.state] || r.state === "INTL" ? r.state : "",
    classYear: r.source === HERE ? null : num(r.classYear, 2000, 2100), year: YEARS.includes(r.year) ? r.year : "Freshman",
    joins: COLLEGE.includes(r.source) ? num(r.joins, 2000, 2100) : null, // first season with you, for transfers
    source: str(r.source, 20) || "High school",
    ft: num(r.ft, 4, 7), inch: num(r.inch, 0, 11), weight: num(r.weight, 100, 450),
    notes: str(r.notes, 600),
    startOvr: num(r.startOvr, 0, 99),
    status: STATUSES[r.status] ? r.status : "team", leftYear: num(r.leftYear, 2000, 2100),
    draft: { round: num(r.draft?.round, 1, 7), pick: num(r.draft?.pick, 1, 300), team: str(r.draft?.team, 40) }, dest: str(r.dest, 40),
    awards: cleanAwards(r.awards),
    games: (Array.isArray(r.games) ? r.games : []).filter(l => l && typeof l === "object").map(l => ({ game: str(l.game, 60), stats: cleanStats(l.stats) })),
    seasons: cleanSeasons(r.seasons),
  };
}
function cleanStats(o) {
  const out = {};
  for (const k in STATS) {
    const v = o?.[k];
    if (v === "" || v == null || !Number.isFinite(Number(v))) continue;
    const n = statIs(k, "half") ? Math.round(v * 2) / 2 : Math.round(v);
    out[k] = Math.min(99999, Math.max(statIs(k, "neg") ? -999 : 0, n));
  }
  return out;
}
function cleanSeasons(o) {
  const out = {};
  for (const y in o && typeof o === "object" ? o : {}) {
    if (!/^(20\d\d|2100)$/.test(y) || !o[y]) continue;
    out[y] = { year: YEARS.includes(o[y].year) ? o[y].year : "", ovr: num(o[y].ovr, 0, 99) };
    if (o[y].rs) out[y].rs = true;
    if (o[y].totals) { out[y].totals = cleanStats(o[y].totals); out[y].gp = num(o[y].gp, 0, 20) || 0; }
  }
  return out;
}
const cleanGame = g => ({
  id: str(g.id, 60) || newId(), season: num(g.season, 2000, 2100) || new Date().getFullYear(), week: num(g.week, 0, 30),
  type: GAME_TYPES.includes(g.type) ? g.type : GAME_TYPES[0], opp: str(g.opp, 32) || "Opponent",
  site: ["home", "away", "neutral"].includes(g.site) ? g.site : "home", us: num(g.us, 0, 200), them: num(g.them, 0, 200),
  usRank: num(g.usRank, 1, 25), themRank: num(g.themRank, 1, 25), // rankings at kickoff
});
// "auto" marks the title awards the site hands out itself (see syncTitles)
const cleanAwards = list => (Array.isArray(list) ? list : []).filter(a => a && str(a.name, 50)).map(a => ({ name: str(a.name, 50), season: num(a.season, 2000, 2100), ...(a.auto === true ? { auto: true } : {}) }));
const cleanStaff = s => ({
  id: typeof s.id === "string" && /^[\w-]{1,60}$/.test(s.id) ? s.id : newId(), role: ROLES[s.role] ? s.role : "HC", name: str(s.name, 50), from: num(s.from, 2000, 2100) || FIRST_SEASON, to: num(s.to, 2000, 2100),
  jobs: (Array.isArray(s.jobs) ? s.jobs : []).filter(j => j && j.role in JOBS).map(j => ({ role: j.role, team: JOBS[j.role] ? str(j.team, 40) : "", from: num(j.from, 2000, 2150) || FIRST_SEASON })).sort((a, b) => a.from - b.from),
  awards: cleanAwards(s.awards),
});
// Dynasties from before the calendar existed pick up where their last game left off.
function cleanClock(c, games, cls) {
  if (c && STAGES.some(s => s.k === c.stage)) return { season: num(c.season, 2000, 2099) || FIRST_SEASON, stage: c.stage, byes: (Array.isArray(c.byes) ? c.byes : []).filter(k => STAGES.some(s => s.k === k)) };
  if (!games.length) return { season: cls - 1, stage: "pre", byes: [] };
  const season = Math.max(...games.map(g => g.season)), now = games.filter(g => g.season === season), last = Math.max(0, ...now.filter(g => g.type === GAME_TYPES[0]).map(g => g.week ?? 0));
  return { season, stage: now.some(g => g.type !== GAME_TYPES[0]) ? "b4" : "w" + Math.min(14, last + 1), byes: [] };
}
const college = r => COLLEGE.includes(r.source);
// The season someone joins you. High schoolers join with their class, and null means they were here first.
const joinYear = r => r.source === HERE ? null : college(r) ? r.joins ?? r.classYear : r.classYear;
// The high school class of someone who is this year in school during this season
function classFor(year, season) { const i = Math.max(0, YEARS.indexOf(year)); return season - Math.floor(i / 2) - i % 2; }
const nextJoin = clock => clock.season + (clock.stage === "pre" ? 0 : 1);
// Transfers saved before the site knew when they joined
function fixTransfer(r, clock, games) {
  if (!college(r) || r.joins) return;
  const seen = [...Object.keys(r.seasons).map(Number), ...r.games.map(l => games.find(g => g.id === l.game)?.season).filter(Boolean)];
  if (seen.length) r.joins = Math.min(...seen);
  else if (r.status !== "team") r.joins = r.leftYear || r.classYear || clock.season;
  else if (r.classYear > clock.season) { r.joins = r.classYear; r.classYear = classFor(r.year, clock.season); }
  else r.joins = nextJoin(clock);
}
function cleanData(d) {
  const base = defaults(), p = d.program || {}, seen = new Set();
  const recruits = d.recruits.filter(r => r && typeof r === "object").map(cleanRecruit).map(r => { if (seen.has(r.id)) r.id = newId(); seen.add(r.id); return r; });
  const ids = new Set();
  const games = (Array.isArray(d.games) ? d.games : []).filter(g => g && typeof g === "object").map(cleanGame).filter(g => !ids.has(g.id) && ids.add(g.id));
  const clock = cleanClock(d.clock, games, num(p.season, 2000, 2100) || base.program.season);
  const known = new Set(games.map(g => g.id));
  for (const r of recruits) { const once = new Set(); r.games = r.games.filter(l => known.has(l.game) && !once.has(l.game) && once.add(l.game)); fixTransfer(r, clock, games); }
  return {
    version: 1,
    program: { name: str(p.name, 32), label: str(p.label, 40), primary: hex(p.primary, base.program.primary), secondary: hex(p.secondary, base.program.secondary), season: clock.season + 1 },
    clock, targets: Object.fromEntries(ENTRY_GROUPS.map(([t]) => [t, num(d.targets?.[t], 0, 30)]).filter(x => x[1] != null)),
    staff: (Array.isArray(d.staff) ? d.staff : []).filter(s => s && str(s.name, 50)).map(cleanStaff),
    recruits, games,
    log: { units: Object.fromEntries(Object.keys(UNITS).filter(u => d.log?.units?.[u] === false).map(u => [u, false])), players: Object.fromEntries(recruits.filter(r => typeof d.log?.players?.[r.id] === "boolean").map(r => [r.id, d.log.players[r.id]])) },
    goats: Object.fromEntries(GOATS.map(([t]) => [t, str(d.goats?.[t], 60)]).filter(([, id]) => recruits.some(r => r.id === id))),
    view: ["table", "stats"].includes(d.view) ? d.view : "cards",
    changed: Number(d.changed) || 0, backup: Number(d.backup) || 0, snooze: Number(d.snooze) || 0,
    titleSkips: (Array.isArray(d.titleSkips) ? d.titleSkips : []).map(k => str(k, 140)).filter(Boolean),
  };
}
function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function readIndex() {
  try {
    const x = JSON.parse(localStorage.getItem(INDEX));
    if (x && Array.isArray(x.list)) return { last: str(x.last, 60), list: x.list.filter(d => d && /^[\w-]{1,60}$/.test(d.id)).map(d => ({ id: d.id, opened: Number(d.opened) || 0 })) };
  } catch (e) { /* unreadable index: start a new one */ }
  return { last: "", list: [] };
}
const writeIndex = x => localStorage.setItem(INDEX, JSON.stringify(x));
function readDynasty(id) {
  try {
    const d = JSON.parse(localStorage.getItem(dynKey(id)));
    if (d && Array.isArray(d.recruits)) return cleanData(d);
  } catch (e) { /* nothing readable saved */ }
  return null;
}
// Before dynasties existed there was one save. It becomes the first dynasty, and the original is left alone.
function adoptOldSave() {
  try {
    if (localStorage.getItem(INDEX)) return;
    const old = JSON.parse(localStorage.getItem(OLD_KEY));
    if (!old || !Array.isArray(old.recruits) || !old.recruits.length && !old.program?.name) return;
    const id = newId();
    localStorage.setItem(dynKey(id), JSON.stringify(cleanData(old)));
    const draft = localStorage.getItem(OLD_KEY + ".draft");
    if (draft) localStorage.setItem(dynKey(id) + ".draft", draft);
    writeIndex({ last: id, list: [{ id, opened: Date.now() }] });
  } catch (e) { /* storage blocked or full: the old save is still there */ }
}
function load() {
  adoptOldSave();
  const x = readIndex(); let tab = "";
  try { tab = sessionStorage.getItem(TAB); } catch (e) { /* fine */ }
  for (const id of [tab, x.last]) {
    const d = id && x.list.some(v => v.id === id) && readDynasty(id);
    if (d) { dyn = id; KEY = dynKey(id); return d; }
  }
  return defaults();
}
/* Win a conference or national title game and everyone on that year's team gets the award.
   Edit or delete the game and the awards follow. Ones you remove by hand stay off. */
const TITLE_AWARDS = () => [[GAME_TYPES[1], "Conference champion"], [GAME_TYPES[4], "National champion"]];
// Individual honors only, so a title doesn't count as an award for the whole roster
const ownAwards = r => r.awards.filter(a => !/^(national|conference) champion$/i.test(a.name));
const titleKey = (who, a) => `${who.id}|${a.name}|${a.season}`;
function syncTitles() {
  if (typeof arrived !== "function") return;
  const won = [];
  for (const g of data.games) for (const [type, name] of TITLE_AWARDS()) if (g.type === type && g.us != null && g.them != null && g.us > g.them && !won.some(w => w.name === name && w.season === g.season)) won.push({ name, season: g.season });
  const skip = new Set(data.titleSkips), fix = (who, here) => {
    const gets = won.filter(w => here(w.season) && !skip.has(titleKey(who, w)));
    who.awards = who.awards.filter(a => !a.auto || gets.some(w => w.name === a.name && w.season === a.season));
    for (const w of gets) if (!who.awards.some(a => a.name === w.name && a.season === w.season)) who.awards.push({ ...w, auto: true });
  };
  for (const r of data.recruits) fix(r, y => arrived(r, y) && (onTeam(r) || !r.leftYear || r.leftYear >= y));
  for (const s of data.staff) fix(s, y => s.from <= y && (!s.to || s.to >= y));
}
/* A player's year on the edit form is their year right now, so this season's row in their
   stats always matches it. Going to "(RS)" means they sat out last season, so that row gets marked. */
function syncYears() {
  const now = data.clock.season;
  for (const r of data.recruits) {
    if (!onTeam(r) || !r.seasons[now]) continue;
    r.seasons[now].year = r.year;
    const last = r.seasons[now - 1], base = r.year.replace(" (RS)", "");
    if (r.year !== base && last && last.year === base && !Object.values(r.seasons).some(s => s.rs)) last.rs = true;
  }
}
function save(real = true) {
  syncYears(); syncTitles();
  $("#toast").hidden = true; // an old Undo must not roll back newer changes
  if (!KEY) return false;
  if (real) data.changed = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
  catch (e) { toast("This browser blocked saving. Download a backup before you close the page."); return false; }
}
let data = load();
const freshUi = () => ({ q: "", cls: "", src: "", pos: "", stars: "", state: "", sort: "stars", dir: 1, lead: null, tab: "team", stat: { group: "passing", season: "", col: 3, dir: 1 }, chart: { stat: "", view: "" } });
const ui = freshUi();

/* ---------- colors ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const inkOn = h => contrast(h, "#ffffff") >= 3 ? "#ffffff" : "#14181b";
const darkenTo = (h, ratio) => { let c = rgb(h), out = h; for (let i = 0; i < 30 && contrast(out, "#ffffff") < ratio; i++) { c = c.map(v => v * .92); out = "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join(""); } return out; };
function applyTheme({ primary, secondary } = data.program) {
  const s = document.documentElement.style;
  s.setProperty("--team", primary);
  s.setProperty("--trim", secondary);
  s.setProperty("--on-team", inkOn(primary));
  s.setProperty("--team-ink", darkenTo(primary, 5));
}

/* ---------- jersey ---------- */
// The back of a jersey. "away" is the white version, used for five-stars and the rack.
const JERSEY = { body: "M71 9Q100 25 129 9L160 20Q177 28 185 60L194 93L161 104L156 86L158 187Q100 194 42 187L44 86L39 104L6 93L15 60Q23 28 40 20Z", collar: "M71 9Q100 25 129 9L133 11Q100 32 67 11Z", cuffs: "M9 82L42 93L39 104L6 93ZM191 82L158 93L161 104L194 93Z", seams: "M44 86Q47 62 41 42M156 86Q153 62 159 42" };
function jerseyLook(r, { away = false, primary = data.program.primary, secondary = data.program.secondary } = {}) {
  const body = away ? "#ffffff" : primary;
  const main = away ? darkenTo(primary, 3) : (contrast(primary, "#ffffff") >= 2 ? "#ffffff" : "#14181b");
  let trim = secondary;
  if (contrast(trim, body) < 1.35) trim = main;
  const name = (r.last || "").toUpperCase(), big = r.number || r.pos || "";
  return { body, main, trim, outline: trim === main ? "none" : trim, name, big, size: r.number ? (big.length > 1 ? 76 : 88) : big.length > 3 ? 38 : 48, nameSize: Math.min(19, 142 / Math.max(name.length, 1)), bigY: r.number ? 146 : 128 };
}
function jersey(r, opt) {
  const j = jerseyLook(r, opt);
  return `<svg class="jersey" viewBox="0 0 200 196" aria-hidden="true" focusable="false">
    <path d="${JERSEY.body}" fill="${j.body}" stroke="rgba(0,0,0,.22)" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="${JERSEY.collar}" fill="${j.trim}"/><path d="${JERSEY.cuffs}" fill="${j.trim}"/>
    <path d="${JERSEY.seams}" fill="none" stroke="rgba(0,0,0,.16)" stroke-width="1.5"/>
    <text x="100" y="59" font-size="${j.nameSize}" fill="${j.main}" class="j-name">${esc(j.name)}</text>
    <text x="100" y="${j.bigY}" font-size="${j.size}" fill="${j.main}" stroke="${j.outline}" class="j-num">${esc(j.big)}</text>
  </svg>`;
}
const starPath = "M10 1.6l2.5 5.4 5.9.7-4.4 4 1.2 5.8L10 14.6l-5.2 2.9L6 11.7l-4.4-4 5.9-.7z";
const stars = n => `<span class="stars" role="img" aria-label="${n ? n + (n === 1 ? " star" : " stars") : "Not rated"}">${[1, 2, 3, 4, 5].map(i => `<svg viewBox="0 0 20 20" class="${i <= n ? "on" : ""}"><path d="${starPath}"/></svg>`).join("")}</span>`;
const fullName = r => [r.first, r.last].filter(Boolean).join(" ");
const home = r => r.state === "INTL" ? (r.city || "Outside the US") : [r.city, r.state].filter(Boolean).join(", ");

/* ---------- filtering ---------- */
const onTeam = r => r.status === "team";
// Where players came from, for splitting a class into recruits and transfers
const SRC = { recruits: ["High school recruits", r => r.source === SOURCES[0]], transfers: ["Transfers", r => college(r)], roster: ["Already on the team", r => r.source === HERE] };
const inClass = () => data.recruits.filter(r => (!ui.cls || String(joinYear(r)) === ui.cls) && (!ui.src || SRC[ui.src][1](r)));
// Commits have signed but don't join until their class arrives.
const TABS = { team: "Current team", commits: "Commits", alumni: "Alumni" };
const tabOf = r => !onTeam(r) ? "alumni" : arrived(r) ? "team" : "commits";
const scoped = () => inClass().filter(r => tabOf(r) === ui.tab);
const SORTS = {
  stars: (a, b) => b.stars - a.stars || (b.ovr ?? -1) - (a.ovr ?? -1) || (a.natRank ?? 1e6) - (b.natRank ?? 1e6),
  ovr: (a, b) => (b.ovr ?? -1) - (a.ovr ?? -1),
  name: (a, b) => a.last.localeCompare(b.last) || a.first.localeCompare(b.first),
  pos: (a, b) => POSITIONS.indexOf(a.pos) - POSITIONS.indexOf(b.pos),
  natRank: (a, b) => (a.natRank ?? 1e6) - (b.natRank ?? 1e6),
  classYear: (a, b) => (b.classYear ?? 0) - (a.classYear ?? 0),
  added: (a, b) => b.added - a.added,
  arch: (a, b) => a.arch.localeCompare(b.arch),
  home: (a, b) => (a.state || "~").localeCompare(b.state || "~") || a.city.localeCompare(b.city),
  year: (a, b) => YEARS.indexOf(a.year) - YEARS.indexOf(b.year),
  dev: (a, b) => ["Elite", "Star", "Impact", "Normal", ""].indexOf(a.dev) - ["Elite", "Star", "Impact", "Normal", ""].indexOf(b.dev),
};
function visible(from = scoped()) {
  const q = ui.q.trim().toLowerCase();
  return from.filter(r =>
    (!ui.pos || (ui.pos.startsWith("g:") ? groupOf(r.pos) === ui.pos.slice(2) : r.pos === ui.pos)) &&
    (!ui.stars || r.stars === +ui.stars) && (!ui.state || r.state === ui.state) &&
    (!q || [fullName(r), home(r), STATES[r.state], r.arch, r.pos, r.notes].join(" ").toLowerCase().includes(q))
  ).sort((a, b) => ui.dir * SORTS[ui.sort](a, b) || SORTS.stars(a, b) || SORTS.name(a, b));
}

/* ---------- page ---------- */
const avg = (list, k) => { const v = list.map(r => r[k]).filter(Boolean); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
function render() {
  const p = page();
  applyTheme(p.name === "start" ? { primary: "#1a2024", secondary: "#1a2024" } : undefined);
  document.body.classList.toggle("starting", p.name === "start");
  renderNav();
  if (p.name === "player") renderPlayer(); else if (p.name === "home") renderHome(); else renderPage(p);
}
function renderHome() {
  const years = [...new Set(data.recruits.map(joinYear).filter(Boolean))].sort((a, b) => b - a);
  if (ui.cls && !years.includes(+ui.cls)) ui.cls = "";
  $("#fClass").innerHTML = `<option value="">All classes</option>` + years.map(y => `<option value="${y}">${y} class</option>`).join("");
  $("#fClass").value = ui.cls;
  const has = k => data.recruits.some(SRC[k][1]);
  $("#fSrc").innerHTML = `<option value="">Recruits and transfers</option>` + Object.entries(SRC).filter(([k]) => has(k) || ui.src === k).map(([k, [l]]) => `<option value="${k}">${l} only</option>`).join("");
  $("#fSrc").value = ui.src; $("#fSrc").parentElement.hidden = Object.keys(SRC).filter(has).length < 2 && !ui.src;
  const all = scoped(), any = data.recruits.length > 0;

  const name = data.program.name || "Your program";
  $("#programName").textContent = name;
  $("#programName").classList.toggle("long", name.length > 12);
  document.title = data.program.name ? `${data.program.name} recruits` : "Recruit Tracker";
  $("#dynLabel").textContent = dynLine(data); $("#dynLabel").hidden = !dynLine(data);
  $("#programBtn").textContent = data.program.name ? "Edit program" : "Set school and colors";
  const five = all.filter(r => r.stars === 5).length;
  const signed = ui.tab === "commits" ? `${all.length} ${ui.src === "transfers" ? "transfer " : ui.src === "recruits" ? "high school " : ""}${all.length === 1 ? "commit" : "commits"}` : `${all.length} ${ui.tab === "team" ? "current " : "former "}${ui.src === "transfers" ? (all.length === 1 ? "transfer" : "transfers") : ui.src === "roster" ? (all.length === 1 ? "player" : "players") : all.length === 1 ? "recruit" : "recruits"}`, classes = new Set(all.map(joinYear).filter(Boolean)).size;
  $("#classLine").textContent = !any ? `The ${data.program.season} class starts with your first recruit.`
    : `${ui.cls ? `The ${ui.cls} class has ${signed}` : `${signed}${classes ? ` across ${classes} ${classes > 1 ? "classes" : "class"}` : ""}`}${five ? `, including ${five} five-star${five > 1 ? "s" : ""}` : ""}.${ui.tab === "commits" && all.length ? ` ${all.length === 1 ? "They join the team when their class arrives." : "They all join the team when their class arrives."}` : ""}`;

  const top = [...all].sort((a, b) => SORTS.stars(a, b) || SORTS.name(a, b)).slice(0, 3);
  $("#rack").innerHTML = `<div class="rod"></div>` + (top.length
    ? top.map(r => `<button type="button" class="hang" data-open="${esc(r.id)}" aria-label="Open ${esc(fullName(r))}">${jersey(r, { away: true })}</button>`).join("")
    : `<span class="hang" aria-hidden="true">${jersey({ last: "", number: String(data.program.season).slice(-2) }, { away: true })}</span>`);

  const rated = all.filter(r => r.stars), blue = rated.filter(r => r.stars >= 4).length;
  const aS = avg(all, "stars"), aO = avg(all, "ovr"), elite = all.filter(r => r.dev === "Elite" || r.dev === "Star").length;
  $("#totals").hidden = !any;
  $("#totals").innerHTML = [
    ["Recruits", all.length], ["Average stars", aS ? aS.toFixed(2) : "–"], ["Average overall", aO ? aO.toFixed(1) : "–"],
    ["Four and five-stars", rated.length ? Math.round(blue / rated.length * 100) + "%" : "–"], ui.tab === "team" ? ["Star or Elite development", elite] : ui.tab === "commits" ? ["Five-stars", five] : ["Drafted", all.filter(r => r.status === "drafted").length],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");

  $("#side").hidden = $("#filters").hidden = $(".roster-head").hidden = !any;
  document.body.classList.toggle("is-empty", !any);
  $("#rosterBtn").hidden = !any;
  $("#tabs").innerHTML = Object.entries(TABS).map(([k, l]) => [k, l, inClass().filter(r => tabOf(r) === k).length]).map(([k, l, n]) => `<button type="button" data-tab="${k}" aria-pressed="${ui.tab === k}">${l} <span>${n}</span></button>`).join("");
  $("#weekPanel").innerHTML = weekPanel();
  $("#watch").innerHTML = watchSection();
  renderReminder();
  renderLeaders(inClass());
  renderSide(all);
  renderList();
}

// Clickable US map. Every state is a shape, and the ones you've recruited from can be picked.
let usCounts = {};
function usMap(st, mx, big) {
  const shape = k => {
    const n = st[k] || 0, on = ui.state === k;
    return `<path d="${US_MAP[k][0]}" data-fstate="${k}" data-n="${n}" class="${n ? "has" : ""}${on ? " on" : ""}" ${n ? `style="--heat:${40 + 60 * n / mx}%"` : ""} ${n || on ? `role="button" tabindex="0" aria-pressed="${on}" aria-label="${STATES[k]}: ${n}"` : 'aria-hidden="true"'}/>`;
  };
  // Picked state last so its outline sits on top
  const keys = Object.keys(US_MAP).filter(k => k !== "DC" && k !== ui.state).concat("DC", US_MAP[ui.state] && ui.state !== "DC" ? ui.state : []);
  const room = big ? 900 : 3200, size = big ? 19 : 32;
  return `<svg class="usa" viewBox="0 0 975 610" role="group" aria-label="Map of where your recruits are from">${keys.map(shape).join("")}${keys.filter(k => st[k] && US_MAP[k][3] > room).map(k => `<text x="${US_MAP[k][1]}" y="${US_MAP[k][2] + size * .36}" font-size="${size}">${big ? `${k} ${st[k]}` : st[k]}</text>`).join("")}</svg><div class="tip" hidden></div>`;
}
function stateChips(st) {
  const list = Object.entries(st).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return list.length ? `<div class="state-chips">${list.map(([k, n]) => `<button type="button" data-fstate="${k}" aria-pressed="${ui.state === k}" aria-label="${STATES[k] || "Outside the US"}: ${n}">${k === "INTL" ? "Outside the US" : k} <b>${n}</b></button>`).join("")}</div>` : "";
}

function bar(label, n, max, attrs, on) {
  return `<button type="button" class="bar${on ? " on" : ""}" ${attrs} aria-pressed="${!!on}" ${n || on ? "" : "disabled"}><span class="bar-l">${label}</span><span class="bar-t"><i style="width:${max ? n / max * 100 : 0}%"></i></span><b>${n}</b></button>`;
}
function renderSide(all) {
  const c = n => all.filter(r => r.stars === n).length, sMax = Math.max(...[1, 2, 3, 4, 5].map(c));
  $("#starBars").innerHTML = [5, 4, 3, 2, 1].map(n => bar(stars(n), c(n), sMax, `data-fstars="${n}"`, ui.stars === String(n))).join("");

  const g = POSITION_GROUPS.map(([k]) => [k, all.filter(r => groupOf(r.pos) === k).length]), gMax = Math.max(...g.map(x => x[1]));
  $("#posBars").innerHTML = g.filter(([k, n]) => k !== "Athlete" || n).map(([k, n]) => bar(k, n, gMax, `data-fpos="g:${k}"`, ui.pos === "g:" + k)).join("");

  const st = {}; all.forEach(r => { if (r.state) st[r.state] = (st[r.state] || 0) + 1; });
  const mx = Math.max(1, ...Object.entries(st).filter(([k]) => k !== "INTL").map(x => x[1]));
  usCounts = st;
  $("#map").innerHTML = usMap(st, mx, false) + stateChips(st);
  if ($("#mapDialog").open) $("#bigMap").innerHTML = usMap(st, mx, true) + stateChips(st);
  const best = Object.entries(st).filter(([k]) => k !== "INTL").sort((a, b) => b[1] - a[1]);
  $("#mapHint").textContent = best.length ? (best.length === 1 || best[0][1] > best[1][1] ? `${STATES[best[0][0]]} leads with ${best[0][1]}.` : `${best.length} states so far.`) + " Pick a state to filter." : "Add a hometown state to fill in the map.";
}

const COLS = [["name", "Name"], ["pos", "Pos"], ["stars", "Stars"], ["ovr", "Overall"], ["arch", "Archetype"], ["dev", "Development"], ["home", "Hometown"], ["classYear", "Class"], ["natRank", "Nat. rank"], ["year", "Year"]];
function renderList() {
  const el = $("#list"), list = visible();
  $$("[data-view]").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === data.view));
  $("#fPos").value = ui.pos; $("#fStars").value = ui.stars;
  $("#sort").value = $(`#sort option[value="${ui.sort}"]`) ? ui.sort : "";
  const filtered = ui.q.trim() || ui.pos || ui.stars || ui.state || ui.cls || ui.src;
  $("#sort").hidden = data.view === "stats";
  const note = $("#filterNote");
  note.hidden = !filtered || !data.recruits.length;
  note.innerHTML = `Showing ${list.length} of ${data.recruits.filter(r => tabOf(r) === ui.tab).length}${ui.state ? ` from ${esc(STATES[ui.state])}` : ""} <button type="button" class="link" data-clear>Clear filters</button>`;

  if (!data.recruits.length) {
    el.innerHTML = `<div class="empty"><h2>No recruits yet</h2><p>Your first class joins the team in ${data.clock.season + 1}, so add recruits as they commit. Want stats this season too? Add the players who were already on the team, like your starting QB.</p><div class="sec-tools"><a class="btn btn-main" href="#signing">Add recruits</a><a class="btn btn-line" href="#signing/here">Add players already on the team</a></div></div>`;
  } else if (!list.length) {
    const [otherTab, other] = Object.keys(TABS).filter(k => k !== ui.tab).map(k => [k, visible(inClass().filter(r => tabOf(r) === k)).length]).find(x => x[1]) || ["", 0], otherName = { team: "the current team", commits: "your commits", alumni: "alumni" }[otherTab];
    el.innerHTML = filtered ? `<div class="empty"><h2>No recruits match</h2><p>${other ? `${other} ${other === 1 ? "match" : "matches"} in ${otherName}.` : "Try a different search or clear the filters."}</p><div class="sec-tools">${other ? `<button type="button" class="btn btn-main" data-tab="${otherTab}">Show ${other === 1 ? "it" : "them"}</button>` : ""}<button type="button" class="btn btn-line" data-clear>Clear filters</button></div></div>`
      : ui.tab === "team" ? `<div class="empty"><h2>Nobody on the ${data.clock.season} team yet</h2><p>${data.recruits.some(r => tabOf(r) === "commits") ? `Your commits join when you start the ${data.clock.season + 1} season. ` : ""}Want stats this season? Add the players who were already on the team, like your starting QB.</p><div class="sec-tools"><a class="btn btn-main" href="#signing/here">Add players already on the team</a></div></div>`
      : ui.tab === "commits" ? `<div class="empty"><h2>No commits yet</h2><p>Add recruits as they commit. They wait here, then join the team when you start the ${data.clock.season + 1} season.</p><div class="sec-tools"><button type="button" class="btn btn-main" data-add>Add recruit</button><a class="btn btn-line" href="#signing">Add a class</a></div></div>`
      : `<div class="empty"><h2>No alumni yet</h2><p>When a recruit graduates, gets drafted or transfers out, change their status on their page or with “Update roster”. They move here and keep all their stats.</p></div>`;
  } else if (data.view === "stats") {
    renderStatsTable(el, list);
  } else if (data.view === "cards") {
    el.innerHTML = `<ul class="cards">${list.map(r => `<li><button type="button" class="card${r.stars === 5 ? " five" : ""}" data-open="${esc(r.id)}">
      <span class="locker">${jersey(r, { away: r.stars === 5 })}${r.ovr != null ? `<span class="ovr"><b>${r.ovr}</b> overall${growth(r) ? ` <em>${plus(growth(r))}</em>` : ""}</span>` : ""}</span>
      <span class="info"><span class="nm">${esc(fullName(r))}</span>${stars(r.stars)}
      <span class="ln"><b>${esc(r.pos)}</b> ${esc(r.arch)}</span>
      ${statLine(r)}
      <span class="ln soft">${esc(home(r) || "Hometown not set")}</span>
      <span class="ln soft">${!onTeam(r) ? esc(statusText(r)) : esc([r.year, !arrived(r) ? `${college(r) ? "transfer, " : ""}arrives in ${joinYear(r)}` : r.classYear ? r.classYear + " class" : ""].filter(Boolean).join(", "))}</span>
      ${cardTags(r)}</span>
    </button></li>`).join("")}</ul>`;
  } else {
    const x = $(".table-wrap")?.scrollLeft || 0;
    el.innerHTML = `<div class="table-wrap" tabindex="0" role="region" aria-label="Recruits table"><table><thead><tr>${COLS.map(([k, l]) => `<th scope="col" ${ui.sort === k ? `aria-sort="${(ui.dir === 1) !== ["stars", "ovr", "classYear"].includes(k) ? "ascending" : "descending"}"` : ""} class="${["ovr", "natRank", "classYear"].includes(k) ? "n" : ""}"><button type="button" data-sort="${k}">${l}</button></th>`).join("")}</tr></thead>
      <tbody>${list.map(r => `<tr data-open="${esc(r.id)}"><th scope="row"><button type="button" class="link" data-open="${esc(r.id)}">${esc(fullName(r))}</button></th><td><b>${esc(r.pos)}</b></td><td>${stars(r.stars)}</td><td class="n">${r.ovr ?? "–"}</td><td>${esc(r.arch || "–")}</td><td>${esc(r.dev || "–")}</td><td>${esc(home(r) || "–")}</td><td class="n">${r.classYear ?? "–"}</td><td class="n">${r.natRank ?? "–"}</td><td>${esc(r.year)}</td></tr>`).join("")}</tbody></table></div>`;
    $(".table-wrap").scrollLeft = x;
  }
}

function cardTags(r) {
  const tags = [], top = awardList(r);
  if (top.length) tags.push(`<span class="tag award">${esc(top[0][0])}</span>`);
  if (ownAwards(r).length > 1) tags.push(`<span class="tag award">${ownAwards(r).length} awards</span>`);
  if (onTeam(r) && r.dev && r.dev !== "Normal") tags.push(`<span class="tag dev-${esc(r.dev.toLowerCase())}">${esc(r.dev)} development</span>`);
  if (r.gem) tags.push(`<span class="tag">${esc(r.gem)}</span>`);
  return tags.length ? `<span class="tags">${tags.join("")}</span>` : "";
}
// Awards grouped by name, biggest first: [name, [seasons]]
function awardList(r) {
  const m = new Map();
  for (const a of [...r.awards].sort((x, y) => (x.season || 0) - (y.season || 0))) m.set(a.name, [...(m.get(a.name) || []), ...(a.season ? [a.season] : [])]);
  const rank = n => AWARDS.includes(n) ? AWARDS.indexOf(n) : 99;
  return [...m].sort((a, b) => rank(a[0]) - rank(b[0]));
}
function statusText(r) {
  if (onTeam(r)) return STATUSES.team;
  const y = r.leftYear ? " " + r.leftYear : "";
  if (r.status === "drafted") return ["Drafted" + y, r.draft.round && `round ${r.draft.round}`, r.draft.pick && `pick ${r.draft.pick}`, r.draft.team].filter(Boolean).join(", ");
  if (r.status === "transferred") return `Transferred${r.dest ? ` to ${r.dest}` : " out"}${r.leftYear ? ", " + r.leftYear : ""}`;
  return `${STATUSES[r.status]}${y}`;
}

// Stats view: one stat group, sortable by any column
const sortNum = t => { const n = parseFloat(String(t).replace(/,/g, "")); return Number.isFinite(n) ? n : -1e9; };
function renderStatsTable(el, list) {
  const st = ui.stat, years = [...new Set(list.flatMap(seasonsOf))].sort((a, b) => b - a);
  if (st.season && !years.includes(+st.season)) st.season = "";
  const cols = COLUMNS[st.group], keys = Object.keys(STAT_GROUPS[st.group].stats);
  const rows = list.map(r => ({ r, ...(st.season ? (seasonsOf(r).includes(+st.season) ? seasonStats(r, +st.season) : { stats: {}, gp: 0 }) : careerStats(r)) })).filter(x => keys.some(k => x.stats[k]));
  const val = x => st.col === 0 ? x.gp : sortNum(cols[st.col - 1][2](x.stats));
  rows.sort((a, b) => st.dir * (val(b) - val(a)) || SORTS.name(a.r, b.r));
  const th = (i, h, full) => `<th scope="col" ${st.col === i ? `aria-sort="${st.dir === 1 ? "descending" : "ascending"}"` : ""} class="n"><button type="button" data-statcol="${i}" title="${full}">${h}</button></th>`;
  const x = $(".table-wrap", el)?.scrollLeft || 0;
  el.innerHTML = `<div class="stat-pick"><label>Stats<select id="stGroup">${Object.entries(STAT_GROUPS).map(([k, g]) => `<option value="${k}" ${k === st.group ? "selected" : ""}>${g.name}</option>`).join("")}</select></label>
    <label>Season<select id="stSeason"><option value="">Career</option>${years.map(y => `<option ${String(y) === st.season ? "selected" : ""}>${y}</option>`).join("")}</select></label></div>` +
    (rows.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="Recruit stats"><table class="pin"><thead><tr><th scope="col" class="plain">Name</th><th scope="col" class="plain">Pos</th>${th(0, "GP", "Games played")}${cols.map(([h, full], i) => th(i + 1, h, full)).join("")}</tr></thead>
    <tbody>${rows.map(({ r, stats: s, gp }) => `<tr data-open="${esc(r.id)}"><th scope="row"><button type="button" class="link" data-open="${esc(r.id)}">${esc(fullName(r))}</button></th><td><b>${esc(r.pos)}</b></td><td class="n">${gp || "–"}</td>${cols.map(([, , f]) => `<td class="n">${f(s)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
    : `<p class="hint">No ${STAT_GROUPS[st.group].name.toLowerCase()} stats here yet. Try another group or season.</p>`);
  if ($(".table-wrap", el)) $(".table-wrap", el).scrollLeft = x;
}

/* ---------- backup reminder ---------- */
const DAY = 864e5;
function renderReminder() {
  const now = Date.now(), since = data.backup || Math.min(...data.recruits.map(r => r.added)), days = Math.floor((now - since) / DAY);
  const due = data.recruits.length && days >= 14 && data.changed > data.backup && now > data.snooze;
  $("#reminder").hidden = !due;
  if (due) $("#reminder span").textContent = data.backup ? `Your last backup was ${days} days ago. Clearing your browser data would erase anything newer.` : "You haven’t downloaded a backup yet. Clearing your browser data would erase your recruits.";
}

/* ---------- recruit form ---------- */
const form = $("#recruitForm"), F = form.elements;
let editing = null;
const opts = (list, first) => (first != null ? `<option value="">${first}</option>` : "") + list.map(v => `<option>${esc(v)}</option>`).join("");
const posOptions = POSITION_GROUPS.map(([g, p]) => `<optgroup label="${g}">${opts(p)}</optgroup>`).join("");
F.pos.innerHTML = posOptions;
F.year.innerHTML = opts(YEARS); F.source.innerHTML = opts(SOURCES);
F.state.innerHTML = `<option value="">Choose a state</option>` + Object.entries(STATES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("") + `<option value="INTL">Outside the US</option>`;
$("#fPos").innerHTML = `<option value="">All positions</option>` + POSITION_GROUPS.map(([g, p]) => p.length > 1 ? `<optgroup label="${g}"><option value="g:${g}">All ${g.toLowerCase()}</option>${opts(p)}</optgroup>` : `<option value="g:${g}">${g}</option>`).join("");
$("#starInput").innerHTML = [1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="stars" value="${n}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="${starPath}"/></svg><span class="sr">${n} star${n > 1 ? "s" : ""}</span></label>`).join("") + `<span id="starText"></span>`;

function setArch(pos, value = "") {
  const list = ARCHETYPES[pos] || [];
  F.arch.innerHTML = opts(list, "Choose one") + `<option value="__other">Something else</option>`;
  const other = value && !list.includes(value);
  F.arch.value = other ? "__other" : value;
  F.archOther.value = other ? value : "";
  $("#archOtherWrap").hidden = !other;
}
const formRecruit = () => {
  const o = Object.fromEntries(new FormData(form));
  if (o.arch === "__other") o.arch = o.archOther;
  return o;
};
function paintForm() {
  const inCollege = COLLEGE.includes(F.source.value);
  F.classYear.disabled = F.source.value === HERE;
  $("#joinsWrap").hidden = !inCollege; $("#classLabel").textContent = inCollege ? "High school class" : "Recruiting class"; $("#yearLabel").textContent = inCollege ? "Year right now" : "Year in school";
  $("#classHint").textContent = inCollege ? "Their class is worked out from their year. They move up a year when they join you." : F.source.value === HERE ? "Players who were already here don’t belong to one of your classes." : "";
  const n = +(F.stars.value || 0);
  $$("#starInput label").forEach((l, i) => l.classList.toggle("on", i < n));
  $("#starText").textContent = n ? `${n} star${n > 1 ? "s" : ""}` : "Not rated";
  const r = formRecruit();
  $("#preview").className = "preview" + (n === 5 ? " five" : "");
  $("#preview").innerHTML = jersey({ ...r, number: /^\d{1,2}$/.test(r.number) ? r.number : "" }, { away: n === 5 });
}
function openForm(r, keep = {}) {
  editing = r ? r.id : null;
  form.reset();
  const v = r || { pos: "QB", joins: nextJoin(data.clock), classYear: data.program.season, year: "Freshman", source: "High school", ...keep };
  for (const k of ["first", "last", "number", "pos", "ovr", "natRank", "posRank", "dev", "gem", "city", "state", "classYear", "joins", "year", "source", "ft", "inch", "weight", "notes"]) F[k].value = v[k] ?? "";
  if (r?.stars) F.stars.value = r.stars;
  setArch(v.pos, v.arch);
  $("#formTitle").textContent = r ? `Edit ${fullName(r)}` : "Add recruit";
  $("#saveBtn").textContent = r ? "Save changes" : "Add recruit";
  $("#saveMore").hidden = !!r;
  $("#lastErr").hidden = true; F.last.removeAttribute("aria-invalid");
  paintForm();
  const d = $("#recruitDialog");
  if (!d.open) d.showModal();
  $(".dlg-body", d).scrollTop = 0;
  F.first.focus();
}
F.pos.addEventListener("change", () => setArch(F.pos.value));
for (const i of [F.year, F.source]) i.addEventListener("change", () => {
  if (COLLEGE.includes(F.source.value)) { F.classYear.value = classFor(F.year.value, data.clock.season); F.joins.value ||= nextJoin(data.clock); }
  else if (i === F.source && F.source.value !== HERE) F.classYear.value = data.program.season;
});
F.arch.addEventListener("change", () => { const o = F.arch.value === "__other"; $("#archOtherWrap").hidden = !o; if (o) F.archOther.focus(); });
form.addEventListener("input", paintForm);
F.last.addEventListener("input", () => { $("#lastErr").hidden = true; F.last.removeAttribute("aria-invalid"); });
form.addEventListener("change", paintForm);
F.number.addEventListener("input", () => { F.number.value = F.number.value.replace(/\D/g, ""); });
form.addEventListener("submit", e => {
  e.preventDefault();
  if (!F.last.value.trim()) { $("#lastErr").hidden = false; F.last.setAttribute("aria-invalid", "true"); F.last.focus(); return; }
  const old = data.recruits.find(r => r.id === editing);
  const r = cleanRecruit({ ...old, ...formRecruit(), stars: F.stars.value });
  if (college(r)) r.joins ??= nextJoin(data.clock);
  const last = old && ovrYears(r).at(-1), now = data.clock.season, first = r.source === HERE && !last;
  if (old && r.ovr !== old.ovr) {
    // A new overall belongs to the season you're in, and earlier seasons keep theirs
    if (onTeam(r) && arrived(r) && !first && r.ovr != null) { const v = r.ovr; r.ovr = old.ovr; setOvr(r, now, v); }
    else if (last) r.seasons[last].ovr = r.ovr;
  }
  // Took the redshirt back off: last season wasn't one after all
  if (old && old.year.includes("RS") && !r.year.includes("RS") && r.seasons[now - 1]?.rs) delete r.seasons[now - 1].rs;
  if (old) data.recruits[data.recruits.indexOf(old)] = r; else data.recruits.push(r);
  const ok = save();
  render();
  if (e.submitter?.value === "more") openForm(null, { classYear: r.classYear ?? data.program.season, joins: r.joins ?? nextJoin(data.clock), year: r.year, source: r.source });
  else $("#recruitDialog").close();
  if (!old && page().name === "home" && ui.tab !== tabOf(r)) { ui.tab = tabOf(r); render(); }
  if (ok) toast(old ? `Saved ${fullName(r)}` : `Added ${fullName(r)}`);
});

/* ---------- stats on the home page ---------- */
function statLine(r) {
  const c = careerStats(r);
  if (!c.gp && !Object.keys(c.stats).length) return "";
  const parts = headlines(r.pos).slice(0, 2).map(([label, f]) => [f(c.stats, c.gp), label.replace(/^[A-Z]/, x => x.toLowerCase())]).filter(x => x[0] !== "–")
    .map(([v, label]) => `<b>${v}</b> ${v === "1" ? label.replace(/(yard|TD|tackle|sack|pancake|goal|punt)s/, "$1") : label}`);
  return `<span class="ln statline">${parts.join(", ")}</span>`;
}
function leaderBoards(list, y, n = 3) {
  const rows = list.map(r => ({ r, s: y ? (seasonsOf(r).includes(y) ? seasonStats(r, y).stats : {}) : careerStats(r).stats }));
  return LEADERS.map(([label, f]) => [label, rows.map(x => [x.r, f(x.s) || 0]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, n)]).filter(b => b[1].length)
    .map(([label, top]) => `<div class="board"><h3>${label}</h3><ol>${top.map(([r, v]) => `<li><button type="button" class="link" data-open="${esc(r.id)}">${esc(fullName(r))}</button><b>${whole(v)}</b></li>`).join("")}</ol></div>`).join("");
}
function renderLeaders(all) {
  const years = [...new Set(all.flatMap(seasonsOf))].sort((a, b) => b - a), el = $("#leaders");
  el.hidden = !years.length;
  if (!years.length) return;
  if (ui.lead == null || ui.lead && !years.includes(+ui.lead)) ui.lead = String(years[0]);
  const y = +ui.lead || null;
  $("#leadSeason").innerHTML = `<option value="">Career</option>` + years.map(v => `<option value="${v}">${v} season</option>`).join("");
  $("#leadSeason").value = ui.lead;
  const { w, l } = tally(data.games.filter(g => !y || g.season === y));
  $("#record").innerHTML = `${w + l ? `${w}–${l} in the games you’ve logged. ` : ""}${y ? `<a class="link" href="#season/${y}">See the ${y} season</a>` : `<a class="link" href="#records">See the record book</a>`}`;
  $("#boards").innerHTML = leaderBoards(all, y) || `<p class="hint">Nothing to rank yet for this season.</p>`;
}
function removeRecruit(id) {
  const r = data.recruits.find(x => x.id === id), before = JSON.stringify(data);
  if (!r) return;
  data.recruits = data.recruits.filter(x => x !== r);
  save(); goTo("team");
  toast(`Deleted ${fullName(r)}`, () => undoTo(before));
}
const undoTo = json => { data = cleanData(JSON.parse(json)); save(); render(); };

/* ---------- program ---------- */
const pf = $("#programForm"), P = pf.elements;
P.stage.innerHTML = STAGES.map(s => `<option value="${s.k}">${s.l}</option>`).join("");
$("#schools").innerHTML = Object.keys(SCHOOLS).map(s => { const nick = Object.keys(SCHOOL_NICKNAMES).filter(n => SCHOOL_NICKNAMES[n] === s).join(", "); return `<option value="${esc(s)}"${nick ? ` label="${esc(nick)}"` : ""}>`; }).join("");
const paintProgram = () => {
  const o = { primary: P.primary.value, secondary: P.secondary.value }, r = { last: P.name.value.slice(0, 14), number: String(P.season.value).slice(-2) };
  $("#progPreview").innerHTML = jersey(r, o) + jersey(r, { ...o, away: true });
};
let making = false; // true while the form is for a new dynasty
function openProgram(isNew) {
  making = isNew === true;
  const p = making ? defaults().program : data.program;
  $("#progTitle").textContent = making ? "New dynasty" : "Edit program";
  $("#progSave").textContent = making ? "Start dynasty" : "Save program";
  $("#progErr").hidden = true;
  P.name.value = p.name; P.label.value = p.label; P.primary.value = p.primary; P.secondary.value = p.secondary;
  const clock = making ? defaults().clock : data.clock;
  P.season.value = clock.season; P.stage.value = clock.stage;
  $("#staffNames").hidden = !making; $$("#staffNames input").forEach(i => i.value = "");
  $("#progHint").textContent = making ? `College Football 26 dynasties start in the ${FIRST_SEASON} season, so your first recruiting class is ${FIRST_SEASON + 1}.` : "Only change the season or week if the site is out of step with your game.";
  paintProgram(); $("#programDialog").showModal(); P.name.focus();
}
P.name.addEventListener("input", () => {
  const typed = P.name.value.trim().toLowerCase(), same = s => s.toLowerCase() === typed;
  const k = Object.keys(SCHOOLS).find(same) || SCHOOL_NICKNAMES[Object.keys(SCHOOL_NICKNAMES).find(same)];
  if (k) [P.primary.value, P.secondary.value] = SCHOOLS[k];
});
pf.addEventListener("input", paintProgram);
pf.addEventListener("submit", e => {
  e.preventDefault();
  const base = making ? defaults().program : data.program;
  const program = { name: P.name.value.trim(), label: P.label.value.trim(), primary: P.primary.value, secondary: P.secondary.value, season: base.season };
  const was = making ? defaults().clock : data.clock, season = num(P.season.value, 2000, 2099) || was.season, clock = { season, stage: P.stage.value, byes: season === was.season ? was.byes : [] };
  program.season = season + 1;
  if (making) {
    if (!program.name) { $("#progErr").hidden = false; P.name.focus(); return; }
    $("#programDialog").close(); createDynasty(program, clock, ["HC", "OC", "DC"].filter(k => P["staff" + k].value.trim()).map(role => ({ role, name: P["staff" + role].value, from: season }))); return;
  }
  data.program = program; data.clock = clock;
  const ok = save(); render(); $("#programDialog").close(); if (ok) toast("Saved program");
});

/* ---------- events ---------- */
let toastTimer;
function toast(msg, undo) {
  const t = $("#toast"), b = $("button", t);
  $("span", t).textContent = msg;
  b.hidden = !undo; b.onclick = () => { t.hidden = true; undo(); };
  t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, undo ? 8000 : 3500);
}
function clearFilters() { Object.assign(ui, { q: "", cls: "", src: "", pos: "", stars: "", state: "" }); $("#q").value = ""; }
const toggle = (k, v) => { ui[k] = ui[k] === v ? "" : v; render(); };
document.addEventListener("click", e => {
  const t = e.target.closest("button, tr[data-open], .usa [tabindex]");
  if (!t) return;
  const d = t.dataset;
  if ("close" in d) t.closest("dialog").close();
  else if (d.open) go(d.open);
  else if (d.edit) { const r = data.recruits.find(x => x.id === d.edit); openForm(r); }
  else if (d.del) removeRecruit(d.del);
  else if ("add" in d) openForm();
  else if (d.tab) { ui.tab = d.tab; render(); $(`#tabs [data-tab="${d.tab}"]`).focus(); }
  else if (d.statcol) { const c = +d.statcol; ui.stat.dir = ui.stat.col === c ? -ui.stat.dir : 1; ui.stat.col = c; renderList(); $(`[data-statcol="${c}"]`)?.focus(); }
  else if ("clear" in d) { clearFilters(); render(); }
  else if (d.view) { data.view = d.view; save(false); renderList(); }
  else if (d.sort) { ui.dir = ui.sort === d.sort ? -ui.dir : 1; ui.sort = d.sort; renderList(); $(`[data-sort="${d.sort}"]`)?.focus(); }
  else if (d.fstars) { toggle("stars", d.fstars); $(`[data-fstars="${d.fstars}"]`)?.focus(); }
  else if (d.fpos) { toggle("pos", d.fpos); $(`[data-fpos="${d.fpos}"]`)?.focus(); }
  else if (d.fstate) {
    const dlg = $("#mapDialog"), from = t.closest("#bigMap") ? "#map" : "#" + t.closest("[id]").id, chip = t.tagName === "BUTTON" ? "button" : "path";
    if (dlg.open) dlg.close();
    toggle("state", d.fstate); ($(`${from} ${chip}[data-fstate="${d.fstate}"]`) || $("#mapBig")).focus({ preventScroll: true });
    if (from === "#map" && t.isConnected === false && dlg.returnTo) { dlg.returnTo = false; $("#rosterTitle").parentElement.scrollIntoView(); }
  }
});
$("#addBtn").addEventListener("click", () => openForm());
$("#programBtn").addEventListener("click", () => openProgram());
$("#q").addEventListener("input", e => { ui.q = e.target.value; renderList(); });
$("#fClass").addEventListener("change", e => { ui.cls = e.target.value; render(); });
$("#fSrc").addEventListener("change", e => { ui.src = e.target.value; render(); });
$("#fPos").addEventListener("change", e => {
  ui.pos = e.target.value;
  const pos = ui.pos.startsWith("g:") ? POSITION_GROUPS.find(g => g[0] === ui.pos.slice(2))[1][0] : ui.pos;
  if (pos) Object.assign(ui.stat, { group: POSITION_STATS[pos][0], col: POSITION_STATS[pos][0] === "passing" ? 3 : 1, dir: 1 });
  render();
});
$("#list").addEventListener("change", e => {
  if (e.target.id === "stGroup") Object.assign(ui.stat, { group: e.target.value, col: e.target.value === "passing" ? 3 : 1, dir: 1 });
  else if (e.target.id === "stSeason") ui.stat.season = e.target.value;
  else return;
  renderList(); $("#" + e.target.id)?.focus();
});
// Enter or space picks a state, and hovering names it.
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".usa [tabindex]")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
for (const box of [$("#map"), $("#bigMap")]) {
  box.addEventListener("pointermove", e => {
    const tip = $(".tip", box), k = e.target.dataset?.fstate; if (!tip) return;
    tip.hidden = !k || e.target.tagName !== "path"; if (tip.hidden) return;
    const n = usCounts[k] || 0, r = box.getBoundingClientRect();
    tip.innerHTML = `<b>${STATES[k]}</b> ${n ? `${n} ${n === 1 ? "recruit" : "recruits"}` : "nobody yet"}`;
    tip.style.left = Math.max(0, Math.min(r.width - tip.offsetWidth, e.clientX - r.left - tip.offsetWidth / 2)) + "px"; tip.style.top = e.clientY - r.top - tip.offsetHeight - 14 + "px";
  });
  box.addEventListener("pointerleave", () => { const tip = $(".tip", box); if (tip) tip.hidden = true; });
}
$("#mapBig").addEventListener("click", () => { $("#mapDialog").showModal(); $("#mapDialog").returnTo = true; render(); });
$("#snooze").addEventListener("click", () => { data.snooze = Date.now() + 7 * DAY; save(false); renderReminder(); });
$("#remindBackup").addEventListener("click", () => $("#exportBtn").click());
// Scrolling the page shouldn't change a number you just typed.
document.addEventListener("wheel", e => { if (e.target === document.activeElement && e.target.type === "number") e.target.blur(); }, { passive: true });
$("#fStars").addEventListener("change", e => { ui.stars = e.target.value; render(); });
$("#leadSeason").addEventListener("change", e => { ui.lead = e.target.value; renderLeaders(inClass()); });
$("#sort").addEventListener("change", e => { ui.sort = e.target.value; ui.dir = 1; renderList(); });
