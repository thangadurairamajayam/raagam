import test from "node:test";
import assert from "node:assert/strict";
import { independentLicence, TAMIL_INDEPENDENT_TRACKS, downloadIndependentSong, MAX_OFFLINE_SONG_BYTES } from "./independentMusic.js";

const song = TAMIL_INDEPENDENT_TRACKS[0];

test("Tamil catalogue tracks have playable source URLs and recording credits", () => {
  assert.equal(new Set(TAMIL_INDEPENDENT_TRACKS.map(track => track.id)).size, TAMIL_INDEPENDENT_TRACKS.length);
  assert.ok(TAMIL_INDEPENDENT_TRACKS.length > 0);
  for (const track of TAMIL_INDEPENDENT_TRACKS) {
    assert.equal(track.language, "ta");
    assert.match(track.tamilTitle, /[\u0b80-\u0bff]/);
    assert.match(track.src, /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//);
    assert.ok(track.credit && track.artist && track.pageUrl && independentLicence(track.licenceUrl));
  }
  for (const url of ["https://evil.test/licenses/by/4.0/", "https://creativecommons.org.evil.test/licenses/by/4.0/", null]) {
    assert.equal(independentLicence(url), null);
  }
});

test("offline saving uses the reviewed catalogue URL, preserving audio type and credits", async t => {
  const track = TAMIL_INDEPENDENT_TRACKS.find(entry => entry.audioType === "audio/ogg");
  const requests = [];
  const progress = [];
  t.mock.method(globalThis, "fetch", async url => {
    requests.push(url);
    return new Response(new Uint8Array(track.size), { headers: { "content-type": "application/ogg", "content-length": String(track.size) } });
  });
  const downloaded = await downloadIndependentSong({ ...track, src: "https://other.test/file" }, { onProgress: value => progress.push(value) });
  assert.deepEqual(requests, [track.src]);
  assert.equal(downloaded.file.size, track.size);
  assert.equal(downloaded.file.type, "audio/ogg");
  assert.equal(downloaded.track.credit, track.credit);
  assert.deepEqual(progress.at(-1), { received: track.size, total: track.size });
  await assert.rejects(downloadIndependentSong({ id: "indie:BSOG0008:english.mp3" }), /cannot be saved/);
  assert.deepEqual(requests, [track.src]);
});

test("offline saving rejects partial, non-audio, oversized and truncated responses", async t => {
  const partial = new Response("ID3", { status: 206, headers: { "content-type": "audio/mpeg" } });
  const html = new Response("<html>error</html>", { headers: { "content-type": "text/html" } });
  const oversized = new Response("ID3", { headers: { "content-type": "audio/mpeg", "content-length": String(MAX_OFFLINE_SONG_BYTES + 1) } });
  const truncated = new Response("ID3", { headers: { "content-type": "audio/mpeg", "content-length": "3" } });
  for (const [response, expected] of [[partial, /could not be downloaded/], [html, /audio file/], [oversized, /too large/], [truncated, /interrupted/]]) {
    t.mock.method(globalThis, "fetch", async () => response);
    await assert.rejects(downloadIndependentSong(song), expected);
  }
});

test("a cancelled download cannot be persisted", async t => {
  const controller = new AbortController();
  t.mock.method(globalThis, "fetch", async () => {
    controller.abort();
    return new Response("ID3", { headers: { "content-type": "audio/mpeg" } });
  });
  await assert.rejects(downloadIndependentSong(song, { signal: controller.signal }), { name: "AbortError" });
});
