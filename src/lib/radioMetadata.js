const clean = value => typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 400) : "";
export function metadataFeed(station) {
  if (station?.source !== "radio") return null;
  try {
    const url = new URL(station.src);
    if (!["stream.zeno.fm", "stream.zenolive.com"].includes(url.hostname)) return null;
    const mount = url.pathname.slice(1).replace(/\.(aac|mp3)$/i, "");
    return /^[a-z0-9]{6,40}$/i.test(mount) ? `https://api.zeno.fm/mounts/metadata/subscribe/${mount}` : null;
  } catch { return null; }
}
export function parseRadioMetadata(value) {
  let data;
  try { data = typeof value === "string" ? JSON.parse(value) : value; } catch { return null; }
  if (!data || typeof data !== "object") return null;
  let title = clean(data.title || data.song), artist = clean(data.artist);
  const raw = clean(data.streamTitle);
  if (!title && raw) {
    const split = raw.indexOf(" - ");
    if (split > 0 && split + 3 < raw.length) {
      artist ||= raw.slice(0, split).trim(); title = raw.slice(split + 3).trim();
    } else title = raw;
  }
  if (!title || /^(unknown|unknown title|live|offline|advertisement|advertising|ad break|stream offline)$/i.test(title)) return null;
  // Film information is shown only when explicitly supplied, never inferred.
  return { title, artist, film: clean(data.album || data.film) };
}
