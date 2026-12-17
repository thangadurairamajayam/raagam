// Bitrates describe the broadcast, not an audio enhancement.
const APIS = ["https://de1.api.radio-browser.info/json", "https://de2.api.radio-browser.info/json"];

// Classify station metadata, never the title of a song playing on a music
// station. Keep composer names such as Rahman and Deva out of this vocabulary.
const RELIGIOUS_TERMS = /(?:^|[^\p{L}\p{N}])(?:religio(?:n|us)|devotion(?:al|als)?|bhakthi|bhakti|bakthi|bakti|gospel|worship|prayers?|spirituals?|hindu(?:ism)?|christian(?:ity)?|catholic|church|islam(?:ic)?|muslim|qur'?an|koran|jesus|shaivam|saivam|ayyappan?|murugan|suprabhatam|buddhis(?:m|t)|sikh(?:ism)?)(?=$|[^\p{L}\p{N}])/iu;
const TAMIL_RELIGIOUS_TERMS = /பக்தி|ஆன்மீக|கிறிஸ்தவ|கிறித்தவ|கத்தோலிக்க|இஸ்லா|முஸ்லிம்|இந்து|இயேசு|குர்ஆன்|திருப்பலி|தேவாரம்|திருவாசகம்|சைவம்|ஜெபம்|வழிபாடு/u;

export function isReligiousRadio(station) {
  if (!station || (station.source ? station.source !== "radio" :
    !station.stationuuid && !String(station.id || "").startsWith("radio:"))) return false;
  const text = [station.name, station.title, station.description, station.artist, station.tags, station.genre]
    .filter(Boolean).join(" ").normalize("NFKC").replace(/[_-]/g, " ");
  return RELIGIOUS_TERMS.test(text) || TAMIL_RELIGIOUS_TERMS.test(text);
}

// Stable mount URLs, never temporary signed redirect URLs.
// Audio responses and ICY bitrates checked 2026-10-21; broadcasters can change them.
const FEATURED = [
  { key: "90s", name: "90s Tamil Melodies", src: "https://stream.zeno.fm/tqnws2eafwzuv.aac", bitrate: 128, codec: "MP3",
    description: "Tamil favourites from the 90s", tags: "90s melodies", homepage: "https://zeno.fm/" },
  { key: "ilayaraja", name: "Ilayaraja Radio", src: "https://stream.zeno.fm/pwm9y3eud5zuv", bitrate: 128, codec: "MP3",
    description: "Ilaiyaraaja film songs", tags: "ilayaraja 80s 90s melodies", homepage: "https://tamilradios.org/80s-hits/ilayaraja-radio" },
  { key: "raja-fm", name: "Raja FM", src: "https://stream.zeno.fm/476bw00re5zuv", bitrate: 128, codec: "MP3",
    description: "Ilaiyaraaja · 80s & 90s classics", tags: "ilayaraja 80s 90s melodies", homepage: "https://zeno.fm/radio/raja-fm/" },
  { key: "rahmania", name: "Rahmania", src: "https://stream.zeno.fm/s2g0qru80rhvv", bitrate: 128, codec: "MP3",
    description: "A. R. Rahman classics", tags: "rahman 90s melodies", homepage: "https://zeno.fm/radio/rahmania/" },
  { key: "mellisai", name: "Mellisai FM", src: "https://stream.zeno.fm/e9hsbbbey4zuv", bitrate: 320, codec: "AAC",
    description: "Gentle Tamil melodies", tags: "melodies mellisai", homepage: "https://zeno.fm/" },
  { key: "ajith", name: "Ajith Radio", src: "https://psrlive3.listenon.in/ajith?station=ajithradio", bitrate: 48, codec: "AAC+",
    description: "Ajith Kumar film songs · SouthRadios", tags: "ajith kumar thala அஜித் film movie", homepage: "https://www.southradios.com/ajith-radio" },
  // Checked 2026-12-15: the webpermission router redirects to HTTP, and
  // psrlive2 times out over TLS. Use the broadcaster's working HTTPS mount.
  { key: "yuvan", name: "Yuvan Shankar Raja Radio", src: "https://psrlive3.listenon.in/ysr?station=ysrradio", bitrate: 48, codec: "AAC+",
    backupSources: ["https://psrlive1.listenon.in/ysr?station=ysrradio", "https://psrlive4.listenon.in/ysr?station=ysrradio"],
    description: "Yuvan favourites · YSR Radio by SouthRadios", tags: "yuvan shankar raja ysr u1 யுவன் film movie", homepage: "https://www.southradios.com/ysr-radio" },
  // Verified 2026-12-16: the public entry URLs return MP3 audio at 128 kbps.
  // Keep these entry URLs so Zeno renews its short-lived CDN redirects.
  { key: "simbu", name: "Simbu Hits", src: "https://stream.zeno.fm/01p3nvuq538uv", bitrate: 128, codec: "MP3",
    backupSources: ["https://stream.zenolive.com/01p3nvuq538uv"],
    description: "Silambarasan (STR) film songs", tags: "simbu silambarasan str சிம்பு சிலம்பரசன் actor film movie", homepage: "https://www.tamilradios.com/simbu-hits" },
];

export function radioQuality(station) {
  return [station.bitrate > 0 ? `${station.bitrate} kbps` : "Bitrate unknown", station.codec || ""].filter(Boolean).join(" · ");
}

export function radioStreamSources(station) {
  if (isReligiousRadio(station)) return [];
  return [...new Set([station.src, ...(station.backupSources || [])])].filter((src) => /^https:\/\//i.test(src));
}

function track(station) {
  return {
    ...station, title: station.name, artist: station.description || "Tamil radio", album: "Radio",
    director: "Unknown", actor: "Unknown", genre: "Radio", duration: 0, live: true,
    cover: station.cover || null, source: "radio", subtitle: radioQuality(station),
  };
}

const normalize = (value) => String(value || "").toLowerCase()
  .replace(/ilaiyaraaja|ilaiyaraja|illaiyaraja|illayaraja|ilayaraaja|இளையராஜா/g, "ilayaraja")
  .replace(/\bajith\s*kumar\b|\bthala\b|அஜித்(?:குமார்)?/g, "ajith")
  .replace(/\byuvan\s*shank[ae]r\s*raja\b/g, "yuvan shankar raja")
  .replace(/\bysr\b|\bu1\b|யுவன்(?:\s*சங்கர்\s*ராஜா)?/g, "yuvan")
  .replace(/\b(?:silambarasan(?:\s*tr)?|s\.?t\.?r\.?)\b|சிம்பு|சிலம்பரசன்/g, "simbu")
  .replace(/[’'.]/g, "").replace(/[-_]/g, " ");

export function filterStations(stations, { query = "", category = "all", sort = "featured" } = {}) {
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  const matches = stations.filter((station) => {
    if (isReligiousRadio(station)) return false;
    const text = normalize(`${station.name} ${station.tags || ""} ${station.description || ""}`);
    const categoryMatches = category === "all" || (category === "melodies"
      ? /melod|mellisai|மெல்லிசை/.test(text) : text.includes(category));
    return words.every((word) => text.includes(word)) && categoryMatches;
  });
  return sort === "bitrate" ? matches.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0)) : matches;
}

export function featuredStations(query = "") {
  return filterStations(FEATURED.map((s) => track({ ...s, id: `radio:featured:${s.key}`, featured: true })), { query });
}

// Saved queues, favourites and history retain old stream URLs. Refresh known
// stations before playback, even when the library contains the same stale entry.
export function refreshRadioStation(station) {
  if (station?.source !== "radio") return station;
  const featured = FEATURED.find((s) => station.id === `radio:featured:${s.key}` ||
    (s.key === "yuvan" && isYuvanStream(station.src)));
  return featured ? { ...station, ...track(featured), id: station.id } : station;
}

function isYuvanStream(src) {
  try {
    const url = new URL(src);
    return (["webpermission.southradios.net", "sentry.southradios.com"].includes(url.hostname) && url.pathname === "/play/ysrradio") ||
      (/^psrlive[1-4]\.listenon\.in$/.test(url.hostname) && url.pathname === "/ysr");
  } catch { return false; }
}

// Station controls cycle through the radio queue, independently of song repeat
// and shuffle. A station opened alone gets alternatives from the catalogue.
export function stepRadioStation(queue, currentIndex, delta, available = []) {
  const isRadio = (station) => station?.source === "radio" && station.live && station.src && !isReligiousRadio(station);
  if (!isRadio(queue[currentIndex])) return null;
  let nextQueue = queue;
  if (queue.filter(isRadio).length < 2) {
    const ids = new Set(queue.map((s) => s.id));
    const urls = new Set(queue.map((s) => s.src));
    const extra = [...available, ...featuredStations()].filter((station) => {
      if (!isRadio(station) || ids.has(station.id) || urls.has(station.src)) return false;
      ids.add(station.id);
      urls.add(station.src);
      return true;
    });
    if (extra.length) nextQueue = [...queue, ...extra];
  }
  const indices = nextQueue.flatMap((station, index) => isRadio(station) ? [index] : []);
  const position = indices.indexOf(currentIndex);
  const destination = (position + delta % indices.length + indices.length) % indices.length;
  return { queue: nextQueue, currentIndex: indices[destination] };
}

function streamKey(src) {
  const url = new URL(src);
  return `${url.origin}${url.pathname.replace(/\/$/, "")}${url.search}`;
}

export function directoryStations(rows, { supportsHls = false } = {}) {
  const seen = new Set();
  return rows.flatMap((s) => {
    if (isReligiousRadio(s)) return [];
    // Keep public entry URLs so signed redirects are renewed on every play.
    const original = String(s.url || "");
    const src = !/^https:\/\//i.test(original) || /\.(m3u|pls|asx)(\?|$)/i.test(original)
      ? s.url_resolved || original : original;
    let url;
    try { url = new URL(src); } catch { return []; }
    if (url.protocol !== "https:" || !s.stationuuid || !s.name?.trim() || Number(s.lastcheckok) === 0) return [];
    if (!supportsHls && (Number(s.hls) === 1 || /\.m3u8(\?|$)/i.test(src))) return [];
    const key = streamKey(src);
    if (seen.has(key)) return [];
    seen.add(key);
    const codec = String(s.codec || "").toUpperCase();
    return [refreshRadioStation(track({ id: `radio:${s.stationuuid}`, name: s.name.trim(), src,
      description: [s.state, s.country].filter(Boolean).join(", "),
      bitrate: Math.max(0, Number(s.bitrate) || 0), codec: codec === "UNKNOWN" ? "" : codec,
      tags: s.tags || "", homepage: s.homepage || "", cover: /^https:\/\//i.test(s.favicon || "") ? s.favicon : null }))];
  });
}

export async function searchStations({ query = "", limit = 80, signal, supportsHls = false } = {}) {
  const params = new URLSearchParams({ language: "tamil", limit: "500", hidebroken: "true", order: "clickcount", reverse: "true" });
  for (const api of APIS) {
    if (signal?.aborted) throw new DOMException("Search cancelled", "AbortError");
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    const timeout = setTimeout(abort, 6000);
    try {
      const res = await fetch(`${api}/stations/search?${params}`, { signal: controller.signal });
      if (!res.ok) throw new Error(`Radio search failed (${res.status})`);
      const rows = await res.json();
      if (!Array.isArray(rows)) throw new Error("Invalid radio directory response");
      const stations = [...featuredStations(), ...directoryStations(rows, { supportsHls })];
      const seen = new Set();
      return filterStations(stations.filter((s) => {
        const key = streamKey(s.src);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }), { query }).slice(0, limit);
    } catch (error) {
      if (signal?.aborted) throw error;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
    }
  }
  throw new Error("Radio directory unavailable. Try again shortly.");
}
