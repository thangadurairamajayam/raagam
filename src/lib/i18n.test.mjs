import test from "node:test";
import assert from "node:assert/strict";
import { createTranslator } from "./i18n.js";
import { sanitizePreferences } from "./personalization.js";
test("language is validated and old saved preferences continue to use English", () => {
  assert.equal(sanitizePreferences({ language: "ta" }).language, "ta");
  assert.equal(sanitizePreferences({ language: "other" }).language, "en");
  assert.equal(sanitizePreferences({}).language, "en");
});
test("Tamil translations support dynamic messages while song and station names remain untouched", () => {
  const tx = createTranslator("ta");
  assert.equal(tx("For You"), "உங்களுக்காக");
  assert.equal(tx("Live"), "நேரலை");
  assert.equal(tx("Move {v0} up", { v0: "Simbu Hits" }), "Simbu Hits வானொலியை மேலே நகர்த்து");
  assert.equal(tx("Reconnecting to Simbu Hits… (2/3)"), "Simbu Hits வானொலியுடன் மீண்டும் இணைக்கிறது… (2/3)");
  assert.equal(tx("Artist - Original song title"), "Artist - Original song title");
  assert.equal(tx("Yuvan Shankar Raja Radio"), "Yuvan Shankar Raja Radio");
  assert.equal(createTranslator("en")("Move {v0} up", { v0: "Simbu Hits" }), "Move Simbu Hits up");
  assert.equal(tx("Share {station}", { station: "Simbu Hits" }), "Simbu Hits வானொலியைப் பகிர்");
  assert.equal(tx("Your Tamil soundtrack."), "உங்கள் தமிழ் இசை.");
  assert.notEqual(tx("This station link is invalid."), "This station link is invalid.");
});
