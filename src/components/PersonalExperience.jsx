import { useI18n } from "./I18n.jsx";
import React from "react";
import { Heart, Play, Settings2, ArrowRight, Music2, RotateCcw, Sparkles, Headphones } from "lucide-react";
import { FavoriteStations, StationGrid } from "./RadioExperience.jsx";
import { HomeShortcuts } from "./ListeningTools.jsx";
import brandMark from "../assets/raagam-mark.svg";
import "./personal.css";
import { DiscoveryHero, DiscoverySections, SoundPicker } from "./DiscoveryExperience.jsx";

export function PersonalHome({ preferences, onPreferences, mix, favoriteCount, collections, hiddenOnly,
  recentSongs, renderSongs, current, isPlaying, heroStation, favoriteStations, recentStations,
  stationProps, busy, onPlayMix, onChooseSongs, onFreeMusic, onRadio, onFavorites, onSavedSongs, onSettings, onContinue, continueTrack }) {
  const { t: tx } = useI18n();
  const discovery = preferences.mixMode === "discovery";
  const mixTitle = discovery ? "Play my mix" : "Play my favourites";
  const hasRadioHistory = recentStations.length > 0 || current?.source === "radio";
  const recentOtherStations = recentStations.filter((s) => s.id !== heroStation.id && !favoriteStations.some((f) => f.id === s.id));
  return <div className="rg-personal-page">
    <header className="rg-personal-heading">
      <div className="rg-personal-brand"><img src={brandMark} alt="" /><div><strong className="sur-display">{tx("raagam")}</strong><small>{tx("Tamil radio & music")}</small></div></div>
      <button className="sur-btn" aria-label={tx("Listening preferences")} onClick={onSettings}><Settings2 size={18} /><span>{tx("Make it yours")}</span></button>
    </header>
    <HomeShortcuts onRadio={onRadio} onFavorites={onFavorites} onLibrary={onSavedSongs} />
    <section className="rg-free-callout" aria-label={tx("Build your music collection")}><Headphones size={26} />
      <div><h2>{tx("No music files? Start your free collection.")}</h2><p>{tx("Choose independent songs, make playlists and save music for offline listening.")}</p></div>
      <button className="sur-btn primary" onClick={onFreeMusic}>{tx("Browse free music")}<ArrowRight size={16} /></button></section>
    <DiscoveryHero station={heroStation} stationProps={stationProps} name={preferences.name} hasHistory={hasRadioHistory} />
    <SoundPicker preferences={preferences} onChange={onPreferences} />

    {favoriteStations.length > 0 && <FavoriteStations stations={favoriteStations} {...stationProps} onBrowse={() => onRadio("")} rail />}

    {recentOtherStations.length > 0 && <section className="rg-radio-section" aria-label={tx("Recently played stations")}>
      <div className="rg-section-heading"><h2>{tx("Recently played")}</h2></div>
      <StationGrid stations={recentOtherStations.slice(0, 4)} {...stationProps} rail />
    </section>}

    {continueTrack && <section className="rg-continue-card" aria-label={tx("Continue your song")}>
      <Music2 size={23} /><div><span>{tx("CONTINUE YOUR SONG")}</span><strong>{continueTrack.title}</strong><small>{continueTrack.artist}</small></div>
      <button className="sur-btn" onClick={onContinue}><Play size={17} />{tx("Continue")}</button>
    </section>}

    {(mix.length > 0 || favoriteCount > 0) && <section className="rg-home-mix" aria-label={tx("Your song mix")}>
      <div className="rg-section-heading"><h2><Heart size={19} />{" "}{tx("Your songs")}</h2>
        <button className="rg-text-link" onClick={onChooseSongs}>{tx("My library")}{" "}<ArrowRight size={15} /></button></div>
      <p>{tx(mix.length ? tx("{count} songs · {mode}", { count: mix.length, mode: tx(discovery ? "Favourites and discoveries from your library" : "Your favourites") }) :
        hiddenOnly ? "Your favourites are hidden from mixes. Review your preferences to bring them back." :
        "Add your saved song files on this device to play your favourites.")}</p>
      <div className="rg-personal-play">
        {mix.length ? <button className="sur-btn primary" onClick={() => onPlayMix(mix)} disabled={busy}><Play size={20} fill="currentColor" />{tx(mixTitle)}</button> :
        <button className="sur-btn" onClick={hiddenOnly ? onSettings : onChooseSongs}>{tx(hiddenOnly ? "Review preferences" : "Open library")}</button>}
      </div>
      <details className="rg-mix-options"><summary>{tx("Mix options")}</summary>
        <div className="rg-personal-modes" aria-label={tx("Personal mix mode")}>
          {[["favourites", "Favourites only"], ["discovery", "Discover from my library"]].map(([value, label]) =>
          <button key={value} className={`sur-chip ${preferences.mixMode === value ? "active" : ""}`}
          aria-pressed={preferences.mixMode === value} onClick={() => onPreferences({ mixMode: value })}>{tx(label)}</button>)}
        </div>
        <label className="rg-home-loop"><input type="checkbox" checked={preferences.keepPlaying} onChange={(e) => onPreferences({ keepPlaying: e.target.checked })} />{" "}{tx("Keep playing")}</label>
        <label className="rg-personal-order">{tx("Song order")}{" "}<select aria-label={tx("Favourite song order")} value={preferences.shuffle ? "shuffle" : "order"}
          onChange={(e) => onPreferences({ shuffle: e.target.value === "shuffle" })}>
          <option value="shuffle">{tx("Shuffle without repeats")}</option><option value="order">{tx("In order")}</option>
        </select></label>
        <p className="sur-note">{tx(preferences.keepPlaying ? "Your mix loops until you pause it or the sleep timer ends." : "Playback stops when the queue finishes.")}</p>
      </details>
    </section>}

    {collections.length > 0 && <section className="rg-radio-section" aria-label={tx("Your personal collections")}>
      <div className="rg-section-heading"><h2>{tx("Made from your favourites")}</h2><span>{tx("A shortcut to your kind of music")}</span></div>
      <div className="rg-personal-collections">{collections.map((collection, i) => <button key={collection.id}
        className={`rg-personal-collection rg-personal-colour-${i % 4}`} onClick={() => onPlayMix(collection.tracks)}>
        <Sparkles size={22} /><strong>{tx(collection.title)}</strong><small>{collection.tracks.length}{" "}{tx("songs · Play mix")}</small><Play size={18} />
      </button>)}</div>
    </section>}

    {recentSongs.length > 0 && <section className="rg-radio-section" aria-label={tx("Recently played songs")}>
      <div className="rg-section-heading"><h2>{tx("Back to a song you know")}</h2><span>{tx("Recently played")}</span></div>{renderSongs(recentSongs)}
    </section>}
    <DiscoverySections preferences={preferences} stationProps={stationProps} onRadio={onRadio} />
    <div className="rg-home-library"><Music2 size={20} /><p>{tx("Have your own songs? Add them in Library.")}</p>
      <button className="rg-text-link" onClick={onChooseSongs}>{tx("Open library")}{" "}<ArrowRight size={15} /></button></div>
  </div>;
}

export function ListeningPreferences({ preferences, onChange, onBack, onReset, tasteEntries, onTaste }) {
  const { t: tx } = useI18n();
  return <div className="rg-personal-page rg-preferences">
    <button className="rg-text-link" onClick={onBack}>{tx("← Back to For You")}</button>
    <p className="rg-eyebrow">{tx("A LITTLE MORE YOU")}</p><h1 className="sur-heading sur-display">{tx("Make Raagam yours")}</h1>
    <p className="sur-subtext">{tx("Settle into your favourite way to listen.")}</p>
    <SoundPicker preferences={preferences} onChange={onChange} settings />
    <section className="rg-preference-card" aria-label={tx("Listening preferences")}>
      <label>{tx("Language")}<select aria-label={tx("Interface language")} value={preferences.language} onChange={(e) => onChange({ language: e.target.value })}>
        <option value="en" lang="en">{tx("English")}</option><option value="ta" lang="ta">தமிழ்</option>
      </select></label>
      <label>{tx("Your name")}{" "}<span>{tx("Optional, just for your home screen")}</span><input aria-label={tx("Your name")} maxLength={30} value={preferences.name} placeholder={tx("What should Raagam call you?")}
        onChange={(e) => onChange({ name: e.target.value })} /></label>
      <label>{tx("Open Raagam on")}<select aria-label={tx("Starting screen")} value={preferences.start} onChange={(e) => onChange({ start: e.target.value })}>
        <option value="for-you">{tx("For You")}</option><option value="radio">{tx("Radio")}</option><option value="liked">{tx("Favourites")}</option><option value="library">{tx("Library")}</option>
        <option value="online">{tx("Free music")}</option>
      </select></label>
      <label>{tx("Background")}<select aria-label={tx("Background")} value={preferences.theme} onChange={(e) => onChange({ theme: e.target.value })}>
        <option value="ilayaraja">{tx("Ilaiyaraaja")}</option><option value="nature">{tx("Nature")}</option><option value="dark">{tx("Plain dark")}</option>
      </select></label>
      <label>{tx("Favourite song order")}<select aria-label={tx("Favourite song order")} value={preferences.shuffle ? "shuffle" : "order"} onChange={(e) => onChange({ shuffle: e.target.value === "shuffle" })}>
        <option value="shuffle">{tx("Shuffle without repeats")}</option><option value="order">{tx("In order")}</option>
      </select></label>
      <label className="rg-preference-check"><input type="checkbox" checked={preferences.keepPlaying} onChange={(e) => onChange({ keepPlaying: e.target.checked })} /><span><strong>{tx("Keep my mixes playing")}</strong><small>{tx("Loop the queue until you pause or the sleep timer ends.")}</small></span></label>
      <label className="rg-preference-check"><input type="checkbox" checked={preferences.largeText} onChange={(e) => onChange({ largeText: e.target.checked })} /><span><strong>{tx("Larger text and controls")}</strong><small>{tx("More comfortable song names and buttons.")}</small></span></label>
    </section>
    <section className="rg-preference-card" aria-label={tx("Your mix feedback")}><h2>{tx("Your mix feedback")}</h2>
      <p>{tx("“More like this” and “Less like this” shape discovery within your library. Hidden songs stay out of personal mixes. Changes apply when you start your next mix.")}</p>
      {!tasteEntries.length && <p>{tx("Use a song’s options menu to tell Raagam what fits your mood.")}</p>}
      {tasteEntries.map((entry) => <div className="rg-taste-entry" key={entry.id}><div><strong>{entry.title}</strong><small>{tx({ more: "More like this", less: "Less like this", hidden: "Hidden from mixes" }[entry.preference])}</small></div>
        <button className="sur-btn" aria-label={tx("Reset feedback for {v0}", { v0: entry.title })} onClick={() => onTaste(entry.id, null)}>{tx("Reset")}</button></div>)}
    </section>
    <section className="rg-preference-card"><h2>{tx("A fresh start")}</h2><p>{tx("Reset listening preferences and mix feedback. Your music, favourites and playlists stay saved.")}</p>
      <button className="sur-btn" onClick={onReset}><RotateCcw size={16} />{tx("Reset listening preferences")}</button></section>
  </div>;
}
