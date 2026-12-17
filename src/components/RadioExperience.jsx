import { useI18n } from "./I18n.jsx";
import React, { useState } from "react";
import { Play, Pause, Heart, RadioTower, Search, X, Moon, ArrowRight, AudioLines, Loader2, Pin, ArrowUp, ArrowDown, Share2 } from "lucide-react";
import { radioQuality } from "../lib/radio.js";
import { stationVisual } from "../lib/discovery.js";
import brandMark from "../assets/raagam-mark.svg";
import "./radio.css";

const CATEGORIES = [["all", "All stations"], ["simbu", "Simbu / STR"], ["90s", "90s favourites"], ["ilayaraja", "Ilaiyaraaja"],
["yuvan", "Yuvan / YSR"], ["rahman", "A. R. Rahman"], ["melodies", "Melodies"], ["ajith", "Ajith Kumar"]];

export function StationArtwork({ station, large = false, playing = false }) {
  const { t: tx } = useI18n();
  const [failed, setFailed] = useState(false);
  const visual = stationVisual(station);
  return <div className={`rg-art rg-art-${visual.key} ${large ? "rg-art-large" : ""} ${playing ? "rg-art-playing" : ""}`}
    style={{ "--art-start": visual.colors[0], "--art-end": visual.colors[1] }} aria-hidden="true">
    {station.cover && !failed ? <img src={station.cover} alt="" loading="lazy" onError={() => setFailed(true)} /> : <>
      <span className="rg-art-brand">raagam<span>↗</span></span>
      <svg className="rg-art-motif" viewBox="0 0 240 180" fill="none" stroke="currentColor" strokeWidth="1.5">
        {visual.key === "nineties" ? <><rect x="35" y="38" width="180" height="108" rx="15" /><rect x="54" y="58" width="142" height="47" rx="23" /><circle cx="79" cy="81" r="13" /><circle cx="172" cy="81" r="13" /><path d="M70 146l14-25h81l14 25M95 81h60" /></> :
          visual.key === "rahman" ? <>{[0,1,2,3,4,5,6].map(i => <rect key={i} x={30+i*27} y="35" width="24" height="105" rx="3" />)}{[0,1,3,4,5].map(i => <rect key={i} x={48+i*27} y="35" width="14" height="65" fill="currentColor" />)}</> :
          visual.key === "raaja" ? <>{[0,1,2,3,4].map(i => <path key={i} d={`M20 ${48+i*17} Q130 ${18+i*17} 230 ${48+i*17}`} />)}<path d="M102 120V43l60-12v74M102 60l60-13" strokeWidth="4" /><ellipse cx="91" cy="122" rx="13" ry="9" fill="currentColor" /><ellipse cx="151" cy="107" rx="13" ry="9" fill="currentColor" /></> :
          visual.key === "simbu" || visual.key === "ajith" ? <><path d="M120 15L30 155h180L120 15ZM120 48l-49 83h98L120 48Z" /><circle cx="120" cy="96" r="56" /><path d="M18 25l205 129M222 25L17 154" /></> :
          <>{[0,1,2,3,4,5,6,7,8].map(i => <path key={i} d={`M${24+i*25} 90v-${[20,38,55,28,70,28,55,38,20][i]}m0 ${[20,38,55,28,70,28,55,38,20][i]}v${[20,38,55,28,70,28,55,38,20][i]}`} strokeWidth="9" strokeLinecap="round" />)}</>}
      </svg>
      <span className="rg-art-label">{tx(visual.label)}</span><span className="rg-art-caption">{tx(visual.caption)}</span>
    </>}
  </div>;
}

export function RadioStatus({ playback }) {
  const { t: tx } = useI18n();
  const busy = ["connecting", "reconnecting"].includes(playback.phase);
  return <span className={`rg-playback-status rg-playback-${playback.phase}`}>
    {busy ? <Loader2 size={13} className="sur-spin-icon" /> : playback.phase === "live" ? <AudioLines size={13} /> : null}
    {tx(playback.label)}
  </span>;
}

export function PlaybackError({ message, live, unsupported, onRetry, onChooseStation, onCopyLink }) {
  const { t: tx } = useI18n();
  return <div className="sur-error rg-playback-error" role="alert">
    <p>{tx(message)}</p><div>{unsupported ? <button className="sur-btn" onClick={onCopyLink}>{tx("Copy app link")}</button> :
      onRetry && <button className="sur-btn" onClick={onRetry}>{tx("Retry")}</button>}
      {live && <button className="sur-btn" onClick={onChooseStation}>{tx("Choose another station")}</button>}</div>
  </div>;
}

export function RadioSongInfo({ song, active, compact = false }) {
  const { t: tx } = useI18n();
  if (!active) return null;
  if (!song) return compact ? null : <p className="rg-song-unavailable">{tx("Song details aren’t shared by this station right now.")}</p>;
  return <div className={`rg-song-info ${compact ? "is-compact" : ""}`} aria-label={tx("Current song")}>
    {!compact && <small>{tx("NOW PLAYING · FROM THE STATION")}</small>}<strong>{song.title}</strong>
    {song.artist && <span>{song.artist}</span>}{song.film && <span>{tx("Film:")}{" "}{song.film}</span>}
  </div>;
}

export function FavoriteStations({ stations, title = "Your favourite stations", rail = false, onBrowse, ...props }) {
  const { t: tx } = useI18n();
  const [arranging, setArranging] = useState(false);
  const pinned = props.pinnedStations || [];
  return <section className="rg-radio-section rg-favourite-stations" aria-label={tx("Favourite stations")}>
    <div className="rg-section-heading"><h2>{tx(title)}</h2><div className="rg-favourite-actions">
      <button className="rg-text-link" aria-expanded={arranging} onClick={() => setArranging((value) => !value)}>{tx(arranging ? "Done" : "Arrange")}</button>
      {onBrowse && <button className="rg-text-link" onClick={onBrowse}>{tx("Browse all")}{" "}<ArrowRight size={15} /></button>}</div></div>
    {arranging ? <><p className="sur-note">{tx("Pin stations to keep them first. Use the arrows to change their order.")}</p>
      <div className="rg-arrange-list">{stations.map((station) => {
          const group = stations.filter((s) => pinned.includes(s.id) === pinned.includes(station.id));
          const index = group.findIndex((s) => s.id === station.id);
          return <div className="rg-arrange-row" key={station.id}>
          <strong>{station.title}</strong><div>
            <button className="sur-ctrlbtn" aria-label={tx(pinned.includes(station.id) ? "Unpin {station}" : "Pin {station}", { station: station.title })} aria-pressed={pinned.includes(station.id)} onClick={() => props.onPinStation(station.id)}><Pin size={18} /></button>
            <button className="sur-ctrlbtn" aria-label={tx("Move {v0} up", { v0: station.title })} disabled={index === 0} onClick={() => props.onMoveStation(station.id, -1)}><ArrowUp size={18} /></button>
            <button className="sur-ctrlbtn" aria-label={tx("Move {v0} down", { v0: station.title })} disabled={index === group.length - 1} onClick={() => props.onMoveStation(station.id, 1)}><ArrowDown size={18} /></button>
          </div></div>;
        })}</div></> : <StationGrid stations={stations} {...props} rail={rail} />}
  </section>;
}

export function StationGrid({ stations, current, isPlaying, radioPlayback, liked, onPlay, onFavorite, onShare, pinnedStations = [], rail = false }) {
  const { t: tx } = useI18n();
  return <div className={rail ? "rg-station-rail" : "rg-station-grid"}>
    {stations.map((station) => {
      const active = current?.id === station.id;
      const playing = active && isPlaying;
      return <article className={`rg-station ${active ? "is-current" : ""}`} key={station.id} aria-label={tx(station.title)}>
        <button className="rg-station-play" aria-label={tx(playing ? "Pause {station}" : "Play {station}", { station: station.title })}
        onClick={() => onPlay(station, stations)}>
          <StationArtwork key={station.id} station={station} />
          {pinnedStations.includes(station.id) && <span className="rg-pin-badge" title={tx("Pinned station")}><Pin size={15} /><span className="rg-visually-hidden">{tx("Pinned station")}</span></span>}
          <span className="rg-play-overlay">{playing ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}</span>
        </button>
        <div className="rg-station-meta">
          <button className="rg-station-name" onClick={() => onPlay(station, stations)}>{station.title}</button>
          <button className={`rg-favorite ${liked.has(station.id) ? "is-liked" : ""}`}
          aria-label={tx(liked.has(station.id) ? "Remove {station} from favourites" : "Add {station} to favourites", { station: station.title })}
          aria-pressed={liked.has(station.id)} onClick={() => onFavorite(station)}>
            <Heart size={19} fill={liked.has(station.id) ? "currentColor" : "none"} />
          </button>
        </div>
        <p className="rg-station-description">{tx(station.description || station.artist || "Tamil radio")}</p>
        <div className="rg-station-footer"><p className="rg-station-quality">{active && radioPlayback ? <RadioStatus playback={radioPlayback} /> : radioQuality(station)}</p>
          {onShare && <button className="rg-station-share" aria-label={tx("Share {station}", { station: station.title })} onClick={() => onShare(station)}><Share2 size={15} /></button>}</div>
      </article>;
    })}
  </div>;
}

export function StationList({ stations, current, isPlaying, radioPlayback, liked, onPlay, onFavorite }) {
  const { t: tx } = useI18n();
  return <div className="rg-station-list">{stations.map((station) => <div className={`rg-station-row ${current?.id === station.id ? "is-current" : ""}`} key={station.id}>
    <button className="rg-station-row-play" aria-label={tx(current?.id === station.id && isPlaying ? "Pause {station}" : "Play {station}", { station: station.title })}
      onClick={() => onPlay(station, stations)}>
      <span className="rg-row-art"><StationArtwork key={station.id} station={station} /></span>
      <span className="rg-row-text"><strong>{station.title}</strong><small>{current?.id === station.id && radioPlayback ?
            <RadioStatus playback={radioPlayback} /> : radioQuality(station)}</small></span>
      {current?.id === station.id && isPlaying ? <Pause size={18} /> : <Play size={18} />}
    </button>
    <button className={`rg-favorite ${liked.has(station.id) ? "is-liked" : ""}`} aria-pressed={liked.has(station.id)}
      aria-label={tx(liked.has(station.id) ? "Remove {station} from favourites" : "Add {station} to favourites", { station: station.title })}
      onClick={() => onFavorite(station)}><Heart size={18} fill={liked.has(station.id) ? "currentColor" : "none"} /></button>
  </div>)}</div>;
}

export function SleepTimer({ minutes, left, onChange }) {
  const { t: tx } = useI18n();
  return <div className="rg-sleep-timer">
    <label><Moon size={17} /><span>{tx("Sleep timer")}</span>
      <select aria-label={tx("Sleep timer")} value={minutes} onChange={(e) => onChange(Number(e.target.value))}>
        <option value={0}>{tx("Off")}</option><option value={15}>{tx("15 minutes")}</option>
        <option value={30}>{tx("30 minutes")}</option><option value={60}>{tx("60 minutes")}</option>
      </select>
    </label>
    {minutes > 0 && <span className="rg-sleep-countdown">{tx("Stops in")}{" "}{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>}
  </div>;
}

export function RadioHome({ stations, favorites, recent, hero, current, isPlaying, radioPlayback, radioSong, liked, onPlay, onFavorite, onShare, pinnedStations, onPinStation, onMoveStation,
  query, onQuery, category, onCategory, sort, onSort, busy, message, onRefresh, onOnline }) {
  const { t: tx } = useI18n();
  const personal = recent.length > 0 || current?.source === "radio";
  return <div className="rg-radio-home">
    <div className="rg-mobile-brand sur-display" aria-label={tx("Raagam — Tamil radio & music")}><img src={brandMark} alt="" />
      <span>{tx("raagam")}<small>{tx("Tamil radio & music")}</small></span></div>
    <header className="rg-page-heading"><div><p className="rg-eyebrow">{tx("RAAGAM · YOUR EVERYDAY SOUNDTRACK")}</p>
      <h1 className="sur-heading sur-display">{tx("A little nostalgia. A lot of music.")}</h1></div>
      <button className="sur-btn rg-online-link" onClick={onOnline}><MusicNote />{" "}{tx("Online songs")}{" "}<ArrowRight size={15} /></button>
    </header>
    <section className="rg-hero" aria-label={tx("Start listening")}>
      <div className="rg-hero-copy"><span className="rg-live-badge">{tx(current?.id === hero.id && radioPlayback ?
          <RadioStatus playback={radioPlayback} /> : "RADIO")}</span>
        <p className="rg-eyebrow">{tx(personal ? "PICK UP WHERE YOU LEFT OFF" : "A GOOD PLACE TO START")}</p>
        <h2 className="sur-display">{hero.title}</h2>
        <p>{tx(hero.description || hero.artist || "Your favourite Tamil songs, all day long.")}</p>
        {current?.id === hero.id && <RadioSongInfo song={radioSong} active={radioPlayback?.phase === "live"} compact />}
        <div className="rg-hero-actions"><button className="sur-btn primary" onClick={() => onPlay(hero)}>
          {current?.id === hero.id && isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
          {tx(current?.id === hero.id && isPlaying ? "Pause radio" : personal ? "Continue listening" : "Start listening")}
        </button><button className={`rg-favorite ${liked.has(hero.id) ? "is-liked" : ""}`} aria-pressed={liked.has(hero.id)}
          aria-label={tx(liked.has(hero.id) ? "Remove {station} from favourites" : "Add {station} to favourites", { station: hero.title })}
          onClick={() => onFavorite(hero)}><Heart size={21} fill={liked.has(hero.id) ? "currentColor" : "none"} /></button>
          <button className="sur-ctrlbtn" aria-label={tx("Share {station}", { station: hero.title })} onClick={() => onShare(hero)}><Share2 size={20} /></button></div>
      </div>
    </section>
    {favorites.length > 0 && <FavoriteStations stations={favorites} {...{ current, isPlaying, radioPlayback, liked, onPlay, onFavorite, onShare, pinnedStations, onPinStation, onMoveStation }} rail />}
    {recent.length > 0 && <section className="rg-radio-section" aria-label={tx("Recently played stations")}>
      <div className="rg-section-heading"><h2>{tx("Recently played")}</h2><span>{tx("Back to a familiar sound")}</span></div>
      <StationGrid stations={recent.slice(0, 6)} {...{ current, isPlaying, radioPlayback, liked, onPlay, onFavorite, onShare }} rail />
    </section>}
    <section id="radio-browse" className="rg-radio-section" aria-label={tx("Browse stations")}>
      <div className="rg-section-heading"><h2>{tx("Find your station")}</h2>
        <label className="rg-sort">{tx("Sort")}{" "}<select aria-label={tx("Sort stations")} value={sort} onChange={(e) => onSort(e.target.value)}>
          <option value="featured">{tx("Featured first")}</option><option value="bitrate">{tx("Highest bitrate")}</option>
        </select></label>
      </div>
      <div className="rg-station-search"><Search size={19} /><input aria-label={tx("Search Tamil stations")} type="search"
        placeholder={tx("Station, composer, actor or era…")} value={query} onChange={(e) => onQuery(e.target.value)} />
        {query && <button aria-label={tx("Clear station search")} onClick={() => onQuery("")}><X size={18} /></button>}
      </div>
      <div className="rg-categories" aria-label={tx("Radio categories")}>{CATEGORIES.map(([value, label]) =>
        <button key={value} className={`sur-chip ${category === value ? "active" : ""}`} aria-pressed={category === value}
        onClick={() => {onCategory(value);if (value === "simbu") onQuery("");}}>{tx(label)}</button>)}</div>
      {tx(message && <p className="rg-directory-status" role="status">Featured stations are available. The directory is taking a break.
        <button onClick={onRefresh} disabled={busy}>Try again</button></p>)}
      {busy && <p className="rg-directory-status" role="status">{tx("Finding more stations… You can start listening now.")}</p>}
      <StationGrid stations={stations} {...{ current, isPlaying, radioPlayback, liked, onPlay, onFavorite, onShare }} />
      {!stations.length && <div className="rg-empty"><RadioTower size={30} /><p>{tx("No stations match just yet.")}</p>
        <button className="sur-btn" onClick={() => {onQuery("");onCategory("all");}}>{tx("Show all stations")}</button></div>}
      <p className="rg-quality-note">{tx("Original broadcast audio · Quality varies by station · Stations may include ads")}</p>
    </section>
  </div>;
}
function MusicNote() {return <AudioLines size={17} />;}
