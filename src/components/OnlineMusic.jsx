import { useI18n } from "./I18n.jsx";
import React, { useEffect, useRef, useState } from "react";
import { Search, Play, Pause, ArrowLeft, Loader2, Disc3, RadioTower } from "lucide-react";
import { searchArchive, loadArchiveAlbum } from "../lib/archive.js";

const duration = (seconds) => seconds > 0 ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}` : "";

export default function OnlineMusic({ current, isPlaying, onPlay, onPause, onRadio, initialQuery = "" }) {
  const { t: tx } = useI18n();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("all");
  const [results, setResults] = useState([]);
  const [album, setAlbum] = useState(null);
  const [songs, setSongs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(0);
  const activeRequest = useRef(null);
  useEffect(() => {
    if (initialQuery.trim()) search(initialQuery);
    return () => {request.current++;activeRequest.current?.abort();};
  }, []);

  async function search(term = query, nextCategory = category) {
    const id = ++request.current;
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    const timeout = setTimeout(() => controller.abort(), 12000);
    setCategory(nextCategory);setAlbum(null);setSongs([]);setError("");setBusy(true);setSearched(true);setResults([]);
    try {
      const found = await searchArchive({ query: term, category: nextCategory, freeOnly: true, rows: 24, signal: controller.signal });
      if (id === request.current) setResults(found);
    } catch {
      if (id === request.current) setError("Couldn’t reach the music catalogue. Please try again.");
    } finally {clearTimeout(timeout);if (id === request.current) setBusy(false);}
  }
  async function open(item) {
    const id = ++request.current;
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    const timeout = setTimeout(() => controller.abort(), 12000);
    setAlbum(item);setSongs([]);setError("");setBusy(true);
    try {
      const tracks = await loadArchiveAlbum(item, { signal: controller.signal });
      if (id === request.current) setSongs(tracks);
    } catch {
      if (id === request.current) setError("Couldn’t open this recording. Try another result or go back and retry.");
    } finally {clearTimeout(timeout);if (id === request.current) setBusy(false);}
  }
  function back() {request.current++;activeRequest.current?.abort();setAlbum(null);setSongs([]);setBusy(false);setError("");}

  return <div className="rg-online-page">
    <p className="rg-eyebrow">{tx("EXPLORE BEYOND THE AIRWAVES")}</p>
    <h1 className="sur-heading sur-display">{tx("Online songs")}</h1>
    <p className="sur-subtext">{tx("Explore freely shared recordings and choose individual songs.")}</p>
    {!album && <section className="rg-film-radio" aria-label={tx("Movie songs on radio")}>
      <div><RadioTower size={24} /><div><h2>{tx("Looking for Tamil movie songs?")}</h2>
        <p>{tx("This catalogue has limited film music. Hear familiar movie hits on live radio; the station chooses the songs.")}</p></div></div>
      <div className="rg-film-radio-actions">
        <button className="sur-btn" onClick={() => onRadio("ajith")}>{tx("Ajith Kumar radio")}</button>
        <button className="sur-btn" onClick={() => onRadio("ilayaraja")}>{tx("Ilaiyaraaja radio")}</button>
        <button className="sur-btn" onClick={() => onRadio("90s")}>{tx("90s movie hits")}</button>
        <button className="sur-btn" onClick={() => onRadio("simbu")}>{tx("Simbu / STR radio")}</button>
      </div>
    </section>}
    <form className="rg-online-search" onSubmit={(e) => {e.preventDefault();search();}}>
      <div className="rg-station-search"><Search size={18} /><input type="search" aria-label={tx("Search online music")}
        placeholder={tx("Search a song, artist or recording")} value={query} onChange={(e) => setQuery(e.target.value)} /></div>
      <button className="sur-btn primary" type="submit" disabled={busy}><Search size={17} /><span>{tx("Search")}</span></button>
    </form>
    {!album && <div className="rg-categories" aria-label={tx("Explore online music")}>{[["all", "All recordings"], ["movie", "Film songs"], ["carnatic", "Carnatic"], ["folk", "Folk & gaana"], ["instrumental", "Instrumental"]].map(([value, label]) =>
      <button className={`sur-chip ${category === value ? "active" : ""}`} aria-pressed={category === value} key={value} disabled={busy}
      onClick={() => {setQuery("");search("", value);}}>{tx(label)}</button>)}</div>}
    <p className="sur-note">{tx("Music from Internet Archive with licence information supplied by uploaders. Availability varies; this is not a full commercial movie-song catalogue.")}
    </p>
    {tx(error && <p className="sur-error" role="alert">{error}<button className="sur-btn" onClick={() => album ? open(album) : search()}>Try again</button></p>)}
    {album && <>
      <button className="sur-btn" onClick={back}><ArrowLeft size={16} />{" "}{tx("Back to results")}</button>
      <h2>{album.title}</h2><p className="sur-note">{album.creator} {tx(album.licence ? `· ${album.licence}` : "")}
        {" · "}<a href={`https://archive.org/details/${encodeURIComponent(album.id)}`} target="_blank" rel="noreferrer">{tx("Source & credits")}</a>
        {album.licenceUrl && <> · <a href={album.licenceUrl} target="_blank" rel="noreferrer">{tx("Licence")}</a></>}</p>
      <div className="rg-online-song-list" aria-label={tx("Songs in {v0}", { v0: album.title })}>{songs.map((song, index) => {
          const playing = current?.id === song.id && isPlaying;
          return <div className="rg-online-song" key={song.id}><button aria-label={tx(playing ? "Pause {station}" : "Play {station}", { station: song.title })}
            onClick={() => playing ? onPause() : onPlay(songs, index)}>
          {playing ? <Pause size={20} /> : <Play size={20} />}<span><strong>{song.title}</strong><small>{song.artist}</small></span>
        </button><span className="rg-online-song-time">{duration(song.duration)}</span></div>;
        })}</div>
      {!busy && !error && !songs.length && <p className="sur-empty">{tx("No playable songs in this recording. Try another result.")}</p>}
    </>}
    {busy && <p className="sur-progress" role="status"><Loader2 size={17} className="sur-spin-icon" /> {tx(album ? "Opening songs…" : "Searching the music catalogue…")}</p>}
    {!album && <div className="rg-online-results">{results.map((item) => <button className="rg-online-result" key={item.id} onClick={() => open(item)} aria-label={tx("View songs in {v0}", { v0: item.title })}>
      <img src={item.cover} alt="" loading="lazy" /><strong>{item.title}</strong><small>{tx(item.creator || "Internet Archive")}</small>
      <small>{item.licence}</small><span>{tx("View songs →")}</span>
    </button>)}</div>}
    {!album && !busy && !error && searched && !results.length && <div className="rg-empty"><Disc3 size={30} />
      <p>{tx("No freely shared recordings found. Try another name or category, or browse movie-song radio above.")}</p></div>}
    {!album && !searched && <div className="rg-empty"><Disc3 size={34} /><p>{tx("A new listening rabbit hole starts here.")}<br />{tx("Search above or explore Carnatic, folk and instrumental music.")}</p></div>}
  </div>;
}
