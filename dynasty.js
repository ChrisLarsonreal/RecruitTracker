"use strict";
/* ---------- the first screen: load a dynasty or start one ---------- */
function startPage() {
  const x = readIndex(), list = [...x.list].sort((a, b) => b.opened - a.opened).map(v => ({ ...v, d: v.id === dyn ? data : readDynasty(v.id) }));
  const day = t => new Date(t).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const band = ({ id, d, opened }, i) => {
    if (!d) return `<article class="band broken"><div class="band-copy"><h2>Unreadable save</h2><p>This dynasty’s save is damaged. If you have a backup, restore it below.</p><div class="hero-actions"><button type="button" class="btn btn-line" data-deldyn="${id}">Delete</button></div></div></article>`;
    const { primary, secondary, name, season } = d.program, { w, l } = tally(d.games), years = d.games.map(g => g.season);
    const titles = d.games.filter(g => g.type === GAME_TYPES[4] && g.us != null && g.us > g.them).length, now = d.recruits.filter(r => onTeam(r) && arrived(r, d.clock.season)).length, coming = d.recruits.filter(r => onTeam(r) && !arrived(r, d.clock.season)).length;
    const span = years.length ? (Math.min(...years) === Math.max(...years) ? `${years[0]} season` : `${Math.min(...years)} to ${Math.max(...years)}`) : `The ${season - 1} season is about to start`;
    const best = [...d.recruits].sort((a, b) => onTeam(b) - onTeam(a) || SORTS.stars(a, b))[0] || { last: "", number: String(season).slice(-2) };
    const facts = [["Current recruits", now], ...(coming ? [["Commits", coming]] : []), ["Alumni", d.recruits.length - now - coming], ["Record", w + l ? `${w}–${l}` : "–"], ...(titles ? [["National titles", titles]] : [])];
    return `<article class="band${i ? "" : " latest"}" style="--team:${primary};--trim:${secondary};--on-team:${inkOn(primary)}"><div class="band-copy">
      <h2>${esc(name || "Unnamed program")}</h2><p>${dynLine(d) ? `<b>${esc(dynLine(d))}</b><br>` : ""}${span}. ${years.length ? `Now in ${d.clock.season}, ${stageOf(d.clock.stage).l.toLowerCase()}. ` : ""}Last opened ${day(opened)}.</p>
      <dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
      <div class="hero-actions"><button type="button" class="btn btn-hero" data-loaddyn="${id}" aria-label="${i ? "Load" : "Continue"} ${esc(name || "unnamed program")}">${i ? "Load" : "Continue"}</button><button type="button" class="btn btn-ghost" data-deldyn="${id}" aria-label="Delete ${esc(name || "unnamed program")}">Delete</button></div>
    </div><div class="band-jersey" aria-hidden="true">${jersey(best, { away: true, primary, secondary })}</div></article>`;
  };
  return `<main class="wrap start"><div class="start-head"><h1 tabindex="-1">${list.length ? "Your dynasties" : "Recruit Tracker"}</h1>${list.length ? `<button type="button" class="btn btn-main" data-newdyn>New dynasty</button>` : ""}</div>
    ${list.length ? `<div class="bands">${list.map(band).join("")}</div>` : `<div class="first"><p>Follow every recruit in your college football dynasty, from signing day to the draft. Pick your school to get going.</p><button type="button" class="btn btn-main" data-newdyn>Start your first dynasty</button></div>`}</main>`;
}

function openDynasty(id) {
  const d = readDynasty(id);
  if (!d) { toast("That dynasty’s save couldn’t be read. Restore a backup to get it back."); return false; }
  $("#toast").hidden = true; // an Undo belongs to the dynasty it came from
  dyn = id; KEY = dynKey(id); data = d;
  Object.assign(ui, freshUi()); $("#q").value = ""; $("#sort").value = "stars";
  homeScroll = 0; entry = null;
  try { sessionStorage.setItem(TAB, id); } catch (e) { /* only matters with two tabs */ }
  try {
    const x = readIndex(), me = x.list.find(v => v.id === id);
    if (me) me.opened = Date.now(); else x.list.push({ id, opened: Date.now() });
    writeIndex({ ...x, last: id });
  } catch (e) { /* still open in this tab */ }
  shown = null; goTo("team");
  return true;
}
function createDynasty(program, clock = { season: program.season - 1, stage: "pre", byes: [] }, staff = []) {
  const id = newId();
  try {
    localStorage.setItem(dynKey(id), JSON.stringify(cleanData({ ...defaults(), program, clock, staff })));
    const x = readIndex(); x.list.push({ id, opened: Date.now() }); writeIndex(x);
  } catch (e) { toast("This browser is out of space or blocked saving, so the dynasty wasn’t created."); return; }
  if (openDynasty(id)) toast(`Started your ${program.name} dynasty`);
}

// A copy of everything saved, and a way to put it all back.
function rememberAll() {
  const keys = () => Object.keys(localStorage).filter(k => k.startsWith(PREFIX)), old = keys().map(k => [k, localStorage.getItem(k)]);
  return () => { keys().forEach(k => localStorage.removeItem(k)); old.forEach(([k, v]) => localStorage.setItem(k, v)); reopen(); };
}
// Read the open dynasty again after its save changed underneath us.
function reopen() {
  const d = dyn && readIndex().list.some(v => v.id === dyn) && readDynasty(dyn);
  if (d) data = d;
  else { dyn = KEY = null; data = defaults(); data = load(); }
  entry = null;
  render();
}
let deleting = null;
function askDelete(id) {
  const d = readDynasty(id); deleting = id;
  $("#delTitle").textContent = `Delete ${d?.program.name || "this"} dynasty?`;
  $("#delText").textContent = d ? `This removes ${d.recruits.length} ${d.recruits.length === 1 ? "recruit" : "recruits"} and ${d.games.length} ${d.games.length === 1 ? "game" : "games"}. You get a few seconds to undo it. After that, only a backup can bring it back.` : "This removes the damaged save.";
  $("#deleteDialog").showModal();
}
$("#delYes").addEventListener("click", () => {
  const undo = rememberAll(), x = readIndex();
  localStorage.removeItem(dynKey(deleting)); localStorage.removeItem(dynKey(deleting) + ".draft"); localStorage.removeItem(dynKey(deleting) + ".class");
  x.list = x.list.filter(v => v.id !== deleting);
  if (x.last === deleting) x.last = [...x.list].sort((a, b) => b.opened - a.opened)[0]?.id || "";
  writeIndex(x); $("#deleteDialog").close(); reopen();
  toast("Deleted dynasty", undo);
});

/* ---------- backup: every dynasty in one file ---------- */
$("#exportBtn").addEventListener("click", () => {
  const now = Date.now(), out = [];
  for (const { id } of readIndex().list) {
    const d = id === dyn ? data : readDynasty(id); if (!d) continue;
    d.backup = now; out.push({ id, data: d });
    try { localStorage.setItem(dynKey(id), JSON.stringify(d)); } catch (e) { /* the file still has it */ }
  }
  if (!out.length) return toast("There’s nothing to back up yet.");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: "recruit-tracker", dynasties: out })], { type: "application/json" }));
  a.download = "recruit-tracker-backup.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  renderReminder();
});
$("#importBtn").addEventListener("click", () => $("#importFile").click());
$("#importFile").addEventListener("change", async e => {
  const f = e.target.files[0]; e.target.value = "";
  if (!f) return;
  let list;
  try {
    const d = JSON.parse(await f.text());
    list = (Array.isArray(d.dynasties) ? d.dynasties : [{ id: "", data: d }]).filter(x => x && x.data && Array.isArray(x.data.recruits)).map(x => ({ id: typeof x.id === "string" && /^[\w-]{1,60}$/.test(x.id) ? x.id : newId(), data: cleanData(x.data) }));
    if (!list.length) throw 0;
  } catch { return toast("That file isn’t a Recruit Tracker backup. Choose the .json file you downloaded."); }
  const undo = rememberAll();
  try {
    const x = readIndex(), now = Date.now();
    for (const { id, data: d } of list) {
      d.backup = d.changed = now;
      localStorage.setItem(dynKey(id), JSON.stringify(d));
      if (!x.list.some(v => v.id === id)) x.list.push({ id, opened: now });
    }
    if (!x.last) x.last = list[0].id;
    writeIndex(x);
  } catch { undo(); return toast("There isn’t enough space in this browser to restore that backup. Nothing was changed."); }
  reopen(); goTo("");
  toast(`Restored ${list.length} ${list.length === 1 ? "dynasty" : "dynasties"}`, undo);
});

addEventListener("storage", e => {
  if (e.key === KEY || e.key === INDEX || e.key === null) { if (e.key !== INDEX || !readIndex().list.some(v => v.id === dyn)) reopen(); else if (page().name === "start") render(); }
});
$("#pageView").addEventListener("click", e => {
  const d = e.target.closest("[data-loaddyn], [data-deldyn], [data-newdyn]")?.dataset;
  if (!d) return;
  if (d.loaddyn) openDynasty(d.loaddyn); else if (d.deldyn) askDelete(d.deldyn); else openProgram(true);
});
