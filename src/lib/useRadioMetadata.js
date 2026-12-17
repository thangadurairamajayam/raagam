import { useEffect, useState } from "react";
import { metadataFeed, parseRadioMetadata } from "./radioMetadata.js";

export function useRadioMetadata(station, active) {
  const [snapshot, setSnapshot] = useState(null);
  const feed = metadataFeed(station);
  useEffect(() => {
    setSnapshot(null);
    if (!active || !feed || typeof EventSource === "undefined") return;
    let lastContact = Date.now();
    let disposed = false;
    const source = new EventSource(feed);
    const touch = () => { lastContact = Date.now(); };
    source.onopen = touch;
    source.onmessage = event => {
      if (disposed) return;
      touch();
      setSnapshot({ id: station.id, feed, song: parseRadioMetadata(event.data) });
    };
    source.addEventListener("ping", touch);
    source.onerror = () => { if (!disposed) setSnapshot(null); };
    const timeout = setInterval(() => { if (Date.now() - lastContact > 45000) setSnapshot(null); }, 5000);
    return () => { disposed = true; source.close(); clearInterval(timeout); };
  }, [station?.id, feed, active]);
  return active && snapshot?.id === station?.id && snapshot?.feed === feed ? snapshot.song : null;
}
