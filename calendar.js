"use strict";
/* ---------- where you are in the season ---------- */
const stageOf = k => STAGES.find(s => s.k === k);
const nextStage = () => STAGES[STAGES.findIndex(s => s.k === data.clock.stage) + 1];
const arrived = (r, y = data.clock.season) => !joinYear(r) || joinYear(r) <= y;
// Transfers on their way: in school somewhere else this season, with you the next
const incoming = (r, y = data.clock.season) => onTeam(r) && college(r) && joinYear(r) === y + 1;
// The game that belongs to a week. Bowls and playoff games go by their week number.
function stageGame(k = data.clock.stage) {
  const slot = stageOf(k).slot, reg = GAME_TYPES[0], conf = GAME_TYPES[1];
  if (!slot) return null;
  return data.games.find(g => g.season === data.clock.season && (slot.type === reg ? g.type === reg && g.week === slot.week : slot.type === conf ? g.type === conf : g.type !== reg && g.type !== conf && g.week === slot.week)) || null;
}
const listNames = (rs, n = 4) => rs.slice(0, n).map(r => `<a class="link" href="${playerLink(r)}">${esc(fullName(r))}</a>`).join(", ") + (rs.length > n ? ` and ${rs.length - n} more` : "");
const gaps = r => [!r.stars && "stars", r.ovr == null && "overall", !r.arch && r.pos !== "ATH" && "archetype", !r.dev && "development", !r.state && "hometown", !r.number && "number"].filter(Boolean);

// Everything that still looks unfinished right now: { text, more, acts }
function weekChecks() {
  const { season: y, stage, byes } = data.clock, st = stageOf(stage), out = [], team = data.recruits.filter(onTeam), here = team.filter(r => arrived(r)), g = stageGame();
  const go = (hash, label) => `<a class="link" href="#${hash}">${label}</a>`, linesOf = id => data.recruits.filter(r => r.games.some(l => l.game === id));
  if (st.slot && stage !== "w0" && !g && !byes.includes(stage)) out.push({ text: `No game logged for ${st.l.toLowerCase()}.`, acts: go("game/new", "Log it") + `<button type="button" class="link" data-bye="${stage}">${st.slot.week < 15 ? "Bye week" : "Didn’t play"}</button>${st.slot.week >= 14 ? `<button type="button" class="link" data-seasonover>Season’s over</button>` : ""}` });
  if (g) {
    const edit = go("game/" + encodeURIComponent(g.id), "Add it"), who = linesOf(g.id);
    if (g.us == null || g.them == null) out.push({ text: `The final score is missing for ${esc(versus(g))}.`, acts: edit });
    if (!who.length && here.some(tracked)) out.push({ text: `Nobody has stats for ${esc(versus(g))}.`, acts: edit });
    const prev = data.games.filter(x => x.season === y && x !== g && gameOrder(x, g) < 0).sort(gameOrder).at(-1), gone = who.length && prev ? linesOf(prev.id).filter(r => onTeam(r) && tracked(r) && !who.includes(r)) : [];
    if (gone.length) out.push({ text: `${gone.length} ${gone.length === 1 ? "recruit" : "recruits"} played last game but ${gone.length === 1 ? "has" : "have"} no stats this time.`, more: listNames(gone), acts: edit });
  }
  if (data.games.some(x => x.season === y)) {
    const past = STAGES.slice(0, STAGES.indexOf(st)).filter(s => s.slot && s.slot.week < 15 && s.slot.week > 0 && !byes.includes(s.k) && !stageGame(s.k));
    if (past.length) out.push({ quiet: st.slot && st.slot.week < 15, text: `No game for ${past.length > 4 ? `${past.length} earlier weeks` : `${past.length > 1 ? "weeks" : "week"} ${past.map(s => s.slot.week).join(", ").replace(/, ([^,]+)$/, " and $1")}`}.`, acts: go("game/new", "Log one") + `<button type="button" class="link" data-bye="${past.map(s => s.k).join(" ")}">${past.length > 1 ? "Those were bye weeks" : "Bye week"}</button>` });
  }
  if (stage === "pre") {
    // Someone added from the roster with an overall already has this season's number.
    const old = here.filter(r => r.seasons[y]?.ovr == null && !(r.source === HERE && r.ovr != null && !ovrYears(r).length));
    if (old.length) out.push({ text: `${old.length} ${old.length === 1 ? "recruit needs" : "recruits need"} a ${y} overall.`, more: listNames(old), acts: go("roster", "Update roster") + (old.some(r => r.ovr != null) ? `<button type="button" class="link" data-ovrok>They’re already up to date</button>` : "") });
  }
  if (stage === "pre" || stage === "off") {
    const open = Object.keys(ROLES).filter(k => !staffNow().some(s => s.role === k));
    if (open.length === 3) out.push({ text: `No coaches added yet.`, acts: go("staff", "Add staff") });
    const holes = here.map(r => [r, gaps(r).filter(h => stage !== "pre" || h !== "overall")]).filter(x => x[1].length);
    if (holes.length) out.push({ text: `${holes.length} ${holes.length === 1 ? "recruit is" : "recruits are"} missing details.`, more: `<details><summary>Show who</summary><ul>${holes.map(([r, h]) => `<li><a class="link" href="${playerLink(r)}">${esc(fullName(r))}</a> <span class="soft">${h.join(", ")}</span></li>`).join("")}</ul></details>` });
  }
  if (stage === "b4" || stage === "off") {
    if ((here.length || staffNow().length) && !staffAwards(y).length && !data.recruits.some(r => r.awards.some(a => a.season === y))) out.push({ text: `No ${y} awards added. You can add them when you start the next year.` });
    const cls = data.recruits.filter(r => joinYear(r) === y + 1).length;
    if (!cls) out.push({ text: `Nobody is in your ${y + 1} class yet.`, acts: go("signing", "Add a class") });
  }
  return out;
}
const checkList = list => `<ul class="checks">${list.map(c => `<li><span>${c.text}</span>${c.more ? `<small>${c.more}</small>` : ""}${c.acts ? `<span class="acts">${c.acts}</span>` : ""}</li>`).join("")}</ul>`;
const advanceLabel = () => { const n = nextStage(); return n ? (n.k === "off" ? "Go to the offseason" : `Advance to ${n.l.replace(/^[A-Z]/, c => /^Week/.test(n.l) ? c : c.toLowerCase())}`) : `Start the ${data.clock.season + 1} season`; };
function weekPanel() {
  const { season, stage, byes } = data.clock, list = weekChecks(), g = stageGame();
  const now = g ? `${esc(versus(g))}${g.us != null && g.them != null ? `, ${score(g)}` : ""}` : byes.includes(stage) ? (stageOf(stage).slot.week < 15 ? "Bye week" : "Didn’t play") : "";
  return `<section class="week" aria-label="This week"><div class="week-now"><p>${season} season</p><h2>${stageOf(stage).l}</h2>${now ? `<p class="soft">${now}</p>` : ""}<button type="button" class="btn btn-main" data-advance>${advanceLabel()}</button></div>
    <div class="week-list">${list.length ? `<h3>Still to do</h3>${checkList(list)}` : `<h3>All caught up</h3><p class="hint">Nothing is missing. You’re good to move on.</p>`}</div></section>`;
}

function advance() {
  const n = nextStage();
  if (!n) return data.recruits.some(r => onTeam(r) && (arrived(r) || incoming(r))) || staffNow().length ? goTo("newyear") : finishYear(null);
  const before = JSON.stringify(data);
  data.clock.stage = n.k; save(); render();
  toast(`Now in ${data.clock.season}, ${n.l.toLowerCase()}`, () => undoTo(before));
}
function askAdvance() {
  const list = weekChecks().filter(c => !c.quiet); // you already chose to skip those
  if (!list.length) return $("#advDialog").close(), advance();
  $("#advTitle").textContent = `Before you leave ${stageOf(data.clock.stage).l.toLowerCase()}`;
  $("#advBody").innerHTML = checkList(list); $("#advGo").textContent = `${advanceLabel()} anyway`;
  if (!$("#advDialog").open) $("#advDialog").showModal();
}
$("#advGo").addEventListener("click", () => { $("#advDialog").close(); advance(); });
document.addEventListener("click", e => {
  const t = e.target.closest("[data-advance], [data-bye], [data-seasonover], [data-ovrok], #advBody a"); if (!t) return;
  const d = t.dataset, open = $("#advDialog").open;
  if ("advance" in d) askAdvance();
  else if (d.bye) { data.clock.byes = [...new Set([...data.clock.byes, ...d.bye.split(" ")])]; save(); render(); if (open) { if (weekChecks().some(c => !c.quiet)) askAdvance(); else { $("#advDialog").close(); advance(); } } }
  else if ("ovrok" in d) {
    const before = JSON.stringify(data), y = data.clock.season, list = data.recruits.filter(r => onTeam(r) && arrived(r) && r.ovr != null && r.seasons[y]?.ovr == null);
    for (const r of list) {
      const ys = ovrYears(r), now = r.ovr;
      // The edit screen used to save a new overall over last season's. Put last season's back.
      if (ys.length === 1 && ys[0] === y - 1 && r.startOvr != null && r.seasons[y - 1].ovr !== r.startOvr) r.seasons[y - 1].ovr = r.startOvr;
      setOvr(r, y, now);
    }
    save(); render(); if (open) askAdvance();
    toast(`Saved ${y} overalls for ${list.length} ${list.length === 1 ? "player" : "players"}`, () => undoTo(before));
  }
  else if ("seasonover" in d) { const before = JSON.stringify(data); $("#advDialog").close(); data.clock.stage = "off"; save(); render(); toast("Moved to the offseason", () => undoTo(before)); }
  else $("#advDialog").close();
});

/* ---------- starting the next year ---------- */
const yearIn = (r, y) => r.seasons[y]?.year || r.year;
const redshirted = r => r.year.includes("RS") || Object.values(r.seasons).some(s => s.rs);
function yearAfter(year, rs) { if (rs) return year + " (RS)"; const i = YEARS.indexOf(year) + 2; return i < YEARS.length ? YEARS[i] : null; }
// A senior who transfers in must have a year left, so they come back as a redshirt senior.
const nextYear = (r, cur, rs) => yearAfter(cur, rs) || (incoming(r) && !cur.includes("RS") ? cur + " (RS)" : cur);
function newYearPage() {
  const y = data.clock.season, list = data.recruits.filter(r => onTeam(r) && (arrived(r) || incoming(r))).sort((a, b) => incoming(a) - incoming(b) || YEARS.indexOf(yearIn(a, y)) - YEARS.indexOf(yearIn(b, y)) || SORTS.pos(a, b) || SORTS.name(a, b)), next = data.recruits.filter(r => onTeam(r) && joinYear(r) === y + 1 && !incoming(r)).length;
  const row = r => {
    const cur = yearIn(r, y), n = esc(fullName(r)), used = cur.includes("RS") || redshirted(r), gp = seasonsOf(r).includes(y) ? seasonStats(r, y).gp : 0, coming = incoming(r), done = !coming && yearAfter(cur) == null;
    return `<tr data-rid="${esc(r.id)}"><th scope="row">${n} <small>${r.pos}${coming ? ", transferring in" : ""}${r.ovr != null ? `, ${r.ovr} overall` : ""}</small></th><td>${cur}</td><td class="n">${coming ? "–" : gp}</td>
      <td>${used ? `<span class="soft">Already used</span>` : `<label class="played"><input type="checkbox" name="rs"><span class="sr">Redshirted ${n}</span>${gp > 4 ? `<small>Over 4 games</small>` : ""}</label>`}</td>
      <td><select name="status" aria-label="Status for ${n}">${Object.entries(STATUSES).map(([k, l]) => `<option value="${k}" ${k === (done ? "graduated" : "team") ? "selected" : ""}>${k === "team" ? (coming ? "Joining" : "Staying") : l}</option>`).join("")}</select><span class="pick-row" hidden><input name="round" type="number" min="1" max="7" placeholder="Round" aria-label="Draft round for ${n}"><input name="pick" type="number" min="1" max="300" placeholder="Pick" aria-label="Draft pick for ${n}"><input name="nfl" list="nfl" maxlength="40" placeholder="NFL team" aria-label="NFL team for ${n}"></span></td>
      <td class="next"></td></tr>`;
  };
  setTimeout(() => $$("#yearForm [data-rid]").forEach(paintNext));
  return subHero(`On to ${y + 1}`, list.length ? `Check off who redshirted in ${y}. Everyone else moves up a year, and seniors graduate.` : `Add any awards and staff changes, then start the season.`) + `<main class="wrap page"><form id="yearForm" novalidate>
    ${list.length ? `<section class="sec"><h2>Your ${y} players</h2><div class="table-wrap entry" tabindex="0" role="region" aria-label="Players moving to ${y + 1}"><table class="pin"><thead><tr>${["Name", `${y}`, "Games", "Redshirted", "What’s next", `${y + 1}`].map((h, i) => `<th scope="col" class="plain${i === 2 ? " n" : ""}">${h}</th>`).join("")}</tr></thead><tbody>${list.map(row).join("")}</tbody></table></div>${next ? `<p class="hint year-note">Your ${y + 1} class of ${next} joins the team and keeps the year you gave them. Transfers are in the list above.</p>` : ""}</section>` : ""}
    ${staffNow().length ? `<section class="sec"><h2>Coaching staff</h2><p class="hint">Did anyone leave? Uncheck them, then say where they went and who you hired.</p><div class="staff-rows">${staffNow().map(s => `<div class="staff-row" data-sid="${s.id}"><label class="played"><input type="checkbox" name="stays" checked><span>${esc(s.name)} <small>${ROLES[s.role]}</small></span></label><input name="hire" maxlength="50" autocomplete="off" placeholder="New ${ROLES[s.role].toLowerCase()}" aria-label="New ${ROLES[s.role].toLowerCase()}" hidden><div class="went" hidden>${jobInputs(s.name, "Where did they go?")}</div></div>`).join("")}</div></section>` : ""}
    ${data.staff.some(s => s.to) ? `<section class="sec"><h2>Past coaches</h2><p class="hint">Did any of them change jobs? Skip anyone who stayed put.</p><div class="staff-rows">${data.staff.filter(s => s.to).sort((a, b) => b.to - a.to).map(s => `<div class="staff-row past-row" data-pid="${s.id}"><span>${esc(s.name)} <small>${esc(jobNow(s))}</small></span><div class="went">${jobInputs(s.name, "Same as before")}</div></div>`).join("")}</div></section>` : ""}
    <section class="sec"><h2>${y} awards</h2><p class="hint">Add any your players or coaches won. Skip this if there weren’t any, or if you already added them.</p><div id="awardRows">${awardRow(y)}</div><button type="button" class="link" data-awardrow>Add another award</button></section>
    <p class="form-err" id="yearErr" role="alert" hidden></p><div class="save-bar"><button type="submit" class="btn btn-main">Start the ${y + 1} season</button><a class="btn btn-line" href="#team">Not yet</a></div></form></main>`;
}
const awardRow = y => `<div class="award-row"><select name="who" aria-label="Who won">${`<option value="">Choose who won</option>` + (staffNow().length ? `<optgroup label="Staff">${staffNow().map(s => `<option value="s:${s.id}">${esc(s.name)}, ${ROLES[s.role].toLowerCase()}</option>`).join("")}</optgroup><optgroup label="Players">` : "") + data.recruits.filter(r => onTeam(r) && arrived(r, y)).sort(SORTS.name).map(r => `<option value="${esc(r.id)}">${esc(fullName(r))}, ${r.pos}</option>`).join("") + (staffNow().length ? "</optgroup>" : "")}</select><input name="what" list="awardNames" maxlength="50" autocomplete="off" placeholder="Award" aria-label="Award"></div>`;
function paintNext(tr) {
  const r = data.recruits.find(x => x.id === tr.dataset.rid), rs = !!$("[name=rs]", tr)?.checked, s = $("[name=status]", tr).value, cur = yearIn(r, data.clock.season);
  $(".pick-row", tr).hidden = s !== "drafted";
  $(".next", tr).innerHTML = s === "team" ? `<b>${nextYear(r, cur, rs)}</b>` : `<span class="soft">Alumni</span>`;
}
// form is null when there's nobody to move up
function finishYear(form) {
  const y = data.clock.season, before = JSON.stringify(data);
  if (form) {
    const bad = $$("input[type=number]", form).find(i => !i.closest("[hidden]") && !i.checkValidity()), half = $$(".award-row", form).find(d => $("[name=what]", d).value.trim() && !$("[name=who]", d).value || $("[name=who]", d).value && !$("[name=what]", d).value.trim());
    const fail = (m, el) => { $("#yearErr").hidden = false; $("#yearErr").textContent = m; el.focus(); };
    if (bad) return fail(bad.name === "round" ? "Draft rounds go from 1 to 7." : "Draft picks go from 1 to 300.", bad);
    if (half) return fail("Pick both who won and the award, or clear that row.", $("[name=who]", half).value ? $("[name=what]", half) : $("[name=who]", half));
    const noTeam = $$(".went", form).find(d => !d.hidden && jobMissingTeam(d));
    if (noTeam) return fail("Enter the team for that new job.", $("[name=jobTeam]", noTeam));
    for (const d of $$(".past-row", form)) { const j = readJob(d, y + 1); if (j) addJob(staffById(d.dataset.pid), j); }
    for (const d of $$(".award-row", form)) { const v = $("[name=who]", d).value, r = v.startsWith("s:") ? staffById(v.slice(2)) : data.recruits.find(x => x.id === v); if (r) r.awards.push({ name: $("[name=what]", d).value.trim(), season: y }); }
    for (const d of $$(".staff-row[data-sid]", form)) if (!$("[name=stays]", d).checked) { const s = staffById(d.dataset.sid), name = $("[name=hire]", d).value.trim(); s.to = y; const j = readJob(d, y + 1); if (j) addJob(s, j); if (name) data.staff.push(cleanStaff({ role: s.role, name, from: y + 1 })); }
    for (const tr of $$("[data-rid]", form)) {
      const r = data.recruits.find(x => x.id === tr.dataset.rid), v = n => $(`[name=${n}]`, tr).value, rs = !!$("[name=rs]", tr)?.checked, cur = yearIn(r, y), s = v("status");
      if (!incoming(r, y)) {
        if (r.ovr != null && r.seasons[y]?.ovr == null) setOvr(r, y, r.ovr); // keep what they were this year
        const was = (r.seasons[y] ||= { year: cur }); was.year ||= cur; if (rs) was.rs = true;
      }
      if (s !== "team") { r.status = s; r.leftYear = y; r.year = cur; if (s === "drafted") r.draft = { round: num(v("round"), 1, 7), pick: num(v("pick"), 1, 300), team: v("nfl").trim() }; continue; }
      r.year = nextYear(r, cur, rs);
      (r.seasons[y + 1] ||= {}).year = r.year;
    }
  }
  for (const r of data.recruits) if (onTeam(r) && joinYear(r) === y + 1) (r.seasons[y + 1] ||= {}).year ||= r.year;
  data.clock = { season: y + 1, stage: "pre", byes: [] }; data.program.season = y + 2;
  data = cleanData(data); ui.tab = "team";
  const ok = save(); goTo("team");
  const joined = data.recruits.filter(r => onTeam(r) && joinYear(r) === y + 1).length;
  if (ok) toast(`Welcome to ${y + 1}${joined ? `. ${joined} ${joined === 1 ? "commit" : "commits"} joined the team` : ""}`, () => undoTo(before));
}
$("#pageView").addEventListener("change", e => { const tr = e.target.closest("#yearForm [data-rid]"); if (!tr) return; if (e.target.name === "rs" && e.target.checked) $("[name=status]", tr).value = "team"; else if (e.target.name === "rs" && !incoming(data.recruits.find(r => r.id === tr.dataset.rid)) && yearAfter(yearIn(data.recruits.find(r => r.id === tr.dataset.rid), data.clock.season)) == null) $("[name=status]", tr).value = "graduated"; paintNext(tr); });
$("#pageView").addEventListener("change", e => {
  if (e.target.name === "stays") { const i = $("[name=hire]", e.target.closest(".staff-row")); i.hidden = $(".went", e.target.closest(".staff-row")).hidden = e.target.checked; if (!i.hidden) $("[name=jobRole]", e.target.closest(".staff-row")).focus(); }
  else if (e.target.name === "who" && e.target.closest(".award-row")) $("[name=what]", e.target.closest(".award-row")).setAttribute("list", e.target.value.startsWith("s:") ? "coachAwards" : "awardNames");
});
$("#pageView").addEventListener("submit", e => { if (e.target.id === "yearForm") { e.preventDefault(); finishYear(e.target); } });
$("#pageView").addEventListener("click", e => { if ("awardrow" in e.target.dataset) { $("#awardRows").insertAdjacentHTML("beforeend", awardRow(data.clock.season)); $("#awardRows .award-row:last-child select").focus(); } });

/* ---------- milestones ---------- */
// [what, value, season marks, career marks]
const MARKS = [
  ["passing yards", s => s.pYds, [2000, 3000, 4000, 5000], [5000, 7500, 10000, 12500]], ["passing TDs", s => s.pTD, [20, 30, 40, 50], [50, 75, 100]],
  ["rushing yards", s => s.rYds, [1000, 1500, 2000], [1000, 2000, 3000, 4000, 5000]], ["rushing TDs", s => s.rTD, [10, 15, 20, 25], [25, 40, 50]],
  ["receiving yards", s => s.cYds, [1000, 1500, 2000], [1000, 2000, 3000, 4000]], ["catches", s => s.cRec, [50, 75, 100], [100, 150, 200]], ["receiving TDs", s => s.cTD, [10, 15, 20], [20, 30, 40]],
  ["tackles", tackles, [50, 100, 150], [100, 200, 300, 400]], ["sacks", s => s.dSck, [10, 15, 20], [20, 30, 40]], ["interceptions", s => s.dInt, [5, 10], [10, 15, 20]],
  ["pancakes", s => s.bPan, [50, 75, 100], [100, 200, 300]], ["field goals", s => s.kFgm, [20, 30], [50, 75, 100]],
];
// Season and career totals for everyone, used to see what a save just changed
const snapshotMarks = () => ({ book: recordBook(), marks: new Map(data.recruits.map(r => [r.id, { career: careerStats(r).stats, seasons: Object.fromEntries(seasonsOf(r).map(y => [y, seasonStats(r, y).stats])) }])) });
function reachedMarks(before, after) {
  const out = [], none = { career: {}, seasons: {} };
  for (const r of data.recruits) {
    const a = before.get(r.id) || none, b = after.get(r.id);
    for (const [what, f, sm, cm] of MARKS) {
      const step = (o, n, marks, level) => { const x = f(o) || 0, v = f(n) || 0, at = marks.filter(m => x < m && v >= m).at(-1); if (at) out.push({ r, what, level, at, v }); return !!at; };
      // One season's 1,000 is the same news as a career's first 1,000, so say it once.
      let said = false; for (const y in b.seasons) said = step(a.seasons[y] || {}, b.seasons[y], sm, "season") || said;
      if (seasonsOf(r).length > 1 || !said) step(a.career, b.career, cm, "career");
    }
  }
  return out;
}
// What each player could reach in about a game: { r, text, games }
function upcoming(list) {
  const y = data.clock.season; if (data.clock.stage === "off" || data.clock.stage === "pre") return [];
  const out = [], book = data.games.length > 5 ? recordBook() : null, rec = label => book?.flatMap(g => g[1]).find(x => x.label.toLowerCase() === label || label === "field goals" && x.label === "Field goals made");
  for (const r of list) {
    if (!seasonsOf(r).includes(y)) continue;
    const s = seasonStats(r, y), c = careerStats(r); if (s.gp < 2) continue;
    for (const [what, f, sm, cm] of MARKS) {
      const now = f(s.stats) || 0, all = f(c.stats) || 0, rate = now / s.gp; if (rate <= 0) continue;
      const near = need => need > 0 && need <= Math.max(1, rate * 1.5), one = (n, w) => `${whole(n)} ${n === 1 ? w.replace(/(yard|TD|tackle|sack|pancake|goal|interception)s$/, "$1").replace(/catches$/, "catch") : w}`;
      const add = (need, tail) => out.push({ r, games: need / rate, text: `needs ${one(need, what)} ${tail}` });
      const m1 = sm.find(m => m > now), m2 = cm.find(m => m > all);
      if (m1 && near(m1 - now)) add(m1 - now, `for ${whole(m1)} this season`);
      if (m2 && c.seasons > 1 && near(m2 - all)) add(m2 - all, `for ${whole(m2)} in their career`);
      const b = rec(what), half = ["sacks"].includes(what) ? .5 : 1;
      if (b?.season && !(b.season.r === r && b.season.year === y) && b.season.v >= now && near(b.season.v - now + half)) add(b.season.v - now + half, `to break the season record`);
      if (b?.career && b.career.r !== r && b.career.v >= all && near(b.career.v - all + half)) add(b.career.v - all + half, `to break ${esc(fullName(b.career.r))}’s career record`);
    }
  }
  return out.sort((a, b) => (/record/.test(b.text) - /record/.test(a.text)) || a.games - b.games);
}
function watchSection() {
  const list = upcoming(data.recruits.filter(onTeam)).slice(0, 6);
  return list.length ? `<section class="watch"><h2>Milestone watch</h2><ul>${list.map(m => `<li><a class="link" href="${playerLink(m.r)}">${esc(fullName(m.r))}</a> ${m.text}.</li>`).join("")}</ul></section>` : "";
}
function playerWatch(r) {
  const list = onTeam(r) ? upcoming([r]).slice(0, 4) : [];
  return list.length ? `<section class="watch-side"><h2>Within reach</h2><ul class="highs">${list.map(m => `<li><span>${m.text.replace(/^n/, "N")}</span></li>`).join("")}</ul></section>` : "";
}
