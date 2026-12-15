import React, { useState } from "react";
import { Play, Pause, Heart, RadioTower, Search, X, Moon, ArrowRight, AudioLines, Loader2 } from "lucide-react";
import { radioQuality, isSimbuQuery, SIMBU_STATION_PAGE } from "../lib/radio.js";
import brandMark from "../assets/raagam-mark.svg";
import "./radio.css";

const CATEGORIES = [["all", "All stations"], ["simbu", "Simbu / STR"], ["90s", "90s favourites"], ["ilayaraja", "Ilaiyaraaja"],
  ["yuvan", "Yuvan / YSR"], ["rahman", "A. R. Rahman"], ["melodies", "Melodies"], ["ajith", "Ajith Kumar"]];

export function StationArtwork({ station, large = false }) {
  const [failed, setFailed] = useState(false);
  const text = `${station.name || station.title} ${station.tags || ""}`.toLowerCase();
  const mood = /yuvan|\bysr\b/.test(text) ? "yuvan" : /ajith/.test(text) ? "ajith" : /ilaya|ilaiya|raja fm/.test(text) ? "raaja" : /rahman/.test(text) ? "rahman"
    : /90/.test(text) ? "nineties" : /melod|mellisai/.test(text) ? "melody" : "tamil";
  const label = { yuvan: "U1", ajith: "AJITH", raaja: "RAAJA", rahman: "ARR", nineties: "90s", melody: "MELODY", tamil: "TAMIL" }[mood];
  return <div className={`rg-art rg-art-${mood} ${large ? "rg-art-large" : ""}`} aria-hidden="true">
    {station.cover && !failed ? <img src={station.cover} alt="" loading="lazy" onError={() => setFailed(true)} /> : <>
      <div className="rg-record"><div className="rg-record-label"><RadioTower size={large ? 36 : 24} /></div></div>
      <span className="rg-art-label">{label}</span><span className="rg-art-caption">LIVE RADIO</span>
    </>}
  </div>;
}

export function RadioStatus({ playback }) {
  const busy = ["connecting", "reconnecting"].includes(playback.phase);
  return <span className={`rg-playback-status rg-playback-${playback.phase}`}>
    {busy ? <Loader2 size={13} className="sur-spin-icon" /> : playback.phase === "live" ? <AudioLines size={13} /> : null}
    {playback.label}
  </span>;
}

export function PlaybackError({ message, live, unsupported, onRetry, onChooseStation, onCopyLink }) {
  return <div className="sur-error rg-playback-error" role="alert">
    <p>{message}</p><div>{unsupported ? <button className="sur-btn" onClick={onCopyLink}>Copy app link</button>
      : onRetry && <button className="sur-btn" onClick={onRetry}>Retry</button>}
      {live && <button className="sur-btn" onClick={onChooseStation}>Choose another station</button>}</div>
  </div>;
}

export function StationGrid({ stations, current, isPlaying, radioPlayback, liked, onPlay, onFavorite, rail = false }) {
  return <div className={rail ? "rg-station-rail" : "rg-station-grid"}>
    {stations.map(station => {
      const active = current?.id === station.id;
      const playing = active && isPlaying;
      return <article className={`rg-station ${active ? "is-current" : ""}`} key={station.id} aria-label={station.title}>
        <button className="rg-station-play" aria-label={`${playing ? "Pause" : "Play"} ${station.title}`}
          onClick={() => onPlay(station, stations)}>
          <StationArtwork key={station.id} station={station} />
          <span className="rg-play-overlay">{playing ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}</span>
        </button>
        <div className="rg-station-meta">
          <button className="rg-station-name" onClick={() => onPlay(station, stations)}>{station.title}</button>
          <button className={`rg-favorite ${liked.has(station.id) ? "is-liked" : ""}`}
            aria-label={`${liked.has(station.id) ? "Remove" : "Add"} ${station.title} ${liked.has(station.id) ? "from" : "to"} favourites`}
            aria-pressed={liked.has(station.id)} onClick={() => onFavorite(station)}>
            <Heart size={19} fill={liked.has(station.id) ? "currentColor" : "none"} />
          </button>
        </div>
        <p className="rg-station-description">{station.description || station.artist || "Tamil radio"}</p>
        <p className="rg-station-quality">{active && radioPlayback ? <RadioStatus playback={radioPlayback} /> : radioQuality(station)}</p>
      </article>;
    })}
  </div>;
}

export function StationList({ stations, current, isPlaying, radioPlayback, liked, onPlay, onFavorite }) {
  return <div className="rg-station-list">{stations.map(station => <div className={`rg-station-row ${current?.id === station.id ? "is-current" : ""}`} key={station.id}>
    <button className="rg-station-row-play" aria-label={`${current?.id === station.id && isPlaying ? "Pause" : "Play"} ${station.title}`}
      onClick={() => onPlay(station, stations)}>
      <span className="rg-row-art"><StationArtwork key={station.id} station={station} /></span>
      <span className="rg-row-text"><strong>{station.title}</strong><small>{current?.id === station.id && radioPlayback
        ? <RadioStatus playback={radioPlayback} /> : radioQuality(station)}</small></span>
      {current?.id === station.id && isPlaying ? <Pause size={18} /> : <Play size={18} />}
    </button>
    <button className={`rg-favorite ${liked.has(station.id) ? "is-liked" : ""}`} aria-pressed={liked.has(station.id)}
      aria-label={`${liked.has(station.id) ? "Remove" : "Add"} ${station.title} ${liked.has(station.id) ? "from" : "to"} favourites`}
      onClick={() => onFavorite(station)}><Heart size={18} fill={liked.has(station.id) ? "currentColor" : "none"} /></button>
  </div>)}</div>;
}

export function SimbuStationLink() {
  return <section className="rg-empty rg-station-website" aria-label="Simbu Hits station">
    <RadioTower size={30} /><h2>Simbu Hits · Silambarasan / STR</h2>
    <p>This station has a website, but its listed stream is currently unavailable in Raagam.</p>
    <a className="sur-btn" href={SIMBU_STATION_PAGE} target="_blank" rel="noreferrer">Open Simbu Hits website ↗</a>
  </section>;
}

export function SleepTimer({ minutes, left, onChange }) {
  return <div className="rg-sleep-timer">
    <label><Moon size={17} /><span>Sleep timer</span>
      <select aria-label="Sleep timer" value={minutes} onChange={e => onChange(Number(e.target.value))}>
        <option value={0}>Off</option><option value={15}>15 minutes</option>
        <option value={30}>30 minutes</option><option value={60}>60 minutes</option>
      </select>
    </label>
    {minutes > 0 && <span className="rg-sleep-countdown">Stops in {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>}
  </div>;
}

export function RadioHome({ stations, favorites, recent, hero, current, isPlaying, radioPlayback, liked, onPlay, onFavorite,
  query, onQuery, category, onCategory, sort, onSort, busy, message, onRefresh, onOnline }) {
  const personal = recent.length > 0 || current?.source === "radio";
  const showSimbu = category === "simbu" || isSimbuQuery(query);
  return <div className="rg-radio-home">
    <div className="rg-mobile-brand sur-display" aria-label="Raagam — Tamil radio & music"><img src={brandMark} alt="" />
      <span>raagam<small>Tamil radio &amp; music</small></span></div>
    <header className="rg-page-heading"><div><p className="rg-eyebrow">RAAGAM · YOUR EVERYDAY SOUNDTRACK</p>
      <h1 className="sur-heading sur-display">A little nostalgia. A lot of music.</h1></div>
      <button className="sur-btn rg-online-link" onClick={onOnline}><MusicNote /> Online songs <ArrowRight size={15} /></button>
    </header>
    <section className="rg-hero" aria-label="Start listening">
      <div className="rg-hero-copy"><span className="rg-live-badge">{current?.id === hero.id && radioPlayback
        ? <RadioStatus playback={radioPlayback} /> : "RADIO"}</span>
        <p className="rg-eyebrow">{personal ? "PICK UP WHERE YOU LEFT OFF" : "A GOOD PLACE TO START"}</p>
        <h2 className="sur-display">{hero.title}</h2>
        <p>{hero.description || hero.artist || "Your favourite Tamil songs, all day long."}</p>
        <div className="rg-hero-actions"><button className="sur-btn primary" onClick={() => onPlay(hero)}>
          {current?.id === hero.id && isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
          {current?.id === hero.id && isPlaying ? "Pause radio" : personal ? "Continue listening" : "Start listening"}
        </button><button className={`rg-favorite ${liked.has(hero.id) ? "is-liked" : ""}`} aria-pressed={liked.has(hero.id)}
          aria-label={`${liked.has(hero.id) ? "Remove" : "Add"} ${hero.title} ${liked.has(hero.id) ? "from" : "to"} favourites`}
          onClick={() => onFavorite(hero)}><Heart size={21} fill={liked.has(hero.id) ? "currentColor" : "none"} /></button></div>
      </div>
    </section>
    {favorites.length > 0 && <section className="rg-radio-section" aria-label="Favourite stations">
      <div className="rg-section-heading"><h2>Your favourites</h2><span>Always a good choice</span></div>
      <StationGrid stations={favorites.slice(0, 8)} {...{ current, isPlaying, radioPlayback, liked, onPlay, onFavorite }} rail />
    </section>}
    {recent.length > 0 && <section className="rg-radio-section" aria-label="Recently played stations">
      <div className="rg-section-heading"><h2>Recently played</h2><span>Back to a familiar sound</span></div>
      <StationGrid stations={recent.slice(0, 6)} {...{ current, isPlaying, radioPlayback, liked, onPlay, onFavorite }} rail />
    </section>}
    <section id="radio-browse" className="rg-radio-section" aria-label="Browse stations">
      <div className="rg-section-heading"><h2>Find your station</h2>
        <label className="rg-sort">Sort <select aria-label="Sort stations" value={sort} onChange={e => onSort(e.target.value)}>
          <option value="featured">Featured first</option><option value="bitrate">Highest bitrate</option>
        </select></label>
      </div>
      <div className="rg-station-search"><Search size={19} /><input aria-label="Search Tamil stations" type="search"
        placeholder="Station, composer, actor or era…" value={query} onChange={e => onQuery(e.target.value)} />
        {query && <button aria-label="Clear station search" onClick={() => onQuery("")}><X size={18} /></button>}
      </div>
      <div className="rg-categories" aria-label="Radio categories">{CATEGORIES.map(([value, label]) =>
        <button key={value} className={`sur-chip ${category === value ? "active" : ""}`} aria-pressed={category === value}
          onClick={() => { onCategory(value); if (value === "simbu") onQuery(""); }}>{label}</button>)}</div>
      {message && <p className="rg-directory-status" role="status">Featured stations are available. The directory is taking a break.
        <button onClick={onRefresh} disabled={busy}>Try again</button></p>}
      {busy && <p className="rg-directory-status" role="status">Finding more stations… You can start listening now.</p>}
      <StationGrid stations={stations} {...{ current, isPlaying, radioPlayback, liked, onPlay, onFavorite }} />
      {showSimbu && <SimbuStationLink />}
      {!stations.length && !showSimbu && <div className="rg-empty"><RadioTower size={30} /><p>No stations match just yet.</p>
        <button className="sur-btn" onClick={() => { onQuery(""); onCategory("all"); }}>Show all stations</button></div>}
      <p className="rg-quality-note">Original broadcast audio · Quality varies by station · Stations may include ads</p>
    </section>
  </div>;
}
function MusicNote() { return <AudioLines size={17} />; }
