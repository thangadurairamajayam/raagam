import test from "node:test";
import assert from "node:assert/strict";
import { featuredStations, filterStations, directoryStations, searchStations, radioQuality, radioStreamSources, stepRadioStation, isReligiousRadio } from "./radio.js";

const row = (overrides = {}) => ({ stationuuid: "test", name: "Tamil FM", language: "tamil", lastcheckok: 1,
  url: "https://radio.example/live", bitrate: 128, codec: "MP3", ...overrides });

test("religious station names and categories are excluded before stream deduplication", () => {
  for (const metadata of [
    { name: "Tamil Catholic Radio தமிழ் கத்தோலிக்க வானொலி" },
    { name: "tamil-amuthu-bakthi-radio" },
    { name: "Theophony Tamil Christian Radio" },
    { name: "Bisme Islamic Radio" },
    { name: "Translation of the Quran in tamil" },
    { tags: "devotional,hindu,religion" },
    { tags: "christian praise&worship,tamil music" },
    { tags: "spirituals" },
    { name: "தமிழ் பக்தி வானொலி" },
    { name: "இஸ்லாமிய வானொலி" },
    { tags: "கிறிஸ்தவ பாடல்கள்" },
    { description: "Prayer and worship" },
  ]) {
    const religious = row(metadata);
    assert.equal(isReligiousRadio(religious), true, JSON.stringify(metadata));
    assert.deepEqual(directoryStations([religious, row({ stationuuid: "music" })]).map(s => s.id), ["radio:music"]);
    const saved = { ...religious, id: "radio:saved", source: "radio", live: true, src: religious.url };
    assert.deepEqual(filterStations([saved]), []);
    assert.deepEqual(radioStreamSources(saved), []);
  }
});

test("music composer names, song titles and podcasts are preserved", () => {
  const music = ["Rahmania", "A. R. Rahman Radio", "Deva Radio", "Ram FM", "Raja FM", "Shankar Hits", "தமிழ் இசை"];
  assert.deepEqual(directoryStations(music.map((name, i) => row({ name, stationuuid: String(i), url: `https://radio.example/${i}` })))
    .map(s => s.name), music);
  assert.ok(featuredStations().every(station => !isReligiousRadio(station)));
  assert.equal(isReligiousRadio({ source: "local", title: "Devotional song", tags: "religious" }), false);
  assert.equal(isReligiousRadio({ source: "podcast", title: "Religion and music" }), false);
});

test("religious stations cannot enter search or be selected by station navigation", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => [row({ name: "Tamil Gospel Radio" })] }));
  assert.deepEqual(await searchStations({ query: "gospel" }), []);
  const [first, second] = featuredStations();
  const religious = { ...first, id: "radio:religious", name: "Bhakti Radio" };
  assert.equal(stepRadioStation([first, religious, second], 0, 1).currentIndex, 2);
  assert.equal(stepRadioStation([religious], 0, 1), null);
  const next = stepRadioStation([first], 0, 1, [religious, second]);
  assert.equal(next.queue.some(station => station.id === religious.id), false);
});

test("90s and Ilaiyaraaja are available without the directory, including spelling aliases", () => {
  assert.equal(featuredStations()[0].name, "90s Tamil Melodies");
  for (const query of ["Ilaiyaraaja", "Ilayaraja", "இளையராஜா"]) {
    assert.deepEqual(featuredStations(query).map((s) => s.name), ["Ilayaraja Radio", "Raja FM"]);
  }
  assert.ok(featuredStations("90’s").length > 0);
  assert.equal(featuredStations("no such station").length, 0);
  assert.ok(featuredStations().every((s) => s.src.startsWith("https://") && s.live && s.source === "radio"));
});

test("bitrate sorting and category filtering preserve the original featured order", () => {
  const stations = featuredStations();
  assert.equal(filterStations(stations, { sort: "bitrate" })[0].name, "Mellisai FM");
  assert.equal(stations[0].name, "90s Tamil Melodies");
  assert.equal(filterStations(stations, { category: "rahman" })[0].name, "Rahmania");
  assert.equal(radioQuality({ bitrate: 0, codec: "" }), "Bitrate unknown");
});

test("Ajith actor aliases find the live station", () => {
  for (const query of ["Ajith", "Ajithkumar", "Ajith Kumar", "Thala", "அஜித்", "அஜித்குமார்"]) {
    assert.deepEqual(featuredStations(query).map(s => s.name), ["Ajith Radio"]);
  }
  assert.deepEqual(filterStations(featuredStations(), { category: "ajith" }).map(s => s.name), ["Ajith Radio"]);
});

test("Simbu and Silambarasan aliases find the playable MP3 station, including the STR category", () => {
  for (const query of ["Simbu", "Silambarasan", "Silambarasan TR", "SilambarasanTR", "STR", "S.T.R.", "சிம்பு", "சிலம்பரசன்"]) {
    const stations = featuredStations(query);
    assert.deepEqual(stations.map(s => s.name), ["Simbu Hits"]);
    assert.equal(stations[0].src, "https://stream.zeno.fm/01p3nvuq538uv");
    assert.equal(stations[0].codec, "MP3");
    assert.equal(stations[0].bitrate, 128);
  }
  assert.deepEqual(filterStations(featuredStations(), { category: "simbu" }).map(s => s.name), ["Simbu Hits"]);
  assert.deepEqual(radioStreamSources(featuredStations("STR")[0]), [
    "https://stream.zeno.fm/01p3nvuq538uv", "https://stream.zenolive.com/01p3nvuq538uv",
  ]);
  assert.equal(featuredStations("orchestra").length, 0);
  assert.equal(featuredStations("stream radio").length, 0);
});

test("Simbu remains featured without directory results and directory duplicates are removed", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => [] }));
  assert.equal((await searchStations({ query: "Silambarasan" }))[0].id, "radio:featured:simbu");
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => [row({
    stationuuid: "simbu", name: "Simbu Hits", url: featuredStations("STR")[0].src,
  })] }));
  assert.equal((await searchStations({ query: "STR" })).length, 1);
});

test("Yuvan, YSR, U1 and Tamil aliases resolve to the featured YSR stream", () => {
  for (const query of ["Yuvan", "YSR", "U1", "Yuvan Shankar", "Yuvan Shanker Raja", "YuvanShankarRaja", "யுவன்", "யுவன் சங்கர் ராஜா"]) {
    assert.deepEqual(featuredStations(query).map(s => s.name), ["Yuvan Shankar Raja Radio"]);
  }
  assert.equal(filterStations(featuredStations(), { category: "yuvan" }).length, 1);
  assert.equal(featuredStations("U1")[0].src, "https://psrlive3.listenon.in/ysr?station=ysrradio");
});

test("directory YSR router URLs use the secure mount and deduplicate against featured", async (t) => {
  const legacy = row({ stationuuid: "ysr", name: "YSR Radio", url: "https://webpermission.southradios.net/play/ysrradio" });
  assert.equal(directoryStations([legacy])[0].src, featuredStations("Yuvan")[0].src);
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => [legacy] }));
  assert.equal((await searchStations({ query: "Yuvan" })).length, 1);
});

test("YSR backups use only HTTPS streams of the same station", () => {
  const station = featuredStations("Yuvan")[0];
  const sources = radioStreamSources(station);
  assert.equal(sources.length, 3);
  assert.equal(sources[0], station.src);
  assert.ok(sources.every(src => new URL(src).protocol === "https:" && new URL(src).pathname === "/ysr"));
  assert.deepEqual(radioStreamSources({ src: station.src, backupSources: [station.src, "http://insecure.example/live"] }), [station.src]);
  assert.deepEqual(radioStreamSources({ src: "https://single.example/live" }), ["https://single.example/live"]);
});

test("station Next and Previous wrap through the selected radio queue", () => {
  const stations = featuredStations().slice(0, 3);
  assert.equal(stepRadioStation(stations, 0, 1).currentIndex, 1);
  assert.equal(stepRadioStation(stations, 2, 1).currentIndex, 0);
  assert.equal(stepRadioStation(stations, 0, -1).currentIndex, 2);
  assert.equal(stepRadioStation(stations, 1, 1).queue, stations);
});

test("station opened alone gets alternatives without duplicate IDs or streams", () => {
  const [first, second] = featuredStations();
  const next = stepRadioStation([first], 0, 1, [first, { ...first, id: "same-stream" }, second]);
  assert.equal(next.queue[next.currentIndex].id, second.id);
  assert.equal(next.queue.length, featuredStations().length);
  assert.equal(new Set(next.queue.map((s) => s.src)).size, next.queue.length);
});

test("radio navigation skips songs in a mixed queue and leaves them in place", () => {
  const [first, second] = featuredStations();
  const song = { id: "song", src: "blob:audio", source: "local" };
  const queue = [first, song, second];
  assert.equal(stepRadioStation(queue, 0, 1).currentIndex, 2);
  assert.equal(stepRadioStation(queue, 2, 1).currentIndex, 0);
  assert.equal(stepRadioStation(queue, 0, 1).queue, queue);
  assert.equal(stepRadioStation(queue, 1, 1), null);
});

test("directory excludes insecure, broken, duplicate and unsupported HLS streams", () => {
  const rows = [row(), row({ stationuuid: "duplicate" }), row({ stationuuid: "http", url: "http://example.org" }),
    row({ stationuuid: "broken", url: "https://example.org/broken", lastcheckok: 0 }),
    row({ stationuuid: "hls", url: "https://example.org/live.m3u8", hls: 1 }),
    row({ stationuuid: "bad", url: "invalid" })];
  assert.deepEqual(directoryStations(rows).map((s) => s.id), ["radio:test"]);
  assert.equal(directoryStations(rows, { supportsHls: true }).length, 2);
});

test("public stream URL is retained instead of caching an expiring redirect", () => {
  assert.equal(directoryStations([row({ url_resolved: "https://cdn.example/audio?token=expires" })])[0].src,
    "https://radio.example/live");
  assert.equal(directoryStations([row({ url: "http://example.org", url_resolved: "https://example.org/live" })])[0].src,
    "https://example.org/live");
  assert.equal(directoryStations([row({ url: "https://example.org/listen.pls", url_resolved: "https://example.org/live" })])[0].src,
    "https://example.org/live");
});

test("directory mirror recovers from failure and searches stay scoped to Tamil", async (t) => {
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    requests.push(new URL(url));
    if (requests.length === 1) throw new Error("Server offline");
    return { ok: true, json: async () => [row({ name: "Another Ilayaraja FM" }),
      row({ stationuuid: "duplicate-featured", url: featuredStations()[1].src })] };
  });
  const results = await searchStations({ query: "Ilaiyaraaja" });
  assert.equal(requests.length, 2);
  assert.notEqual(requests[0].hostname, requests[1].hostname);
  assert.ok(requests.every((url) => url.searchParams.get("language") === "tamil"));
  assert.deepEqual(results.map((s) => s.name), ["Ilayaraja Radio", "Raja FM", "Another Ilayaraja FM"]);
});

test("directory failures are surfaced; cancellation never starts another mirror", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: false, status: 503 }));
  await assert.rejects(searchStations(), /directory unavailable/i);
  const controller = new AbortController();
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    controller.abort();
    throw new DOMException("Cancelled", "AbortError");
  });
  await assert.rejects(searchStations({ signal: controller.signal }), { name: "AbortError" });
  assert.equal(calls, 1);
});
