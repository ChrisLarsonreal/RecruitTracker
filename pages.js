"use strict";
/* ---------- moving around ---------- */
history.scrollRestoration = "manual";
let homeScroll = 0;
addEventListener("scroll", () => { if (!$("#homeView").hidden) homeScroll = scrollY; }, { passive: true });
function page() {
  let h; try { h = location.hash.slice(1).split("/").map(decodeURIComponent); } catch { h = []; }
  const find = id => data.recruits.find(r => r.id === id);
  if (!dyn || !h[0]) return { name: "start" };
  if (h[0] === "player" && find(h[1])) return { name: "player", recruit: find(h[1]) };
  if (h[0] === "game" && (h[1] === "new" || gameById(h[1]))) return { name: "game", id: h[1], season: num(h[2], 2000, 2100) };
  if (h[0] === "box" && gameById(h[1])) return { name: "box", id: h[1] };
  if (h[0] === "season") return { name: "season", season: num(h[1], 2000, 2100) || programSeasons()[0] };
  if (h[0] === "classes") { const tr = h[1] === "transfers"; return { name: "classes", transfers: tr, year: num(h[tr ? 2 : 1], 2000, 2100) }; }
  if (h[0] === "opponents") return { name: "opponents", opp: (h[1] || "").toLowerCase() };
  if (h[0] === "records") return { name: "records" };
  if (h[0] === "roster" && data.recruits.length) return { name: "roster" };
  if (h[0] === "newyear" && (data.recruits.length || data.staff.length)) return { name: "newyear" };
  if (h[0] === "signing") return { name: "signing", here: h[1] === "here" };
  if (h[0] === "needs") return { name: "needs" };
  if (h[0] === "goats") return { name: "goats" };
  if (h[0] === "coaches") return { name: "coaches" };
  if (h[0] === "staff") return { name: "staff" };
  if (h[0] === "trophies") return { name: "trophies" };
  if (h[0] === "compare") return { name: "compare", a: find(h[1]), b: find(h[2]) };
  return { name: "home" };
}
const route = () => page().recruit || null;
function goTo(hash) { location.hash = hash; show(); }
const go = id => goTo("player/" + encodeURIComponent(id));
let shown = null;
function show() {
  syncYears(); syncTitles();
  const p = page(), here = location.hash;
  if (shown === here && shown !== null) return render();
  const first = shown === null, back = homeScroll;
  shown = here;
  $("#homeView").hidden = p.name !== "home"; $("#playerView").hidden = p.name !== "player"; $("#pageView").hidden = ["home", "player"].includes(p.name);
  $$("dialog[open]").forEach(d => d.close());
  picked = null; entry = null; rosterSeason = null;
  render();
  scrollTo(0, p.name === "home" ? back : 0);
  if (!first) $({ home: "#programName", player: "#playerName" }[p.name] || "#pageView h1").focus({ preventScroll: true });
}
const moved = () => { if (shown !== location.hash) show(); };
addEventListener("hashchange", moved);
addEventListener("popstate", moved);
function renderNav() {
  const n = page().name, link = (h, l, on) => `<a href="#${h}" ${on ? 'aria-current="page"' : ""}>${l}</a>`;
  // Four sections, each with its own pages on a second row.
  const sections = [["Team", [["team", "Recruits", ["home", "player"]], ["roster", "Update roster", ["roster"]], ["staff", "Staff", ["staff"]], ["compare", "Compare", ["compare"]]]], ["Recruiting", [["needs", "Roster needs", ["needs"]], ["signing", "Add a class", ["signing"]], ["classes", "Report card", ["classes"]]]], ["Season", [["season/" + data.clock.season, "Games", ["season", "game", "box", "newyear"]], ["opponents", "Opponents", ["opponents"]]]], ["History", [["trophies", "Trophy case", ["trophies"]], ["goats", "GOATs", ["goats"]], ["records", "Records", ["records"]], ["coaches", "Past coaches", ["coaches"]]]]];
  const cur = sections.find(s => s[1].some(p => p[2].includes(n)));
  $("#nav").innerHTML = `${link("", "Dynasties").replace("<a ", '<a class="sw" ')}<div class="nav-main">${sections.map(s => link(s[1][0][0], s[0], s === cur)).join("")}</div>${link("game/new", "Log a game", n === "game").replace("<a ", '<a class="log" ')}`;
  $("#subnav").innerHTML = cur ? cur[1].filter(p => p[0] !== "roster" || data.recruits.length).map(p => link(p[0], p[1], p[2].includes(n))).join("") : "";
}
const subHero = (title, text, actions = "") => `<header class="hero sub"><div class="wrap hero-copy"><h1 tabindex="-1">${title}</h1>${text ? `<p class="class-line">${text}</p>` : ""}${actions ? `<div class="hero-actions">${actions}</div>` : ""}</div></header>`;
function renderPage(p) {
  const el = $("#pageView");
  el.innerHTML = { start: startPage, box: boxPage, staff: staffPage, goats: goatsPage, coaches: coachesPage, newyear: newYearPage, signing: signingPage, needs: needsPage, trophies: trophyPage, classes: classesPage, opponents: opponentsPage, season: seasonPage, records: recordsPage, compare: comparePage, game: gamePage, roster: rosterPage }[p.name](p);
  document.title = p.name === "start" ? "Recruit Tracker" : `${$("h1", el).textContent} | ${data.program.name || "Recruit Tracker"}`;
}

/* ---------- season page ---------- */
function seasonPage({ season: y }) {
  const games = data.games.filter(g => g.season === y).sort(gameOrder), { w, l } = tally(games), scored = games.filter(g => g.us != null && g.them != null);
  const avgOf = k => scored.length ? fmt(scored.reduce((n, g) => n + g[k], 0) / scored.length, 1) : "–";
  const lines = gameLines(), star = g => topPerformer(g, lines);
  const boards = leaderBoards(data.recruits, y);
  const awards = data.recruits.flatMap(r => ownAwards(r).filter(a => a.season === y).map(a => [a.name, r])).sort((a, b) => (AWARDS.indexOf(a[0]) + 1 || 99) - (AWARDS.indexOf(b[0]) + 1 || 99));
  const improved = data.recruits.map(r => [r, jump(r, y)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const cls = data.recruits.filter(r => joinYear(r) === y), drafted = data.recruits.filter(r => r.status === "drafted" && r.leftYear === y).sort((a, b) => (a.draft.round ?? 9) - (b.draft.round ?? 9) || (a.draft.pick ?? 999) - (b.draft.pick ?? 999));
  const people = (title, rows) => rows.length ? `<section><h2>${title}</h2><ul class="highs">${rows.join("")}</ul></section>` : "";
  const li = (r, b, small) => `<li><a class="link" href="${playerLink(r)}">${esc(fullName(r))}</a><b>${b}</b>${small ? `<small>${small}</small>` : ""}</li>`;
  const side = people("Awards", [...staffAwards(y).map(a => `<li><a class="link" href="#${a.s.to ? "coaches" : "staff"}">${esc(a.s.name)}</a><b></b><small>${esc(a.name)}</small></li>`), ...awards.map(([n, r]) => li(r, "", esc(n)))]) + people("Most improved", improved.map(([r, n]) => li(r, plus(n), `${esc(r.pos)}, now ${r.seasons[y].ovr} overall`))) + people("Drafted", drafted.map(r => li(r, "", esc(statusText(r).replace(/^Drafted \d+,? ?/, "") || r.pos)))) + people(`${y} class`, [...cls].sort(SORTS.stars).slice(0, 8).map(r => li(r, stars(r.stars), esc([r.pos, r.arch].filter(Boolean).join(" ")))));
  return subHero(`${y} season`, w + l ? `${esc(data.program.name || "Your team")} ${y === data.clock.season && data.clock.stage !== "off" ? "is" : "went"} ${w}–${l}${games.some(g => g.type === GAME_TYPES[4] && g.us != null && g.us > g.them) ? y === data.clock.season && data.clock.stage !== "off" ? " and just won the national championship" : " and won the national championship" : ""}.` : "No results logged yet.", `<a class="btn btn-hero" href="#game/new/${y}">Log a game</a>${data.recruits.length ? `<a class="btn btn-ghost" href="#roster">Update roster</a>` : ""}`) +
    `<main class="wrap">
    ${y === data.clock.season ? weekPanel() : ""}
    <div class="sec-tools season-pick"><label>Season<select id="seasonPick">${[...new Set([...programSeasons(), y])].sort((a, b) => b - a).map(v => `<option ${v === y ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>
    ${scored.length ? `<dl class="totals">${[["Record", `${w}–${l}`], ["Points per game", avgOf("us")], ["Points allowed per game", avgOf("them")], ["Home record", (t => `${t.w}–${t.l}`)(tally(games.filter(g => g.site === "home")))], ["Away record", (t => `${t.w}–${t.l}`)(tally(games.filter(g => g.site === "away")))], ...(games.some(g => g.themRank) ? [["Against ranked teams", (t => `${t.w}–${t.l}`)(tally(games.filter(g => g.themRank)))]] : [])].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` : ""}
    <div class="layout${side ? "" : " solo"}"><div>
      <section class="sec"><div class="sec-head"><h2>Games</h2></div>${games.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="${y} games"><table class="pin"><thead><tr>${["Game", "Week", "Result", "Top performer", "Recruits"].map((h, i) => `<th scope="col" class="plain${i === 4 ? " n" : ""}">${h}</th>`).join("")}<th scope="col" class="plain"><span class="sr">Edit</span></th></tr></thead><tbody>${games.map(g => `<tr data-go="box/${encodeURIComponent(g.id)}"><th scope="row"><a class="link" href="#box/${encodeURIComponent(g.id)}">${esc(versus(g))}</a>${g.usRank ? `<small>You were #${g.usRank}</small>` : ""}</th><td class="soft">${esc(when(g))}</td><td class="${g.us > g.them ? "win" : "loss"}">${score(g)}</td><td>${star(g)}</td><td class="n">${(lines[g.id] || []).length}</td><td class="n"><a class="link" href="#game/${encodeURIComponent(g.id)}" aria-label="Edit ${esc(versus(g))}">Edit</a></td></tr>`).join("")}</tbody></table></div>` : `<p class="hint">Log a game and your schedule, record and top performers show up here.</p>`}</section>
      ${boards ? `<section class="sec"><div class="sec-head"><h2>Season leaders</h2></div><div class="boards">${boards}</div></section>` : ""}
    </div>${side ? `<aside class="side">${side}</aside>` : ""}</div></main>`;
}

/* ---------- record book ---------- */
function recordsPage() {
  const book = recordBook().map(([g, rows]) => [g, rows.filter(r => r.game || r.season || r.career)]).filter(x => x[1].length);
  const cell = (x, note, label) => x ? `<td data-l="${label}"><b>${whole(x.v)}</b> <a class="link" href="${playerLink(x.r)}">${esc(fullName(x.r))}</a><small>${note(x)}</small></td>` : `<td data-l="${label}" class="soft">–</td>`;
  return subHero("Record book", `The best by ${esc(data.program.name ? data.program.name + " recruits" : "your recruits")} in a game, a season and a career.`) + `<main class="wrap page">${book.length ? book.map(([g, rows]) => `<section class="sec"><h2>${g}</h2><div class="table-wrap"><table class="records"><thead><tr><th scope="col" class="plain">Record</th><th scope="col" class="plain">Single game</th><th scope="col" class="plain">Season</th><th scope="col" class="plain">Career</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${r.label}</th>${cell(r.game, x => x.game ? `${esc(versus(x.game))}, ${x.game.season}` : x.year, "Single game")}${r.long ? `<td></td><td></td>` : cell(r.season, x => x.year, "Season") + cell(r.career, x => { const s = seasonsOf(x.r); return s.length > 1 ? `${s[0]}–${s.at(-1)}` : s[0]; }, "Career")}</tr>`).join("")}</tbody></table></div></section>`).join("") : `<div class="empty"><h2>No records yet</h2><p>Log a game and the first records get set. After that, you’ll see a message whenever someone breaks one.</p><a class="btn btn-main" href="#game/new">Log a game</a></div>`}</main>`;
}

/* ---------- compare ---------- */
const LOWER = new Set(["Interceptions thrown", "Times sacked", "Fumbles", "Drops", "Sacks allowed", "Touchbacks"]);
function comparePage({ a, b }) {
  const pick = (id, cur, label) => `<label>${label}<select id="${id}"><option value="">Choose a recruit</option>${Object.entries(TABS).map(([t, l]) => { const o = data.recruits.filter(r => tabOf(r) === t).sort(SORTS.name); return o.length ? `<optgroup label="${l}">${o.map(r => `<option value="${esc(r.id)}" ${r === cur ? "selected" : ""}>${esc(fullName(r))}, ${r.pos}</option>`).join("")}</optgroup>` : ""; }).join("")}</select></label>`;
  let body = "";
  if (a && b) {
    const dev = ["", "Normal", "Impact", "Star", "Elite"];
    const row = (label, x, y, vx, vy, low) => { const better = vx == null || vy == null || vx === vy ? 0 : (vx > vy) !== !!low ? 1 : 2; return `<tr><td class="${better === 1 ? "best" : ""}">${x ?? "–"}</td><th scope="row">${label}</th><td class="${better === 2 ? "best" : ""}">${y ?? "–"}</td></tr>`; };
    const size = r => [r.ft && `${r.ft}'${r.inch ?? 0}"`, r.weight && `${r.weight} lbs`].filter(Boolean).join(", ") || null;
    const ca = careerStats(a), cb = careerStats(b), groups = [...new Set([...groupsFor(a, [ca.stats]), ...groupsFor(b, [cb.stats])])].filter(g => [ca, cb].some(c => Object.keys(STAT_GROUPS[g].stats).some(k => c.stats[k])));
    const clean = v => { const n = sortNum(v); return n === -1e9 ? null : n; };
    const block = (title, rows) => `<tbody><tr class="grp"><th colspan="3" scope="colgroup">${title}</th></tr>${rows}</tbody>`;
    const head = r => `<a class="cmp-player" href="${playerLink(r)}"><span class="cmp-jersey${r.stars === 5 ? " five" : ""}">${jersey(r, { away: r.stars === 5 })}</span><b>${esc(fullName(r))}</b>${stars(r.stars)}<span class="soft">${esc([r.pos, r.arch].filter(Boolean).join(" "))}</span></a>`;
    body = `<div class="cmp-heads">${head(a)}${head(b)}</div><div class="table-wrap"><table class="cmp">${block("Ratings", row("Overall", a.ovr, b.ovr, a.ovr, b.ovr) + row("Growth since signing", growth(a) == null ? null : plus(growth(a)), growth(b) == null ? null : plus(growth(b)), growth(a), growth(b)) + row("Development", esc(a.dev) || null, esc(b.dev) || null, a.dev ? dev.indexOf(a.dev) : null, b.dev ? dev.indexOf(b.dev) : null) + row("National rank", a.natRank && "#" + a.natRank, b.natRank && "#" + b.natRank, a.natRank, b.natRank, true) + row("Awards", ownAwards(a).length, ownAwards(b).length, ownAwards(a).length, ownAwards(b).length))}
      ${block("Background", row("Size", size(a), size(b)) + row("Hometown", esc(home(a)) || null, esc(home(b)) || null) + row("Class", a.classYear, b.classYear) + row("Status", esc(onTeam(a) ? a.year : statusText(a)), esc(onTeam(b) ? b.year : statusText(b))))}
      ${groups.length ? block("Career", row("Games", ca.gp, cb.gp)) + groups.map(g => block(STAT_GROUPS[g].name, COLUMNS[g].map(([, full, f]) => { const has = c => Object.keys(STAT_GROUPS[g].stats).some(k => c.stats[k]), x = has(ca) ? f(ca.stats) : "–", y = has(cb) ? f(cb.stats) : "–"; return row(full, x, y, clean(x), clean(y), LOWER.has(full)); }).join(""))).join("") : ""}</table></div>`;
  } else body = `<p class="hint">${data.recruits.length < 2 ? "Add at least two recruits to compare them." : "Pick two recruits to see their ratings and career stats side by side."}</p>`;
  return subHero("Compare recruits") + `<main class="wrap page narrow"><div class="cmp-pick">${pick("cmpA", a, "First recruit")}${pick("cmpB", b, "Second recruit")}</div>${body}</main>`;
}

/* ---------- update roster ---------- */
let rosterSeason = null;
function rosterPage() {
  const y = rosterSeason ??= data.clock.season;
  const list = data.recruits.filter(r => onTeam(r) && arrived(r, y)).sort((a, b) => SORTS.pos(a, b) || SORTS.name(a, b));
  const sel = (n, options, v, label) => `<select name="${n}" aria-label="${label}">${options.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  return subHero("Update roster", "Change overalls, years and statuses for everyone on the team, then save once.") + `<main class="wrap page"><form id="rosterForm" novalidate>
    <div class="sec-tools season-pick"><label>Season<input name="season" type="number" min="2000" max="2100" value="${y}"></label></div>
    <p class="hint roster-hint">Overalls are saved for this season. The grey number is what they are now.</p>
    ${list.length ? `<div class="table-wrap entry" tabindex="0" role="region" aria-label="Roster"><table class="pin"><thead><tr>${["Name", "Pos", "Overall", "Year", "Development", "Status"].map(h => `<th scope="col" class="plain">${h}</th>`).join("")}</tr></thead><tbody>${list.map(r => { const n = esc(fullName(r)); return `<tr data-rid="${esc(r.id)}"><th scope="row">${n}</th><td><b>${r.pos}</b></td><td><input name="ovr" type="number" min="0" max="99" placeholder="${r.ovr ?? ""}" value="${r.seasons[y]?.ovr ?? ""}" aria-label="Overall for ${n}"></td><td>${sel("year", YEARS.map(v => [v, v]), r.year, `Year for ${n}`)}</td><td>${sel("dev", [["", "Not known yet"], ...["Normal", "Impact", "Star", "Elite"].map(v => [v, v])], r.dev, `Development for ${n}`)}</td><td>${sel("status", Object.entries(STATUSES), r.status, `Status for ${n}`)}</td></tr>`; }).join("")}</tbody></table></div>
    <p class="form-err" id="rosterErr" role="alert" hidden></p><div class="save-bar"><button type="submit" class="btn btn-main">Save roster</button><button type="button" class="btn btn-line" data-seniors>Mark seniors as graduated</button></div>` : `<p class="hint">Nobody is on the team this season yet. Recruits show up here once they arrive.</p>`}</form></main>`;
}
function saveRoster(f) {
  const bad = $$("input", f).find(i => !i.checkValidity() || i.name === "season" && !i.value);
  if (bad) { $("#rosterErr").hidden = false; $("#rosterErr").textContent = bad.name === "season" ? "Enter a season between 2000 and 2100." : "Overalls go from 0 to 99."; bad.focus(); return; }
  const y = +f.elements.season.value, before = JSON.stringify(data); let moved = 0;
  for (const tr of $$("[data-rid]", f)) {
    const r = data.recruits.find(x => x.id === tr.dataset.rid), v = n => $(`[name=${n}]`, tr).value;
    const o = num(v("ovr"), 0, 99);
    if (o != null || r.seasons[y]?.ovr != null) setOvr(r, y, o);
    if (v("year") !== r.year) { r.year = v("year"); if (r.seasons[y]) r.seasons[y].year = r.year; }
    r.dev = v("dev");
    if (v("status") !== r.status) { r.status = v("status"); r.leftYear = r.status === "team" ? null : y; moved++; }
  }
  const ok = save(); goTo("team");
  if (ok) toast(moved ? `Saved roster. ${moved} moved to Alumni.` : "Saved roster", () => undoTo(before));
}

/* ---------- log a whole game ---------- */
let entry = null; // { id, f: game details, rows: { recruitId: { on, s } }, extra: { section: [groups] }, all, restored }
const gameFields = ["season", "week", "type", "opp", "site", "us", "them", "usRank", "themRank"];
function startEntry(p) {
  try {
    const d = JSON.parse(localStorage.getItem(KEY + ".draft"));
    if (d && d.id === p.id && d.f && d.rows) return { extra: {}, ...d, restored: true };
  } catch { /* no draft */ }
  const g = gameById(p.id), rows = {};
  if (g) data.recruits.forEach(r => { const l = r.games.find(x => x.game === g.id); if (l) rows[r.id] = { on: true, s: { ...l.stats } }; });
  picked = g ? null : p.season; // blankGame uses this season for the next week number
  const f = g ? { ...g } : blankGame(null);
  picked = null;
  return { id: p.id, f, rows, extra: {}, all: false, restored: false };
}
const keepDraft = () => { try { localStorage.setItem(KEY + ".draft", JSON.stringify(entry)); } catch { /* still on screen */ } };
const dropDraft = () => { entry = null; try { localStorage.removeItem(KEY + ".draft"); } catch { /* nothing saved */ } };
const twin = () => data.games.find(g => g.id !== entry.id && g.season === +entry.f.season && String(g.week ?? "") === String(entry.f.week ?? "") && g.type === entry.f.type && g.opp.toLowerCase() === String(entry.f.opp || "").trim().toLowerCase());
// Their year that season. An older season with no year saved shows nothing rather than today's year.
const yearLabel = (r, y) => { const v = r.seasons[y]?.year || (y === data.clock.season ? r.year : ""); return v ? ", " + esc(v) : ""; };
function gamePage(p) {
  fillOpponents();
  if (!entry || entry.id !== p.id) entry = startEntry(p);
  const { f, rows } = entry, isNew = entry.id === "new", y = +f.season;
  const list = data.recruits.filter(r => rows[r.id]?.on || entry.all || onTeam(r) && arrived(r, y) && tracked(r));
  const hidden = data.recruits.filter(r => !list.includes(r) && !(onTeam(r) && arrived(r, y))).length;
  const input = (n, l, c, attrs) => `<label class="${c}">${l}<input name="${n}" ${attrs} value="${esc(f[n] ?? "")}"></label>`;
  const sections = ENTRY_GROUPS.map(([title, pos]) => {
    const rs = list.filter(r => pos.includes(r.pos)).sort((a, b) => (b.ovr ?? 0) - (a.ovr ?? 0) || SORTS.name(a, b));
    if (!rs.length) return "";
    const main = POSITION_STATS[pos[0]], has = g => rs.some(r => Object.keys(STAT_GROUPS[g].stats).some(k => rows[r.id]?.s[k]));
    const groups = [...main, ...Object.keys(STAT_GROUPS).filter(g => !main.includes(g) && (entry.extra[title]?.includes(g) || has(g)))], rest = Object.keys(STAT_GROUPS).filter(g => !groups.includes(g));
    return `<section class="sec" data-sec="${title}"><div class="sec-head"><h2>${title}</h2><label class="add-cols"><span class="sr">Add other stats for ${title.toLowerCase()}</span><select data-extra><option value="">Add other stats</option>${rest.map(g => `<option value="${g}">${STAT_GROUPS[g].name}</option>`).join("")}</select></label></div>
      <div class="table-wrap entry" tabindex="0" role="region" aria-label="${title}"><table class="pin"><thead>
      <tr><th class="plain"></th>${groups.map(g => `<th scope="colgroup" class="plain g" colspan="${Object.keys(STAT_GROUPS[g].stats).length}">${STAT_GROUPS[g].name}</th>`).join("")}</tr>
      <tr><th scope="col" class="plain"><label class="played"><input type="checkbox" data-allplayed ${rs.every(r => rows[r.id]?.on) ? "checked" : ""}> Played</label></th>${groups.flatMap(g => Object.keys(STAT_GROUPS[g].stats).map((k, i) => `<th scope="col" class="plain${i ? "" : " g"}"><abbr title="${STATS[k][0]}">${SHORT[k]}</abbr></th>`)).join("")}</tr></thead>
      <tbody>${rs.map(r => { const row = rows[r.id]; return `<tr data-rid="${esc(r.id)}" class="${row?.on ? "" : "off"}"><th scope="row"><label class="played"><input type="checkbox" data-on ${row?.on ? "checked" : ""}> <span>${esc(fullName(r))} <small>${r.pos}${r.number ? " #" + r.number : ""}${yearLabel(r, y)}${r.seasons[y]?.totals ? ", using season totals" : ""}</small></span></label></th>${groups.flatMap(g => Object.keys(STAT_GROUPS[g].stats).map((k, i) => `<td class="${i ? "" : "g"}"><input type="number" data-k="${k}" step="${statIs(k, "half") ? .5 : 1}" min="${statIs(k, "neg") ? -999 : 0}" max="99999" inputmode="${statIs(k, "neg") ? "text" : "decimal"}" value="${esc(row?.s[k] ?? "")}" aria-label="${esc(fullName(r))}, ${STATS[k][0]}"></td>`)).join("")}</tr>`; }).join("")}</tbody></table></div></section>`;
  }).join("");
  return subHero(isNew ? "Log a game" : `Edit ${esc(versus(gameById(p.id)))}`, "Fill in the game, then everyone’s stats. Leave a row blank if they didn’t play.") + `<main class="wrap page"><form id="gameForm" novalidate>
    ${entry.restored ? `<div class="callout"><span>This is the entry you hadn’t saved yet.</span><button type="button" class="link" data-fresh>${isNew ? "Start over" : "Go back to the saved game"}</button></div>` : ""}
    <div class="fields game-details">${input("season", "Season", "", 'type="number" min="2000" max="2100"')}${input("week", "Week", "", 'type="number" min="0" max="30"')}
      <label>Type<select name="type">${GAME_TYPES.map(t => `<option ${t === f.type ? "selected" : ""}>${t}</option>`).join("")}</select></label>${input("opp", "Opponent", "", 'list="opponents" maxlength="32" autocomplete="off"')}
      <label>Where<select name="site">${[["home", "Home"], ["away", "Away"], ["neutral", "Neutral site"]].map(([k, l]) => `<option value="${k}" ${k === f.site ? "selected" : ""}>${l}</option>`).join("")}</select></label>${input("us", "Your team’s points", "", 'type="number" min="0" max="200"')}${input("them", "Opponent’s points", "", 'type="number" min="0" max="200"')}${input("usRank", "Your rank", "", 'type="number" min="1" max="25" placeholder="Unranked"')}${input("themRank", "Opponent’s rank", "", 'type="number" min="1" max="25" placeholder="Unranked"')}</div>
    <p class="hint" id="twin"></p>
    ${pickerBar(y)}
    ${sections || `<p class="hint">${logPool(y).length ? `Nobody is picked for the game log. Choose players above, or just save the score.` : `${data.recruits.some(onTeam) ? `Your recruits haven’t arrived yet, so there are no stats to enter for ${y}.` : `You have nobody to track in ${y} yet.`} You can still save the score. To track players who were already on the team, <a class="link" href="#signing/here">add them here</a>. Your entry will be waiting when you come back.`}</p>`}
    ${hidden && !entry.all && sections ? `<p class="hint">${hidden} ${hidden === 1 ? "recruit isn’t" : "recruits aren’t"} shown because they’ve left or haven’t arrived yet. <button type="button" class="link" data-showall>Show everyone</button></p>` : ""}
    <p class="form-err" id="gameErr" role="alert" hidden></p>
    <div class="save-bar"><button type="submit" class="btn btn-main">${isNew ? "Save game" : "Save changes"}</button><span class="soft" id="playedCount">${playedText()}</span>${isNew ? "" : `<button type="button" class="btn btn-line push" data-delgame>Delete game</button>`}</div></form></main>`;
}
const playedText = () => { const n = data.recruits.filter(r => entry.rows[r.id]?.on).length; return `${n} ${n === 1 ? "recruit" : "recruits"} in this game`; };
function checkTwin() {
  const t = entry.f.opp && twin();
  $("#twin").innerHTML = t ? `You already logged ${esc(when(t))} ${esc(versus(t))}. <a class="link" href="#game/${encodeURIComponent(t.id)}">Open that game</a> to add to it.` : "";
  return t;
}
function gameFail(msg, field) {
  const e = $("#gameErr"); e.hidden = !msg; e.textContent = msg || "";
  $$("#gameForm [aria-invalid]").forEach(i => i.removeAttribute("aria-invalid"));
  if (field) { field.setAttribute("aria-invalid", "true"); field.focus(); }
}
function saveGame(form) {
  gameFail();
  for (const i of $$("input[type=number]", form)) {
    if (i.closest(".off")) continue;
    if (!i.checkValidity()) return gameFail(inputProblem(i, i.getAttribute("aria-label") || i.closest("label").firstChild.textContent), i);
  }
  const f = form.elements;
  if (!f.season.value) return gameFail("Enter the season.", f.season);
  if (!f.opp.value.trim()) return gameFail("Enter the opponent.", f.opp);
  if (checkTwin()) return gameFail("That game is already logged. Open it from the link under the game details, or change the week or opponent.", f.opp);
  for (const r of data.recruits) {
    const row = entry.rows[r.id]; if (!row?.on) continue;
    for (const [a, b, msg] of MADE_OF) if (+(row.s[a] || 0) > +(row.s[b] || 0)) return gameFail(`${fullName(r)}: ${msg}`, $$("tr[data-rid]", form).find(t => t.dataset.rid === r.id)?.querySelector(`[data-k=${a}]`));
  }
  const book = snapshotMarks(), isNew = entry.id === "new", g = cleanGame({ ...entry.f, id: isNew ? "" : entry.id }), old = gameById(g.id);
  if (old) Object.assign(old, g); else data.games.push(g);
  for (const r of data.recruits) {
    const row = entry.rows[r.id]; if (!row) continue;
    r.games = r.games.filter(l => l.game !== g.id);
    if (row.on) { r.games.push({ game: g.id, stats: cleanStats(row.s) }); startSeason(r, g.season); }
  }
  const ok = save(); dropDraft();
  // Wait for the season page before saying anything, since moving closes open messages.
  location.hash = "season/" + g.season; show();
  if (ok) announce(book, `Saved ${versus(g)}`);
}

/* ---------- events on these pages ---------- */
const pv = $("#pageView");
pv.addEventListener("submit", e => { e.preventDefault(); if (e.target.id === "gameForm") saveGame(e.target); else if (e.target.id === "rosterForm") saveRoster(e.target); });
pv.addEventListener("input", e => {
  if (!e.target.closest("#gameForm") || !entry) return;
  const t = e.target, tr = t.closest("tr[data-rid]");
  if (t.dataset.k) {
    const row = entry.rows[tr.dataset.rid] ||= { on: false, s: {} };
    row.s[t.dataset.k] = t.value;
    if (t.value !== "" && !row.on) { row.on = true; tr.classList.remove("off"); $("[data-on]", tr).checked = true; }
  } else if (gameFields.includes(t.name)) entry.f[t.name] = t.value;
  else return;
  $("#playedCount").textContent = playedText(); keepDraft();
});
pv.addEventListener("change", e => {
  const t = e.target, d = t.dataset;
  if (t.id === "seasonPick") goTo("season/" + t.value);
  else if (t.id === "cmpA" || t.id === "cmpB") { goTo(`compare/${encodeURIComponent($("#cmpA").value)}/${encodeURIComponent($("#cmpB").value)}`); }
  else if (t.name === "season" && t.closest("#rosterForm")) {
    if (!t.checkValidity() || !t.value) return;
    for (const tr of $$("[data-rid]", t.form)) $("[name=ovr]", tr).value = data.recruits.find(r => r.id === tr.dataset.rid).seasons[t.value]?.ovr ?? "";
  }
  else if (t.closest("#gameForm") && entry) {
    if ("on" in d) { const tr = t.closest("tr"); (entry.rows[tr.dataset.rid] ||= { s: {} }).on = t.checked; tr.classList.toggle("off", !t.checked); $("#playedCount").textContent = playedText(); keepDraft(); }
    else if ("allplayed" in d) { for (const tr of $$("tr[data-rid]", t.closest("table"))) { (entry.rows[tr.dataset.rid] ||= { s: {} }).on = t.checked; tr.classList.toggle("off", !t.checked); $("[data-on]", tr).checked = t.checked; } $("#playedCount").textContent = playedText(); keepDraft(); }
    else if ("extra" in d) { const sec = t.closest("[data-sec]").dataset.sec, first = Object.keys(STAT_GROUPS[t.value].stats)[0]; (entry.extra[sec] ||= []).push(t.value); keepDraft(); repaint(); $(`[data-sec="${sec}"] [data-k="${first}"]`)?.focus(); }
    else if (t.name === "season") { if (t.checkValidity() && t.value) { repaint(); $("#gameForm [name=week]").focus(); } }
    else if (gameFields.includes(t.name)) checkTwin();
  }
});
function repaint() { const y = scrollY; render(); scrollTo(0, y); if (entry) checkTwin(); }
pv.addEventListener("click", e => {
  const t = e.target.closest("[data-go], [data-fresh], [data-showall], [data-delgame], [data-seniors]");
  if (!t || e.target.closest("a")) return;
  const d = t.dataset;
  if (d.go) goTo(d.go);
  else if ("fresh" in d) { dropDraft(); render(); scrollTo(0, 0); }
  else if ("showall" in d) { entry.all = true; repaint(); }
  else if ("seniors" in d) { let n = 0; for (const tr of $$("[data-rid]")) if ($("[name=year]", tr).value.startsWith("Senior") && $("[name=status]", tr).value === "team") { $("[name=status]", tr).value = "graduated"; n++; } toast(n ? `Marked ${n} ${n === 1 ? "senior" : "seniors"}. Save the roster to finish.` : "No seniors on the team."); }
  else if ("delgame" in d) {
    const g = gameById(entry.id), before = JSON.stringify(data);
    data.games = data.games.filter(x => x !== g); data.recruits.forEach(r => r.games = r.games.filter(l => l.game !== g.id));
    save(); dropDraft(); location.hash = "season/" + g.season; show();
    toast(`Deleted ${versus(g)}`, () => undoTo(before));
  }
});
// Enter moves down the column, like a spreadsheet, instead of saving early.
pv.addEventListener("keydown", e => {
  if (e.key !== "Enter" || e.target.tagName !== "INPUT" || !e.target.closest("#gameForm, #rosterForm")) return;
  e.preventDefault();
  const td = e.target.closest("td"), next = td?.parentElement.nextElementSibling?.children[td.cellIndex];
  $("input", next || document.createElement("i"))?.focus();
});
$("#programName").tabIndex = -1;
show();
