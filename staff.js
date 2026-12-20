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
/* ---------- jobs after they leave ---------- */
$("#jobTeams").innerHTML = [...NFL_TEAMS, ...Object.keys(SCHOOLS)].map(t => `<option value="${esc(t)}">`).join("");
const jobText = j => [j.role, j.team].filter(Boolean).join(", ");
const jobNow = s => s.jobs.length ? jobText(s.jobs.at(-1)) : "Not sure where they went";
const jobInputs = (name, first) => `<select name="jobRole" aria-label="New job for ${esc(name)}"><option value="">${first}</option>${Object.keys(JOBS).map(j => `<option>${j}</option>`).join("")}</select><input name="jobTeam" list="jobTeams" maxlength="40" autocomplete="off" placeholder="School or NFL team" aria-label="Team for ${esc(name)}" hidden>`;
const jobMissingTeam = box => JOBS[$("[name=jobRole]", box).value] && !$("[name=jobTeam]", box).value.trim();
const readJob = (box, from) => { const role = $("[name=jobRole]", box).value; return role ? { role, team: JOBS[role] ? $("[name=jobTeam]", box).value.trim() : "", from } : null; };
// One job per starting year, so saving the same year again corrects it.
function addJob(s, j) { s.jobs = s.jobs.filter(x => x.from !== j.from).concat(j).sort((a, b) => a.from - b.from); }
document.addEventListener("change", e => { if (e.target.name === "jobRole") { const t = $("[name=jobTeam]", e.target.parentElement.closest(".went, .job-form")); t.hidden = !JOBS[e.target.value]; if (!t.hidden) t.focus(); } });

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
  const past = data.staff.filter(s => s.to).length;
  return subHero("Coaching staff", "Their awards, and how the team has done with them here.") + `<main class="wrap page"><div class="staff-cards">${Object.keys(ROLES).map(card).join("")}</div>${past ? `<p><a class="link" href="#coaches">See where your ${past === 1 ? "past coach" : past + " past coaches"} went</a></p>` : ""}</main>`;
}

// Everyone who has left, with where they've been since
function coachesPage() {
  const past = data.staff.filter(s => s.to).sort((a, b) => b.to - a.to || b.from - a.from), heads = past.filter(s => s.jobs.at(-1)?.role === "Head coach").length, nfl = past.filter(s => NFL_TEAMS.includes(s.jobs.at(-1)?.team)).length;
  const say = [heads && `${heads} ${heads === 1 ? "is a head coach" : "are head coaches"} now`, nfl && `${nfl} ${nfl === 1 ? "is" : "are"} in the NFL`].filter(Boolean).join(" and ");
  const span = (from, to) => to == null ? `${from} to now` : to <= from ? String(from) : `${from} to ${to}`;
  const row = s => {
    const steps = [{ when: tenure(s), what: `${ROLES[s.role]}, ${data.program.name || "your team"}`, you: true }, ...s.jobs.map((j, i) => ({ when: JOBS[j.role] ? span(j.from, s.jobs[i + 1] ? s.jobs[i + 1].from - 1 : null) : `${j.from}`, what: jobText(j) }))];
    const won = awardList(s);
    return `<li class="past"><div><h2>${esc(s.name)}</h2><p class="now">${s.jobs.length ? `Now: <b>${esc(jobNow(s))}</b>` : `<span class="soft">${esc(jobNow(s))}</span>`}</p><p class="soft">${staffFacts(s)[0][1] === "–" ? "" : staffFacts(s)[0][1] + " in "}${s.to - s.from + 1} ${s.to === s.from ? "season" : "seasons"} with you</p>${won.length ? `<ul class="badges">${won.map(([n, y]) => `<li><b>${esc(n)}</b>${y.length ? " " + y.join(", ") : ""}</li>`).join("")}</ul>` : ""}<div class="acts"><button type="button" class="link" data-job="${s.id}">${s.jobs.length ? "Update job" : "Add where they went"}</button><button type="button" class="link" data-staffaward="${s.id}">Awards</button><button type="button" class="link" data-staffedit="${s.id}">Edit</button></div></div>
      <ol class="path">${steps.map((x, i) => `<li class="${x.you ? "you" : ""}${i === steps.length - 1 ? " last" : ""}"><span>${x.when}</span><b>${esc(x.what)}</b></li>`).join("")}</ol></li>`;
  };
  return subHero("Past coaches", past.length ? (say ? `Of the ${past.length} who left, ${say}.` : "Where your old staff went after you.") : "Where your old staff went after you.") + `<main class="wrap page">${past.length ? `<ul>${past.map(row).join("")}</ul>` : `<div class="empty"><h2>Nobody has left yet</h2><p>When a coach or coordinator leaves, replace them on the Staff page or mark it when you start a new year. You can follow their jobs from here.</p><a class="btn btn-main" href="#staff">Go to staff</a></div>`}</main>`;
}
$("#jobForm").elements.jobRole.innerHTML = `<option value="">Choose a job</option>` + Object.keys(JOBS).map(j => `<option>${j}</option>`).join("");
let jobFor = null;
function openJobs(id) {
  const s = staffById(jobFor = id), f = $("#jobForm").elements;
  $("#jobTitle").textContent = `Jobs for ${s.name}`; $("#jobErr").hidden = true;
  f.jobRole.value = ""; f.jobTeam.value = ""; f.jobTeam.hidden = true; f.jobFrom.value = Math.max(s.to + 1, data.clock.season + (data.clock.stage === "off" ? 1 : 0)); if (!s.jobs.length) f.jobFrom.value = s.to + 1;
  paintJobs(); if (!$("#jobDialog").open) $("#jobDialog").showModal(); f.jobRole.focus();
}
function paintJobs() { const s = staffById(jobFor); $("#jobList").innerHTML = s.jobs.map((j, i) => `<li><span>${j.from}: ${esc(jobText(j))}</span><button type="button" class="link" data-unjob="${i}" aria-label="Remove ${esc(jobText(j))}">Remove</button></li>`).join(""); }
$("#jobList").addEventListener("click", e => { const i = e.target.dataset.unjob; if (i == null) return; staffById(jobFor).jobs.splice(+i, 1); save(); render(); paintJobs(); $("#jobForm").elements.jobRole.focus(); });
$("#jobForm").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target.elements, s = staffById(jobFor), fail = (m, i) => { $("#jobErr").hidden = false; $("#jobErr").textContent = m; i.focus(); }, from = num(f.jobFrom.value, 2000, 2150);
  if (!f.jobRole.value) return fail("Pick a job.", f.jobRole);
  if (jobMissingTeam(e.target)) return fail("Enter the team.", f.jobTeam);
  if (!from || from < s.to) return fail(`They were with you through ${s.to}, so this has to start in ${s.to} or later.`, f.jobFrom);
  addJob(s, readJob(e.target, from));
  const ok = save(); render(); $("#jobDialog").close(); if (ok) toast(`${s.name}: ${jobNow(s)}`);
});

const SF = $("#staffForm").elements;
let staffJob = null; // { role, id } when editing, { role, old } when hiring
function openStaff({ id, role }) {
  const s = id && staffById(id), old = !id && staffNow().find(x => x.role === role), { season, stage } = data.clock;
  staffJob = { id, role: s ? s.role : role, old: old?.id };
  const job = ROLES[staffJob.role].toLowerCase();
  $("#staffTitle").textContent = s ? `Edit ${s.name}` : `${old ? "New" : "Add"} ${job}`;
  SF.name.value = s ? s.name : ""; SF.from.value = s ? s.from : old ? season + (stage === "pre" ? 0 : 1) : season; SF.to.value = s?.to ?? "";
  const went = $("#staffWent"); went.hidden = !old; went.innerHTML = old ? `<b>Where is ${esc(old.name)} going?</b><div class="went">${jobInputs(old.name, "Not sure yet")}</div>` : "";
  $("#staffToWrap").hidden = !s; $("#staffDelete").hidden = !s; $("#staffErr").hidden = true;
  $("#staffHint").textContent = old ? `${old.name} moves to Past coaches and keeps their awards.` : s && !s.to ? "Leave the last season blank while they’re still here." : "";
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
    if (old) {
      if (jobMissingTeam($("#staffWent"))) return fail(`Enter the team ${old.name} is going to.`, $("#staffWent [name=jobTeam]"));
      old.to = Math.max(old.from, from - 1);
      const j = readJob($("#staffWent"), old.to + 1); if (j) addJob(old, j);
    }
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
  const d = e.target.closest("[data-staffaward], [data-staffedit], [data-staffnew], [data-job]")?.dataset; if (!d) return;
  if (d.job) openJobs(d.job); else if (d.staffaward) openAwards(d.staffaward); else if (d.staffedit) openStaff({ id: d.staffedit }); else openStaff({ role: d.staffnew });
});
