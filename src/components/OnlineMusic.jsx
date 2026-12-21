import React, { useState } from "react";
import { ArrowLeft, Disc3, ExternalLink, Search } from "lucide-react";
import { useI18n } from "./I18n.jsx";
import { MOVIE_ALBUMS } from "../lib/movieAlbums.js";
import "./movieAlbums.css";

export default function OnlineMusic() {
  const { t, language } = useI18n();
  const [query, setQuery] = useState("");
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const title = album => language === "ta" ? album.tamilTitle : album.title;
  const formatTime = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const term = query.trim().normalize("NFC").toLowerCase();
  const albums = MOVIE_ALBUMS.filter(album => [album.title, album.tamilTitle, album.composer, String(album.year)]
    .some(value => value.normalize("NFC").toLowerCase().includes(term)));

  return <div className="rg-online-page">
    <h1 className="sur-heading sur-display">{t("Tamil movie albums")}</h1>
    {selectedAlbum ? <section className="rg-movie-detail" aria-label={title(selectedAlbum)}>
      <button className="sur-btn" onClick={() => setSelectedAlbum(null)}><ArrowLeft size={16} />{t("Back to albums")}</button>
      <div className="rg-movie-heading">
        <div><h2>{title(selectedAlbum)}</h2><p className="sur-subtext">{selectedAlbum.composer} · {selectedAlbum.year}</p></div>
        <a className="sur-btn" href={selectedAlbum.url} target="_blank" rel="noreferrer">
          {t("Open in Apple Music")}<ExternalLink size={16} />
        </a>
      </div>
      <p className="sur-note">{t("Song links open in Apple Music for 30-second previews. Full tracks require a subscription.")}</p>
      <ol className="rg-movie-tracklist">
        {selectedAlbum.tracks.map(([name, id, duration]) => <li key={id}>
          <a href={`${selectedAlbum.url}?i=${id}`} target="_blank" rel="noreferrer">
            <span>{name}</span><small>{formatTime(duration)}</small><ExternalLink size={14} />
          </a>
        </li>)}
      </ol>
    </section> : <>
      <label className="rg-station-search"><Search size={18} />
        <input type="search" aria-label={t("Search Tamil movie albums")} placeholder={t("Search by movie, composer or year")}
          value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      {albums.length ? <div className="rg-movie-grid">
        {albums.map(album => <button key={album.id} className="sur-btn rg-movie-album" onClick={() => setSelectedAlbum(album)}>
          <Disc3 size={24} />
          <span><strong>{title(album)}</strong><small>{album.composer} · {album.year}</small>
            <small>{album.tracks.length} {t("songs")}</small></span>
        </button>)}
      </div> : <p className="sur-empty">{t("No Tamil movie albums match that search.")}</p>}
    </>}
  </div>;
}
