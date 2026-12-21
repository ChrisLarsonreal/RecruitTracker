"use strict";
/* ---------- worst game ---------- */
// Like the score that picks top performers, but mistakes cost more
const dayGrade = s => impact(s) - (s.pInt || 0) * 2 - (s.pSck || 0) * .5 - Math.max(0, (s.pAtt || 0) - (s.pCmp || 0)) * .25 - (s.rFum || 0) * 5 - (s.cDrp || 0) * 2 + (s.bPan || 0) - (s.bSck || 0) * 4 - Math.max(0, (s.kFga || 0) - (s.kFgm || 0)) * 4 - Math.max(0, (s.kXpa || 0) - (s.kXpm || 0)) * 2 + (s.uNum ? (s.uYds / s.uNum - 42) * .5 + (s.uIn || 0) : 0);
function dayLine(r, s) {
  const n = (k, one, many = one + "s") => `${whole(s[k] || 0)} ${s[k] === 1 ? one : many}`, bad = t => `<b class="bad">${t}</b>`, out = [], plays = g => POSITION_STATS[r.pos].includes(g);
  if (s.pAtt) out.push(`${s.pCmp || 0} of ${s.pAtt} passing`, `${whole(s.pYds || 0)} yards`, n("pTD", "passing TD"));
  if (s.pInt) out.push(bad(n("pInt", "interception")));
  if (s.pSck) out.push(`sacked ${s.pSck === 1 ? "once" : s.pSck + " times"}`);
  if (s.rCar || s.rYds) out.push(`${n("rCar", "carry", "carries")} for ${whole(s.rYds || 0)} yards`);
  if (s.rTD) out.push(n("rTD", "rushing TD"));
  if (s.rFum) out.push(bad(n("rFum", "fumble")));
  if (s.cRec || s.cYds) out.push(`${n("cRec", "catch", "catches")} for ${whole(s.cYds || 0)} yards`);
  if (s.cTD) out.push(n("cTD", "receiving TD"));
  if (s.cDrp) out.push(bad(n("cDrp", "drop")));
  if (plays("blocking") && (s.bPan || s.bSck)) out.push(n("bPan", "pancake"));
  if (s.bSck) out.push(bad(n("bSck", "sack allowed", "sacks allowed")));
  if (plays("defense") || tackles(s)) out.push(`${whole(tackles(s))} ${tackles(s) === 1 ? "tackle" : "tackles"}`);
  if (s.dSck) out.push(n("dSck", "sack"));
  if (s.dInt) out.push(n("dInt", "interception"));
  if (s.kFga) out.push((s.kFgm || 0) < s.kFga ? bad(`${s.kFgm || 0} of ${s.kFga} on field goals`) : `${s.kFgm} of ${s.kFga} on field goals`);
  if ((s.kXpa || 0) > (s.kXpm || 0)) out.push(bad(`${s.kXpa - (s.kXpm || 0)} missed extra ${s.kXpa - (s.kXpm || 0) === 1 ? "point" : "points"}`));
  if (s.uNum) out.push(`${n("uNum", "punt")} averaging ${fmt((s.uYds || 0) / s.uNum, 1)}`);
  return out.join(", ");
}
function worstSection(r) {
  // Games with nothing typed in don't count, since that usually just means it wasn't tracked
  const log = gameLog(r).filter(x => Object.values(x.line.stats).some(Boolean));
  if (log.length < 3) return "";
  const w = log.reduce((a, b) => dayGrade(b.line.stats) < dayGrade(a.line.stats) ? b : a);
  return `<section><h2>Worst game</h2><p><a class="link" href="#box/${encodeURIComponent(w.game.id)}">${esc(versus(w.game))}</a>, ${w.game.season} <span class="soft">${score(w.game)}</span></p><p class="worst">${dayLine(r, w.line.stats)}</p></section>`;
}

/* ---------- the GOATs ---------- */
// Career stats matter most, then awards, peak overall and the draft. A long career can keep adding up.
function goatScore(r) {
  const c = careerStats(r);
  if (!Object.values(c.stats).some(Boolean) && !ownAwards(r).length) return 0;
  const peak = Math.max(r.ovr ?? 0, ...ovrYears(r).map(y => r.seasons[y].ovr));
  return Math.max(1, Math.round(Math.min(1.6, Math.max(0, careerWork(c.stats) / CAREER[r.pos])) * 50 + clamp1((peak - 70) / 25) * 20 + Math.min(40, r.awards.reduce((n, a) => n + awardPoints(a.name), 0)) + (r.status === "drafted" ? (DRAFT_POINTS[r.draft.round] ?? 8) * .6 : 0)));
}
function goatsPage() {
  const all = data.recruits.map(r => ({ r, s: goatScore(r) })).filter(x => x.s).sort((a, b) => b.s - a.s || SORTS.name(a.r, b.r));
  const spots = GOATS.map(([title, pos]) => { const list = all.filter(x => pos.includes(x.r.pos)), mine = list.find(x => x.r.id === data.goats[title]); return { title, list, mine: !!mine, top: mine || list[0] }; });
  const card = ({ title, list, mine, top: { r, s } }) => {
    const c = careerStats(r), ys = seasonsOf(r), next = list.filter(x => x.r !== r).slice(0, 2), won = awardList(r).slice(0, 3);
    return `<article class="goat"><div class="goat-art">${jersey(r, { away: true })}</div><div class="goat-info"><p>${title}</p><h2><a href="${playerLink(r)}">${esc(fullName(r))}</a></h2><p class="soft">${[ys.length ? (ys.length > 1 ? `${ys[0]} to ${ys.at(-1)}` : ys[0]) : "", !onTeam(r) ? esc(statusText(r)) : ""].filter(Boolean).join(", ")}</p>
      ${won.length ? `<ul class="badges">${won.map(([n, y]) => `<li><b>${esc(n)}</b>${y.length ? " " + y.join(", ") : ""}</li>`).join("")}</ul>` : ""}
      <dl class="facts">${headlines(r.pos).slice(0, 4).map(([l, f]) => `<div><dt>${l}</dt><dd>${f(c.stats, c.gp)}</dd></div>`).join("")}<div><dt>GOAT score</dt><dd>${s}</dd></div></dl>
      ${next.length ? `<p class="next-up">Next in line: ${next.map(x => `<a class="link" href="${playerLink(x.r)}">${esc(fullName(x.r))}</a> <span class="soft">${x.s}</span>`).join(", ")}</p>` : `<p class="next-up soft">No competition yet.</p>`}
      ${list.length > 1 ? `<label class="goat-pick">${mine ? "Your pick" : "Disagree?"}<select data-goat="${title}"><option value="">Let the site decide</option>${list.map(x => `<option value="${esc(x.r.id)}" ${mine && x.r === r ? "selected" : ""}>${esc(fullName(x.r))}</option>`).join("")}</select></label>` : ""}</div></article>`;
  };
  const filled = spots.filter(x => x.top), open = spots.filter(x => !x.top && x.title !== "Athlete");
  return subHero("GOATs", all.length ? `${esc(fullName(all[0].r))} is the greatest player you’ve had so far.` : "The greatest player you’ve had at every position.") + `<main class="wrap page">${filled.length ? `<div class="goats">${filled.map(card).join("")}</div>
    ${open.length ? `<p class="hint">Still up for grabs: ${open.map(x => x.title.toLowerCase()).join(", ")}.</p>` : ""}
    <details class="more how"><summary>How GOAT scores work</summary><p>Career stats count the most, then awards, their best overall and where they were drafted. There’s no limit for a great career, so it rewards players who did it for years. It only knows what you’ve entered, and only stats from their time with you.</p></details>` : `<div class="empty"><h2>No GOATs yet</h2><p>Log some stats or add an award, and the best player at each position shows up here.</p><a class="btn btn-main" href="#game/new">Log a game</a></div>`}</main>`;
}
$("#pageView").addEventListener("change", e => {
  const t = e.target.dataset.goat; if (!t) return;
  if (e.target.value) data.goats[t] = e.target.value; else delete data.goats[t];
  save(); repaint(); $$("[data-goat]").find(x => x.dataset.goat === t)?.focus();
});
