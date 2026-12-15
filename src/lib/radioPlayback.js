// Playback intent alone must never mark a station as live.
export function radioPlaybackState({ isPlaying, audioPlaying, buffering, reconnecting, error, unsupported }) {
  if (unsupported) return { phase: "unsupported", label: "Browser unsupported" };
  if (!isPlaying) return error ? { phase: "unavailable", label: "Unable to play" } : { phase: "paused", label: "Paused" };
  if (reconnecting) return { phase: "reconnecting", label: "Reconnecting…" };
  if (buffering || !audioPlaying) return { phase: "connecting", label: "Connecting…" };
  return { phase: "live", label: "Live" };
}

// Embedded browsers can lack AAC decoders even when the station is online.
// Test the actual codec rather than guessing from the browser's user agent.
export function radioCodecError(audio, station, error) {
  if (!/^AAC\+?$/i.test(station?.codec || "")) return null;
  const types = ["audio/aac", 'audio/mp4; codecs="mp4a.40.2"', 'audio/mp4; codecs="mp4a.40.5"', 'audio/mp4; codecs="mp4a.40.29"'];
  const unsupported = typeof audio?.canPlayType === "function" && types.every(type => !audio.canPlayType(type));
  // Some embedded runtimes advertise support but ship without the decoder.
  const decoderMissing = /DEMUXER_ERROR_NO_SUPPORTED_STREAMS|DECODER_ERROR_NOT_SUPPORTED|no supported streams|unsupported (?:audio )?codec/i
    .test(`${error?.message || ""} ${audio?.error?.message || ""}`);
  if (!unsupported && !decoderMissing) return null;
  return Object.assign(new Error(`This browser cannot play ${station.codec} audio.`), { name: "UnsupportedAudioFormatError" });
}

// Rejoin the same live broadcast, trying its alternate mounts when supplied.
// Never change the selected station or advance the queue.
export function recoverRadio(audio, { sources = [], checkSupport, onRetry, onRecovered, onFailure }, timers = globalThis) {
  let disposed = false;
  let attempts = 0;
  let pending = null;
  let watchdog = null;
  let stable = null;
  let lastPosition = audio.currentTime;
  const clear = (timer) => { if (timer !== null) timers.clearTimeout(timer); };
  const clearWatchdog = () => { clear(watchdog); watchdog = null; };
  const arm = () => {
    clearWatchdog();
    watchdog = timers.setTimeout(retry, 12000);
  };

  function retry(error) {
    if (disposed || pending !== null || error?.name === "AbortError") return;
    const failure = checkSupport?.(error) || error;
    clearWatchdog();
    clear(stable);
    stable = null;
    if (["NotAllowedError", "UnsupportedAudioFormatError"].includes(failure?.name) || attempts >= 3) {
      dispose();
      onFailure(failure);
      return;
    }
    attempts += 1;
    onRetry(attempts);
    pending = timers.setTimeout(() => {
      pending = null;
      if (disposed) return;
      if (sources.length > 1) audio.src = sources[attempts % sources.length];
      audio.load();
      arm();
      audio.play().catch(retry);
    }, 1000 * 2 ** (attempts - 1));
  }

  function playing() {
    clearWatchdog();
    clear(pending);
    pending = null;
    clear(stable);
    stable = timers.setTimeout(() => { attempts = 0; stable = null; }, 30000);
    onRecovered();
    arm();
  }

  function progress() {
    if (audio.currentTime > lastPosition && pending === null) arm();
    lastPosition = audio.currentTime;
  }

  const listeners = { error: retry, ended: retry, waiting: arm, stalled: arm, playing, timeupdate: progress };
  for (const [event, handler] of Object.entries(listeners)) audio.addEventListener(event, handler);
  arm();

  function dispose() {
    disposed = true;
    clear(pending);
    clearWatchdog();
    clear(stable);
    for (const [event, handler] of Object.entries(listeners)) audio.removeEventListener(event, handler);
  }
  return { retry, dispose };
}
