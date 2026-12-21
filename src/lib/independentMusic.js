import { BLOGSWARA_TRACKS } from "./blogswara.js";

// Reviewed Tamil performances published as the recorders' own work on Commons.
// The collection title is Raagam's grouping, independent of the original file titles.
const TAMIL_COLLECTION = "Bharathiyar Songs";
const MUSIC_PUBLISHER = { name: "Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/Category:Tamil-language_songs" };
const LICENCE_URL = "https://creativecommons.org/licenses/by-sa/3.0/";
const recordings = [
  { key: "suttum-vizhi", title: "Suttum Vizhi Sudar", tamilTitle: "சுட்டும் விழிச்சுடர்", artist: "Srinidhi",
    credit: "Dwaraka (Dtsdwarak)", file: "Ta-suttum_vizhi.ogg", folder: "a/a8", duration: 105, mp3: true, size: 1390574 },
  { key: "ninnai-charan", title: "Ninnai Charan Adainthen", tamilTitle: "நின்னைச் சரணடைந்தேன்", artist: "Dhivya B. S.",
    credit: "Bharathjosh", file: "Ta-ninnai_charan_adaindhen_-_bharathi.ogg", folder: "3/3d", duration: 170, mp3: true, size: 2692650 },
  { key: "aasai-mugam", title: "Aasai Mugam", tamilTitle: "ஆசை முகம்", artist: "Indu Vadhani",
    credit: "Bharathjosh", file: "Aasai_mugam.ogg", folder: "3/3e", duration: 79, size: 3432184 },
  { key: "chinnanchiru", title: "Chinnanchiru Kiliye", tamilTitle: "சின்னஞ்சிறு கிளியே", artist: "Harini",
    credit: "Bharathjosh", file: "Ta-Chinanjiru.ogg", folder: "2/28", duration: 121, size: 5290714 },
  { key: "senthamizh-nadu", title: "Senthamizh Nadu", tamilTitle: "செந்தமிழ் நாடு", artist: "Nandhini (SSN)",
    credit: "Bharathjosh", file: "Ta-Senthamizh_Nadu.ogg", folder: "9/99", duration: 99, size: 4341336 },
];

const commonsTracks = recordings.map((recording, index) => {
  const { key, title, tamilTitle, artist, credit, file, folder, duration, size, mp3 } = recording;
  const audioPath = mp3 ? `transcoded/${folder}/${file}/${file}.mp3` : `${folder}/${file}`;
  return {
    id: `tamil-indie:${key}`, title, tamilTitle, artist, credit, duration, size, lyricsBy: "Subramania Bharati",
    album: TAMIL_COLLECTION, track: index + 1, genre: "Tamil independent", language: "ta",
    source: "archive", provider: "wikimedia-tamil", fileName: mp3 ? `${key}.mp3` : `${key}.ogg`,
    audioType: mp3 ? "audio/mpeg" : "audio/ogg", convertedBySource: Boolean(mp3),
    src: `https://upload.wikimedia.org/wikipedia/commons/${audioPath}`,
    pageUrl: `https://commons.wikimedia.org/wiki/File:${file}`,
    licence: "CC BY-SA 3.0", licenceUrl: LICENCE_URL,
    publisher: MUSIC_PUBLISHER.name, publisherUrl: MUSIC_PUBLISHER.url,
  };
});

export const TAMIL_INDEPENDENT_TRACKS = [...commonsTracks, ...BLOGSWARA_TRACKS];
const tracksById = new Map(TAMIL_INDEPENDENT_TRACKS.map(track => [track.id, track]));
export function findIndependentSong(id) {
  return tracksById.get(id);
}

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
export const MAX_OFFLINE_SONG_BYTES = 64 * 1024 * 1024;
export async function downloadIndependentSong(track, { signal, onProgress = () => {} } = {}) {
  // Resolve the file from the reviewed catalogue, never a stored or imported URL.
  const fresh = findIndependentSong(track.id);
  if (!fresh) throw new Error("This song cannot be saved from this source.");
  if (fresh.size > MAX_OFFLINE_SONG_BYTES) throw new Error("This song is too large to save here. Choose another song.");
  const response = await fetch(fresh.src, { signal });
  if (response.status !== 200) throw new Error("The song could not be downloaded. Please try again.");
  const type = response.headers.get("content-type") || "";
  if (!/^(audio\/|application\/ogg\b)/i.test(type)) {
    await response.body?.cancel();
    throw new Error("The source did not return an audio file.");
  }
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
  return { file: new File(chunks, fresh.fileName, { type: fresh.audioType }), track: fresh };
}
