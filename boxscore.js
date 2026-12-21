"use strict";
/* ---------- box score ---------- */
function boxPage({ id }) {
  const g = gameById(id), lines = gameLines()[g.id] || [], done = g.us != null && g.them != null, won = done && g.us > g.them, tied = done && g.us === g.them;
  const season = data.games.filter(x => x.season === g.season).sort(gameOrder), i = season.indexOf(g), prev = season[i - 1], next = season[i + 1];
  const where = { home: "at home", away: "on the road", neutral: "at a neutral site" }[g.site];
  const say = done ? `${tied ? "Tied" : won ? "Won" : "Lost"} ${Math.max(g.us, g.them)}–${Math.min(g.us, g.them)} ${where}, ${when(g).replace(/^[A-Z]/, c => /^Week/.test(when(g)) ? c : c.toLowerCase())} of ${g.season}.` : `${when(g)} of ${g.season}, ${where}. No final score yet.`;
  const team = (name, rank, pts, mine) => `<div class="box-team${mine ? " mine" : ""}${done && (mine ? won : !won && !tied) ? " won" : ""}"><span>${rank ? `<small>#${rank}</small> ` : ""}${esc(name)}</span><b>${pts ?? "–"}</b></div>`;
  // One table per kind of stat, with everyone who had a number in it
  const tables = Object.keys(STAT_GROUPS).map(grp => {
    const keys = Object.keys(STAT_GROUPS[grp].stats), rows = lines.filter(([, s]) => keys.some(k => s[k])).sort((a, b) => impact(b[1]) - impact(a[1]));
    if (!rows.length) return "";
    const total = addStats(rows.map(x => x[1]));
    return `<section class="sec"><h2>${STAT_GROUPS[grp].name}</h2><div class="table-wrap" tabindex="0" role="region" aria-label="${STAT_GROUPS[grp].name}"><table class="pin stat-table box-table"><thead><tr><th scope="col" class="plain">Player</th>${COLUMNS[grp].map(([h, full]) => `<th scope="col" class="plain"><abbr title="${full}">${h}</abbr></th>`).join("")}</tr></thead>
      <tbody>${rows.map(([r, s]) => `<tr data-open="${esc(r.id)}"><th scope="row"><a class="link" href="${playerLink(r)}">${esc(fullName(r))}</a><small>${r.pos}${r.number ? " #" + r.number : ""}</small></th>${COLUMNS[grp].map(([, , f]) => `<td>${f(s)}</td>`).join("")}</tr>`).join("")}</tbody>
      ${rows.length > 1 ? `<tfoot><tr><th scope="row">Total</th>${COLUMNS[grp].map(([, , f]) => `<td>${f(total)}</td>`).join("")}</tr></tfoot>` : ""}</table></div></section>`;
  }).join("");
  const quiet = lines.filter(([, s]) => !Object.values(s).some(Boolean)).map(([r]) => r);
  return subHero(esc(versus(g)), say, `<a class="btn btn-hero" href="#game/${encodeURIComponent(g.id)}">Edit game</a><a class="btn btn-ghost" href="#opponents/${encodeURIComponent(g.opp)}">All games vs ${esc(g.opp)}</a>`) + `<main class="wrap page">
    <div class="box-head"><div class="box-score">${team(data.program.name || "Your team", g.usRank, g.us, true)}${team(g.opp, g.themRank, g.them, false)}</div>
      <div class="box-star"><p class="soft">Player of the game</p><p>${topPerformer(g, gameLines())}</p></div></div>
    ${tables || `<div class="empty"><h2>No player stats</h2><p>Nobody’s stats were logged for this game.</p><a class="btn btn-main" href="#game/${encodeURIComponent(g.id)}">Add stats</a></div>`}
    ${quiet.length ? `<p class="hint">Also played: ${listNames(quiet, 20)}.</p>` : ""}
    <nav class="pager box-pager" aria-label="Other games">${prev ? `<a class="link" href="#box/${encodeURIComponent(prev.id)}">Previous: ${esc(versus(prev))}</a>` : "<span></span>"}<a class="link" href="#season/${g.season}">${g.season} season</a>${next ? `<a class="link" href="#box/${encodeURIComponent(next.id)}">Next: ${esc(versus(next))}</a>` : "<span></span>"}</nav></main>`;
}
