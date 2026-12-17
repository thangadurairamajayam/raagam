import { featuredStations } from "./radio.js";

export const SOUND_CHOICES = [
  { key: "ilayaraja", label: "Ilaiyaraaja", query: "Ilaiyaraaja", stationKey: "ilayaraja", note: "Evergreen melodies" },
  { key: "yuvan", label: "Yuvan", query: "Yuvan", stationKey: "yuvan", note: "The U1 sound" },
  { key: "rahman", label: "A. R. Rahman", query: "Rahman", stationKey: "rahmania", note: "A world of ARR" },
  { key: "simbu", label: "Simbu / STR", query: "Simbu", stationKey: "simbu", note: "STR favourites" },
  { key: "90s", label: "90s favourites", query: "90s", stationKey: "90s", note: "Back to the classics" },
  { key: "ajith", label: "Ajith Kumar", query: "Ajith", stationKey: "ajith", note: "For the fans" },
];
export const sanitizeSounds = value => Array.isArray(value)
  ? [...new Set(value.filter(key => SOUND_CHOICES.some(choice => choice.key === key)))] : [];

export function stationsForSounds(sounds = []) {
  const stations = featuredStations();
  const keys = sanitizeSounds(sounds).map(key => SOUND_CHOICES.find(choice => choice.key === key).stationKey);
  return [...keys.flatMap(key => stations.filter(station => station.key === key)), ...stations.filter(station => !keys.includes(station.key))];
}

export const MOOD_COLLECTIONS = [
  { id: "night", title: "Late-night Melodies", description: "Gentle melody stations for slower evenings.", icon: "moon", keys: ["mellisai", "ilayaraja", "rahmania"] },
  { id: "memories", title: "90s Memories", description: "Revisit the sound of cassettes and favourite film songs.", icon: "tape", keys: ["90s", "raja-fm", "rahmania"] },
  { id: "travel", title: "Travel Companion", description: "Actor and composer stations for the road ahead.", icon: "road", keys: ["simbu", "yuvan", "ajith", "90s"] },
  { id: "raaja", title: "Raaja Evenings", description: "Settle in with stations dedicated to Ilaiyaraaja.", icon: "sunset", keys: ["ilayaraja", "raja-fm"] },
];
export function moodStations(id) {
  const keys = MOOD_COLLECTIONS.find(mood => mood.id === id)?.keys || [];
  const stations = featuredStations();
  return keys.flatMap(key => stations.filter(station => station.key === key));
}

// A local calendar date keeps a pick stable across reloads, changing at midnight
// in the listener's timezone, rather than on every render or at UTC midnight.
export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function dailyStation(sounds = [], date = new Date()) {
  const all = stationsForSounds(sounds);
  const count = sanitizeSounds(sounds).length;
  // A single preference should still leave room to discover another station.
  const pool = count >= 2 ? all.slice(0, count) : all;
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return pool[((day % pool.length) + pool.length) % pool.length];
}
export function dailyReason(station) {
  return ({ "90s": "A little nostalgia from Tamil cinema’s 90s sound.", ilayaraja: "Return to the melodies of Ilaiyaraaja.",
    "raja-fm": "A second doorway into Raaja’s evergreen classics.", rahmania: "Explore the many colours of A. R. Rahman.",
    mellisai: "Take a slower moment with gentle Tamil melodies.", yuvan: "Tune into a station dedicated to the U1 sound.",
    simbu: "Spend some time with Silambarasan’s film favourites.", ajith: "A radio stop for fans of Ajith’s film songs." })[station.key];
}

export function stationVisual(station) {
  const text = `${station.key || ""} ${station.name || station.title || ""} ${station.tags || ""}`.toLowerCase();
  const key = /simbu|silambarasan|\bstr\b/.test(text) ? "simbu" : /yuvan|\bysr\b/.test(text) ? "yuvan" : /ajith/.test(text) ? "ajith"
    : /ilaya|ilaiya|raja.fm/.test(text) ? "raaja" : /rahman/.test(text) ? "rahman" : /90/.test(text) ? "nineties"
    : /melod|mellisai/.test(text) ? "melody" : "tamil";
  return { key, ...({
    raaja: { label: "RAAJA", caption: "EVERGREEN MELODIES", colors: ["#386f65", "#122e31"] },
    yuvan: { label: "U1", caption: "THE YUVAN FREQUENCY", colors: ["#6945a7", "#231638"] },
    rahman: { label: "ARR", caption: "A WORLD OF SOUND", colors: ["#4f73a8", "#182943"] },
    simbu: { label: "STR", caption: "THE SPOTLIGHT IS ON", colors: ["#ab4865", "#391b35"] },
    nineties: { label: "90s", caption: "REWIND THE MEMORIES", colors: ["#ad673c", "#4d2332"] },
    ajith: { label: "AJITH", caption: "FOR THE FANS", colors: ["#577286", "#172936"] },
    melody: { label: "MELODY", caption: "SLOW DOWN. TUNE IN.", colors: ["#9b527c", "#3a2148"] },
    tamil: { label: "TAMIL", caption: "YOUR EVERYDAY SOUNDTRACK", colors: ["#78639c", "#2d2342"] },
  })[key] };
}
