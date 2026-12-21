"use strict";
let picked = null; // season shown in the game log
/* ---------- player page ---------- */
const score = g => g.us == null || g.them == null ? "–" : `${g.us > g.them ? "W" : g.us < g.them ? "L" : "T"} ${g.us}–${g.them}`;
const versus = g => `${{ home: "vs", away: "at", neutral: "vs" }[g.site]} ${g.themRank ? `#${g.themRank} ` : ""}${g.opp}`;
const when = g => g.type === GAME_TYPES[0] ? (g.week != null ? `Week ${g.week}` : "Regular season") : g.type;

function statTable(groups, lead, rows, foot) {
  const cells = s => groups.map(g => COLUMNS[g].map(([, , f], i) => `<td class="${i ? "" : "g"}">${f(s)}</td>`).join("")).join("");
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="${lead.label}"><table class="stat-table"><thead>
    <tr><th colspan="${lead.heads.length}"></th>${groups.map(g => `<th scope="colgroup" class="g" colspan="${COLUMNS[g].length}">${STAT_GROUPS[g].name}</th>`).join("")}</tr>
    <tr>${lead.heads.map((h, i) => `<th scope="col" class="${i < lead.left ? "l" : ""}">${h}</th>`).join("")}${groups.map(g => COLUMNS[g].map(([h, full], i) => `<th scope="col" class="${i ? "" : "g"}"><abbr title="${full}">${h}</abbr></th>`).join("")).join("")}</tr></thead>
    <tbody>${rows.map(r => `<tr class="${r.sel ? "sel" : ""}" ${r.attrs}>${r.lead}${cells(r.stats)}</tr>`).join("")}</tbody>
    <tfoot><tr>${foot.lead}${cells(foot.stats)}</tr></tfoot></table></div>`;
}

function renderPlayer() {
  const r = route(), [prev, next] = neighbors(r), years = seasonsOf(r), career = careerStats(r);
  document.title = `${fullName(r)} stats`;
  if (!years.includes(picked)) picked = years.at(-1) ?? null;
  const starHero = contrast("#ffc933", data.program.primary) >= 2 ? "#ffc933" : inkOn(data.program.primary);
  const where = r.state && r.state !== "INTL" ? [r.city, STATES[r.state]].filter(Boolean).join(", ") : home(r);
  const facts = [["Development", r.dev], ["Scouting", r.gem], ["National rank", r.natRank && "#" + r.natRank], ["Position rank", r.posRank && `#${r.posRank} ${r.pos}`], ["Hometown", where], ["Height", r.ft && `${r.ft}'${r.inch ?? 0}"`], ["Weight", r.weight && `${r.weight} lbs`], ["Recruiting class", r.classYear], ["Year", r.year], ["Came from", r.source], ["Joined you", college(r) && r.joins]].filter(x => x[1] != null && x[1] !== "" && x[1] !== false);

  let body;
  if (!years.length && onTeam(r) && !arrived(r)) {
    body = `<div class="empty"><h2>Committed for ${joinYear(r)}</h2><p>${esc(r.first || r.last)} joins the team when you start the ${joinYear(r)} season. Then you can add games, and the site will ask for anything still missing, like their overall and number.</p></div>`;
  } else if (!years.length) {
    body = `<div class="empty"><h2>No stats yet</h2><p>Add a game and it counts toward ${esc(r.first || r.last)}’s season and career. If you’d rather not log every game, enter a whole season at once.</p><div class="sec-tools"><button type="button" class="btn btn-main" data-game="">Add game</button><button type="button" class="btn btn-line" data-totals="">Enter season totals</button></div></div>`;
  } else {
    const per = years.map(y => ({ y, ...seasonStats(r, y) })), groups = groupsFor(r, per.map(p => p.stats));
    const cur = per.find(p => p.y === picked), log = gameLog(r, picked), logGroups = groupsFor(r, log.map(x => x.line.stats)), sum = addStats(log.map(x => x.line.stats));
    const yr = r.seasons[picked]?.year || r.year;
    body = `<section class="sec" aria-labelledby="carTitle"><div class="sec-head"><h2 id="carTitle">Career</h2><div class="sec-tools"><button type="button" class="btn btn-line" data-totals="">Enter season totals</button></div></div>
      ${statTable(groups, { label: "Career stats by season", heads: ["Season", "Year", "OVR", "GP"], left: 2 }, per.map(p => ({ sel: p.y === picked, attrs: `data-season="${p.y}"`, stats: p.stats, lead: `<th scope="row"><button type="button" class="link" data-season="${p.y}" aria-pressed="${p.y === picked}">${p.y}</button></th><td class="l">${esc(r.seasons[p.y]?.year || "–")}${r.seasons[p.y]?.rs ? ", redshirted" : ""}</td><td>${r.seasons[p.y]?.ovr ?? "–"}</td><td>${p.gp || "–"}</td>` })), { stats: career.stats, lead: `<th scope="row">Career</th><td></td><td></td><td>${career.gp || "–"}</td>` })}</section>
    ${progressSection(r)}
    <section class="sec" aria-labelledby="logTitle"><div class="sec-head"><h2 id="logTitle">${picked} season</h2><div class="sec-tools">
      <label><span class="sr">Year in school in ${picked}</span><select id="seasonYear">${YEARS.map(v => `<option ${v === yr ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <button type="button" class="btn btn-main" data-game="">Add game</button></div></div>
      ${cur.typed ? `<div class="callout"><span>This season uses the totals you entered${log.length ? `, so the ${log.length === 1 ? "game" : log.length + " games"} below ${log.length === 1 ? "isn’t" : "aren’t"} added on top` : ""}.</span><span><button type="button" class="link" data-totals="${picked}">Edit totals</button>${log.length ? ` <button type="button" class="link" data-usegames="${picked}" style="margin-left:14px">Use the games instead</button>` : ""}</span></div>` : ""}
      ${log.length ? statTable(logGroups, { label: `${picked} game log`, heads: ["Game", "", "Result"], left: 3 }, log.map(({ line, game }) => ({ attrs: `data-game="${esc(game.id)}"`, stats: line.stats, lead: `<th scope="row"><button type="button" class="link" data-game="${esc(game.id)}" aria-label="Edit ${esc(versus(game))}">${esc(versus(game))}</button></th><td class="l soft">${esc(when(game))}</td><td class="l ${game.us > game.them ? "win" : "loss"}">${score(game)}</td>` })), { stats: sum, lead: `<th scope="row">${log.length} ${log.length === 1 ? "game" : "games"}</th><td></td><td></td>` }) : `<p class="hint">No single games logged for ${picked}.</p>`}
    </section>`;
  }

  const games = gameLog(r), highs = groupsFor(r, games.map(x => x.line.stats)).flatMap(g => HIGHS[g] || []).map(([l, f]) => {
    let best = null; for (const x of games) { const v = f(x.line.stats) || 0; if (v > 0 && (!best || v > best.v)) best = { v, g: x.game }; } return best && [l, best];
  }).filter(Boolean);

  $("#playerView").innerHTML = `<header class="hero player-hero" style="--star-hero:${starHero}"><div class="wrap hero-grid"><div class="hero-copy">
      <h1 id="playerName" tabindex="-1">${esc(fullName(r))}</h1>${stars(r.stars)}
      <p class="class-line">${esc([r.pos + (r.arch ? " " + r.arch : ""), r.year, r.number && "#" + r.number, !arrived(r) && onTeam(r) && `arrives in ${joinYear(r)}`].filter(Boolean).join(", "))}${onTeam(r) ? "" : `<br><b>${esc(statusText(r))}</b>`}</p>
      ${r.awards.length ? `<ul class="badges">${awardList(r).map(([n, y]) => `<li><b>${esc(n)}</b>${y.length ? " " + y.join(", ") : ""}</li>`).join("")}</ul>` : ""}
      <div class="hero-actions">${arrived(r) ? `<button type="button" class="btn btn-hero" data-game="">Add game</button>` : ""}<button type="button" class="btn btn-ghost" data-edit="${esc(r.id)}">Edit recruit</button><button type="button" class="btn btn-ghost" data-status>Change status</button><button type="button" class="btn btn-ghost" data-award>${r.awards.length ? "Awards" : "Add award"}</button><a class="btn btn-ghost" href="#compare/${encodeURIComponent(r.id)}">Compare</a>${years.length ? `<button type="button" class="btn btn-ghost" data-card>Player card</button>` : ""}</div>
    </div><div class="rack" aria-hidden="true"><div class="rod"></div><span class="hang">${jersey(r, { away: true })}</span></div></div></header>
    <main class="wrap">${next ? `<nav class="pager" aria-label="Other recruits">${prev ? `<a class="link" href="${playerLink(prev)}">Previous: ${esc(fullName(prev))}</a>` : "<span></span>"}<a class="link" href="${playerLink(next)}">Next: ${esc(fullName(next))}</a></nav>` : ""}${years.length ? `<dl class="totals">${[["Career games", () => career.gp || "–"], ...headlines(r.pos)].map(([l, f]) => `<div><dt>${l}</dt><dd>${f(career.stats, career.gp)}</dd></div>`).join("")}</dl>` : ""}
    <div class="layout"><div>${body}</div><aside class="side">
      ${playerWatch(r)}
      ${highs.length ? `<section><h2>Best games</h2><ul class="highs">${highs.map(([l, b]) => `<li><span>${l}</span><b>${whole(b.v)}</b><small>${esc(versus(b.g))}, ${b.g.season}</small></li>`).join("")}</ul></section>` : ""}
      ${worstSection(r)}
      <section><h2>Overall</h2>${overallList(r)}<button type="button" class="link" data-ovr>Update overall by season</button></section>
      ${verdictSection(r)}
      <section><h2>About</h2><dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>${r.notes ? `<p class="notes">${esc(r.notes)}</p>` : ""}<button type="button" class="link danger" data-del="${esc(r.id)}">Delete recruit</button></section></aside></div></main>`;
  drawProgress(r);
  $("#seasonYear")?.addEventListener("change", e => {
    (r.seasons[picked] ||= {}).year = e.target.value;
    if (picked === seasonsOf(r).at(-1)) r.year = e.target.value;
    save(); render(); $("#seasonYear").focus();
  });
}

const playerLink = r => "#player/" + encodeURIComponent(r.id);
// Previous and next follow whatever the home page is showing, or everyone by name.
function neighbors(r) {
  let list = visible();
  if (!list.includes(r)) list = data.recruits.filter(x => tabOf(x) === tabOf(r)).sort(SORTS.name);
  if (list.length < 2) return [];
  if (list.length === 2) return [null, list.find(x => x !== r)];
  const i = list.indexOf(r);
  return [list[(i - 1 + list.length) % list.length], list[(i + 1) % list.length]];
}
function overallList(r) {
  const ys = ovrYears(r);
  if (!ys.length) return r.ovr == null ? `<p class="hint">Not set yet.</p>` : `<p class="big-ovr">${r.ovr}</p>`;
  const g = growth(r);
  return `<p class="big-ovr">${r.ovr}${g ? ` <small>${plus(g)} since signing</small>` : ""}</p><dl class="facts">${r.startOvr != null ? `<div><dt>When signed</dt><dd>${r.startOvr}</dd></div>` : ""}${ys.map(y => `<div><dt>${y}</dt><dd>${jump(r, y) ? `<small>${plus(jump(r, y))}</small> ` : ""}${r.seasons[y].ovr}</dd></div>`).join("")}</dl>`;
}

/* ---------- status, awards and overall ---------- */
const TF = $("#statusForm").elements;
TF.status.innerHTML = Object.entries(STATUSES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
$("#nfl").innerHTML = NFL_TEAMS.map(t => `<option value="${t}">`).join("");
$("#awardNames").innerHTML = AWARDS.map(t => `<option value="${t}">`).join("");
const lastSeason = () => data.clock.season;
function paintStatus() {
  $$("#statusForm [data-for]").forEach(l => l.hidden = !l.dataset.for.split(" ").includes(TF.status.value));
  $("#statusHint").textContent = TF.status.value === "team" ? "" : "They’ll move to Alumni and keep all their stats.";
}
function openStatus() {
  const r = route();
  $("#statusTitle").textContent = `Status for ${fullName(r)}`;
  TF.status.value = r.status; TF.leftYear.value = r.leftYear ?? lastSeason(r);
  TF.round.value = r.draft.round ?? ""; TF.pick.value = r.draft.pick ?? ""; TF.team.value = r.draft.team; TF.dest.value = r.dest;
  paintStatus(); $("#statusDialog").showModal();
}
TF.status.addEventListener("change", paintStatus);
$("#statusForm").addEventListener("submit", e => {
  e.preventDefault();
  const bad = $$("#statusForm input").find(i => !i.closest("[hidden]") && !i.reportValidity());
  if (bad) return;
  const r = route(), s = TF.status.value;
  Object.assign(r, { status: s, leftYear: s === "team" ? null : num(TF.leftYear.value, 2000, 2100), dest: s === "transferred" ? TF.dest.value.trim() : "",
    draft: s === "drafted" ? { round: num(TF.round.value, 1, 7), pick: num(TF.pick.value, 1, 300), team: TF.team.value.trim() } : { round: null, pick: null, team: "" } });
  const ok = save(); render(); $("#statusDialog").close(); if (ok) toast(`${fullName(r)}: ${statusText(r)}`);
});
const AF = $("#awardForm").elements;
let awardee = null; // a staff member's id, or null for the recruit on screen
const winner = () => awardee ? staffById(awardee) : route();
function paintAwards() {
  const r = winner();
  $("#awardErr").hidden = true;
  $("#awardEdit").innerHTML = r.awards.map((a, i) => `<li><span>${esc(a.name)}${a.season ? `, ${a.season}` : ""}</span><button type="button" class="link" data-unaward="${i}" aria-label="Remove ${esc(a.name)}">Remove</button></li>`).join("");
}
function openAwards(id = null) {
  awardee = id;
  const r = winner();
  $("#awardTitle").textContent = `Awards for ${id ? r.name : fullName(r)}`;
  AF.award.setAttribute("list", id ? "coachAwards" : "awardNames");
  AF.award.value = ""; AF.aSeason.value = id ? Math.min(r.to || 9999, data.clock.season) : picked || lastSeason(r);
  paintAwards(); $("#awardDialog").showModal();
}
$("#awardForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = AF.award.value.trim();
  if (!name) { $("#awardErr").hidden = false; AF.award.focus(); return; }
  const w = winner(), season = num(AF.aSeason.value, 2000, 2100); data.titleSkips = data.titleSkips.filter(k => k !== titleKey(w, { name, season })); const same = w.awards.find(x => x.name === name && x.season === season); if (same) delete same.auto; else w.awards.push({ name, season });
  save(); render(); paintAwards(); AF.award.value = ""; AF.award.focus();
});
$("#awardEdit").addEventListener("click", e => {
  const i = e.target.dataset.unaward; if (i == null) return;
  const w = winner(), a = w.awards[+i]; if (a?.auto) data.titleSkips.push(titleKey(w, a)); w.awards.splice(+i, 1); save(); render(); paintAwards(); AF.award.focus();
});
function openOvr() {
  const r = route(), now = Math.max(...programSeasons().filter(y => data.games.some(g => g.season === y)), joinYear(r) || 0, ...seasonsOf(r), ...ovrYears(r), data.clock.season);
  const from = Math.min(joinYear(r) || now, now, ...seasonsOf(r), ...ovrYears(r));
  const end = Math.min(onTeam(r) ? now : Math.max(r.leftYear || 0, ...seasonsOf(r), ...ovrYears(r), from), from + 7);
  const box = (n, l, v) => `<label>${l}<input name="${n}" type="number" min="0" max="99" value="${v ?? ""}"></label>`;
  $("#ovrTitle").textContent = `Overall for ${fullName(r)}`;
  $("#ovrFields").innerHTML = box("start", "When signed", r.startOvr ?? r.ovr) + Array.from({ length: end - from + 1 }, (_, i) => box("y" + (from + i), from + i, r.seasons[from + i]?.ovr)).join("");
  $("#ovrDialog").showModal();
}
$("#ovrForm").addEventListener("submit", e => {
  e.preventDefault();
  const inputs = $$("#ovrFields input");
  if (inputs.some(i => !i.reportValidity())) return;
  const r = route(), start = num(inputs[0].value, 0, 99);
  for (const i of inputs.slice(1)) if (i.value !== "" || r.seasons[i.name.slice(1)]) setOvr(r, +i.name.slice(1), num(i.value, 0, 99));
  r.startOvr = start;
  if (!ovrYears(r).length) { r.ovr = start; r.startOvr = null; }
  const ok = save(); render(); $("#ovrDialog").close(); if (ok) toast("Saved overalls");
});

/* ---------- entering stats ---------- */
const sf = $("#statForm"), S = sf.elements;
let mode = null; // { kind: "game" | "season", game, season }
S.type.innerHTML = opts(GAME_TYPES);

function fillStats(r, values) {
  const main = POSITION_STATS[r.pos], rest = Object.keys(STAT_GROUPS).filter(g => !main.includes(g));
  const block = g => `<fieldset><legend>${STAT_GROUPS[g].name}</legend><div class="stat-grid">${Object.entries(STAT_GROUPS[g].stats).map(([k, [label]]) => `<label>${label}<input type="number" name="${k}" inputmode="${statIs(k, "neg") ? "text" : "decimal"}" step="${statIs(k, "half") ? .5 : 1}" ${statIs(k, "neg") ? 'min="-999"' : 'min="0"'} max="99999" placeholder="0" value="${values[k] || ""}"></label>`).join("")}</div></fieldset>`;
  const open = rest.some(g => Object.keys(STAT_GROUPS[g].stats).some(k => values[k]));
  $("#statFields").innerHTML = main.map(block).join("") + `<details class="more" ${open ? "open" : ""}><summary>Stats from other positions</summary>${rest.map(block).join("")}</details>`;
}
// Every school, the FCS teams, and any other opponent you've typed in before
function fillOpponents() {
  const extra = [...new Set(data.games.map(g => g.opp))].filter(o => !SCHOOLS[o] && !FCS.includes(o)).sort();
  $("#opponents").innerHTML = [...FCS, ...extra].map(o => `<option value="${esc(o)}">`).join("") + $("#schools").innerHTML;
}
function fillGame(g) {
  fillOpponents();
  for (const k of ["season", "week", "type", "opp", "site", "us", "them", "usRank", "themRank"]) S[k].value = g[k] ?? "";
}
const gameTeammates = (id, r) => data.recruits.filter(x => x !== r && x.games.some(l => l.game === id)).length;
function gameHint(r) {
  const n = S.gameId.value ? gameTeammates(S.gameId.value, r) : 0;
  $("#gameHint").textContent = n ? `${n} other ${n === 1 ? "recruit has" : "recruits have"} stats in this game. Changing the details here changes them for everyone.` : "";
}
function blankGame(r) {
  const { season: now, stage } = data.clock, season = picked ?? Math.max(now, r ? joinYear(r) ?? 0 : 0), slot = stageOf(stage).slot;
  if (season === now && slot && !stageGame()) return { season, week: slot.week, type: slot.type, opp: "", site: slot.type === GAME_TYPES[0] ? "home" : "neutral" };
  const weeks = data.games.filter(g => g.season === season && g.type === GAME_TYPES[0] && g.week != null).map(g => g.week);
  return { season, week: weeks.length ? Math.min(30, Math.max(...weeks) + 1) : 1, type: GAME_TYPES[0], opp: "", site: "home" };
}
function openGame(id, fresh) {
  const r = route(), line = r.games.find(l => l.game === id);
  mode = { kind: "game", game: line ? id : null };
  sf.reset();
  const others = data.games.filter(g => !r.games.some(l => l.game === g.id) && arrived(r, g.season));
  $("#gamePick").hidden = !!line || !others.length;
  S.gameId.innerHTML = `<option value="">New game</option>` + [...others].sort((a, b) => gameOrder(b, a)).map(g => `<option value="${esc(g.id)}">${g.season} ${esc(when(g))} ${esc(versus(g))}${g.us != null && g.them != null ? ", " + score(g) : ""}</option>`).join("") + (line ? `<option value="${esc(id)}"></option>` : "");
  // After logging a game for one recruit, the next recruit most likely played in it too.
  const suggest = !line && !fresh && others.length && data.games.at(-1) === others.at(-1) && (!picked || others.at(-1).season >= picked) ? others.at(-1) : null;
  S.gameId.value = line ? id : suggest?.id || "";
  fillGame(line ? gameById(id) : suggest || blankGame(r));
  fillStats(r, line?.stats || {});
  gameHint(r);
  openStat(line ? `Edit game for ${fullName(r)}` : `Add game for ${fullName(r)}`, line ? "Save changes" : "Save game", !!line);
  if (!line) (suggest ? $("#statFields input") : S.opp).focus();
}
function openTotals(y) {
  const r = route(), saved = y && r.seasons[y]?.totals;
  mode = { kind: "season", season: saved ? +y : null };
  sf.reset();
  S.tSeason.value = y || (seasonsOf(r).length ? Math.min(2100, seasonsOf(r).at(-1) + 1) : Math.max(joinYear(r) || 0, data.clock.season));
  S.tSeason.readOnly = !!saved;
  S.gp.value = saved ? r.seasons[y].gp || "" : "";
  fillStats(r, saved || {});
  totalsHint(r);
  openStat(saved ? `Edit ${y} totals for ${fullName(r)}` : `Enter season totals for ${fullName(r)}`, "Save totals", !!saved);
}
function totalsHint(r) {
  const y = +S.tSeason.value, n = gameLog(r, y).length, has = r.seasons[y]?.totals && mode.season !== y;
  $("#seasonHint").textContent = has ? `You already entered totals for ${y}. Saving replaces them.` : n ? `${n} ${n === 1 ? "game is" : "games are"} logged for ${y}. These totals will be used in place of adding them up.` : "Use this for a season you didn’t log game by game.";
}
function openStat(title, saveText, canDelete) {
  const isGame = mode.kind === "game";
  $("#gameFields").hidden = !isGame; $("#seasonFields").hidden = isGame;
  if (!isGame) $("#gamePick").hidden = true;
  $("#statTitle").textContent = title; $("#statSave").textContent = saveText;
  $("#statMore").hidden = !isGame || canDelete; $("#statDelete").hidden = !canDelete;
  $("#statDelete").textContent = isGame ? "Remove from this game" : "Remove totals";
  statError();
  const d = $("#statDialog");
  if (!d.open) d.showModal();
  $(".dlg-body", d).scrollTop = 0;
}
function statError(msg, field) {
  $$("[aria-invalid]", sf).forEach(i => i.removeAttribute("aria-invalid"));
  $("#statErr").hidden = !msg; $("#statErr").textContent = msg || "";
  if (field) { field.setAttribute("aria-invalid", "true"); const d = field.closest("details"); if (d) d.open = true; field.focus(); }
  return false;
}
const inputProblem = (i, name) => i.validity.rangeUnderflow ? `${name} can’t be below ${i.min}.` : i.validity.rangeOverflow ? `${name} can’t be above ${i.max}.` : i.validity.stepMismatch && i.step === "0.5" ? `${name} can be a whole number or end in .5.` : `${name} needs to be a whole number.`;
const MADE_OF = [["pCmp", "pAtt", "Completions can’t be higher than attempts."], ["pTD", "pCmp", "Passing TDs can’t be higher than completions."], ["kFgm", "kFga", "Field goals made can’t be higher than field goals tried."], ["kXpm", "kXpa", "Extra points made can’t be higher than extra points tried."]];
function checkStats() {
  const isGame = mode.kind === "game";
  for (const i of $$("input[type=number]", sf)) {
    if (i.closest("[hidden]")) continue;
    if (!i.checkValidity()) {
      return statError(inputProblem(i, i.closest("label").firstChild.textContent), i);
    }
  }
  const season = isGame ? S.season : S.tSeason;
  if (!season.value) return statError("Enter the season.", season);
  if (isGame && !S.opp.value.trim()) return statError("Enter the opponent.", S.opp);
  for (const [a, b, msg] of MADE_OF)
    if (+S[a].value > +S[b].value) return statError(msg, S[a]);
  return true;
}
// Starting a new season moves the player up a year, unless you already changed it.
function startSeason(r, y) {
  if (r.seasons[y]?.year) return;
  const past = Object.keys(r.seasons).map(Number).filter(v => r.seasons[v].year).sort((a, b) => a - b), prev = past.filter(v => v < y).at(-1), next = past.find(v => v > y);
  let year = r.year;
  if (next) year = prev ? r.seasons[prev].year : "Freshman";
  else if (prev && r.seasons[prev].year === r.year) year = YEARS[Math.min(YEARS.indexOf(r.year) + 2, r.year.includes("RS") ? 7 : 6)];
  (r.seasons[y] ||= {}).year = year;
  if (!next) r.year = year;
}
sf.addEventListener("submit", e => {
  e.preventDefault();
  if (!checkStats()) return;
  const r = route(), stats = cleanStats(Object.fromEntries(Object.keys(STATS).map(k => [k, S[k].value])));
  const book = snapshotMarks();
  let msg;
  if (mode.kind === "game") {
    const g = cleanGame({ id: S.gameId.value, season: S.season.value, week: S.week.value, type: S.type.value, opp: S.opp.value, site: S.site.value, us: S.us.value, them: S.them.value, usRank: S.usRank.value, themRank: S.themRank.value });
    // Same season, week, type and opponent as a game already logged means it is that game.
    const same = data.games.find(x => x.id !== g.id && x.season === g.season && x.week === g.week && x.type === g.type && x.opp.toLowerCase() === g.opp.toLowerCase());
    if (same) {
      if (r.games.some(l => l.game === same.id)) return statError(`${fullName(r)} already has stats for ${when(same)} ${versus(same)}. Edit that game instead.`, S.opp);
      if (!S.gameId.value) { g.id = same.id; g.us ??= same.us; g.them ??= same.them; g.usRank ??= same.usRank; g.themRank ??= same.themRank; }
    }
    const old = gameById(g.id);
    if (old) Object.assign(old, g); else data.games.push(g);
    const line = r.games.find(l => l.game === g.id);
    if (line) line.stats = stats; else r.games.push({ game: g.id, stats });
    // A shared game can move seasons, so every recruit in it needs that season started.
    for (const x of data.recruits) if (x.games.some(l => l.game === g.id)) startSeason(x, g.season);
    picked = g.season; msg = `Saved ${versus(g)}`;
  } else {
    const y = +S.tSeason.value;
    startSeason(r, y);
    Object.assign(r.seasons[y], { totals: stats, gp: num(S.gp.value, 0, 20) || 0 });
    picked = y; msg = `Saved ${y} totals`;
  }
  const ok = save(); render();
  if (e.submitter?.value === "more") openGame("", true); else $("#statDialog").close();
  if (ok) announce(book, msg, e.submitter?.value === "more");
});
// Say what was saved, and call out any record it broke.
function announce(before, msg, quiet) {
  const after = snapshotMarks(), broke = brokenRecords(before.book, after.book), hit = reachedMarks(before.marks, after.marks);
  if (!broke.length && !hit.length) return toast(msg);
  const title = [broke.length && (broke.length === 1 ? "New program record" : `${broke.length} new program records`), hit.length && (hit.length === 1 ? "Milestone reached" : `${hit.length} milestones reached`)].filter(Boolean).join(", ").replace(/, (\w)/, (_, c) => " and " + c.toLowerCase());
  if (quiet) return toast(`${msg}. ${title}.`);
  $("#recTitle").textContent = title;
  $("#recList").innerHTML = broke.map(b => `<li><span>${esc(fullName(b.now.r))}</span><b>${whole(b.now.v)}</b><small>${b.level ? `${b.level} ${b.label.replace(/^[A-Z]/, c => c.toLowerCase())}` : b.label}. Was ${whole(b.was.v)} by ${esc(fullName(b.was.r))}.</small></li>`).join("") + hit.map(h => `<li><span>${esc(fullName(h.r))}</span><b>${whole(h.at)}</b><small>${h.what} ${h.level === "career" ? "in their career" : "this season"}. Now at ${whole(h.v)}.</small></li>`).join("");
  $("#recordDialog").showModal();
}
S.gameId.addEventListener("change", () => { const r = route(); fillGame(gameById(S.gameId.value) || blankGame(r)); gameHint(r); });
S.tSeason.addEventListener("input", () => totalsHint(route()));
$("#statDelete").addEventListener("click", () => {
  const r = route(), before = JSON.stringify(data);
  if (mode.kind === "game") r.games = r.games.filter(l => l.game !== mode.game);
  else { delete r.seasons[mode.season].totals; delete r.seasons[mode.season].gp; }
  save(); $("#statDialog").close(); render();
  toast(mode.kind === "game" ? `Removed ${fullName(r)} from that game` : "Removed totals", () => undoTo(before));
});
$("#playerView").addEventListener("click", e => {
  const t = e.target.closest("[data-game], [data-season], [data-totals], [data-usegames], [data-status], [data-award], [data-ovr], [data-card]");
  if (!t) return;
  const d = t.dataset;
  if ("status" in d) openStatus();
  else if ("award" in d) openAwards();
  else if ("ovr" in d) openOvr();
  else if ("card" in d) openCard();
  else if ("game" in d) openGame(d.game);
  else if ("totals" in d) openTotals(d.totals);
  else if (d.season) { picked = +d.season; render(); $(`button[data-season="${picked}"]`).focus(); }
  else if (d.usegames) {
    const r = route(), before = JSON.stringify(data);
    delete r.seasons[d.usegames].totals; delete r.seasons[d.usegames].gp;
    save(); render(); toast("Now adding up the games", () => undoTo(before));
  }
});
