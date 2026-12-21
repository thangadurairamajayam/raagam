import test from "node:test";
import assert from "node:assert/strict";
import { loadPreferences, savePreferences, loadTaste, saveTaste, DEFAULT_PREFERENCES,
  playableSongs, buildPersonalMix, personalCollections } from "./personalization.js";

const data = new Map();
globalThis.localStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
const song = (id, extra = {}) => ({ id, source: "archive", src: `https://example.org/${id}.mp3`, title: id, ...extra });

test("listening preferences preserve false and zero values and validate damaged storage", () => {
  savePreferences({ name: "Tamil listener", start: "radio", shuffle: false, keepPlaying: false, volume: 0, repeat: "one", theme: "dark" });
  assert.deepEqual(loadPreferences(), { ...DEFAULT_PREFERENCES, name: "Tamil listener", start: "radio", shuffle: false,
    keepPlaying: false, volume: 0, repeat: "one", theme: "dark" });
  data.set("raagam.preferences.v1", JSON.stringify({ start: "online", volume: 0 }));
  assert.deepEqual(loadPreferences(), { ...DEFAULT_PREFERENCES, start: "radio", volume: 0 });
  data.set("raagam.preferences.v1", JSON.stringify({ start: "bogus", theme: "bogus", volume: "loud", name: {}, repeat: 7 }));
  assert.deepEqual(loadPreferences(), { ...DEFAULT_PREFERENCES });
  data.set("raagam.preferences.v1", "broken json");
  assert.deepEqual(loadPreferences(), { ...DEFAULT_PREFERENCES });
  saveTaste({ a: "hidden", b: "more", c: "less", broken: "invalid" });
  assert.deepEqual(loadTaste(), { a: "hidden", b: "more", c: "less" });
});

test("radio list view persists and invalid or older view settings recover to cards", () => {
  savePreferences({ radioLayout: "list", theme: "ilayaraja" });
  assert.equal(loadPreferences().radioLayout, "list");
  assert.equal(loadPreferences().theme, "ilayaraja");
  savePreferences({ radioLayout: "unknown" });
  assert.equal(loadPreferences().radioLayout, "grid");
  savePreferences({});
  assert.equal(loadPreferences().radioLayout, "grid");
});

test("personal queues exclude stations, podcasts, unavailable local files and duplicates", () => {
  const local = { id: "local:old", fileKey: "file", source: "local", src: null };
  const reconnected = { ...local, id: "local:new", src: "blob:available" };
  const a = song("a");
  const entries = [a, a, local, { id: "missing", source: "local" }, song("radio", { source: "radio", live: true }), song("podcast", { source: "podcast" })];
  assert.deepEqual(playableSongs(entries, [a, reconnected]).map(t => t.id), ["a", "local:new"]);
  assert.deepEqual(playableSongs(entries, [a, reconnected], { a: "hidden" }).map(t => t.id), ["local:new"]);
  assert.equal(entries.length, 6, "building a mix does not alter favourites");
});

test("discovery recommends only available related music and responds to taste feedback", () => {
  const liked = song("liked", { director: "Yuvan Shankar Raja" });
  const related = song("related", { director: "Yuvan Shankar Raja" });
  const unrelated = song("unrelated", { director: "Other composer" });
  const unknown = song("unknown", { artist: "Unknown artist", genre: "Tamil" });
  const library = [liked, related, unrelated, unknown];
  assert.deepEqual(buildPersonalMix({ library, favorites: [liked] }).map(t => t.id), ["liked"]);
  assert.deepEqual(buildPersonalMix({ library, favorites: [liked], mode: "discovery" }).map(t => t.id), ["liked", "related"]);
  assert.deepEqual(buildPersonalMix({ library, favorites: [liked], mode: "discovery", taste: { related: "less" } }).map(t => t.id), ["liked"]);
  const recommended = buildPersonalMix({ library, favorites: [liked], mode: "discovery", taste: { unrelated: "more", liked: "hidden" } });
  assert.deepEqual(recommended.map(t => t.id), ["unrelated"]);
});

test("personal shortcuts only include songs actually present in the supplied collection", () => {
  const tracks = [song("str", { actor: "Silambarasan", director: "Yuvan Shankar Raja" }),
    song("raaja", { director: "Ilaiyaraaja", year: "1993" }), song("other")];
  const collections = personalCollections(tracks);
  assert.deepEqual(collections.map(c => c.id), ["str", "yuvan", "raaja", "90s"]);
  assert.equal(collections[0].tracks[0].id, "str");
  assert.ok(collections.every(c => c.tracks.every(t => tracks.includes(t))));
});

test("storage failures never interrupt playback preferences", t => {
  t.mock.method(globalThis.localStorage, "setItem", () => { throw new Error("Quota exceeded"); });
  assert.equal(savePreferences(DEFAULT_PREFERENCES), false);
  assert.equal(saveTaste({ a: "more" }), false);
});
