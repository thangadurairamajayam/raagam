import { directoryStations, featuredStations, isReligiousRadio } from "./radio.js";
import { stationVisual } from "./discovery.js";

export function validStationId(id) {
  return typeof id === "string" && (featuredStations().some(station => station.id === id) ||
    /^radio:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id));
}
export function stationIdFromUrl(href) {
  try { return new URL(href).searchParams.get("station"); } catch { return null; }
}
export function stationShareUrl(station, origin = "https://raagam.netlify.app") {
  if (isReligiousRadio(station) || !validStationId(station.id)) return null;
  const url = new URL("/", origin);
  url.searchParams.set("station", station.id);
  return url.href;
}

export async function resolveSharedStation(id, { signal, supportsHls = false } = {}) {
  if (!validStationId(id)) throw new Error("This station link is invalid.");
  const featured = featuredStations().find(station => station.id === id);
  if (featured) return featured;
  for (const mirror of ["de1", "de2"]) {
    if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    const timeout = setTimeout(abort, 6000);
    try {
      const response = await fetch(`https://${mirror}.api.radio-browser.info/json/stations/byuuid/${encodeURIComponent(id.slice(6))}`, { signal: controller.signal });
      if (!response.ok) throw new Error("Station directory unavailable");
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error("Invalid station response");
      const station = directoryStations(rows, { supportsHls }).find(entry => entry.id === id);
      if (!station) throw new Error("Station not available");
      return station;
    } catch (error) {
      if (signal?.aborted) throw error;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
    }
  }
  throw new Error("This shared station is unavailable. Try another music station.");
}

// Draw our own typography and shapes: remote station artwork could taint a
// canvas and prevent downloading/sharing, and requires another network request.
export function renderStationCard(station, canvas = document.createElement("canvas")) {
  canvas.width = 1080; canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Share image unavailable");
  const visual = stationVisual(station);
  const gradient = ctx.createLinearGradient(0, 0, 1080, 1350);
  gradient.addColorStop(0, visual.colors[0]); gradient.addColorStop(1, visual.colors[1]);
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = "#ffffff20"; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(880, 390, 130 + i * 65, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = "#f9bf68"; ctx.font = "700 44px sans-serif"; ctx.fillText("raagam", 80, 115);
  ctx.fillStyle = "#ffffffba"; ctx.font = "22px sans-serif"; ctx.fillText("TAMIL RADIO & MUSIC", 80, 165);
  ctx.fillStyle = "#fff8ed"; ctx.font = "800 190px sans-serif"; ctx.fillText(visual.label, 70, 590, 920);
  ctx.font = "700 22px sans-serif"; ctx.fillStyle = "#ffe0b6"; ctx.fillText(visual.caption, 80, 650, 920);
  ctx.fillStyle = "#fff8ed"; ctx.font = "700 60px sans-serif";
  let line = "", y = 850;
  const words = String(station.title || station.name).slice(0, 160).split(/\s+/);
  const lines = [];
  for (const word of words) {
    if (line && ctx.measureText(`${line} ${word}`).width > 920) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  for (const text of lines.slice(0, 3)) { ctx.fillText(text, 80, y, 920); y += 80; }
  ctx.fillStyle = "#ffffffbf"; ctx.font = "28px sans-serif"; ctx.fillText("A station worth sharing.", 80, 1180);
  ctx.fillStyle = "#f9bf68"; ctx.font = "700 30px sans-serif"; ctx.fillText("Listen on raagam.netlify.app", 80, 1250);
  return canvas;
}
