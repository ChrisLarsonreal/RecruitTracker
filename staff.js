"use strict";
/* ---------- coaching staff ---------- */
$("#coachAwards").innerHTML = COACH_AWARDS.map(a => `<option value="${esc(a)}">`).join("");
const staffById = id => data.staff.find(s => s.id === id);
const staffNow = (d = data) => Object.keys(ROLES).flatMap(k => d.staff.filter(s => s.role === k && !s.to));
const staffAwards = y => data.staff.flatMap(s => s.awards.filter(a => a.season === y).map(a => ({ s, ...a })));
function dynLine(d) {
  const hc = staffNow(d).find(s => s.role === "HC");
  return hc ? (d.program.label ? `${d.program.label}, coached by ${hc.name}` : `Coached by ${hc.name}`) : d.program.label;
}
const CLIPBOARD = `<svg viewBox="0 0 120 104" aria-hidden="true"><rect x="14" y="12" width="92" height="100" rx="5" fill="#8a6a45"/><rect x="22" y="22" width="76" height="90" fill="#fff"/><rect x="42" y="5" width="36" height="14" rx="4" fill="#5d666d"/><g fill="none" stroke="var(--team-ink)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">`;
const PLAYS = {
  HC: `<circle cx="60" cy="72" r="6"/><circle cx="40" cy="72" r="6"/><circle cx="80" cy="72" r="6"/><path d="M36 42l8 8m0-8l-8 8M56 42l8 8m0-8l-8 8M76 42l8 8m0-8l-8 8"/>`,
  OC: `<circle cx="36" cy="86" r="6"/><circle cx="60" cy="86" r="6"/><path d="M36 78V52q0-10 10-10h26m-7-7 8 7-8 7M66 86h18V64m-7 6 7-8 7 8"/>`,
  DC: `<path d="M34 40l9 9m0-9l-9 9M56 40l9 9m0-9l-9 9M78 40l9 9m0-9l-9 9M39 56l12 24m-9-5 9 6 2-10M83 56L71 80m-2-9 2 10 9-6"/><circle cx="61" cy="90" r="5"/>`,
};
// How the team did in the seasons someone was here
function staffFacts(s) {
  const end = s.to || data.clock.season, gs = data.games.filter(g => g.season >= s.from && g.season <= end), done = gs.filter(g => g.us != null && g.them != null), { w, l } = tally(gs), per = k => done.length ? fmt(mean(done.map(g => g[k])), 1) : "–";
  const titles = t => done.filter(g => g.type === GAME_TYPES[t] && g.us > g.them).length;
  return [["Record", w + l ? `${w}–${l}` : "–"], s.role === "OC" ? ["Points per game", per("us")] : s.role === "DC" ? ["Points allowed per game", per("them")] : null, ["Conference titles", titles(1)], ["National titles", titles(4)]].filter(Boolean);
}
const tenure = s => s.to ? (s.to === s.from ? String(s.from) : `${s.from} to ${s.to}`) : s.from > data.clock.season ? `Starts in ${s.from}` : `Since ${s.from}`;
function staffPage() {
  const badges = s => s.awards.length ? `<ul class="badges">${awardList(s).map(([n, y]) => `<li><b>${esc(n)}</b>${y.length ? " " + y.join(", ") : ""}</li>`).join("")}</ul>` : "";
  const card = k => {
    const s = staffNow().find(x => x.role === k), art = `<div class="staff-art">${CLIPBOARD}${PLAYS[k]}</g></svg></div>`;
    return s ? `<article class="staff-card">${art}<div class="staff-info"><p>${ROLES[k]}</p><h2>${esc(s.name)}</h2><p class="soft">${tenure(s)}</p>${badges(s)}<dl class="facts">${staffFacts(s).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl><div class="acts"><button type="button" class="link" data-staffaward="${s.id}">${s.awards.length ? "Awards" : "Add award"}</button><button type="button" class="link" data-staffedit="${s.id}">Edit</button><button type="button" class="link" data-staffnew="${k}">Replace</button></div></div></article>`
      : `<article class="staff-card empty-spot">${art}<div class="staff-info"><p>${ROLES[k]}</p><h2>Not added</h2><div class="acts"><button type="button" class="btn btn-main" data-staffnew="${k}">Add ${ROLES[k].toLowerCase()}</button></div></div></article>`;
  };
  const past = data.staff.filter(s => s.to).sort((a, b) => b.to - a.to || b.from - a.from);
  return subHero("Coaching staff", "Their awards, and how the team has done with them here.") + `<main class="wrap page"><div class="staff-cards">${Object.keys(ROLES).map(card).join("")}</div>
    ${past.length ? `<section class="sec"><h2>Past staff</h2><div class="table-wrap" tabindex="0" role="region" aria-label="Past staff"><table class="pin"><thead><tr>${["Name", "Role", "Seasons", "Record", "Awards", ""].map(h => `<th scope="col" class="plain">${h || `<span class="sr">Change</span>`}</th>`).join("")}</tr></thead><tbody>${past.map(s => `<tr class="still"><th scope="row">${esc(s.name)}</th><td>${ROLES[s.role]}</td><td>${tenure(s)}</td><td>${staffFacts(s)[0][1]}</td><td>${awardList(s).map(([n, y]) => esc(n) + (y.length ? " " + y.join(", ") : "")).join("; ") || "–"}</td><td><span class="acts"><button type="button" class="link" data-staffaward="${s.id}">Awards</button><button type="button" class="link" data-staffedit="${s.id}">Edit</button></span></td></tr>`).join("")}</tbody></table></div></section>` : ""}</main>`;
}

const SF = $("#staffForm").elements;
let staffJob = null; // { role, id } when editing, { role, old } when hiring
function openStaff({ id, role }) {
  const s = id && staffById(id), old = !id && staffNow().find(x => x.role === role), { season, stage } = data.clock;
  staffJob = { id, role: s ? s.role : role, old: old?.id };
  const job = ROLES[staffJob.role].toLowerCase();
  $("#staffTitle").textContent = s ? `Edit ${s.name}` : `${old ? "New" : "Add"} ${job}`;
  SF.name.value = s ? s.name : ""; SF.from.value = s ? s.from : old ? season + (stage === "pre" ? 0 : 1) : season; SF.to.value = s?.to ?? "";
  $("#staffToWrap").hidden = !s; $("#staffDelete").hidden = !s; $("#staffErr").hidden = true;
  $("#staffHint").textContent = old ? `${old.name} moves to past staff and keeps their awards.` : s && !s.to ? "Leave the last season blank while they’re still here." : "";
  $("#staffSave").textContent = s ? "Save changes" : `${old ? "Hire" : "Add"} ${job}`;
  $("#staffDialog").showModal(); SF.name.focus();
}
$("#staffForm").addEventListener("submit", e => {
  e.preventDefault();
  const fail = (m, i) => { $("#staffErr").hidden = false; $("#staffErr").textContent = m; i.focus(); }, name = SF.name.value.trim(), from = num(SF.from.value, 2000, 2100), to = staffJob.id ? num(SF.to.value, 2000, 2100) : null;
  if (!name) return fail("Enter a name.", SF.name);
  if (!from || !SF.from.checkValidity()) return fail("Enter their first season.", SF.from);
  if (to && to < from) return fail("Their last season can’t be before their first.", SF.to);
  if (staffJob.id && !to && staffNow().some(s => s.role === staffJob.role && s.id !== staffJob.id)) return fail(`You already have a ${ROLES[staffJob.role].toLowerCase()}, so this one needs a last season.`, SF.to);
  if (staffJob.id) Object.assign(staffById(staffJob.id), { name, from, to });
  else {
    const old = staffJob.old && staffById(staffJob.old);
    if (old) old.to = Math.max(old.from, from - 1);
    data.staff.push(cleanStaff({ role: staffJob.role, name, from }));
  }
  const ok = save(); render(); $("#staffDialog").close(); if (ok) toast(`Saved ${name}`);
});
$("#staffDelete").addEventListener("click", () => {
  const before = JSON.stringify(data), s = staffById(staffJob.id);
  data.staff = data.staff.filter(x => x !== s); save(); render(); $("#staffDialog").close();
  toast(`Deleted ${s.name}`, () => undoTo(before));
});
$("#pageView").addEventListener("click", e => {
  const d = e.target.closest("[data-staffaward], [data-staffedit], [data-staffnew]")?.dataset; if (!d) return;
  if (d.staffaward) openAwards(d.staffaward); else if (d.staffedit) openStaff({ id: d.staffedit }); else openStaff({ role: d.staffnew });
});
