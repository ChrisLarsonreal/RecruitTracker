"use strict";
/* ---------- add a whole class ---------- */
const CLASS_COLS = ["first", "last", "pos", "arch", "stars", "ovr", "dev", "city", "state", "year", "source"];
let signing = null; // { year, rows }
const blankRows = n => Array.from({ length: n }, () => ({}));
const signDraft = () => KEY + ".class";
function signingPage({ here } = {}) {
  if (!signing || signing.key !== KEY) {
    signing = null;
    try { const d = JSON.parse(localStorage.getItem(signDraft())); if (d && Array.isArray(d.rows)) signing = { year: num(d.year, 2000, 2100) || data.program.season, rows: d.rows.filter(r => r && typeof r === "object") }; } catch { /* no draft */ }
    signing ||= { year: data.program.season, rows: [] };
    signing.key = KEY; while (signing.rows.length < 10) signing.rows.push({});
  }
  if (here && !filledRows().length) signing.rows = blankRows(10).map(() => ({ source: HERE, year: "Junior" }));
  const sel = (n, i, options, v, label) => `<select name="${n}" aria-label="${label}, row ${i + 1}">${options.map(([k, l]) => `<option value="${esc(k)}" ${String(v ?? "") === String(k) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  const txt = (n, i, v, label, extra = "") => `<input name="${n}" value="${esc(v ?? "")}" aria-label="${label}, row ${i + 1}" autocomplete="off" ${extra}>`;
  const states = [["", "State"], ...Object.entries(STATES), ["INTL", "Outside the US"]];
  const row = (r, i) => `<tr data-i="${i}"><td>${txt("first", i, r.first, "First name", 'maxlength="30" class="w-name"')}</td><td>${txt("last", i, r.last, "Last name", 'maxlength="30" class="w-name"')}</td><td><select name="pos" aria-label="Position, row ${i + 1}"><option value="">Pos</option>${posOptions.replace(`<option>${r.pos}</option>`, `<option selected>${r.pos}</option>`)}</select></td><td>${archSelect(r, i)}</td><td>${sel("stars", i, [["", "–"], ...[5, 4, 3, 2, 1].map(n => [n, n + (n > 1 ? " stars" : " star")])], r.stars, "Stars")}</td><td>${txt("ovr", i, r.ovr, "Overall", 'type="number" min="0" max="99"')}</td><td>${sel("dev", i, [["", "Unknown"], ...["Normal", "Impact", "Star", "Elite"].map(v => [v, v])], r.dev, "Development")}</td><td>${txt("city", i, r.city, "Hometown", 'maxlength="40" class="w-name"')}</td><td>${sel("state", i, states, r.state, "State")}</td><td>${sel("year", i, YEARS.map(v => [v, v]), r.year || "Freshman", "Year")}</td><td>${sel("source", i, SOURCES.map(v => [v, v]), r.source || "High school", "Came from")}</td></tr>`;
  return subHero(here ? "Add your roster" : "Add a class", here ? "Add anyone from your starting roster you want to follow. Only the last name and position are required." : "One row per player. Only the last name and position are required, and you can fill in the rest later.") + `<main class="wrap page"><form id="classForm" novalidate>
    <div class="sec-tools season-pick"><label>Recruiting class<input name="classYear" type="number" min="2000" max="2100" value="${signing.year}"></label><span class="hint">Players marked “Already on the team” don’t count toward a class. For transfers, pick the year they are right now and the site works out their high school class.</span></div>
    <div class="table-wrap entry sign" tabindex="0" role="region" aria-label="New recruits"><table><thead><tr>${["First name", "Last name", "Position", "Archetype", "Stars", "Overall", "Development", "Hometown", "State", "Year", "Came from"].map(h => `<th scope="col" class="plain">${h}</th>`).join("")}</tr></thead><tbody>${signing.rows.map(row).join("")}</tbody></table></div>
    <p class="form-err" id="classErr" role="alert" hidden></p><div class="save-bar"><button type="submit" class="btn btn-main" id="classSave">${classLabel()}</button><button type="button" class="btn btn-line" data-morerows>Add 5 rows</button><button type="button" class="link push" data-clearclass>Clear all</button></div></form></main>`;
}
const archSelect = (r, i) => `<select name="arch" aria-label="Archetype, row ${i + 1}"><option value="">${r.pos ? "Choose" : "–"}</option>${(ARCHETYPES[r.pos] || []).map(a => `<option ${a === r.arch ? "selected" : ""}>${a}</option>`).join("")}</select>`;
const filledRows = () => signing.rows.map((r, i) => [r, i]).filter(([r]) => ["first", "last", "pos", "stars", "ovr", "city", "state", "dev"].some(k => r[k]));
const classLabel = () => { const n = filledRows().length; return n ? `Add ${n} ${n === 1 ? "recruit" : "recruits"}` : "Add recruits"; };
const keepClass = () => { try { localStorage.setItem(signDraft(), JSON.stringify({ year: signing.year, rows: signing.rows })); } catch { /* still on screen */ } };
const dropClass = () => { signing = null; try { localStorage.removeItem(signDraft()); } catch { /* nothing saved */ } };
$("#pageView").addEventListener("input", e => {
  const f = e.target.closest("#classForm"); if (!f) return;
  if (e.target.name === "classYear") signing.year = e.target.value;
  else { const tr = e.target.closest("tr[data-i]"), r = signing.rows[+tr.dataset.i]; r[e.target.name] = e.target.value; if (e.target.name === "pos") { r.arch = ""; $("[name=arch]", tr).outerHTML = archSelect(r, +tr.dataset.i); } }
  $("#classSave").textContent = classLabel(); keepClass();
});
$("#pageView").addEventListener("click", e => {
  const d = e.target.dataset;
  if ("morerows" in d) { const n = signing.rows.length; signing.rows.push(...blankRows(5).map(() => signing.rows.at(-1)?.source === HERE ? { source: HERE, year: "Junior" } : {})); keepClass(); repaint(); $(`tr[data-i="${n}"] input`).focus(); }
  else if ("clearclass" in d) { const old = signing; dropClass(); repaint(); toast("Cleared the class", () => { signing = old; keepClass(); if (page().name === "signing") repaint(); }); }
});
$("#pageView").addEventListener("submit", e => {
  if (e.target.id !== "classForm") return; e.preventDefault();
  const f = e.target, fail = (m, el) => { $("#classErr").hidden = false; $("#classErr").textContent = m; el?.focus(); }, at = (i, n) => $(`tr[data-i="${i}"] [name=${n}]`, f), rows = filledRows(), y = f.elements.classYear;
  if (!y.value || !y.checkValidity()) return fail("Enter a class between 2000 and 2100.", y);
  if (!rows.length) return fail("Fill in at least one row first.", at(0, "first"));
  for (const [r, i] of rows) {
    if (!(r.last || "").trim()) return fail(`Row ${i + 1} needs a last name.`, at(i, "last"));
    if (!r.pos) return fail(`Pick a position for ${[r.first, r.last].filter(Boolean).join(" ").trim()}.`, at(i, "pos"));
    if (!at(i, "ovr").checkValidity()) return fail("Overalls go from 0 to 99.", at(i, "ovr"));
  }
  const before = JSON.stringify(data), t = Date.now();
  rows.forEach(([r], n) => data.recruits.push(cleanRecruit({ year: "Freshman", source: "High school", ...r, id: newId(), added: t + n, classYear: COLLEGE.includes(r.source) ? classFor(r.year || "Freshman", data.clock.season) : y.value, joins: y.value }))); const joined = rows.filter(([r]) => r.source !== HERE).length;
  const ok = save(); if (!ok) { data = cleanData(JSON.parse(before)); return; }
  dropClass(); ui.tab = tabOf(data.recruits.at(-1)); goTo("team"); toast(joined ? `Added ${joined} ${joined === 1 ? "recruit" : "recruits"} to the ${y.value} class${rows.length > joined ? ` and ${rows.length - joined} from your roster` : ""}` : `Added ${rows.length} ${rows.length === 1 ? "player" : "players"} from your roster`, () => undoTo(before));
});
// Enter moves down, and off the last row it makes a new one.
$("#pageView").addEventListener("keydown", e => {
  if (e.key !== "Enter" || e.target.tagName !== "INPUT" || !e.target.closest("#classForm tbody")) return;
  e.preventDefault(); const i = +e.target.closest("tr").dataset.i + 1, n = e.target.name;
  if (i >= signing.rows.length) { signing.rows.push(...blankRows(5).map(() => signing.rows.at(-1)?.source === HERE ? { source: HERE, year: "Junior" } : {})); keepClass(); repaint(); }
  $(`tr[data-i="${i}"] [name=${n}]`).focus();
});

/* ---------- roster needs ---------- */
function needsPage() {
  const y = data.clock.season, team = data.recruits.filter(onTeam), rows = ENTRY_GROUPS.map(([title, pos]) => {
    const all = team.filter(r => pos.includes(r.pos)), now = all.filter(r => arrived(r)), out = now.filter(r => yearIn(r, y).startsWith("Senior") && !r.seasons[y]?.rs), stay = now.filter(r => !out.includes(r)), coming = all.filter(r => joinYear(r) === y + 1), want = data.targets[title] ?? DEPTH[title];
    return { title, now, out, stay, coming, want, next: stay.length + coming.length, short: want - stay.length - coming.length };
  }).filter(r => r.want || r.now.length || r.coming.length);
  const worst = rows.filter(r => r.short > 0).sort((a, b) => b.short - a.short), losing = rows.filter(r => r.out.length).sort((a, b) => b.out.length - a.out.length);
  const names = rs => rs.length ? `${rs.length} <small>${listNames([...rs].sort((a, b) => (b.ovr ?? 0) - (a.ovr ?? 0)), 3)}</small>` : `<span class="soft">0</span>`;
  const line = !team.length ? "Add recruits and this page shows who’s leaving and where you’ll be thin." : losing.length ? `After ${y} you lose ${losing.slice(0, 2).map(r => `${r.out.length} of ${r.now.length} ${r.title.toLowerCase()}`).join(" and ")}${losing.length > 2 ? ", plus more" : ""}.` : `No seniors are leaving after ${y}.`;
  return subHero("Roster needs", line, `<a class="btn btn-hero" href="#signing">Add a class</a>`) + `<main class="wrap page">
    ${worst.length && team.length ? `<section class="sec"><h2>Recruit these first</h2><ul class="need-top">${worst.slice(0, 4).map(r => `<li><b>${r.short}</b><span>${r.title}</span><small>${r.next} set for ${y + 1}, you want ${r.want}</small></li>`).join("")}</ul></section>` : ""}
    <section class="sec"><h2>${y + 1} outlook</h2><p class="hint year-note">This only counts recruits you’ve added here, not the players who came with the team. Change “Want” to fit how you build a roster.</p>
    <div class="table-wrap" tabindex="0" role="region" aria-label="Roster needs"><table class="pin needs"><thead><tr>${["Position", `On the team`, "Leaving", "Returning", `${y + 1} class`, `Set for ${y + 1}`, "Want", "Need"].map(h => `<th scope="col" class="plain">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${r.title}</th><td>${r.now.length}</td><td>${names(r.out)}</td><td>${names(r.stay)}</td><td>${names(r.coming)}</td><td><b>${r.next}</b></td><td><input type="number" min="0" max="30" data-want="${r.title}" value="${r.want}" aria-label="How many ${r.title.toLowerCase()} you want"></td><td>${r.short > 0 ? `<b class="short${r.short >= r.want / 2 ? " bad" : ""}">${r.short} more</b>` : `<span class="soft">Set</span>`}</td></tr>`).join("")}</tbody></table></div></section></main>`;
}
$("#pageView").addEventListener("change", e => {
  const t = e.target.dataset.want; if (!t) return;
  const v = num(e.target.value, 0, 30); if (v == null) delete data.targets[t]; else data.targets[t] = v;
  save(); repaint(); $$("[data-want]").find(i => i.dataset.want === t)?.focus();
});

/* ---------- trophy case ---------- */
const TROPHY = {
  cup: `<path d="M30 12h60v10c0 26-10 44-24 49v13h14v10H40V84h14V71C40 66 30 48 30 22z"/><path d="M30 20H14c0 20 8 32 22 34M90 20h16c0 20-8 32-22 34" fill="none" stroke="currentColor" stroke-width="6"/><path d="M28 98h64v14H28z"/>`,
  ball: `<ellipse cx="60" cy="38" rx="34" ry="20" transform="rotate(-28 60 38)"/><path d="M47 45l26-14M52 36l5 8M60 32l5 8M68 28l5 8" class="cut"/><path d="M54 60h12l6 34H48zM34 98h52v14H34z"/>`,
  bowl: `<path d="M16 34h88c0 26-18 44-44 44S16 60 16 34z"/><path d="M52 78h16v14h14v8H38v-8h14zM30 104h60v10H30z"/>`,
  medal: `<path d="M38 8h16l12 36-12 6zM82 8H66L54 44l12 6z"/><circle cx="60" cy="76" r="32"/><path d="m60 56 6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" class="cut-fill"/>`,
};
function trophyPage() {
  const won = t => data.games.filter(g => t.includes(g.type) && g.us != null && g.them != null && g.us > g.them).sort(gameOrder), awards = data.recruits.flatMap(r => r.awards.map(a => ({ r, ...a }))).sort((a, b) => (a.season || 0) - (b.season || 0));
  const is = (re, not) => awards.filter(a => re.test(a.name) && !(not && not.test(a.name)));
  const perfect = [...new Set(data.games.map(g => g.season))].sort().filter(y => { const t = tally(data.games.filter(g => g.season === y)); return t.w >= 10 && !t.l; });
  const game = g => ({ top: String(g.season), sub: `${g.us}–${g.them} over ${esc(g.opp)}`, href: "#season/" + g.season }), person = a => ({ top: esc(fullName(a.r)), sub: [a.season, esc(a.r.pos)].filter(Boolean).join(", "), href: playerLink(a.r) });
  const national = awards.filter(a => AWARDS.indexOf(a.name) >= AWARDS.indexOf("Maxwell Award") || a.name === "National championship MVP");
  const firsts = data.recruits.filter(r => r.status === "drafted" && r.draft.round === 1).sort((a, b) => a.leftYear - b.leftYear || (a.draft.pick ?? 99) - (b.draft.pick ?? 99));
  const shelves = [["National championships", "cup", "gold", won([GAME_TYPES[4]]).map(game)], ["Conference championships", "ball", "gold", won([GAME_TYPES[1]]).map(game)], ["Bowl and playoff wins", "bowl", "silver", won([GAME_TYPES[2], GAME_TYPES[3]]).map(game)], ["Wins over top-10 teams", "bowl", "silver", data.games.filter(g => g.themRank && g.themRank <= 10 && g.us != null && g.us > g.them).sort(gameOrder).map(g => ({ top: `#${g.themRank} ${esc(g.opp)}`, sub: `${g.us}–${g.them}, ${g.season}`, href: "#season/" + g.season }))], ["Undefeated seasons", "cup", "silver", perfect.map(y => { const t = tally(data.games.filter(g => g.season === y)); return { top: String(y), sub: `${t.w}–0`, href: "#season/" + y }; })],
    ["Heisman winners", "ball", "gold", is(/heisman/i).map(person)], ["National awards", "cup", "silver", national.map(a => ({ ...person(a), sub: `${esc(a.name)}${a.season ? ", " + a.season : ""}` }))], ["Coaching awards", "bowl", "gold", data.staff.flatMap(s => s.awards.map(a => ({ s, ...a }))).sort((a, b) => (a.season || 0) - (b.season || 0)).map(a => ({ top: esc(a.s.name), sub: `${esc(a.name)}${a.season ? ", " + a.season : ""}`, href: a.s.to ? "#coaches" : "#staff" }))], ["First-team All-Americans", "medal", "gold", is(/first-team all-american/i).map(person)], ["All-conference and other honors", "medal", "silver", awards.filter(a => !/heisman|first-team all-american|^(national|conference) champion$/i.test(a.name) && !national.includes(a)).map(a => ({ ...person(a), sub: `${esc(a.name)}${a.season ? ", " + a.season : ""}` }))],
    ["First-round picks", "medal", "silver", firsts.map(r => ({ top: esc(fullName(r)), sub: [r.leftYear, r.draft.pick && `pick ${r.draft.pick}`, esc(r.draft.team)].filter(Boolean).join(", "), href: playerLink(r) }))]].filter(s => s[3].length);
  const n = k => shelves.find(s => s[0] === k)?.[3].length || 0, titles = n("National championships"), conf = n("Conference championships"), drafted = data.recruits.filter(r => r.status === "drafted").length;
  const say = [titles && `${titles} national ${titles === 1 ? "title" : "titles"}`, conf && `${conf} conference ${conf === 1 ? "title" : "titles"}`, n("Heisman winners") && `${n("Heisman winners")} Heisman ${n("Heisman winners") === 1 ? "winner" : "winners"}`, drafted && `${drafted} ${drafted === 1 ? "player" : "players"} drafted`].filter(Boolean).join(", ");
  return subHero("Trophy case", say ? say + "." : "Everything you win ends up here.") + `<main class="wrap page">${shelves.length ? shelves.map(([title, shape, metal, items]) => `<section class="shelf"><h2>${title} <span>${items.length}</span></h2><ul class="${metal}">${items.map(i => `<li><a href="${i.href}"><svg viewBox="0 0 120 118" aria-hidden="true">${TROPHY[shape]}</svg><b>${i.top}</b><small>${i.sub}</small></a></li>`).join("")}</ul></section>`).join("") : `<div class="empty"><h2>The shelves are empty</h2><p>Win a conference title game, a bowl or the national championship and log it with that game type. Awards and first-round picks show up too.</p><a class="btn btn-main" href="#game/new">Log a game</a></div>`}</main>`;
}
