import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Heart, Play, Pause, Moon, CassetteTape, Route, Sunset, Sparkles, Share2, X, Copy, Download } from "lucide-react";
import { useI18n } from "./I18n.jsx";
import { StationArtwork, StationGrid, RadioStatus, RadioSongInfo } from "./RadioExperience.jsx";
import { SOUND_CHOICES, MOOD_COLLECTIONS, moodStations, dailyStation, dailyReason, dateKey, stationsForSounds } from "../lib/discovery.js";
import { renderStationCard, stationShareUrl } from "../lib/stationSharing.js";
import "./discovery.css";

export function SoundPicker({ preferences, onChange, settings = false }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const expanded = settings || editing || !preferences.soundSetupDone;
  if (!expanded) return <section className="rg-picker-collapsed" aria-label={t("Your artists and eras")}>
    <div><strong>{t("Your artists and eras")}</strong><p>{preferences.sounds.length ? SOUND_CHOICES.filter(choice => preferences.sounds.includes(choice.key)).map(choice => t(choice.label)).join(" · ") : t("Choose a few favourites for a more personal home.")}</p></div>
    <button className="rg-text-link" onClick={() => setEditing(true)}>{t("Edit choices")}<ArrowRight size={15} /></button>
  </section>;
  return <section className={`rg-sound-picker ${expanded ? "is-expanded" : ""}`} aria-label={t("Your artists and eras")}>
    <div className="rg-section-heading"><div><p className="rg-eyebrow">{t("A LITTLE MORE YOU")}</p><h2>{t(expanded ? "Pick your sound" : "Your artists and eras")}</h2></div>
      {!expanded && <button className="rg-text-link" onClick={() => setEditing(true)}>{t("Edit choices")}<ArrowRight size={15} /></button>}</div>
    {expanded ? <><p>{t("Choose the artists and eras you love. Your home changes as you choose.")}</p>
      <div className="rg-sound-options">{SOUND_CHOICES.map(choice => {
        const selected = preferences.sounds.includes(choice.key);
        return <button key={choice.key} className={selected ? "is-selected" : ""} aria-pressed={selected}
          onClick={() => onChange({ sounds: selected ? preferences.sounds.filter(key => key !== choice.key) : [...preferences.sounds, choice.key] })}>
          <span>{t(choice.label)}</span><span className="rg-choice-check">{selected ? <Check size={15} /> : "+"}</span></button>;
      })}</div>
      {!settings && <div className="rg-sound-actions"><button className="sur-btn primary" onClick={() => { onChange({ soundSetupDone: true }); setEditing(false); }}>{t("Make this my home")}</button>
        {!preferences.soundSetupDone && <button className="rg-text-link" onClick={() => onChange({ soundSetupDone: true })}>{t("Maybe later")}</button>}</div>}</> :
      <p>{t(preferences.sounds.length ? "Your picks lead the way. You can change them anytime." : "Choose a few favourites for a more personal home.")}</p>}
  </section>;
}

export function DiscoveryHero({ station, stationProps, name, hasHistory }) {
  const { t } = useI18n();
  const active = stationProps.current?.id === station.id;
  const playing = active && stationProps.isPlaying;
  return <section className="rg-discovery-hero" aria-label={t("Your Tamil soundtrack")}>
    <div className="rg-discovery-copy"><p className="rg-eyebrow">{t("ROOTED IN TAMIL. MADE FOR YOU.")}</p>
      <h1 className="sur-display">{t("Your day.")}<br /><span>{t("Your Tamil soundtrack.")}</span></h1>
      <p className="rg-discovery-intro">{t(name.trim() ? "Welcome back, {name}.": "A familiar song. A new favourite. A little company.", { name: name.trim() })}</p>
      <div className="rg-hero-station"><span className="rg-eyebrow">{active ? <RadioStatus playback={stationProps.radioPlayback} /> : t(hasHistory ? "CONTINUE LISTENING" : "A GOOD PLACE TO START")}</span>
        <h2>{station.title}</h2><p>{t(station.description || station.artist)}</p>
        {active && <RadioSongInfo song={stationProps.radioSong} active={stationProps.radioPlayback.phase === "live"} compact />}</div>
      <div className="rg-discovery-actions"><button className="sur-btn primary" onClick={() => stationProps.onPlay(station)} aria-label={t(playing ? "Pause {station}" : "Play {station}", { station: station.title })}>
        {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}{t(playing ? "Pause" : hasHistory ? "Continue listening" : "Start listening")}</button>
        <button className={`rg-favorite ${stationProps.liked.has(station.id) ? "is-liked" : ""}`} aria-pressed={stationProps.liked.has(station.id)} aria-label={t(stationProps.liked.has(station.id) ? "Remove {station} from favourites" : "Add {station} to favourites", { station: station.title })} onClick={() => stationProps.onFavorite(station)}><Heart size={21} fill={stationProps.liked.has(station.id) ? "currentColor" : "none"} /></button>
        <button className="sur-ctrlbtn" aria-label={t("Share {station}", { station: station.title })} onClick={() => stationProps.onShare(station)}><Share2 size={20} /></button></div>
    </div>
    <div className="rg-discovery-art"><span className="rg-hero-orbit" /><StationArtwork key={station.id} station={station} large playing={active && stationProps.radioPlayback.phase === "live"} /><span className="rg-hero-art-note">{t("FIND YOUR FREQUENCY")}</span></div>
  </section>;
}

const moodIcons = { moon: Moon, tape: CassetteTape, road: Route, sunset: Sunset };
export function DiscoverySections({ preferences, stationProps, onRadio }) {
  const { t } = useI18n();
  const [mood, setMood] = useState("night");
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const update = () => setToday(old => dateKey(old) === dateKey() ? old : new Date());
    const timer = setInterval(update, 30000);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => { clearInterval(timer); window.removeEventListener("focus", update); document.removeEventListener("visibilitychange", update); };
  }, []);
  const daily = dailyStation(preferences.sounds, today);
  const selectedMood = MOOD_COLLECTIONS.find(item => item.id === mood);
  const stations = moodStations(mood);
  const artistChoices = [...SOUND_CHOICES].sort((a,b) => Number(preferences.sounds.includes(b.key)) - Number(preferences.sounds.includes(a.key)));
  return <>
    <section className="rg-radio-section rg-artist-section" aria-label={t("Find your favourites")}>
      <div className="rg-section-heading"><h2>{t("Find your favourites")}</h2><span>{t("A whole station. One tap away.")}</span></div>
      <div className="rg-artist-shelf">{artistChoices.map(choice => {
        const station = stationsForSounds([choice.key])[0];
        return <button key={choice.key} onClick={() => onRadio(choice.query)} className="rg-artist-card">
          <StationArtwork station={station} /><strong>{t(choice.label)}</strong><small>{t(choice.note)}</small><ArrowRight size={16} />
        </button>;
      })}</div>
    </section>
    <section className="rg-daily-pick" aria-label={t("Today’s station")}>
      <div className="rg-daily-art"><StationArtwork key={daily.id} station={daily} /></div>
      <div className="rg-daily-copy"><span className="rg-eyebrow"><Sparkles size={14} />{t("TODAY’S STATION")}</span>
        <h2>{daily.title}</h2><p>{t(dailyReason(daily))}</p><small>{t("A daily pick. Come back tomorrow for another station.")}</small></div>
      <div className="rg-daily-actions"><button className="sur-btn primary" onClick={() => stationProps.onPlay(daily)}>
        {stationProps.current?.id === daily.id && stationProps.isPlaying ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}{t(stationProps.current?.id === daily.id && stationProps.isPlaying ? "Pause" : "Tune in")}</button>
        <button className="rg-text-link" onClick={() => stationProps.onShare(daily)}><Share2 size={15} />{t("Share station")}</button></div>
    </section>
    <section className="rg-radio-section rg-mood-section" aria-label={t("Find your feeling")}>
      <div className="rg-section-heading"><h2>{t("Find your feeling")}</h2><span>{t("A soundtrack for the moment")}</span></div>
      <div className="rg-mood-choices">{MOOD_COLLECTIONS.map(item => {
        const Icon = moodIcons[item.icon];
        return <button key={item.id} className={`rg-mood-card rg-mood-${item.id} ${mood === item.id ? "is-selected" : ""}`} aria-pressed={mood === item.id}
          aria-controls="rg-mood-stations" onClick={() => setMood(item.id)}><Icon size={25} /><strong>{t(item.title)}</strong><ArrowRight size={17} /></button>;
      })}</div>
      <div className="rg-mood-results" id="rg-mood-stations"><div className="rg-mood-description"><div><h3>{t(selectedMood.title)}</h3><p>{t(selectedMood.description)}</p></div>
        <button className="sur-btn" onClick={() => stationProps.onPlayCollection(stations)}><Play size={17} />{t("Play collection")}</button></div>
        <StationGrid stations={stations} {...stationProps} />
        <p className="sur-note">{t("Live station collections. Broadcasters choose the songs.")}</p></div>
    </section>
  </>;
}

export function ListeningPulse({ active }) {
  return <span className={`rg-listening-pulse ${active ? "is-playing" : ""}`} aria-hidden="true">{[0,1,2,3,4].map(i => <i key={i} />)}</span>;
}

export function ShareStationDialog({ station, onClose }) {
  const { t } = useI18n();
  const dialog = useRef(null);
  const [card, setCard] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const url = stationShareUrl(station);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current.showModal();
    let cancelled = false;
    try {
      const canvas = renderStationCard(station);
      const preview = canvas.toDataURL("image/png");
      canvas.toBlob(blob => { if (!cancelled && blob) setCard({ preview, file: new File([blob], "raagam-station.png", { type: "image/png" }) }); }, "image/png");
    } catch { setStatus("The image could not be created. You can still copy the station link."); }
    return () => { cancelled = true; previous?.focus?.(); };
  }, [station]);
  const download = () => {
    const link = document.createElement("a"); link.href = card.preview; link.download = "raagam-station.png"; link.click();
    setStatus("Image downloaded. Add it to your story and include the station link.");
  };
  async function share() {
    if (busy) return;
    setBusy(true);
    try {
      if (card && navigator.canShare?.({ files: [card.file] })) {
        await navigator.share({ files: [card.file], title: station.title, text: `${station.title} · Raagam\n${url}` });
        setStatus("Share card ready.");
      } else download();
    } catch (error) { if (error.name !== "AbortError") setStatus("Sharing is unavailable here. Download the image or copy the link."); }
    finally { setBusy(false); }
  }
  return <dialog className="rg-share-dialog" ref={dialog} onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }} onClose={onClose}
    onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); } }} aria-labelledby="rg-share-title">
    <div className="rg-section-heading"><h2 id="rg-share-title">{t("Share a little music")}</h2><button className="sur-ctrlbtn" aria-label={t("Close share card")} onClick={onClose}><X size={21} /></button></div>
    <p>{station.title}</p>{card ? <img className="rg-share-preview" src={card.preview} alt={t("Station share card for {station}", { station: station.title })} /> : <p>{t("Preparing share card…")}</p>}
    <div className="rg-share-actions"><button className="sur-btn primary" disabled={!card || busy || !url} onClick={share}><Share2 size={17} />{t("Share image")}</button>
      <button className="sur-btn" disabled={!card} onClick={download}><Download size={17} />{t("Save image")}</button>
      <button className="sur-btn" disabled={!url} onClick={async () => {
        try { await navigator.clipboard.writeText(url); setStatus("Station link copied."); }
        catch { setStatus("Select and copy the station link below."); }
      }}><Copy size={17} />{t("Copy station link")}</button>
      {url && <a className="sur-btn rg-whatsapp" href={`https://wa.me/?text=${encodeURIComponent(`${station.title} · Listen on Raagam\n${url}`)}`} target="_blank" rel="noopener noreferrer">{t("WhatsApp")}<ArrowRight size={16} /></a>}</div>
    <label className="rg-share-link">{t("Station link")}<input readOnly value={url || ""} onFocus={event => event.target.select()} /></label>
    <p className="sur-note">{t("Share the image to your story, or send a link that opens this station. Playback starts when your friend taps Play.")}</p>
    <p className="rg-share-status" role="status">{t(status)}</p>
  </dialog>;
}
