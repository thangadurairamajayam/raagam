import React from "react";
import { Heart, Play, Pause, Settings2, ArrowRight, Music2, RotateCcw, Sparkles } from "lucide-react";
import { StationGrid, StationArtwork, RadioStatus } from "./RadioExperience.jsx";
import { featuredStations } from "../lib/radio.js";
import brandMark from "../assets/raagam-mark.svg";
import "./personal.css";

export function PersonalHome({ preferences, onPreferences, mix, favoriteCount, collections, hiddenOnly,
  recentSongs, renderSongs, current, isPlaying, heroStation, favoriteStations, recentStations,
  stationProps, busy, onPlayMix, onChooseSongs, onRadio, onSettings, onContinue, continueTrack }) {
  const discovery = preferences.mixMode === "discovery";
  const mixTitle = discovery ? "Play my mix" : "Play my favourites";
  const radioPlaying = current?.id === heroStation.id && isPlaying;
  const hasRadioHistory = recentStations.length > 0 || current?.source === "radio";
  const recentOtherStations = recentStations.filter(s => s.id !== heroStation.id && !favoriteStations.some(f => f.id === s.id));
  const starters = featuredStations().filter(s => ["90s", "ilayaraja", "yuvan", "rahmania", "simbu"].includes(s.key));
  return <div className="rg-personal-page">
    <header className="rg-personal-heading">
      <div className="rg-personal-brand"><img src={brandMark} alt="" /><div><strong className="sur-display">raagam</strong><small>Tamil radio &amp; music</small></div></div>
      <button className="sur-btn" aria-label="Listening preferences" onClick={onSettings}><Settings2 size={18} /><span>Make it yours</span></button>
    </header>
    <h1 className="sur-heading sur-display">{preferences.name.trim() ? `Welcome back, ${preferences.name.trim()}.` : "Good to have you here."}</h1>

    <section className="rg-home-continue" aria-label={hasRadioHistory ? "Continue listening" : "Start listening"}>
      <div className="rg-section-heading"><h2>{hasRadioHistory ? "Continue listening" : "Start listening"}</h2></div>
      <div className="rg-home-station">
        <div className="rg-home-art"><StationArtwork station={heroStation} /></div>
        <div className="rg-home-station-copy"><span className="rg-eyebrow">RADIO</span><h3>{heroStation.title}</h3>
          <p>{current?.id === heroStation.id && stationProps.radioPlayback
            ? <RadioStatus playback={stationProps.radioPlayback} /> : heroStation.description || heroStation.artist}</p></div>
        <button className="sur-btn primary" aria-label={`${radioPlaying ? "Pause" : "Play"} ${heroStation.title}`}
          onClick={() => stationProps.onPlay(heroStation)}>
          {radioPlaying ? <Pause size={20} /> : <Play size={20} fill="currentColor" />}<span>{radioPlaying ? "Pause" : "Play"}</span></button>
      </div>
    </section>

    <section className="rg-radio-section" aria-label={favoriteStations.length ? "Your favourite radio" : "Popular stations"}>
      <div className="rg-section-heading"><h2>{favoriteStations.length ? "Your favourite stations" : "Try a station"}</h2>
        <button className="rg-text-link" onClick={() => onRadio("")}>Browse all <ArrowRight size={15} /></button></div>
      <StationGrid stations={favoriteStations.length ? favoriteStations.slice(0, 6) : starters} {...stationProps} rail />
    </section>

    {recentOtherStations.length > 0 && <section className="rg-radio-section" aria-label="Recently played stations">
      <div className="rg-section-heading"><h2>Recently played</h2></div>
      <StationGrid stations={recentOtherStations.slice(0, 4)} {...stationProps} rail />
    </section>}

    {continueTrack && <section className="rg-continue-card" aria-label="Continue your song">
      <Music2 size={23} /><div><span>CONTINUE YOUR SONG</span><strong>{continueTrack.title}</strong><small>{continueTrack.artist}</small></div>
      <button className="sur-btn" onClick={onContinue}><Play size={17} />Continue</button>
    </section>}

    {(mix.length > 0 || favoriteCount > 0) && <section className="rg-home-mix" aria-label="Your song mix">
      <div className="rg-section-heading"><h2><Heart size={19} /> Your songs</h2>
        <button className="rg-text-link" onClick={onChooseSongs}>My library <ArrowRight size={15} /></button></div>
      <p>{mix.length ? `${mix.length} ${mix.length === 1 ? "song" : "songs"} · ${discovery ? "Favourites and discoveries from your library" : "Your favourites"}`
        : hiddenOnly ? "Your favourites are hidden from mixes. Review your preferences to bring them back."
        : "Add your saved song files on this device to play your favourites."}</p>
      <div className="rg-personal-play">
        {mix.length ? <button className="sur-btn primary" onClick={() => onPlayMix(mix)} disabled={busy}><Play size={20} fill="currentColor" />{mixTitle}</button>
          : <button className="sur-btn" onClick={hiddenOnly ? onSettings : onChooseSongs}>{hiddenOnly ? "Review preferences" : "Open library"}</button>}
      </div>
      <details className="rg-mix-options"><summary>Mix options</summary>
        <div className="rg-personal-modes" aria-label="Personal mix mode">
          {[["favourites", "Favourites only"], ["discovery", "Discover from my library"]].map(([value, label]) =>
            <button key={value} className={`sur-chip ${preferences.mixMode === value ? "active" : ""}`}
              aria-pressed={preferences.mixMode === value} onClick={() => onPreferences({ mixMode: value })}>{label}</button>)}
        </div>
        <label className="rg-home-loop"><input type="checkbox" checked={preferences.keepPlaying} onChange={e => onPreferences({ keepPlaying: e.target.checked })} /> Keep playing</label>
        <label className="rg-personal-order">Song order <select aria-label="Favourite song order" value={preferences.shuffle ? "shuffle" : "order"}
          onChange={e => onPreferences({ shuffle: e.target.value === "shuffle" })}>
          <option value="shuffle">Shuffle without repeats</option><option value="order">In order</option>
        </select></label>
        <p className="sur-note">{preferences.keepPlaying ? "Your mix loops until you pause it or the sleep timer ends." : "Playback stops when the queue finishes."}</p>
      </details>
    </section>}

    {collections.length > 0 && <section className="rg-radio-section" aria-label="Your personal collections">
      <div className="rg-section-heading"><h2>Made from your favourites</h2><span>A shortcut to your kind of music</span></div>
      <div className="rg-personal-collections">{collections.map((collection, i) => <button key={collection.id}
        className={`rg-personal-collection rg-personal-colour-${i % 4}`} onClick={() => onPlayMix(collection.tracks)}>
        <Sparkles size={22} /><strong>{collection.title}</strong><small>{collection.tracks.length} songs · Play mix</small><Play size={18} />
      </button>)}</div>
    </section>}

    {recentSongs.length > 0 && <section className="rg-radio-section" aria-label="Recently played songs">
      <div className="rg-section-heading"><h2>Back to a song you know</h2><span>Recently played</span></div>{renderSongs(recentSongs)}
    </section>}
    <div className="rg-home-library"><Music2 size={20} /><p>Have your own songs? Add them in Library.</p>
      <button className="rg-text-link" onClick={onChooseSongs}>Open library <ArrowRight size={15} /></button></div>
  </div>;
}

export function ListeningPreferences({ preferences, onChange, onBack, onReset, tasteEntries, onTaste }) {
  return <div className="rg-personal-page rg-preferences">
    <button className="rg-text-link" onClick={onBack}>← Back to For You</button>
    <p className="rg-eyebrow">A LITTLE MORE YOU</p><h1 className="sur-heading sur-display">Make Raagam yours</h1>
    <p className="sur-subtext">Settle into your favourite way to listen.</p>
    <section className="rg-preference-card" aria-label="Listening preferences">
      <label>Your name <span>Optional, just for your home screen</span><input aria-label="Your name" maxLength={30} value={preferences.name} placeholder="What should Raagam call you?"
        onChange={e => onChange({ name: e.target.value })} /></label>
      <label>Open Raagam on<select aria-label="Starting screen" value={preferences.start} onChange={e => onChange({ start: e.target.value })}>
        <option value="for-you">For You</option><option value="radio">Radio</option><option value="liked">Favourites</option><option value="library">Library</option>
      </select></label>
      <label>Background<select aria-label="Background" value={preferences.theme} onChange={e => onChange({ theme: e.target.value })}>
        <option value="ilayaraja">Ilaiyaraaja</option><option value="nature">Nature</option><option value="dark">Plain dark</option>
      </select></label>
      <label>Favourite song order<select aria-label="Favourite song order" value={preferences.shuffle ? "shuffle" : "order"} onChange={e => onChange({ shuffle: e.target.value === "shuffle" })}>
        <option value="shuffle">Shuffle without repeats</option><option value="order">In order</option>
      </select></label>
      <label className="rg-preference-check"><input type="checkbox" checked={preferences.keepPlaying} onChange={e => onChange({ keepPlaying: e.target.checked })} /><span><strong>Keep my mixes playing</strong><small>Loop the queue until you pause or the sleep timer ends.</small></span></label>
      <label className="rg-preference-check"><input type="checkbox" checked={preferences.largeText} onChange={e => onChange({ largeText: e.target.checked })} /><span><strong>Larger text and controls</strong><small>More comfortable song names and buttons.</small></span></label>
    </section>
    <section className="rg-preference-card" aria-label="Your mix feedback"><h2>Your mix feedback</h2>
      <p>“More like this” and “Less like this” shape discovery within your library. Hidden songs stay out of personal mixes. Changes apply when you start your next mix.</p>
      {!tasteEntries.length && <p>Use a song’s options menu to tell Raagam what fits your mood.</p>}
      {tasteEntries.map(entry => <div className="rg-taste-entry" key={entry.id}><div><strong>{entry.title}</strong><small>{{ more: "More like this", less: "Less like this", hidden: "Hidden from mixes" }[entry.preference]}</small></div>
        <button className="sur-btn" aria-label={`Reset feedback for ${entry.title}`} onClick={() => onTaste(entry.id, null)}>Reset</button></div>)}
    </section>
    <section className="rg-preference-card"><h2>A fresh start</h2><p>Reset listening preferences and mix feedback. Your music, favourites and playlists stay saved.</p>
      <button className="sur-btn" onClick={onReset}><RotateCcw size={16} />Reset listening preferences</button></section>
  </div>;
}
