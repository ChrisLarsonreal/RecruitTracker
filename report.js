"use strict";
/* ---------- who stood out in a game ---------- */
function gameLines() { const m = {}; data.recruits.forEach(r => r.games.forEach(x => (m[x.game] ||= []).push([r, x.stats]))); return m; }
const impact = s => (s.pYds || 0) / 25 + (s.pTD || 0) * 4 - (s.pInt || 0) * 2 + ((s.rYds || 0) + (s.cYds || 0)) / 10 + ((s.rTD || 0) + (s.cTD || 0) + (s.dTD || 0) + (s.tKrTD || 0) + (s.tPrTD || 0)) * 6 + tackles(s) * .8 + (s.dSck || 0) * 3 + (s.dInt || 0) * 5 + (s.dFF || 0) * 3 + (s.kFgm || 0) * 2;
function topPerformer(g, lines) {
  const best = (lines[g.id] || []).map(([r, s]) => [r, s, impact(s)]).sort((a, b) => b[2] - a[2])[0];
  if (!best || best[2] <= 0) return "–";
  const line = headlines(best[0].pos).slice(0, 2).map(([lab, f]) => [f(best[1], 1), lab.toLowerCase().replace(/tds/, "TDs")]).filter(x => !["–", "0"].includes(x[0])).map(([v, lab]) => `${v} ${v === "1" ? lab.replace(/(yard|TD|tackle|sack|goal|punt)s/, "$1") : lab}`).join(", ");
  return `<a class="link" href="${playerLink(best[0])}">${esc(fullName(best[0]))}</a>${line ? ` <span class="soft">${line}</span>` : ""}`;
}

/* ---------- career score ---------- */
// Up to 70 points from overall and production, up to 30 from awards and the draft.
// CAREER is about what a standout three-year starter adds up to at each position. Change these to grade tougher or easier.
const CAREER = { QB: 800, HB: 500, FB: 120, WR: 380, TE: 240, LT: 150, LG: 150, C: 150, RG: 150, RT: 150, LEDG: 220, REDG: 220, DT: 200, SAM: 300, MIKE: 300, WILL: 300, CB: 220, FS: 240, SS: 240, K: 200, P: 130, ATH: 300 };
const careerWork = s => impact(s) + (s.bPan || 0) - (s.bSck || 0) * 2 + (s.kXpm || 0) / 2 + (s.uNum || 0) / 2 + (s.uIn || 0) * 2;
const EXPECTED = { 5: 60, 4: 46, 3: 30, 2: 18, 1: 10 };
const DRAFT_POINTS = { 1: 25, 2: 20, 3: 16, 4: 12, 5: 10, 6: 8, 7: 6 };
const awardPoints = n => /heisman/i.test(n) ? 25 : /first-team all-american/i.test(n) ? 20 : /second-team all-american/i.test(n) ? 14 : /first-team all-conference|player of the year/i.test(n) ? 10 : /second-team all-conference|freshman/i.test(n) ? 6 : /^(national|conference) champion$/i.test(n) ? 0 : AWARDS.includes(n) ? 15 : 5;
const latestSeason = () => Math.max(0, ...data.games.map(g => g.season), ...data.recruits.flatMap(r => [...seasonsOf(r), ...ovrYears(r), r.leftYear || 0]));
const clamp1 = v => Math.min(1, Math.max(0, v));
// null until there's enough to go on
function careerScore(r, latest = latestSeason()) {
  const gone = !onTeam(r), in_ = latest - (joinYear(r) || latest) + 1;
  if (!gone && in_ < 2) return null;
  const part = gone ? 1 : Math.min(1, in_ / 3); // how much of a career they've had
  const c = careerStats(r), s = c.stats, parts = [];
  if (r.ovr != null) parts.push(clamp1((Math.max(r.ovr, ...ovrYears(r).map(y => r.seasons[y].ovr)) - 70) / 25));
  if (c.gp || Object.keys(s).length) parts.push(clamp1(careerWork(s) / (CAREER[r.pos] * part)));
  const bonus = Math.min(30, r.awards.reduce((n, a) => n + awardPoints(a.name), 0) + (r.status === "drafted" ? DRAFT_POINTS[r.draft.round] ?? 8 : 0));
  if (!parts.length && !bonus) return null;
  const base = parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length * 70 : 35;
  const score = Math.round(Math.min(100, (base + bonus) / (.5 + .5 * part)));
  const diff = r.stars ? score - EXPECTED[r.stars] : null;
  const verdict = diff == null ? "" : diff >= 15 ? (r.stars <= 3 ? "Diamond in the rough" : "Superstar") : diff >= 5 ? "Better than expected" : diff > -10 ? "About as expected" : diff <= -20 && (gone || in_ >= 3) && (r.ovr ?? 0) < 88 ? "Bust" : "Below expectations";
  return { score, diff, verdict };
}
const grade = n => n >= 55 ? "A" : n >= 43 ? "B" : n >= 31 ? "C" : n >= 20 ? "D" : "F";
const mean = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
function verdictSection(r) {
  const s = careerScore(r);
  return s ? `<section><h2>Career score</h2><p class="big-ovr">${s.score}</p>${s.verdict ? `<p><b>${s.verdict}</b> for a ${["", "one", "two", "three", "four", "five"][r.stars]}-star.</p>` : ""}<a class="link" href="${classLink(r)}">${isTransfer(r) ? "See their transfer class" : "See their class"}</a></section>` : "";
}

const isTransfer = r => r.source === SOURCES[1];
const classLink = r => "#classes" + (isTransfer(r) ? "/transfers" : "") + (joinYear(r) ? "/" + joinYear(r) : "");
function classesPage({ year, transfers }) {
  // Transfers get their own report card: only players you brought in, split by how they got here
  const signed = data.recruits.filter(r => r.source !== HERE && isTransfer(r) === !!transfers), base = transfers ? "classes/transfers" : "classes";
  const word = transfers ? "transfers" : "recruits", Word = transfers ? "Transfers" : "Recruits", nT = data.recruits.filter(isTransfer).length, nR = data.recruits.filter(r => r.source !== HERE && !isTransfer(r)).length;
  const tabs = `<nav class="tabs report-tabs" aria-label="Report card for"><a href="#classes" ${transfers ? "" : 'aria-current="page"'}>Recruits <span>${nR}</span></a><a href="#classes/transfers" ${transfers ? 'aria-current="page"' : ""}>Transfers <span>${nT}</span></a></nav>`;
  const latest = latestSeason(), years = [...new Set(signed.map(joinYear).filter(Boolean))].sort((a, b) => b - a), sc = new Map(signed.map(r => [r, careerScore(r, latest)]));
  const sum = rs => { const done = rs.filter(r => sc.get(r)), g = rs.map(growth).filter(v => v != null); return { rs, done, stars: mean(rs.map(r => r.stars).filter(Boolean)), growth: mean(g), drafted: rs.filter(r => r.status === "drafted").length, first: rs.filter(r => r.status === "drafted" && r.draft.round === 1).length, awards: rs.reduce((n, r) => n + ownAwards(r).length, 0), score: mean(done.map(r => sc.get(r).score)) }; };
  const classes = years.map(y => ({ y, ...sum(signed.filter(r => joinYear(r) === y)) })), ranked = classes.filter(c => c.done.length >= 3).sort((a, b) => b.score - a.score);
  const num1 = (v, d = 1) => v == null ? "–" : fmt(v, d), mark = c => c.done.length >= 3 ? `<span class="grade g${grade(c.score)}">${grade(c.score)}</span>` : `<span class="soft">Too early</span>`;
  if (!classes.length) return subHero("Report card", transfers ? "How your transfer portal hauls turned out." : "How your high school recruiting classes turned out.") + `<main class="wrap page">${tabs}<div class="empty"><h2>No ${transfers ? "transfers" : "classes"} yet</h2><p>${transfers ? "Add players from the transfer portal and they’re graded here by the year they joined." : "Add recruits with a recruiting class and their grades build up here as they play."}</p></div></main>`;
  const pick = classes.find(c => c.y === year) || ranked[0] || classes.at(-1);
  const who = (title, hint, list) => `<section class="sec"><h2>${title}</h2>${list.length ? `<ul class="highs">${list.map(r => { const s = sc.get(r); return `<li><a class="link" href="${playerLink(r)}">${esc(fullName(r))}</a><b>${s.score}</b><small>${r.stars}-star ${esc(r.pos)}, ${joinYear(r) ? joinYear(r) + (transfers ? " transfer" : " class") : "no class"}. ${esc(ownAwards(r).length ? awardList({ awards: ownAwards(r) })[0][0] : r.status === "drafted" ? statusText(r) : r.ovr != null ? `${r.ovr} overall` : s.verdict)}.</small></li>`; }).join("")}</ul>` : `<p class="hint">${hint}</p>`}</section>`;
  const rated = signed.filter(r => sc.get(r)?.verdict), gems = rated.filter(r => r.stars <= 3 && sc.get(r).diff >= 15).sort((a, b) => sc.get(b).diff - sc.get(a).diff).slice(0, 6), busts = rated.filter(r => sc.get(r).verdict === "Bust").sort((a, b) => sc.get(a).diff - sc.get(b).diff).slice(0, 6), best = rated.filter(r => r.stars >= 4 && sc.get(r).diff >= 15).sort((a, b) => sc.get(b).score - sc.get(a).score).slice(0, 6);
  const head = hs => `<thead><tr>${hs.map(([h, n]) => `<th scope="col" class="plain${n ? " n" : ""}">${h}</th>`).join("")}</tr></thead>`;
  const members = [...pick.rs].sort((a, b) => (sc.get(b)?.score ?? -1) - (sc.get(a)?.score ?? -1) || SORTS.stars(a, b));
  return subHero("Report card", ranked.length ? `${transfers ? `Your ${ranked[0].y} transfers are` : `The ${ranked[0].y} class is`} your best so far, with an average career score of ${fmt(ranked[0].score, 0)}.` : `${transfers ? "Each year’s transfers get" : "Classes get"} a grade once at least three ${word} have been around for a second season.`) + `<main class="wrap page">${tabs}
    <section class="sec"><h2>${transfers ? "Transfer grades" : "Class grades"}</h2><div class="table-wrap" tabindex="0" role="region" aria-label="${transfers ? "Transfer" : "Class"} grades"><table class="pin">${head([[transfers ? "Year" : "Class"], ["Grade"], ["Score", 1], [Word, 1], ["Avg. stars", 1], ["Avg. growth", 1], ["Drafted", 1], ["First round", 1], ["Awards", 1]])}<tbody>${classes.map(c => `<tr class="${c === pick ? "sel" : ""}" data-go="${base}/${c.y}"><th scope="row"><a class="link" href="#${base}/${c.y}" ${c === pick ? 'aria-current="true"' : ""}>${c.y}</a></th><td>${mark(c)}</td><td class="n">${c.done.length >= 3 ? fmt(c.score, 0) : "–"}</td><td class="n">${c.rs.length}</td><td class="n">${num1(c.stars, 2)}</td><td class="n">${c.growth == null ? "–" : plus(Math.round(c.growth))}</td><td class="n">${c.drafted}</td><td class="n">${c.first}</td><td class="n">${c.awards}</td></tr>`).join("")}</tbody></table></div></section>
    <div class="trio">${who("Diamonds in the rough", "Three-stars and below who far outplay their rating land here.", gems)}${who("Superstars", "Four and five-stars who beat even the high expectations land here.", best)}${who("Busts", "Nobody has busted yet.", busts)}</div>
    <section class="sec"><div class="sec-head"><h2>${pick.y} ${transfers ? "transfers" : "class"}</h2></div><div class="table-wrap" tabindex="0" role="region" aria-label="${pick.y} ${transfers ? "transfers" : "class"}"><table class="pin">${head([["Name"], ["Pos"], ["Stars"], ["Signed", 1], ["Now", 1], ["Score", 1], ["How they turned out"], ["Status"]])}<tbody>${members.map(r => { const s = sc.get(r); return `<tr data-open="${esc(r.id)}"><th scope="row"><a class="link" href="${playerLink(r)}">${esc(fullName(r))}</a></th><td><b>${r.pos}</b></td><td>${stars(r.stars)}</td><td class="n">${r.startOvr ?? r.ovr ?? "–"}</td><td class="n">${r.ovr ?? "–"}</td><td class="n"><b>${s?.score ?? "–"}</b></td><td>${s ? s.verdict || "–" : `<span class="soft">${onTeam(r) && latest - (joinYear(r) || latest) < 1 ? "Too early" : "Not enough info"}</span>`}</td><td>${esc(onTeam(r) ? r.year : statusText(r))}</td></tr>`; }).join("")}</tbody></table></div></section>
    <section class="sec"><h2>Do the stars matter?</h2><div class="table-wrap" tabindex="0" role="region" aria-label="Results by star rating"><table class="pin">${head([["Rating"], [Word, 1], ["Avg. score", 1], ["Avg. growth", 1], ["Drafted", 1], ["Won an award", 1]])}<tbody>${[5, 4, 3, 2, 1].map(n => { const c = sum(signed.filter(r => r.stars === n)); return c.rs.length ? `<tr><th scope="row">${stars(n)}</th><td class="n">${c.rs.length}</td><td class="n">${c.score == null ? "–" : fmt(c.score, 0)}</td><td class="n">${c.growth == null ? "–" : plus(Math.round(c.growth))}</td><td class="n">${c.drafted} <span class="soft">(${Math.round(c.drafted / c.rs.length * 100)}%)</span></td><td class="n">${c.rs.filter(r => ownAwards(r).length).length}</td></tr>` : ""; }).join("")}</tbody></table></div></section>
    <details class="more how"><summary>How career scores work</summary><p>Scores go from 0 to 100. Overall rating and career stats are worth up to 70 points together, and awards and the draft add up to 30. Stats are judged against a strong three-year starter at the same position. Players still on the team are scored on pace.${transfers ? " Transfers are judged on what they did for you, not at their old school." : ""} Nobody is scored in their first season. It’s a rough guide, so it only knows the stats, overalls, awards and draft picks you’ve entered.</p></details></main>`;
}

/* ---------- opponents ---------- */
function opponentsPage({ opp }) {
  const teams = new Map();
  for (const g of [...data.games].sort(gameOrder)) { const k = g.opp.toLowerCase(); if (!teams.has(k)) teams.set(k, { k, games: [] }); const t = teams.get(k); t.name = g.opp; t.games.push(g); }
  const points = (gs, k) => { const v = gs.filter(g => g.us != null && g.them != null); return v.length ? fmt(mean(v.map(g => g[k])), 1) : "–"; };
  const streak = gs => { const v = gs.filter(g => g.us != null && g.them != null && g.us !== g.them).reverse(); if (!v.length) return "–"; const won = v[0].us > v[0].them, i = v.findIndex(g => (g.us > g.them) !== won); return `${won ? "Won" : "Lost"} ${i < 0 ? v.length : i}`; };
  const rec = gs => { const t = tally(gs); return t.w + t.l ? `${t.w}–${t.l}` : "–"; }, link = t => "#opponents/" + encodeURIComponent(t.name), cur = teams.get(opp);
  if (!cur) {
    const list = [...teams.values()].sort((a, b) => b.games.length - a.games.length || a.name.localeCompare(b.name));
    return subHero("Opponents", (t => `Your history against every team you’ve played.${t.w + t.l ? ` You’re ${t.w}–${t.l} against ranked teams.` : ""}`)(tally(data.games.filter(g => g.themRank)))) + `<main class="wrap page">${list.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="Opponents"><table class="pin"><thead><tr>${["Team", "Games", "Record", "Streak", "Avg. scored", "Avg. allowed", "Last game"].map(h => `<th scope="col" class="plain">${h}</th>`).join("")}</tr></thead><tbody>${list.map(t => { const g = t.games.at(-1); return `<tr data-go="opponents/${encodeURIComponent(t.name)}"><th scope="row"><a class="link" href="${link(t)}">${esc(t.name)}</a></th><td>${t.games.length}</td><td><b>${rec(t.games)}</b></td><td>${streak(t.games)}</td><td>${points(t.games, "us")}</td><td>${points(t.games, "them")}</td><td>${g.season} <span class="soft">${score(g)}</span></td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty"><h2>No opponents yet</h2><p>Log a game and your record against that team starts here.</p><a class="btn btn-main" href="#game/new">Log a game</a></div>`}</main>`;
  }
  const gs = cur.games, { w, l } = tally(gs), lines = gameLines(), flat = gs.flatMap(g => (lines[g.id] || []).map(([r, s]) => ({ r, s, g })));
  const bests = Object.values(HIGHS).flat().map(([label, f]) => { let b = null; for (const x of flat) { const v = f(x.s) || 0; if (v > 0 && (!b || v > b.v)) b = { ...x, v }; } return b && [label, b]; }).filter(Boolean);
  const verdict = w + l ? (w > l ? `You lead the series ${w}–${l}.` : w < l ? `They lead the series ${l}–${w}.` : `The series is tied ${w}–${l}.`) : "No results logged against them yet.";
  return subHero(esc(cur.name), verdict) + `<main class="wrap"><p class="crumb"><a class="link" href="#opponents">All opponents</a></p>
    <dl class="totals">${[["Record", rec(gs)], ["Current streak", streak(gs)], ["Points per game", points(gs, "us")], ["Points allowed per game", points(gs, "them")]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
    <div class="layout${bests.length ? "" : " solo"}"><div><section class="sec"><div class="sec-head"><h2>Games</h2></div><div class="table-wrap" tabindex="0" role="region" aria-label="Games against ${esc(cur.name)}"><table class="pin"><thead><tr>${["Season", "Game", "Where", "Result", "Their rank", "Your rank", "Top performer"].map(h => `<th scope="col" class="plain">${h}</th>`).join("")}<th scope="col" class="plain"><span class="sr">Edit</span></th></tr></thead><tbody>${[...gs].reverse().map(g => `<tr data-go="box/${encodeURIComponent(g.id)}"><th scope="row"><a class="link" href="#box/${encodeURIComponent(g.id)}">${g.season}</a></th><td class="soft">${esc(when(g))}</td><td>${{ home: "Home", away: "Away", neutral: "Neutral" }[g.site]}</td><td class="${g.us > g.them ? "win" : "loss"}">${score(g)}</td><td>${g.themRank ? "#" + g.themRank : "–"}</td><td>${g.usRank ? "#" + g.usRank : "–"}</td><td>${topPerformer(g, lines)}</td><td class="n"><a class="link" href="#game/${encodeURIComponent(g.id)}" aria-label="Edit ${g.season} ${esc(versus(g))}">Edit</a></td></tr>`).join("")}</tbody></table></div></section></div>
    ${bests.length ? `<aside class="side"><section><h2>Best games against them</h2><ul class="highs">${bests.map(([label, b]) => `<li><span>${label}</span><b>${whole(b.v)}</b><small><a class="link" href="${playerLink(b.r)}">${esc(fullName(b.r))}</a>, ${b.g.season}</small></li>`).join("")}</ul></section></aside>` : ""}</div></main>`;
}

/* ---------- progress chart ---------- */
const chartStats = r => groupsFor(r, seasonsOf(r).map(y => seasonStats(r, y).stats)).flatMap(g => HIGHS[g] || []).filter(([l, f]) => !/^Longest/.test(l) && seasonsOf(r).some(y => f(seasonStats(r, y).stats)));
function chartSpec(r) {
  const years = seasonsOf(r), ys = ovrYears(r), ovr = [...(r.startOvr != null && ys.length ? [{ x: "Signed", v: r.startOvr }] : []), ...ys.map(y => ({ x: String(y), v: r.seasons[y].ovr }))];
  const games = gameLog(r, picked), list = chartStats(r), stats = [...(ovr.length > 1 ? ["Overall"] : []), ...(years.length > 1 || games.length > 1 ? list.map(x => x[0]) : [])];
  if (!stats.length) return null;
  const stat = stats.includes(ui.chart.stat) ? ui.chart.stat : stats[0];
  if (stat === "Overall") return { stats, stat, views: [], kind: "line", points: ovr, title: "Overall" };
  const f = list.find(x => x[0] === stat)[1], views = [...(years.length > 1 ? [["season", "By season"], ["total", "Career total"]] : []), ...(games.length > 1 ? [["game", `By game, ${picked}`]] : [])];
  const view = views.some(v => v[0] === ui.chart.view) ? ui.chart.view : views[0][0]; let run = 0;
  const points = view === "game" ? games.map(({ line, game }) => ({ x: game.type === GAME_TYPES[0] ? (game.week != null ? "Wk " + game.week : "") : { "Conference championship": "Conf", "Bowl game": "Bowl", Playoff: "CFP", "National championship": "Natl" }[game.type], v: f(line.stats) || 0, note: versus(game) })) : years.map(y => { const v = f(seasonStats(r, y).stats) || 0; run += v; return { x: String(y), v: view === "total" ? run : v }; });
  return { stats, stat, views, view, points, kind: view === "total" ? "line" : "bar", title: stat };
}
function progressSection(r) {
  const c = chartSpec(r);
  return c ? `<section class="sec" aria-labelledby="progTitle2"><div class="sec-head"><h2 id="progTitle2">Progress</h2><div class="sec-tools"><label><span class="sr">Stat to chart</span><select id="chartStat">${c.stats.map(s => `<option ${s === c.stat ? "selected" : ""}>${s}</option>`).join("")}</select></label>${c.views.length ? `<label><span class="sr">Chart by</span><select id="chartView">${c.views.map(([k, l]) => `<option value="${k}" ${k === c.view ? "selected" : ""}>${l}</option>`).join("")}</select></label>` : ""}</div></div><div class="chart" id="chart"></div></section>` : "";
}
function niceTicks(lo, hi) {
  const raw = (hi - lo) / 4 || 1, p = 10 ** Math.floor(Math.log10(raw)), step = Math.max([1, 2, 5, 10].find(m => m * p >= raw) * p, hi - lo > 3 ? 1 : .5), out = [];
  for (let v = Math.floor(lo / step) * step; ; v += step) { out.push(+v.toFixed(6)); if (v >= hi) break; }
  return out;
}
let chartSize = null;
function drawProgress(r) {
  chartSize?.disconnect(); chartSize = null;
  const el = $("#chart"), c = el && chartSpec(r);
  if (!c) return;
  const draw = () => {
    const W = el.clientWidth, H = 250, L = 52, R = 18, T = 26, B = 30, vs = c.points.map(p => p.v), n = vs.length; if (W < 120) return;
    const ticks = c.kind === "line" && c.stat === "Overall" ? niceTicks(Math.min(...vs) - 2, Math.min(100, Math.max(...vs) + 2)) : niceTicks(Math.min(0, ...vs), Math.max(1, ...vs)), lo = ticks[0], hi = ticks.at(-1);
    const slot = (W - L - R) / n, x = i => L + slot * (i + .5), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo)), bw = Math.min(24, slot * .6), top = vs.indexOf(Math.max(...vs)), every = Math.ceil(n * 44 / (W - L - R));
    const bar = (v, i) => { if (!v) return ""; const a = y(0), b = y(v), h = Math.abs(a - b), q = Math.min(4, h, bw / 2), l = x(i) - bw / 2, e = l + bw, d = v > 0 ? 1 : -1; return `<path class="mark" d="M${l} ${a}V${b + q * d}Q${l} ${b} ${l + q} ${b}H${e - q}Q${e} ${b} ${e} ${b + q * d}V${a}Z"/>`; };
    const label = i => n <= 6 || i === top || c.kind === "line" && i === n - 1;
    el.innerHTML = `<svg width="${W}" height="${H}" role="group" aria-label="${esc(c.title)} chart">${ticks.map(t => `<line class="grid${t === 0 ? " zero" : ""}" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text class="tick" x="${L - 9}" y="${y(t) + 4}" text-anchor="end">${whole(t)}</text>`).join("")}
      ${c.points.map((p, i) => i % every ? "" : `<text class="tick" x="${x(i)}" y="${H - 8}" text-anchor="middle">${p.x}</text>`).join("")}
      ${c.kind === "bar" ? vs.map(bar).join("") : `<polyline class="line" points="${vs.map((v, i) => `${x(i)},${y(v)}`).join(" ")}"/>${vs.map((v, i) => `<circle class="dot" cx="${x(i)}" cy="${y(v)}" r="5"/>`).join("")}`}
      ${vs.map((v, i) => label(i) ? `<text class="val" x="${x(i)}" y="${v < 0 ? y(v) + 18 : y(v) - 10}" text-anchor="middle">${whole(v)}</text>` : "").join("")}
      ${c.points.map((p, i) => `<rect class="hit" data-i="${i}" tabindex="0" role="img" x="${L + slot * i}" y="${T - 20}" width="${slot}" height="${H - T - B + 20}" aria-label="${esc(`${p.x}${p.note ? " " + p.note : ""}: ${whole(p.v)} ${c.title.toLowerCase()}`)}"/>`).join("")}</svg><div class="tip" hidden></div>`;
    const tip = $(".tip", el), on = e => {
      const i = e.target.dataset?.i; if (i == null) return;
      const p = c.points[i]; tip.innerHTML = `<b>${whole(p.v)}</b> ${esc(c.title.toLowerCase())}<br><span>${esc([p.x, p.note].filter(Boolean).join(", "))}</span>`; tip.hidden = false;
      tip.style.left = Math.min(W - tip.offsetWidth - 4, Math.max(4, x(+i) - tip.offsetWidth / 2)) + "px"; tip.style.top = Math.max(0, y(Math.max(p.v, 0)) - tip.offsetHeight - 30) + "px";
      $$(".hit", el).forEach(h => h.classList.toggle("on", h === e.target));
    }, off = () => { tip.hidden = true; $$(".hit.on", el).forEach(h => h.classList.remove("on")); };
    const svg = $("svg", el); svg.addEventListener("pointerover", on); svg.addEventListener("focusin", on); svg.addEventListener("pointerleave", off); svg.addEventListener("focusout", off);
  };
  draw();
  let w = el.clientWidth;
  chartSize = new ResizeObserver(() => { if (el.clientWidth !== w) { w = el.clientWidth; draw(); } }); chartSize.observe(el);
}
$("#playerView").addEventListener("change", e => {
  const k = { chartStat: "stat", chartView: "view" }[e.target.id]; if (!k) return;
  ui.chart[k] = e.target.value; const y = scrollY; render(); scrollTo(0, y); $("#" + e.target.id)?.focus({ preventScroll: true });
});

/* ---------- player card image ---------- */
async function drawCard(r, scope) {
  const cv = $("#card"), c = cv.getContext("2d"), { primary, secondary, name: school } = data.program, on = inkOn(primary), ink = "#1a2024", soft = "#566069", M = 64, W = 1080;
  try { await Promise.all(["850 80px Archivo", "600 30px Archivo", "80px Graduate"].map(f => document.fonts.load(f))); } catch { /* falls back to a system font */ }
  const text = (t, x, y, size, weight, color, align = "left", max = W) => { c.textAlign = align; c.fillStyle = color; do c.font = `${weight} ${size}px Archivo, system-ui, sans-serif`; while (c.measureText(t).width > max && --size > 12); c.fillText(t, x, y); return size; };
  c.setTransform(1, 0, 0, 1, 0, 0); c.lineJoin = "round"; if ("fontStretch" in c) c.fontStretch = "normal";
  c.fillStyle = primary; c.fillRect(0, 0, W, 1350);
  c.globalAlpha = .6; c.fillStyle = on; c.fillRect(0, 54, W, 14); c.strokeStyle = on; c.lineWidth = 10; c.beginPath(); c.moveTo(516, 170); c.lineTo(516, 56); c.arc(540, 56, 24, Math.PI, 0); c.lineTo(564, 170); c.stroke(); c.globalAlpha = 1;
  const j = jerseyLook(r, { away: true }), k = 3.7; c.setTransform(k, 0, 0, k, 540 - 100 * k, 96);
  c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 40; c.shadowOffsetY = 18; c.fillStyle = j.body; c.fill(new Path2D(JERSEY.body)); c.restore();
  c.fillStyle = j.trim; c.fill(new Path2D(JERSEY.collar)); c.fill(new Path2D(JERSEY.cuffs)); c.strokeStyle = "rgba(0,0,0,.16)"; c.lineWidth = 1.5; c.stroke(new Path2D(JERSEY.seams));
  c.textAlign = "center"; c.font = `${j.nameSize}px Graduate, Rockwell, serif`; c.fillStyle = j.main; c.fillText(j.name, 100, 59);
  c.font = `${j.size}px Graduate, Rockwell, serif`; if (j.outline !== "none") { c.strokeStyle = j.outline; c.lineWidth = 5; c.strokeText(j.big, 100, j.bigY); } c.fillText(j.big, 100, j.bigY);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = "#fff"; c.fillRect(0, 716, W, 634); c.fillStyle = secondary; c.fillRect(0, 702, W, 14);
  if ("fontStretch" in c) c.fontStretch = "expanded"; text(fullName(r), M, 822, 88, 850, ink, "left", W - 2 * M); if ("fontStretch" in c) c.fontStretch = "normal";
  for (let i = 0; i < 5; i++) { c.setTransform(2.3, 0, 0, 2.3, M + i * 48 - 3, 846); c.fillStyle = i < r.stars ? "#e0a100" : "#d5dbdf"; c.fill(new Path2D(starPath)); } c.setTransform(1, 0, 0, 1, 0, 0);
  text([[r.pos, r.arch].filter(Boolean).join(" "), home(r)].filter(Boolean).join(", "), M + 262, 881, 32, 600, ink, "left", W - 2 * M - 262);
  const st = scope ? seasonStats(r, +scope) : careerStats(r), heads = headlines(r.pos).slice(0, 4), cw = (W - 2 * M) / heads.length;
  text(scope ? `${scope} season, ${st.gp} ${st.gp === 1 ? "game" : "games"}` : `Career, ${st.gp} ${st.gp === 1 ? "game" : "games"}`, M, 962, 30, 700, soft);
  c.fillStyle = "#d5dbdf"; c.fillRect(M, 980, W - 2 * M, 3);
  heads.forEach(([label, f], i) => { const x = M + i * cw; text(f(st.stats, st.gp), x, 1062, 72, 800, ink, "left", cw - 24); c.font = "500 27px Archivo, system-ui, sans-serif"; let line = "", y = 1100; for (const w of label.split(" ")) { if (line && c.measureText(line + " " + w).width > cw - 24) { text(line, x, y, 27, 500, soft); line = w; y += 32; } else line = line ? line + " " + w : w; } text(line, x, y, 27, 500, soft, "left", cw - 20); });
  const aw = (scope ? awardList({ awards: r.awards.filter(a => a.season === +scope) }).map(x => x[0]) : awardList(r).map(([n, y]) => n + (y.length ? " " + y.join(", ") : ""))), extra = !scope && !onTeam(r) ? [statusText(r)] : [], shownAw = aw.slice(0, 2), more = aw.length - 2;
  text([...shownAw, ...(more > 0 ? [`${more} more ${more === 1 ? "award" : "awards"}`] : [])].join("; "), M, 1190, 31, 750, ink, "left", W - 2 * M); if (extra.length) text(extra[0], M, aw.length ? 1232 : 1190, 29, 600, soft, "left", W - 2 * M);
  c.fillStyle = primary; c.fillRect(0, 1262, W, 88); text(school || "Recruit Tracker", M, 1319, 40, 800, on, "left", 620); text(r.classYear ? `${r.classYear} class` : "", W - M, 1318, 32, 600, on, "right", 320);
  cv.setAttribute("aria-label", `${fullName(r)} card: ${heads.map(([l, f]) => `${f(st.stats, st.gp)} ${l.toLowerCase()}`).join(", ")}`);
}
function openCard() {
  const r = route();
  $("#cardScope").innerHTML = `<option value="">Career</option>` + seasonsOf(r).reverse().map(y => `<option value="${y}">${y} season</option>`).join("");
  $("#cardCopy").hidden = !(navigator.clipboard?.write && window.ClipboardItem);
  $("#cardShare").hidden = !navigator.canShare?.({ files: [new File([""], "a.png", { type: "image/png" })] });
  $("#cardDialog").showModal(); drawCard(r, "");
}
const cardBlob = () => new Promise((ok, no) => $("#card").toBlob(b => b ? ok(b) : no(), "image/png"));
const cardName = () => fullName(route()).normalize("NFKD").replace(/[^\w ]/g, "").trim().toLowerCase().replace(/ +/g, "-") + "-card.png";
const cardNote = m => { $("#cardDialog").close(); toast(m); };
$("#cardScope").addEventListener("change", e => drawCard(route(), e.target.value));
$("#cardSave").addEventListener("click", async () => { const a = document.createElement("a"), name = cardName(); a.href = URL.createObjectURL(await cardBlob()); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); cardNote("Saved the card image"); });
$("#cardCopy").addEventListener("click", async () => { try { await navigator.clipboard.write([new ClipboardItem({ "image/png": cardBlob() })]); cardNote("Copied. Paste it anywhere."); } catch { cardNote("This browser blocked copying. Use Save image instead."); } });
$("#cardShare").addEventListener("click", async () => { try { await navigator.share({ files: [new File([await cardBlob()], cardName(), { type: "image/png" })] }); } catch { /* closed the share sheet */ } });
