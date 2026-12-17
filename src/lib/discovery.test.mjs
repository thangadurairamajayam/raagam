import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeSounds, stationsForSounds, moodStations, MOOD_COLLECTIONS, dailyStation, dateKey, stationVisual } from "./discovery.js";
import { sanitizePreferences, savePreferences, loadPreferences } from "./personalization.js";
import { featuredStations } from "./radio.js";

test("artist choices survive reload, reject unknown values and preserve existing background preferences", () => {
  let saved;
  const original = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  try {
    savePreferences({ sounds: ["yuvan", "unknown", "simbu", "yuvan"], soundSetupDone: true, theme: "ilayaraja" });
    assert.deepEqual(loadPreferences().sounds, ["yuvan", "simbu"]);
    assert.equal(loadPreferences().soundSetupDone, true);
    assert.equal(loadPreferences().theme, "ilayaraja");
    assert.deepEqual(sanitizePreferences({}).sounds, []);
    assert.equal(sanitizePreferences({}).soundSetupDone, false);
    assert.deepEqual(sanitizeSounds("yuvan"), []);
  } finally { globalThis.localStorage = original; }
});

test("home recommendations reflect choices immediately without dropping other featured stations", () => {
  const stations = stationsForSounds(["simbu", "yuvan", "rahman"]);
  assert.deepEqual(stations.slice(0, 3).map(station => station.key), ["simbu", "yuvan", "rahmania"]);
  assert.equal(stations.length, featuredStations().length);
  assert.equal(new Set(stations.map(station => station.id)).size, stations.length);
  assert.equal(stationsForSounds()[0].key, "90s");
});

test("mood collections are real, distinct station queues and unknown collections stay empty", () => {
  for (const mood of MOOD_COLLECTIONS) {
    const stations = moodStations(mood.id);
    assert.deepEqual(stations.map(station => station.key), mood.keys);
    assert.ok(stations.every(station => station.source === "radio" && station.live && station.src.startsWith("https://")));
  }
  assert.deepEqual(moodStations("invalid"), []);
});

test("daily station is stable within a local day and rotates across month and year boundaries", () => {
  const sounds = ["yuvan", "simbu"];
  const morning = new Date(2026, 11, 31, 0, 0);
  const evening = new Date(2026, 11, 31, 23, 59);
  assert.equal(dateKey(morning), "2026-12-31");
  assert.equal(dailyStation(sounds, morning).id, dailyStation(sounds, evening).id);
  assert.notEqual(dailyStation(sounds, morning).id, dailyStation(sounds, new Date(2027, 0, 1)).id);
  const picks = Array.from({ length: 8 }, (_, i) => dailyStation([], new Date(2026, 11, 17 + i)).id);
  assert.equal(new Set(picks).size, 8);
  assert.ok(["yuvan", "simbu"].includes(dailyStation(sounds, morning).key));
});

test("station art identities are distinct and remain consistent between cards and the player", () => {
  assert.equal(stationVisual(featuredStations("Yuvan")[0]).label, "U1");
  assert.equal(stationVisual(featuredStations("Rahman")[0]).label, "ARR");
  assert.equal(stationVisual(featuredStations("STR")[0]).label, "STR");
  assert.equal(stationVisual({ title: "Unknown FM" }).key, "tamil");
});
