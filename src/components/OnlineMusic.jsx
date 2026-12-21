import React, { useState } from "react";
import { ArrowLeft, Check, Disc3, Download, Heart, ListEnd, ListPlus, Loader2, Pause, Play, RadioTower, Search } from "lucide-react";
import { useI18n } from "./I18n.jsx";
import { findIndependentSong, independentLicence, TAMIL_INDEPENDENT_TRACKS } from "../lib/independentMusic.js";
import "./freeMusic.css";

const formatTime = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
const megabytes = bytes => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export function MusicCredits({ song: entry }) {
  const { t } = useI18n();
  const song = findIndependentSong(entry?.id);
  const licence = independentLicence(song?.licenceUrl);
  if (!licence) return null;
  return <details className="rg-song-credits">
    <summary>{t("Source, credits & licence")}</summary>
    <p>{song.title} · {song.artist}</p>
    <p>{song.publisher} · {t(song.album)}</p>
    <p>{t("Lyrics by {name}", { name: song.lyricsBy })}</p>
    {song.musicBy && <p>{t("Music by {name}", { name: song.musicBy })}</p>}
    {song.credit && <p>{song.provider === "wikimedia-tamil" ? `${t("Recording credit")} ${song.credit}` : song.credit}</p>}
    <p><a href={song.pageUrl} target="_blank" rel="noreferrer">{t("Source & credits")}</a> · <a href={licence.url} target="_blank" rel="noreferrer">{licence.label}</a></p>
    {song.convertedBySource && <p>{t("MP3 version supplied by Wikimedia Commons.")}</p>}
  </details>;
}

function OfflineStatus({ download, onCancel }) {
  const { t } = useI18n();
  if (!download) return null;
  if (download.status === "error") return <p className="sur-error" role="alert">{t(download.error)}</p>;
  if (download.status === "done") return <p className="sur-notice" role="status">{t("{song} is saved offline.", { song: download.title })}</p>;
  if (download.status === "cancelled") return <p className="sur-note" role="status">{t("Download cancelled. You can try again anytime.")}</p>;
  return <div className="rg-offline-job"><div><Loader2 size={18} className="sur-spin-icon" />
    <p role="status">{download.title} · {t(download.status === "saving" ? "Saving on this device…" : "Downloading…")}</p>
    {download.status === "downloading" && <button className="sur-btn" onClick={onCancel}>{t("Cancel download")}</button>}
    </div><progress aria-label={t("Offline download progress")} max={download.total || undefined} value={download.total ? download.received : undefined} />
  </div>;
}

export default function OnlineMusic({ current, isPlaying, onPlay, onPause, onFavorite, liked, onAdd, onQueue, onSave, onCancelSave, savedIds, download, onSavedSongs, onRadio }) {
  const { t, language } = useI18n();
  const [query, setQuery] = useState("");
  const [grouped, setGrouped] = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const term = query.trim().normalize("NFC").toLowerCase();
  const matchingSongs = TAMIL_INDEPENDENT_TRACKS.filter(song => [song.title, song.tamilTitle, song.artist, song.album, t(song.album), song.lyricsBy]
    .some(value => value.normalize("NFC").toLowerCase().includes(term)));
  const albums = new Map();
  for (const song of matchingSongs) {
    const albumSongs = albums.get(song.album) || [];
    albumSongs.push(song);
    albums.set(song.album, albumSongs);
  }
  const showingAlbums = grouped && !selectedAlbum;
  const songs = selectedAlbum ? albums.get(selectedAlbum) || [] : matchingSongs;
  const countLabel = count => `${count} ${t(count === 1 ? "song" : "songs")}`;
  const saving = ["downloading", "saving"].includes(download?.status);

  return <div className="rg-online-page rg-free-music">
    <div className="rg-free-heading">
      <h1 className="sur-heading sur-display">{t("Tamil songs")}</h1>
      <button className="sur-btn" onClick={onSavedSongs}><Download size={17} />{t("Saved songs")}{savedIds.size ? ` (${savedIds.size})` : ""}</button>
    </div>
    <p className="sur-subtext">{t("Independent Tamil recordings you can play and save offline.")}</p>
    <div className="rg-free-album-actions" role="group" aria-label={t("Browse Tamil songs")}>
      <button className={`sur-chip ${grouped ? "" : "active"}`} aria-pressed={!grouped} onClick={() => { setGrouped(false); setSelectedAlbum(null); }}>{t("Songs")}</button>
      <button className={`sur-chip ${grouped ? "active" : ""}`} aria-pressed={grouped} onClick={() => { setGrouped(true); setSelectedAlbum(null); }}>{t("Albums")}</button>
    </div>
    <label className="rg-station-search"><Search size={18} />
      <input type="search" aria-label={t("Search Tamil songs")} placeholder={t("Search by song, singer or album")} value={query} onChange={event => setQuery(event.target.value)} />
    </label>
    <OfflineStatus download={download} onCancel={onCancelSave} />
    {selectedAlbum && <>
      <button className="sur-btn" onClick={() => setSelectedAlbum(null)}><ArrowLeft size={16} />{t("Back to albums")}</button>
      <div className="rg-free-heading">
        <h2>{t(selectedAlbum)}</h2>
        <button className="sur-btn primary" onClick={() => onPlay(TAMIL_INDEPENDENT_TRACKS.filter(song => song.album === selectedAlbum), 0)}><Play size={17} />{t("Play album")}</button>
      </div>
    </>}
    {showingAlbums && <div className="rg-free-album-grid">
      {[...albums].map(([album, albumSongs]) => <button key={album} className="sur-btn rg-free-album" onClick={() => setSelectedAlbum(album)}>
        <Disc3 size={23} /><span><strong>{t(album)}</strong><small>{countLabel(albumSongs.length)}</small></span>
      </button>)}
    </div>}
    {!songs.length && <p className="sur-empty">{t("No Tamil songs match that search.")}</p>}
    {!showingAlbums && songs.length > 0 && <p className="rg-free-song-count" role="status">{countLabel(songs.length)}</p>}
    {!showingAlbums && <div className="rg-online-song-list">{songs.map((song, index) => {
      const playing = current?.id === song.id && isPlaying;
      const saved = savedIds.has(song.id);
      const title = language === "ta" ? song.tamilTitle : song.title;
      const activeDownload = download?.id === song.id && saving;
      return <article className="rg-free-song" key={song.id}>
        <div className="rg-free-song-main">
          <button className="rg-free-song-play" aria-label={t(playing ? "Pause {station}" : "Play {station}", { station: title })}
            onClick={() => playing ? onPause() : onPlay(songs, index)}>
            {playing ? <Pause size={20} /> : <Play size={20} />}
            <span><strong>{title}</strong><small>{song.artist}</small></span>
          </button>
          <span className="rg-free-song-time">{formatTime(song.duration)}</span>
          <div className="rg-free-song-actions">
            <button className="rg-favorite" aria-label={t(liked.has(song.id) ? "Remove {station} from favourites" : "Add {station} to favourites", { station: title })}
              aria-pressed={liked.has(song.id)} onClick={() => onFavorite(song)}><Heart size={18} fill={liked.has(song.id) ? "currentColor" : "none"} /></button>
            <button className="sur-ctrlbtn" aria-label={t("Add {song} to a playlist", { song: title })} onClick={() => onAdd(song)}><ListPlus size={19} /></button>
            <button className="sur-ctrlbtn" aria-label={t("Queue {song}", { song: title })} onClick={() => onQueue(song)}><ListEnd size={19} /></button>
            <button className="sur-btn rg-free-save" aria-label={t(saved ? "{song} is saved offline" : "Save {song} offline", { song: title })}
              disabled={saved || saving} onClick={() => onSave(song)}>
              {saved ? <Check size={16} /> : activeDownload ? <Loader2 size={16} className="sur-spin-icon" /> : <Download size={16} />}
              {t(saved ? "Saved" : activeDownload ? "Saving…" : "Save offline")}{!saved && !activeDownload ? ` · ${megabytes(song.size)}` : ""}
            </button>
          </div>
        </div>
        <MusicCredits song={song} />
      </article>;
    })}</div>}
    <p className="rg-free-publisher"><Disc3 size={17} />{t("Offline copies stay in this browser. Clearing site data removes them.")}</p>
    <section className="rg-free-callout">
      <RadioTower size={24} /><div><h2>{t("Tamil film music on radio")}</h2><p>{t("Film tracks are available through live stations. Each station chooses what plays.")}</p></div>
      <button className="sur-btn" onClick={onRadio}>{t("Browse Tamil radio")}</button>
    </section>
  </div>;
}
