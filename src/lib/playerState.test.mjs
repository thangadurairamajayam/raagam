import test from "node:test";
import assert from "node:assert/strict";
import { storedTrack, resolveTrack, mergeLibraryTracks, loadQueue, saveQueue, loadFavorites, saveFavorites,
  removeQueueTrack, moveQueueTrack } from "./playerState.js";
import { savePlaylists, loadPlaylists, importPlaylistFile } from "./playlists.js";
import { loadRecent, pushRecent, loadResume } from "./history.js";

const data = new Map();
globalThis.localStorage = {
  getItem: (key) => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, value),
};
const local = { id: "local:Album/song.mp3:128:99", filePath: "Album/song.mp3", fileKey: "Album/song.mp3:128:99",
  source: "local", title: "Song", src: "blob:audio", cover: "blob:cover" };
const remote = { id: "archive:1", source: "archive", title: "Stream", src: "https://example.org/song.mp3" };

test("retired independent catalogues cannot return through cached songs or restored lists", () => {
  const english = { ...remote, id: "indie:BSOG0008:old.mp3", title: "English release", provider: "blocsonic" };
  const savedEnglish = { ...english, source: "local", src: "blob:old" };
  const tamil = { ...remote, id: "tamil-indie:suttum-vizhi", title: "Suttum Vizhi Sudar", provider: "wikimedia-tamil" };
  const blogswara = { ...remote, id: "tamil-indie:blogswara-v3:01-romeo", provider: "blogswara", source: "local", src: "blob:romeo" };
  const entries = [english, savedEnglish, tamil, blogswara, local];
  data.set("sur.queue.v1", JSON.stringify({ queue: entries, currentIndex: 4 }));
  data.set("sur.favorites.v1", JSON.stringify(entries));
  data.set("sur.recent.v1", JSON.stringify(entries));
  data.set("sur.resume.v1", JSON.stringify({ track: tamil, position: 45 }));
  data.set("sur.playlists.v1", JSON.stringify([{ id: "old", tracks: entries }]));
  assert.deepEqual(loadQueue(), { queue: [local], currentIndex: 0 });
  assert.deepEqual(loadFavorites(), [local]);
  assert.deepEqual(loadRecent(), [local]);
  assert.deepEqual(loadPlaylists()[0].tracks, [local]);
  assert.equal(loadResume(), null);
  assert.deepEqual(mergeLibraryTracks([], entries), [local]);
  assert.equal(resolveTrack({ ...blogswara, provider: undefined }, [blogswara]), null);
  assert.equal(resolveTrack({ ...english, provider: undefined }, [savedEnglish]), null);
});

test("downloaded music replaces stale streams after reload while retaining playlist and favourite IDs", () => {
  const saved = { ...remote, source: "local", src: "blob:saved", licenceUrl: "https://creativecommons.org/licenses/by/4.0/", pageUrl: "https://archive.org/details/example" };
  const library = mergeLibraryTracks([remote], [saved]);
  assert.deepEqual(library, [saved]);
  assert.equal(resolveTrack(remote, library), saved);
  assert.deepEqual(mergeLibraryTracks(library,[remote]),[saved]);
  assert.equal(storedTrack(saved).src,null);
  assert.equal(storedTrack(saved).licenceUrl,saved.licenceUrl);
  assert.equal(storedTrack(saved).id,remote.id);
});

test("old religious stations disappear from saved lists without losing music or queue selection", async () => {
  const religious = { id: "radio:old", source: "radio", title: "Tamil Catholic Radio", live: true, src: "https://radio.example/live" };
  const music = { ...religious, id: "radio:music", title: "Deva Radio" };
  const entries = [religious, local, music, remote];
  data.set("sur.queue.v1", JSON.stringify({ queue: entries, currentIndex: 2 }));
  data.set("sur.favorites.v1", JSON.stringify(entries));
  data.set("sur.recent.v1", JSON.stringify(entries));
  data.set("sur.playlists.v1", JSON.stringify([{ id: "old", tracks: entries }]));
  assert.deepEqual(loadQueue(), { queue: [local, music, remote], currentIndex: 1 });
  assert.deepEqual(loadFavorites(), [local, music, remote]);
  assert.deepEqual(loadRecent(), [local, music, remote]);
  assert.deepEqual(loadPlaylists()[0].tracks, [local, music, remote]);
  assert.equal(resolveTrack(religious, []), null);
  assert.equal(resolveTrack(religious, [religious]), null);
  assert.equal(resolveTrack({ ...music, title: "Music" }, [{ ...music, tags: "gospel" }]), null);
  assert.deepEqual(pushRecent(religious), [local, music, remote]);
  const imported = await importPlaylistFile([], { text: async () => JSON.stringify({
    format: "sur.playlist.v1", name: "Shared", tracks: entries,
  }) });
  assert.deepEqual(imported[0].tracks, [local, music, remote]);
  assert.deepEqual(loadPlaylists()[0].tracks.map(t => t.id), [local.id, music.id, remote.id]);
  data.set("sur.queue.v1", JSON.stringify({ queue: [religious, music], currentIndex: 0 }));
  assert.deepEqual(loadQueue(), { queue: [music], currentIndex: 0 });
  data.set("sur.queue.v1", JSON.stringify({ queue: [religious], currentIndex: 0 }));
  assert.deepEqual(loadQueue(), { queue: [], currentIndex: null });
});

test("saved Yuvan stations refresh their stream even when the library has an old copy", () => {
  const src = "https://psrlive3.listenon.in/ysr?station=ysrradio";
  const legacy = { id: "radio:featured:yuvan", source: "radio", live: true,
    src: "https://webpermission.southradios.net/play/ysrradio", title: "Yuvan Shankar Raja Radio" };
  saveQueue([legacy], 0);
  saveFavorites([legacy]);
  savePlaylists([{ id: "ysr-playlist", tracks: [legacy] }]);
  const saved = [loadQueue().queue[0], loadFavorites()[0], loadPlaylists()[0].tracks[0]];
  for (const entry of saved) {
    assert.equal(resolveTrack(entry, []).src, src);
    assert.equal(resolveTrack(entry, [legacy]).src, src);
  }
  for (const oldUrl of [legacy.src, "https://sentry.southradios.com/play/ysrradio?cb=123",
    "https://psrlive2.listenon.in/ysr?cb=123&ah=expired"]) {
    const entry = { ...legacy, id: "radio:directory-ysr", src: oldUrl };
    assert.equal(resolveTrack(entry, [entry]).src, src);
    assert.equal(resolveTrack(entry, []).id, entry.id, "preserve saved favourites and queue IDs");
  }
  assert.equal(legacy.src, "https://webpermission.southradios.net/play/ysrradio", "leave input untouched");
  assert.equal(resolveTrack(remote, []), remote);
});

test("saved queue and favorites survive reload without dead blob URLs", () => {
  saveQueue([local, remote], 1);
  saveFavorites([local]);
  const restored = loadQueue();
  assert.equal(restored.currentIndex, 1);
  assert.equal(restored.queue[0].src, null);
  assert.equal(restored.queue[0].cover, null);
  assert.equal(restored.queue[1].src, remote.src);
  assert.equal(loadFavorites()[0].id, local.id);
  assert.equal(resolveTrack(restored.queue[0], []), null);
  assert.equal(resolveTrack(restored.queue[0], [local]).src, "blob:audio");
});

test("playlist storage reconnects current and legacy local tracks", () => {
  savePlaylists([{ id: "p", tracks: [local] }]);
  const entry = loadPlaylists()[0].tracks[0];
  assert.equal(entry.src, null);
  assert.equal(resolveTrack(entry, [local]), local);
  assert.equal(resolveTrack({ id: "local:Album/song.mp3:7", source: "local", src: "blob:expired" }, [local]), local);
  assert.equal(resolveTrack({ id: "local:Album/other.mp3:7", source: "local", src: "blob:expired" }, [local]), null);
  assert.equal(local.src, "blob:audio", "saving must not mutate the active track");
});

test("queue removal keeps selection valid, including the final entry", () => {
  const queue = [local, remote, { ...remote, id: "last" }];
  assert.equal(removeQueueTrack(queue, 1, 0).currentIndex, 0);
  assert.equal(removeQueueTrack(queue, 2, 2).currentIndex, 1);
  assert.equal(removeQueueTrack(queue, 1, 1).queue[1].id, "last");
  assert.deepEqual(removeQueueTrack([local], 0, 0), { queue: [], currentIndex: null });
  assert.deepEqual(removeQueueTrack(queue, null, 1).currentIndex, null);
});

test("reordering preserves the selected occurrence even with duplicate songs", () => {
  const queue = [remote, local, remote];
  const moved = moveQueueTrack(queue, 2, 2, 0);
  assert.equal(moved.currentIndex, 0);
  assert.equal(moved.queue[1], remote);
  assert.equal(moveQueueTrack(queue, 1, 0, 2).currentIndex, 0);
  assert.deepEqual(moveQueueTrack(queue, 1, 0, -1), { queue, currentIndex: 1 });
});

test("malformed storage and invalid queue selection recover safely", () => {
  data.set("sur.queue.v1", "not json");
  assert.deepEqual(loadQueue(), { queue: [], currentIndex: null });
  data.set("sur.queue.v1", JSON.stringify({ queue: [null, remote], currentIndex: 99 }));
  assert.deepEqual(loadQueue(), { queue: [remote], currentIndex: 0 });
  data.set("sur.favorites.v1", JSON.stringify([null, false, remote]));
  assert.deepEqual(loadFavorites(), [remote]);
});

test("storage quota failure never interrupts active playback", () => {
  const setter = localStorage.setItem;
  localStorage.setItem = () => { throw new Error("Quota exceeded"); };
  try {
    assert.equal(saveQueue([local], 0), false);
    assert.equal(saveFavorites([local]), false);
    assert.equal(storedTrack(local).src, null);
  } finally { localStorage.setItem = setter; }
});
