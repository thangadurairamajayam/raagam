import { resolveTrack } from "./playerState.js";
import { sanitizeSounds } from "./discovery.js";

const PREFS_KEY = "raagam.preferences.v1";
const TASTE_KEY = "raagam.taste.v1";
export const DEFAULT_PREFERENCES = Object.freeze({
  name: "", start: "for-you", theme: "ilayaraja", largeText: false, language: "en",
  shuffle: true, repeat: "off", keepPlaying: true, mixMode: "favourites", volume: .8,
  sounds: [], soundSetupDone: false,
  radioLayout: "grid",
});
const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
const choice = (value, values, fallback) => values.includes(value) ? value : fallback;

export function sanitizePreferences(value) {
  const p = value && typeof value === "object" ? value : {};
  return {
    name: typeof p.name === "string" ? p.name.slice(0, 30) : "",
    start: choice(p.start === "online" ? "radio" : p.start, ["for-you", "radio", "liked", "library"], DEFAULT_PREFERENCES.start),
    theme: choice(p.theme, ["ilayaraja", "nature", "dark"], DEFAULT_PREFERENCES.theme),
    largeText: p.largeText === true,
    language: choice(p.language, ["en", "ta"], "en"),
    sounds: sanitizeSounds(p.sounds),
    soundSetupDone: p.soundSetupDone === true,
    radioLayout: choice(p.radioLayout, ["grid", "list"], "grid"),
    shuffle: typeof p.shuffle === "boolean" ? p.shuffle : DEFAULT_PREFERENCES.shuffle,
    repeat: choice(p.repeat, ["off", "all", "one"], "off"),
    keepPlaying: typeof p.keepPlaying === "boolean" ? p.keepPlaying : true,
    mixMode: choice(p.mixMode, ["favourites", "discovery"], "favourites"),
    volume: typeof p.volume === "number" && Number.isFinite(p.volume) ? Math.max(0, Math.min(1, p.volume)) : .8,
  };
}
export const loadPreferences = () => sanitizePreferences(read(PREFS_KEY));
export const savePreferences = value => write(PREFS_KEY, sanitizePreferences(value));
export function loadTaste() {
  const saved = read(TASTE_KEY);
  return saved && typeof saved === "object" && !Array.isArray(saved)
    ? Object.fromEntries(Object.entries(saved).filter(([, v]) => ["more", "less", "hidden"].includes(v))) : {};
}
export const saveTaste = value => write(TASTE_KEY, value);

export const isSong = track => track && !track.live && !["radio", "podcast"].includes(track.source);
export function playableSongs(entries, library, taste = {}) {
  const seen = new Set();
  return entries.flatMap(entry => {
    const track = resolveTrack(entry, library);
    if (!isSong(track) || !track.src || taste[track.id] === "hidden" || seen.has(track.id)) return [];
    seen.add(track.id);
    return [track];
  });
}

function identity(track) {
  // Generic metadata cannot create a useful recommendation.
  return ["artist", "director", "actor", "genre"].flatMap(key => {
    const value = String(track[key] || "").toLowerCase().trim();
    return !value || /^(unknown(?: artist)?|music|tamil|radio|other)$/i.test(value) ? [] : [`${key}:${value}`];
  });
}

export function buildPersonalMix({ library = [], favorites = [], recent = [], taste = {}, mode = "favourites" } = {}) {
  const liked = playableSongs(favorites, library, taste);
  if (mode === "favourites") return liked;
  const available = playableSongs([...library, ...favorites], library, taste);
  const likedIds = new Set(liked.map(track => track.id));
  const recentIds = new Set(recent.slice(0, 5).map(track => track.id));
  const weights = new Map();
  for (const track of available) {
    const preference = taste[track.id];
    const weight = preference === "less" ? -3 : preference === "more" ? 4 : likedIds.has(track.id) ? 2 : 0;
    for (const tag of identity(track)) weights.set(tag, (weights.get(tag) || 0) + weight);
  }
  return available.map((track, index) => {
    const affinity = identity(track).reduce((sum, tag) => sum + (weights.get(tag) || 0), 0);
    const score = (likedIds.has(track.id) ? 20 : 0) + (taste[track.id] === "more" ? 30 : 0)
      + affinity - (taste[track.id] === "less" ? 50 : 0) - (recentIds.has(track.id) ? 2 : 0);
    return { track, score, index };
  }).filter(({ track, score }) => likedIds.has(track.id) || score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 40).map(({ track }) => track);
}

export function personalCollections(songs) {
  const picks = [
    ["str", "My STR songs", /silambarasan|\bsimbu\b|\bstr\b|சிம்பு|சிலம்பரசன்/i],
    ["yuvan", "My Yuvan favourites", /yuvan|\bysr\b|யுவன்/i],
    ["raaja", "Ilaiyaraaja evenings", /ilaiy?ara?aja|ilayaraja|இளையராஜா/i],
    ["90s", "My 90s favourites", /\b199\d\b/],
  ];
  return picks.flatMap(([id, title, match]) => {
    const tracks = songs.filter(track => match.test([track.artist, track.director, track.actor, track.year].join(" ")));
    return tracks.length ? [{ id, title, tracks }] : [];
  });
}
