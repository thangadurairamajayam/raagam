// Publisher originals, not arbitrary uploads or netBloc compilations (whose
// individual tracks can have different licences from the compilation artwork).
export const MUSIC_PUBLISHER = { name: "blocSonic", url: "https://blocsonic.com/creative-commons-music/" };
export const FREE_MUSIC_GENRES = [
  { id: "all", label: "All music", query: "" },
  { id: "electronic", label: "Electronic & pop", query: "(subject:electronic OR subject:electronica OR subject:electropop OR subject:electro-pop OR subject:pop)" },
  { id: "acoustic", label: "Acoustic & folk", query: "(subject:acoustic OR subject:folk OR subject:singer-songwriter)" },
  { id: "ambient", label: "Ambient & calm", query: "(subject:ambient OR subject:downtempo OR subject:chillout)" },
  { id: "rock", label: "Indie & rock", query: "(subject:rock OR subject:indie OR subject:shoegaze)" },
  { id: "beats", label: "Hip-hop & beats", query: "(subject:hip-hop OR subject:hiphop OR subject:beats)" },
  { id: "jazz", label: "Jazz & soul", query: "(subject:jazz OR subject:soul OR subject:blues OR subject:funk)" },
];
const ORIGINAL_ID = /^(?:BSOG|BS45)\d{4,6}$/;
const CC_PATH = /^\/licenses\/(by|by-sa|by-nd|by-nc|by-nc-sa|by-nc-nd)\/(1\.0|2\.0|2\.5|3\.0|4\.0)(?:\/([a-z]{2}))?\/?$/i;
export function independentLicence(value) {
  const values = Array.isArray(value) ? value : [value];
  if (!values.length) return null;
  const licences = values.map(raw => {
    try {
      const url = new URL(raw);
      if (!["http:", "https:"].includes(url.protocol) || !["creativecommons.org", "www.creativecommons.org"].includes(url.hostname) || url.username || url.password || url.port) return null;
      const match = url.pathname.match(CC_PATH);
      if (!match) return null;
      const code = match[1].toLowerCase();
      return { label: `CC ${code.toUpperCase()} ${match[2]}${match[3] ? ` ${match[3].toUpperCase()}` : ""}`,
        url: `https://creativecommons.org${url.pathname.replace(/\/?$/, "/")}`, nonCommercial: code.includes("nc"), noDerivatives: code.includes("nd") };
    } catch { return null; }
  });
  if (licences.some(licence => !licence)) return null;
  return licences.sort((a,b) => Number(b.nonCommercial) - Number(a.nonCommercial) || Number(b.noDerivatives) - Number(a.noDerivatives))[0];
}
const text = value => String(Array.isArray(value) ? value[0] || "" : value || "").trim();
const list = value => Array.isArray(value) ? value : typeof value === "string" ? value.split(",").map(part => part.trim()) : [];
const seconds = value => {
  const parts = String(value || "").split(":").map(Number);
  const number = parts.reduce((total, part) => total * 60 + part, 0);
  return Number.isFinite(number) && number > 0 ? number : 0;
};
function albumFromMetadata(id, metadata) {
  const licence = independentLicence(metadata.licenseurl);
  if (!ORIGINAL_ID.test(id) || !list(metadata.collection).includes("blocsonic") || !licence) return null;
  return { id, title: text(metadata.title) || id, creator: text(metadata.creator) || "Independent artist", year: text(metadata.year),
    tags: list(metadata.subject), licence: licence.label, licenceUrl: licence.url, nonCommercial: licence.nonCommercial,
    publisher: MUSIC_PUBLISHER.name, publisherUrl: MUSIC_PUBLISHER.url, pageUrl: `https://archive.org/details/${id}`,
    cover: `https://archive.org/services/img/${id}` };
}

export async function searchIndependentMusic({ query = "", genre = "all", page = 1, signal } = {}) {
  const parts = ["collection:blocsonic", "(identifier:BSOG* OR identifier:BS45*)", "mediatype:audio", "licenseurl:[* TO *]"];
  const category = FREE_MUSIC_GENRES.find(item => item.id === genre);
  if (category?.query) parts.push(category.query);
  const term = String(query).trim().slice(0, 160).replace(/[\\"]/g, " ").trim();
  if (term) parts.push(`(title:"${term}" OR creator:"${term}" OR subject:"${term}")`);
  const params = new URLSearchParams({ q: parts.join(" AND "), rows: "24", page: String(Math.max(1, Number(page) || 1)), output: "json" });
  for (const field of ["identifier", "title", "creator", "licenseurl", "collection", "subject", "year"]) params.append("fl[]", field);
  params.append("sort[]", "downloads desc");
  const response = await fetch(`https://archive.org/advancedsearch.php?${params}`, { signal });
  if (!response.ok) throw new Error("Couldn’t reach the free music catalogue. Please try again.");
  const body = await response.json();
  const rows = body.response?.docs;
  if (!Array.isArray(rows)) throw new Error("The music catalogue returned an invalid response.");
  return { albums: rows.flatMap(row => { const album = albumFromMetadata(row.identifier, row); return album ? [album] : []; }),
    hasMore: (Math.max(1, Number(page) || 1) * 24) < (Number(body.response.numFound) || 0) };
}

export function independentAlbumTracks(id, data) {
  const album = albumFromMetadata(id, data.metadata || {});
  if (!album) throw new Error("This release does not have supported publisher and licence information.");
  const bySong = new Map();
  for (const file of data.files || []) {
    // Keep the publisher's original MP3, rather than transforming audio or
    // downloading a ZIP, executable, or a temporary signed redirect.
    if (file.source !== "original" || !/^(?:\d+Kbps |VBR )?MP3$/i.test(file.format || "") || !/\.mp3$/i.test(file.name || "") || file.private === "true" || file.private === true) continue;
    if (file.licenseurl && !independentLicence(file.licenseurl)) continue;
    if (/all rights reserved/i.test(String(file.copyright || ""))) continue;
    const licence = independentLicence(file.licenseurl || data.metadata.licenseurl);
    const name = file.name;
    if (/^\/|(?:^|\/)\.\.(?:\/|$)|[\x00-\x1f]/.test(name)) continue;
    const title = text(file.title).replace(/^\d+\s*[-.]\s*/, "") || name.replace(/\.mp3$/i, "");
    const track = Number.parseInt(file.track, 10) || 0;
    const key = `${track}:${title.toLowerCase()}`;
    const candidate = { id: `indie:${id}:${name}`, title, artist: text(file.artist || file.creator) || album.creator,
      album: text(file.album) || album.title.replace(new RegExp(`^${album.creator.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*[-–]\\s*`, "i"), ""),
      director: "Unknown", actor: "Unknown", genre: text(file.genre) || album.tags.filter(tag => !/blocsonic|flac|mp3|ogg|creative commons|free|music|download/i.test(tag)).slice(0, 2).join(" · ") || "Independent",
      duration: seconds(file.length), track, year: album.year, size: Number(file.size) || 0,
      src: `https://archive.org/download/${id}/${encodeURIComponent(name)}`, cover: album.cover, source: "archive", provider: "blocsonic",
      releaseId: id, fileName: name, licence: licence.label, licenceUrl: licence.url, nonCommercial: licence.nonCommercial,
      pageUrl: album.pageUrl, publisher: album.publisher, publisherUrl: album.publisherUrl };
    if (!bySong.has(key) || candidate.size > bySong.get(key).size) bySong.set(key, candidate);
  }
  return { album, tracks: [...bySong.values()].sort((a,b) => a.track - b.track) };
}
export async function loadIndependentAlbum(id, { signal } = {}) {
  if (!ORIGINAL_ID.test(id)) throw new Error("Unsupported independent release.");
  const response = await fetch(`https://archive.org/metadata/${id}`, { signal });
  if (!response.ok) throw new Error("Couldn’t open this album. Please try again.");
  return independentAlbumTracks(id, await response.json());
}

export const MAX_OFFLINE_SONG_BYTES = 64 * 1024 * 1024;
export async function downloadIndependentSong(track, { signal, onProgress = () => {} } = {}) {
  if (track.provider !== "blocsonic" || !independentLicence(track.licenceUrl) || !ORIGINAL_ID.test(track.releaseId)) throw new Error("This song cannot be saved from this source.");
  // Recheck live publisher metadata before retaining an offline copy. A stale
  // playlist or edited JSON must not turn any arbitrary URL into a download.
  const { tracks } = await loadIndependentAlbum(track.releaseId, { signal });
  const fresh = tracks.find(song => song.id === track.id);
  if (!fresh) throw new Error("This song is no longer available for offline saving.");
  if (fresh.size > MAX_OFFLINE_SONG_BYTES) throw new Error("This song is too large to save here. Choose another song.");
  const response = await fetch(fresh.src, { signal });
  if (!response.ok) throw new Error("The song could not be downloaded. Please try again.");
  const type = response.headers.get("content-type") || "";
  if (/text\/|application\/(?:json|zip|x-msdownload)/i.test(type)) throw new Error("The source did not return an audio file.");
  const length = Number(response.headers.get("content-length")) || fresh.size;
  if (length > MAX_OFFLINE_SONG_BYTES) { await response.body?.cancel(); throw new Error("This song is too large to save here. Choose another song."); }
  const chunks = []; let received = 0;
  if (response.body?.getReader) {
    const reader = response.body.getReader();
    try {
      while (true) {
        if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > MAX_OFFLINE_SONG_BYTES) throw new Error("This song is too large to save here. Choose another song.");
        chunks.push(value); onProgress({ received, total: length });
      }
    } catch (error) { await reader.cancel().catch(() => {}); throw error; }
    finally { reader.releaseLock(); }
  } else {
    const blob = await response.blob(); received = blob.size;
    if (received > MAX_OFFLINE_SONG_BYTES) throw new Error("This song is too large to save here. Choose another song.");
    chunks.push(blob);
  }
  if (!received) throw new Error("The downloaded audio file was empty. Please try again.");
  if ((length > 0 && received !== length) || (fresh.size > 0 && received !== fresh.size)) throw new Error("The download was interrupted. Please try again.");
  return { file: new File(chunks, fresh.fileName, { type: "audio/mpeg" }), track: fresh };
}
