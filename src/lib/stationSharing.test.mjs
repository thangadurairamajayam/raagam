import test from "node:test";
import assert from "node:assert/strict";
import { validStationId, stationIdFromUrl, stationShareUrl, resolveSharedStation } from "./stationSharing.js";
import { featuredStations } from "./radio.js";

const id = "radio:01234567-1234-1234-abcd-0123456789ab";
const row = { stationuuid: id.slice(6), name: "Tamil Music", lastcheckok: 1, url: "https://example.org/live", tags: "music,tamil" };

test("station links round-trip stable IDs without embedding stream URLs or saved user information", () => {
  for (const station of featuredStations()) {
    const link = stationShareUrl(station);
    assert.equal(stationIdFromUrl(link), station.id);
    assert.equal(new URL(link).origin, "https://raagam.netlify.app");
    assert.deepEqual([...new URL(link).searchParams.keys()], ["station"]);
  }
  assert.equal(validStationId(id), true);
  for (const invalid of ["https://evil.example/audio", "radio:../../foo", "radio:featured:missing", null]) {
    assert.equal(validStationId(invalid), false);
  }
  assert.equal(stationIdFromUrl("not a url"), null);
  assert.equal(stationShareUrl({ id, source: "radio", title: "Tamil Gospel" }), null);
});

test("featured links resolve without the directory, and invalid links never fetch", async t => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => { calls++; throw new Error("Offline"); });
  assert.equal((await resolveSharedStation("radio:featured:simbu")).key, "simbu");
  await assert.rejects(resolveSharedStation("https://evil.example"), /invalid/);
  assert.equal(calls, 0);
});

test("shared directory stations resolve by exact UUID with mirror recovery", async t => {
  const requests = [];
  t.mock.method(globalThis, "fetch", async url => {
    requests.push(url);
    if (requests.length === 1) throw new Error("Offline");
    return { ok: true, json: async () => [row] };
  });
  assert.equal((await resolveSharedStation(id)).id, id);
  assert.equal(requests.length, 2);
  assert.ok(requests[0].endsWith(`/stations/byuuid/${id.slice(6)}`));
});

test("shared links cannot bypass religious, insecure, broken, HLS or mismatched-station filters", async t => {
  for (const overrides of [{ name: "Bhakti Radio" }, { url: "http://example.org/live" }, { lastcheckok: 0 },
    { hls: 1 }, { stationuuid: "aaaaaaaa-1234-1234-abcd-0123456789ab" }]) {
    t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => [{ ...row, ...overrides }] }));
    await assert.rejects(resolveSharedStation(id), /unavailable/);
  }
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => [{ ...row, hls: 1 }] }));
  assert.equal((await resolveSharedStation(id, { supportsHls: true })).id, id);
});

test("cancelling a directory link does not start another request", async t => {
  const controller = new AbortController();
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => { calls++; controller.abort(); throw new DOMException("Cancelled", "AbortError"); });
  await assert.rejects(resolveSharedStation(id, { signal: controller.signal }), { name: "AbortError" });
  assert.equal(calls, 1);
});
