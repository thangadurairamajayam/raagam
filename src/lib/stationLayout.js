const KEY = "raagam.station-layout.v1";
const ids = value => Array.isArray(value) ? [...new Set(value.filter(id => typeof id === "string"))] : [];
export const sanitizeStationLayout = value => ({ order: ids(value?.order), pinned: ids(value?.pinned) });
export function loadStationLayout() {
  try { return sanitizeStationLayout(JSON.parse(localStorage.getItem(KEY))); }
  catch { return sanitizeStationLayout(); }
}
export function saveStationLayout(value) {
  try { localStorage.setItem(KEY, JSON.stringify(sanitizeStationLayout(value))); return true; }
  catch { return false; }
}
export function orderStations(stations, layout) {
  const { order, pinned } = sanitizeStationLayout(layout);
  const position = id => order.includes(id) ? order.indexOf(id) : order.length + stations.findIndex(s => s.id === id);
  return [...stations].sort((a, b) => Number(pinned.includes(b.id)) - Number(pinned.includes(a.id)) || position(a.id) - position(b.id));
}
export function toggleStationPin(layout, id) {
  const next = sanitizeStationLayout(layout);
  next.pinned = next.pinned.includes(id) ? next.pinned.filter(value => value !== id) : [...next.pinned, id];
  return next;
}
export function forgetStation(layout, id) {
  const next = sanitizeStationLayout(layout);
  return { order: next.order.filter(value => value !== id), pinned: next.pinned.filter(value => value !== id) };
}

// Undo just this removal; keep any newer ordering and pin changes to others.
export function restoreStation(layout, previous, id) {
  const next = sanitizeStationLayout(layout);
  const saved = sanitizeStationLayout(previous);
  if (saved.pinned.includes(id) && !next.pinned.includes(id)) next.pinned.push(id);
  if (!next.order.includes(id) && saved.order.includes(id)) {
    const position = saved.order.indexOf(id);
    const following = saved.order.slice(position + 1).find(key => next.order.includes(key));
    const preceding = saved.order.slice(0, position).reverse().find(key => next.order.includes(key));
    const index = following ? next.order.indexOf(following) : preceding ? next.order.indexOf(preceding) + 1 : next.order.length;
    next.order.splice(index, 0, id);
  }
  return next;
}
export function moveStation(stations, layout, id, delta) {
  const next = sanitizeStationLayout(layout);
  const ordered = orderStations(stations, next);
  const group = ordered.filter(s => next.pinned.includes(s.id) === next.pinned.includes(id));
  const index = group.findIndex(s => s.id === id);
  const other = group[index + delta];
  if (index < 0 || !other || ![-1, 1].includes(delta)) return next;
  const from = ordered.findIndex(s => s.id === id), to = ordered.findIndex(s => s.id === other.id);
  [ordered[from], ordered[to]] = [ordered[to], ordered[from]];
  return { ...next, order: ordered.map(s => s.id) };
}
