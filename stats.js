// What gets tracked, and the math that turns games into seasons and careers.
// Each stat: key: [label in forms, options]. "max" keeps the best instead of adding. "half" allows .5. "neg" allows below zero.
const STAT_GROUPS = {
  passing: { name: "Passing", stats: {
    pCmp: ["Completions"], pAtt: ["Attempts"], pYds: ["Passing yards", "neg"], pTD: ["Passing TDs"], pInt: ["Interceptions thrown"], pSck: ["Times sacked"], pLng: ["Longest pass", "max neg"] } },
  rushing: { name: "Rushing", stats: {
    rCar: ["Carries"], rYds: ["Rushing yards", "neg"], rTD: ["Rushing TDs"], rLng: ["Longest run", "max neg"], rBtk: ["Broken tackles"], rFum: ["Fumbles"] } },
  receiving: { name: "Receiving", stats: {
    cRec: ["Catches"], cYds: ["Receiving yards", "neg"], cTD: ["Receiving TDs"], cLng: ["Longest catch", "max neg"], cYac: ["Yards after catch", "neg"], cDrp: ["Drops"] } },
  blocking: { name: "Blocking", stats: { bPan: ["Pancakes"], bSck: ["Sacks allowed"] } },
  defense: { name: "Defense", stats: {
    dSolo: ["Solo tackles"], dAst: ["Assisted tackles"], dTfl: ["Tackles for loss", "half"], dSck: ["Sacks", "half"], dInt: ["Interceptions"], dIntY: ["Interception yards", "neg"], dPd: ["Passes broken up"], dFF: ["Forced fumbles"], dFR: ["Fumble recoveries"], dTD: ["Defensive TDs"], dSaf: ["Safeties"] } },
  kicking: { name: "Kicking", stats: {
    kFgm: ["Field goals made"], kFga: ["Field goals tried"], kLng: ["Longest field goal", "max"], kXpm: ["Extra points made"], kXpa: ["Extra points tried"] } },
  punting: { name: "Punting", stats: {
    uNum: ["Punts"], uYds: ["Punt yards"], uLng: ["Longest punt", "max"], uIn: ["Inside the 20"], uTb: ["Touchbacks"] } },
  returns: { name: "Returns", stats: {
    tKr: ["Kick returns"], tKrY: ["Kick return yards", "neg"], tKrTD: ["Kick return TDs"], tPr: ["Punt returns"], tPrY: ["Punt return yards", "neg"], tPrTD: ["Punt return TDs"] } },
};
const STATS = Object.assign({}, ...Object.values(STAT_GROUPS).map(g => g.stats));
const statIs = (k, flag) => (STATS[k][1] || "").split(" ").includes(flag);

// Which groups belong to each position. Everything else stays one click away in the form.
const POSITION_STATS = {
  QB: ["passing", "rushing"], HB: ["rushing", "receiving"], FB: ["rushing", "receiving", "blocking"], WR: ["receiving"], TE: ["receiving", "blocking"],
  LT: ["blocking"], LG: ["blocking"], C: ["blocking"], RG: ["blocking"], RT: ["blocking"],
  LEDG: ["defense"], REDG: ["defense"], DT: ["defense"], SAM: ["defense"], MIKE: ["defense"], WILL: ["defense"], CB: ["defense"], FS: ["defense"], SS: ["defense"],
  K: ["kicking"], P: ["punting"], ATH: ["rushing", "receiving", "defense"],
};
const GAME_TYPES = ["Regular season", "Conference championship", "Bowl game", "Playoff", "National championship"];

/* ---------- math ---------- */
const fmt = (n, d = 0) => Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const whole = n => fmt(n, n % 1 ? 1 : 0);
const per = (a, b, d = 1, mult = 1) => b ? fmt(a / b * mult, d) : "–";
const tackles = s => (s.dSolo || 0) + (s.dAst || 0);
// NCAA passing efficiency
const passerRating = s => s.pAtt ? (8.4 * (s.pYds || 0) + 330 * (s.pTD || 0) + 100 * (s.pCmp || 0) - 200 * (s.pInt || 0)) / s.pAtt : null;

function addStats(list) {
  const out = {};
  for (const s of list) for (const k in s) out[k] = statIs(k, "max") ? (k in out ? Math.max(out[k], s[k]) : s[k]) : (out[k] || 0) + s[k];
  return out;
}

// Table columns: [short header, full name, value]
const raw = (h, k) => [h, STATS[k][0], s => whole(s[k] || 0)];
const longest = (h, k) => [h, STATS[k][0], s => k in s ? whole(s[k]) : "–"];
const COLUMNS = {
  passing: [["C/A", "Completions and attempts", s => `${s.pCmp || 0}/${s.pAtt || 0}`], ["Pct", "Completion percentage", s => per(s.pCmp || 0, s.pAtt, 1, 100)], raw("Yds", "pYds"), ["Y/A", "Yards per attempt", s => per(s.pYds || 0, s.pAtt)], raw("TD", "pTD"), raw("INT", "pInt"), raw("Sck", "pSck"), longest("Lng", "pLng"), ["Rtg", "Passer rating", s => passerRating(s) == null ? "–" : fmt(passerRating(s), 1)]],
  rushing: [raw("Car", "rCar"), raw("Yds", "rYds"), ["Avg", "Yards per carry", s => per(s.rYds || 0, s.rCar)], raw("TD", "rTD"), longest("Lng", "rLng"), raw("BTk", "rBtk"), raw("Fum", "rFum")],
  receiving: [raw("Rec", "cRec"), raw("Yds", "cYds"), ["Avg", "Yards per catch", s => per(s.cYds || 0, s.cRec)], raw("TD", "cTD"), longest("Lng", "cLng"), raw("YAC", "cYac"), raw("Drp", "cDrp")],
  blocking: [raw("Pan", "bPan"), raw("SkA", "bSck")],
  defense: [["Tkl", "Total tackles", s => whole(tackles(s))], raw("Solo", "dSolo"), raw("Ast", "dAst"), raw("TFL", "dTfl"), raw("Sck", "dSck"), raw("INT", "dInt"), raw("IntY", "dIntY"), raw("PBU", "dPd"), raw("FF", "dFF"), raw("FR", "dFR"), raw("TD", "dTD"), raw("Saf", "dSaf")],
  kicking: [["FG", "Field goals made and tried", s => `${s.kFgm || 0}/${s.kFga || 0}`], ["Pct", "Field goal percentage", s => per(s.kFgm || 0, s.kFga, 1, 100)], longest("Lng", "kLng"), ["XP", "Extra points made and tried", s => `${s.kXpm || 0}/${s.kXpa || 0}`], ["Pts", "Points", s => whole((s.kFgm || 0) * 3 + (s.kXpm || 0))]],
  punting: [raw("Punts", "uNum"), raw("Yds", "uYds"), ["Avg", "Yards per punt", s => per(s.uYds || 0, s.uNum)], longest("Lng", "uLng"), raw("In20", "uIn"), raw("TB", "uTb")],
  returns: [raw("KR", "tKr"), raw("Yds", "tKrY"), ["Avg", "Yards per kick return", s => per(s.tKrY || 0, s.tKr)], raw("TD", "tKrTD"), raw("PR", "tPr"), raw("Yds", "tPrY"), ["Avg", "Yards per punt return", s => per(s.tPrY || 0, s.tPr)], raw("TD", "tPrTD")],
};

// The big numbers: [label, value from stats, games played]
const HEADLINES = {
  passing: [["Passing yards", s => whole(s.pYds || 0)], ["Passing TDs", s => whole(s.pTD || 0)], ["Interceptions thrown", s => whole(s.pInt || 0)], ["Passer rating", s => passerRating(s) == null ? "–" : fmt(passerRating(s), 1)]],
  rushing: [["Rushing yards", s => whole(s.rYds || 0)], ["Rushing TDs", s => whole(s.rTD || 0)], ["Yards per carry", s => per(s.rYds || 0, s.rCar)], ["Rushing yards per game", (s, g) => per(s.rYds || 0, g)]],
  receiving: [["Receiving yards", s => whole(s.cYds || 0)], ["Receiving TDs", s => whole(s.cTD || 0)], ["Catches", s => whole(s.cRec || 0)], ["Receiving yards per game", (s, g) => per(s.cYds || 0, g)]],
  blocking: [["Pancakes", s => whole(s.bPan || 0)], ["Sacks allowed", s => whole(s.bSck || 0)], ["Pancakes per game", (s, g) => per(s.bPan || 0, g)]],
  defense: [["Tackles", s => whole(tackles(s))], ["Sacks", s => whole(s.dSck || 0)], ["Interceptions", s => whole(s.dInt || 0)], ["Tackles for loss", s => whole(s.dTfl || 0)]],
  kicking: [["Field goals made", s => whole(s.kFgm || 0)], ["Field goal percentage", s => s.kFga ? per(s.kFgm || 0, s.kFga, 1, 100) + "%" : "–"], ["Longest field goal", s => "kLng" in s ? whole(s.kLng) : "–"], ["Points", s => whole((s.kFgm || 0) * 3 + (s.kXpm || 0))]],
  punting: [["Punts", s => whole(s.uNum || 0)], ["Yards per punt", s => per(s.uYds || 0, s.uNum)], ["Longest punt", s => "uLng" in s ? whole(s.uLng) : "–"], ["Inside the 20", s => whole(s.uIn || 0)]],
};
const HEADLINE_MIX = { QB: [["passing", 4], ["rushing", 1]], HB: [["rushing", 3], ["receiving", 1]], FB: [["rushing", 2], ["receiving", 1], ["blocking", 1]], TE: [["receiving", 4], ["blocking", 1]], ATH: [["rushing", 2], ["receiving", 2], ["defense", 1]] };
const headlines = pos => (HEADLINE_MIX[pos] || POSITION_STATS[pos].map(g => [g, 4])).flatMap(([g, n]) => HEADLINES[g].slice(0, n));

// Best single games worth showing
const HIGHS = {
  passing: [["Passing yards", s => s.pYds], ["Passing TDs", s => s.pTD], ["Completions", s => s.pCmp]],
  rushing: [["Rushing yards", s => s.rYds], ["Rushing TDs", s => s.rTD]],
  receiving: [["Receiving yards", s => s.cYds], ["Catches", s => s.cRec], ["Receiving TDs", s => s.cTD]],
  blocking: [["Pancakes", s => s.bPan]],
  defense: [["Tackles", tackles], ["Sacks", s => s.dSck], ["Tackles for loss", s => s.dTfl], ["Interceptions", s => s.dInt], ["Passes broken up", s => s.dPd]],
  kicking: [["Field goals made", s => s.kFgm], ["Longest field goal", s => s.kLng]],
  punting: [["Longest punt", s => s.uLng], ["Inside the 20", s => s.uIn]],
  returns: [["Kick return yards", s => s.tKrY], ["Punt return yards", s => s.tPrY]],
};
const LEADERS = [["Passing yards", s => s.pYds], ["Rushing yards", s => s.rYds], ["Receiving yards", s => s.cYds], ["Touchdowns scored", s => (s.rTD || 0) + (s.cTD || 0) + (s.dTD || 0) + (s.tKrTD || 0) + (s.tPrTD || 0)], ["Tackles", tackles], ["Sacks", s => s.dSck], ["Interceptions", s => s.dInt], ["Pancakes", s => s.bPan], ["Field goals", s => s.kFgm]];

/* ---------- a recruit's numbers ---------- */
let gameIndex = { list: null, n: 0, map: null };
function gameById(id) {
  if (gameIndex.list !== data.games || gameIndex.n !== data.games.length) gameIndex = { list: data.games, n: data.games.length, map: new Map(data.games.map(g => [g.id, g])) };
  return gameIndex.map.get(id);
}
const gameOrder = (a, b) => a.season - b.season || GAME_TYPES.indexOf(a.type) - GAME_TYPES.indexOf(b.type) || (a.week ?? 99) - (b.week ?? 99);
const gameLog = (r, season) => r.games.map(l => ({ line: l, game: gameById(l.game) })).filter(x => x.game && (season == null || x.game.season === season)).sort((a, b) => gameOrder(a.game, b.game));
const seasonsOf = r => [...new Set([...gameLog(r).map(x => x.game.season), ...Object.keys(r.seasons).filter(y => r.seasons[y].totals).map(Number)])].sort((a, b) => a - b);
// Typed-in season totals win over the sum of that season's games, so nothing counts twice.
function seasonStats(r, y) {
  const typed = r.seasons[y]?.totals;
  if (typed) return { stats: typed, gp: r.seasons[y].gp || 0, typed: true };
  const log = gameLog(r, y);
  return { stats: addStats(log.map(x => x.line.stats)), gp: log.length, typed: false };
}
function careerStats(r) {
  const all = seasonsOf(r).map(y => seasonStats(r, y));
  return { stats: addStats(all.map(s => s.stats)), gp: all.reduce((n, s) => n + s.gp, 0), seasons: all.length };
}
// The position's own groups, plus any other group with numbers in it.
function groupsFor(r, statList) {
  const used = g => statList.some(s => Object.keys(STAT_GROUPS[g].stats).some(k => s[k]));
  const main = POSITION_STATS[r.pos];
  return [...main, ...Object.keys(STAT_GROUPS).filter(g => !main.includes(g) && used(g))];
}

/* ---------- program-wide numbers ---------- */
// Short column names for the whole-game entry screen
const SHORT = { pCmp: "Cmp", pAtt: "Att", pYds: "Yds", pTD: "TD", pInt: "INT", pSck: "Sck", pLng: "Lng", rCar: "Car", rYds: "Yds", rTD: "TD", rLng: "Lng", rBtk: "BTk", rFum: "Fum", cRec: "Rec", cYds: "Yds", cTD: "TD", cLng: "Lng", cYac: "YAC", cDrp: "Drp", bPan: "Pan", bSck: "SkA", dSolo: "Solo", dAst: "Ast", dTfl: "TFL", dSck: "Sck", dInt: "INT", dIntY: "IntY", dPd: "PBU", dFF: "FF", dFR: "FR", dTD: "TD", dSaf: "Saf", kFgm: "FGM", kFga: "FGA", kLng: "Lng", kXpm: "XPM", kXpa: "XPA", uNum: "Punts", uYds: "Yds", uLng: "Lng", uIn: "In20", uTb: "TB", tKr: "KR", tKrY: "Yds", tKrTD: "TD", tPr: "PR", tPrY: "PR yds", tPrTD: "PR TD" };
const key = k => s => s[k];
// The record book. "long" records are one play, so they have no season or career version.
const RECORDS = [
  ["Passing", [["Passing yards", key("pYds")], ["Passing TDs", key("pTD")], ["Completions", key("pCmp")], ["Longest pass", key("pLng"), "long"]]],
  ["Rushing", [["Rushing yards", key("rYds")], ["Rushing TDs", key("rTD")], ["Carries", key("rCar")], ["Longest run", key("rLng"), "long"]]],
  ["Receiving", [["Receiving yards", key("cYds")], ["Receiving TDs", key("cTD")], ["Catches", key("cRec")], ["Longest catch", key("cLng"), "long"]]],
  ["Blocking", [["Pancakes", key("bPan")]]],
  ["Defense", [["Tackles", tackles], ["Tackles for loss", key("dTfl")], ["Sacks", key("dSck")], ["Interceptions", key("dInt")], ["Passes broken up", key("dPd")], ["Forced fumbles", key("dFF")], ["Defensive TDs", key("dTD")]]],
  ["Kicking and punting", [["Field goals made", key("kFgm")], ["Longest field goal", key("kLng"), "long"], ["Punts inside the 20", key("uIn")], ["Longest punt", key("uLng"), "long"]]],
  ["Returns", [["Kick return yards", key("tKrY")], ["Kick return TDs", key("tKrTD")], ["Punt return yards", key("tPrY")], ["Punt return TDs", key("tPrTD")]]],
];
function recordBook() {
  const lines = data.recruits.flatMap(r => gameLog(r).map(x => ({ r, s: x.line.stats, game: x.game }))).sort((a, b) => gameOrder(a.game, b.game));
  const seasons = data.recruits.flatMap(r => seasonsOf(r).map(y => ({ r, s: seasonStats(r, y).stats, year: y }))).sort((a, b) => a.year - b.year);
  const careers = data.recruits.map(r => ({ r, s: careerStats(r).stats }));
  const best = (list, f) => { let top = null; for (const x of list) { const v = f(x.s) || 0; if (v > 0 && (!top || v > top.v)) top = { ...x, v }; } return top; };
  return RECORDS.map(([group, rows]) => [group, rows.map(([label, f, long]) => {
    if (!long) return { label, game: best(lines, f), season: best(seasons, f), career: best(careers, f) };
    const g = best(lines, f), s = best(seasons, f);
    return { label, long: true, game: s && (!g || s.v > g.v) ? s : g };
  })]);
}
// Records that changed hands. Adding to your own season or career record isn't news.
function brokenRecords(before, after) {
  const out = [];
  if (data.games.length <= 5) return out; // the first few games would set a record every time
  after.forEach(([, rows], i) => rows.forEach((row, j) => {
    for (const level of ["game", "season", "career"]) {
      const was = before[i][1][j][level], now = row[level];
      if (was && now && now.v > was.v && (level === "game" || now.r.id !== was.r.id)) out.push({ label: row.label, level: row.long ? "" : { game: "Single-game", season: "Season", career: "Career" }[level], now, was });
    }
  }));
  return out;
}
const programSeasons = () => [...new Set([...data.games.map(g => g.season), ...data.recruits.flatMap(seasonsOf), data.program.season])].sort((a, b) => b - a);
const tally = games => ({ w: games.filter(g => g.us != null && g.them != null && g.us > g.them).length, l: games.filter(g => g.us != null && g.them != null && g.us < g.them).length });

/* ---------- overall by season ---------- */
const ovrYears = r => Object.keys(r.seasons).map(Number).filter(y => r.seasons[y].ovr != null).sort((a, b) => a - b);
const growth = r => r.startOvr != null && r.ovr != null && ovrYears(r).length ? r.ovr - r.startOvr : null;
const plus = n => n > 0 ? "+" + n : n < 0 ? "−" + -n : "0";
function setOvr(r, y, v) {
  if (v == null) { if (r.seasons[y]) r.seasons[y].ovr = null; }
  else {
    if (r.startOvr == null) r.startOvr = r.ovr; // what they were when you added them
    (r.seasons[y] ||= { year: "" }).ovr = v;
  }
  const last = ovrYears(r).at(-1);
  if (last) r.ovr = r.seasons[last].ovr;
}
// Change going into season y, from the season before it (or from signing)
function jump(r, y) {
  const now = r.seasons[y]?.ovr; if (now == null) return null;
  const prev = ovrYears(r).filter(v => v < y).at(-1), from = prev ? r.seasons[prev].ovr : r.startOvr;
  return from == null ? null : now - from;
}
