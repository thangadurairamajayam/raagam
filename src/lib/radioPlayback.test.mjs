import test from "node:test";
import assert from "node:assert/strict";
import { recoverRadio, radioPlaybackState, radioCodecError } from "./radioPlayback.js";

function setup(options = {}) {
  let now = 0, sequence = 0;
  const tasks = new Map();
  const timers = {
    setTimeout(fn, ms) { const id = ++sequence; tasks.set(id, { time: now + ms, fn }); return id; },
    clearTimeout(id) { tasks.delete(id); },
    tick(ms) {
      const end = now + ms;
      for (;;) {
        const task = [...tasks].filter(([, value]) => value.time <= end).sort((a, b) => a[1].time - b[1].time)[0];
        if (!task) break;
        now = task[1].time; tasks.delete(task[0]); task[1].fn();
      }
      now = end;
    },
  };
  const audio = Object.assign(new EventTarget(), { currentTime: 0, loads: 0, plays: 0,
    load() { this.loads++; }, play() { this.plays++; return Promise.resolve(); } });
  const retries = [], failures = [];
  let recovered = 0;
  const recovery = recoverRadio(audio, { ...options, onRetry: (attempt) => retries.push(attempt),
    onRecovered: () => recovered++, onFailure: (error) => failures.push(error) }, timers);
  return { audio, timers, retries, failures, recovery, recovered: () => recovered, tasks };
}

test("dropped live audio reloads the same source, with bounded exponential retries", () => {
  const s = setup();
  for (const delay of [1000, 2000, 4000]) {
    s.audio.dispatchEvent(new Event("ended"));
    s.audio.dispatchEvent(new Event("error")); // Event and play rejection must not double retry.
    s.timers.tick(delay);
  }
  assert.equal(s.audio.loads, 3);
  assert.equal(s.audio.plays, 3);
  assert.deepEqual(s.retries, [1, 2, 3]);
  s.audio.dispatchEvent(new Event("error"));
  s.timers.tick(60000);
  assert.equal(s.failures.length, 1);
  assert.equal(s.audio.loads, 3);
  assert.equal(s.tasks.size, 0);
});

test("alternate streams recover the same station, exhaust the retry budget and cancel cleanly", () => {
  const sources = ["https://primary.example/live", "https://backup1.example/live", "https://backup2.example/live"];
  const s = setup({ sources });
  s.audio.src = sources[0];
  for (const [delay, source] of [[1000, sources[1]], [2000, sources[2]], [4000, sources[0]]]) {
    s.audio.dispatchEvent(new Event("error"));
    s.timers.tick(delay);
    assert.equal(s.audio.src, source);
  }
  s.audio.dispatchEvent(new Event("error"));
  s.timers.tick(60000);
  assert.equal(s.failures.length, 1);
  assert.equal(s.audio.loads, 3);

  const cancelled = setup({ sources });
  cancelled.audio.src = sources[0];
  cancelled.audio.dispatchEvent(new Event("error"));
  cancelled.recovery.dispose();
  cancelled.timers.tick(60000);
  assert.equal(cancelled.audio.src, sources[0]);
  assert.equal(cancelled.audio.plays, 0);
});

test("radio is live only after audio plays; connecting, reconnecting, pause and failure take precedence", () => {
  const state = { isPlaying: true, audioPlaying: false, buffering: false };
  assert.equal(radioPlaybackState(state).phase, "connecting");
  assert.equal(radioPlaybackState({ ...state, audioPlaying: true }).phase, "live");
  assert.equal(radioPlaybackState({ ...state, audioPlaying: true, buffering: true }).phase, "connecting");
  assert.equal(radioPlaybackState({ ...state, audioPlaying: true, reconnecting: true }).phase, "reconnecting");
  assert.equal(radioPlaybackState({ ...state, isPlaying: false, reconnecting: true }).phase, "paused");
  assert.equal(radioPlaybackState({ ...state, isPlaying: false, error: "Station offline" }).phase, "unavailable");
  assert.equal(radioPlaybackState({ ...state, isPlaying: false, error: true, unsupported: true }).phase, "unsupported");
});

test("AAC-less embedded browsers report a format error without reconnect attempts", () => {
  const station = { codec: "AAC+" };
  const audio = { canPlayType: () => "" };
  const error = radioCodecError(audio, station);
  assert.equal(error.name, "UnsupportedAudioFormatError");
  const s = setup({ checkSupport: failure => radioCodecError(audio, station, failure) });
  s.audio.dispatchEvent(new Event("error"));
  s.timers.tick(120000);
  assert.equal(s.failures.length, 1);
  assert.equal(s.failures[0].name, "UnsupportedAudioFormatError");
  assert.deepEqual(s.retries, []);
  assert.equal(s.audio.plays, 0);
  assert.equal(s.tasks.size, 0);
});

test("codec checks preserve network failover and do not block unknown or MP3 streams", () => {
  const audio = { canPlayType: type => type === "audio/aac" ? "probably" : "",
    error: { code: 4, message: "MEDIA_ELEMENT_ERROR: Format error" } };
  const error = { name: "NotSupportedError", message: "The element has no supported sources." };
  assert.equal(radioCodecError(audio, { codec: "AAC+" }, error), null, "a failed URL can also reject play() with NotSupportedError");
  assert.equal(radioCodecError({ canPlayType: () => "" }, { codec: "MP3" }), null);
  assert.equal(radioCodecError({ canPlayType: () => "" }, { codec: "" }), null);
  assert.equal(radioCodecError({}, { codec: "AAC+" }), null, "missing capability API is inconclusive");
  audio.error.message = "DEMUXER_ERROR_NO_SUPPORTED_STREAMS: FFmpegDemuxer: no supported streams";
  assert.equal(radioCodecError(audio, { codec: "AAC+" }).name, "UnsupportedAudioFormatError");
});

test("stalled startup recovers, while advancing playback prevents false retries", () => {
  const s = setup();
  s.timers.tick(12000);
  assert.deepEqual(s.retries, [1]);
  s.timers.tick(1000);
  s.audio.dispatchEvent(new Event("playing"));
  for (let n = 0; n < 40; n++) {
    s.audio.currentTime++;
    s.audio.dispatchEvent(new Event("timeupdate"));
    s.timers.tick(1000);
  }
  assert.equal(s.recovered(), 1);
  assert.equal(s.audio.loads, 1);
  s.audio.dispatchEvent(new Event("error"));
  assert.deepEqual(s.retries, [1, 1], "healthy playback renews the retry budget");
  s.recovery.dispose();
});

test("pause, station changes and unmount cleanup cancel pending reconnects", () => {
  const s = setup();
  s.audio.dispatchEvent(new Event("error"));
  s.recovery.dispose();
  s.timers.tick(120000);
  s.audio.dispatchEvent(new Event("ended"));
  s.recovery.retry();
  assert.equal(s.audio.loads, 0);
  assert.equal(s.tasks.size, 0);
});

test("autoplay denial stops immediately and aborts do not consume retries", () => {
  const s = setup();
  s.recovery.retry({ name: "AbortError" });
  assert.equal(s.retries.length, 0);
  s.recovery.retry({ name: "NotAllowedError" });
  assert.equal(s.failures[0].name, "NotAllowedError");
  assert.equal(s.tasks.size, 0);
});

test("rapid disconnects cannot reset the retry limit just by emitting playing", () => {
  const s = setup();
  for (let n = 0; n < 4; n++) {
    s.audio.dispatchEvent(new Event("playing"));
    s.audio.dispatchEvent(new Event("error"));
    s.timers.tick(4000);
  }
  assert.equal(s.failures.length, 1);
  assert.deepEqual(s.retries, [1, 2, 3]);
});
