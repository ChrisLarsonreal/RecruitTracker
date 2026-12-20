"use strict";
/* ---------- who shows up when you log a game ---------- */
const unitOf = r => Object.keys(UNITS).find(u => UNITS[u][1].includes(r.pos));
// A player's own check mark wins. Without one they follow their side of the ball, so new players do too.
const tracked = r => data.log.players[r.id] ?? data.log.units[unitOf(r)] !== false;
const logPool = y => data.recruits.filter(r => onTeam(r) && arrived(r, y));
function pickerBar(y) {
  const pool = logPool(y); if (!pool.length) return "";
  const say = Object.keys(UNITS).map(u => { const all = pool.filter(r => unitOf(r) === u), n = all.filter(tracked).length, name = UNITS[u][0].toLowerCase(); return !all.length ? "" : n === all.length ? `all of ${name}` : n ? `${n} of ${all.length} on ${name}` : `no ${name}`; }).filter(Boolean).join(", ");
  return `<div class="picker"><span><b>Showing ${pool.filter(tracked).length} of ${pool.length} players:</b> ${say}</span><button type="button" class="btn btn-line" data-pickers>Choose players</button></div>`;
}
let pickSeason = null;
function paintPicker() {
  const pool = logPool(pickSeason);
  $("#pickUnits").innerHTML = Object.entries(UNITS).map(([u, [name, pos]]) => {
    const all = pool.filter(r => unitOf(r) === u).sort((a, b) => pos.indexOf(a.pos) - pos.indexOf(b.pos) || (b.ovr ?? 0) - (a.ovr ?? 0) || SORTS.name(a, b)), n = all.filter(tracked).length;
    const on = all.length ? n === all.length : data.log.units[u] !== false;
    return `<div><label class="unit"><input type="checkbox" data-unit="${u}" ${on ? "checked" : ""}> ${name} <small>${n} of ${all.length}</small></label><ul>${all.map(r => `<li><label><input type="checkbox" data-track="${esc(r.id)}" ${tracked(r) ? "checked" : ""}><span>${esc(fullName(r))} <small>${r.pos}${r.ovr != null ? `, ${r.ovr}` : ""}</small></span></label></li>`).join("") || `<li class="hint">Nobody here yet.</li>`}</ul></div>`;
  }).join("");
  // A side with only some players checked shows a dash
  $$("[data-unit]").forEach(i => { const all = pool.filter(r => unitOf(r) === i.dataset.unit), n = all.filter(tracked).length; i.indeterminate = n > 0 && n < all.length; });
}
$("#pageView").addEventListener("click", e => {
  if (!e.target.closest("[data-pickers]")) return;
  pickSeason = +entry.f.season; paintPicker(); $("#pickDialog").showModal();
});
$("#pickUnits").addEventListener("change", e => {
  const { unit, track } = e.target.dataset, body = $("#pickDialog .dlg-body"), y = body.scrollTop;
  if (unit) {
    if (e.target.checked) delete data.log.units[unit]; else data.log.units[unit] = false;
    data.recruits.forEach(r => { if (unitOf(r) === unit) delete data.log.players[r.id]; });
  } else if (track) data.log.players[track] = e.target.checked;
  save(); paintPicker(); body.scrollTop = y;
  (unit ? $(`[data-unit="${unit}"]`) : $$("[data-track]").find(i => i.dataset.track === track))?.focus({ preventScroll: true });
});
// Stats you've already typed stay put, because the page redraws from the saved entry.
$("#pickDialog").addEventListener("close", () => { if (page().name === "game") { repaint(); $("[data-pickers]")?.focus({ preventScroll: true }); } });
