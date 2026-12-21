import React, { useState, useRef, useEffect, useMemo, useCallback, createContext, useContext } from "react";
import { Play, Pause, SkipBack, SkipForward, Heart, Search, Home, Volume2, VolumeX, Music2, Disc3, UserRound, Tags, FolderPlus, Globe, Loader2, ArrowLeft, ShieldCheck, ShieldAlert, Clapperboard, RadioTower, Shuffle, Repeat, Repeat1, ListMusic, Plus, Trash2, ListPlus, Share2, Download, History, Moon, Mic, Rss, ChevronDown, ChevronUp, Server, KeyRound, LogOut, MoreHorizontal, Settings2 } from "lucide-react";

import { pickLocalFiles, buildLocalTracks } from "./lib/localLibrary.js";
import {
  supportsPersistentFolder, pickFolder, getFolderHandle, clearFolderHandle,
  ensureReadPermission, filesFromHandle } from
"./lib/fileStore.js";
import { searchArchive, loadArchiveAlbum, countArchive, CATEGORIES } from "./lib/archive.js";
import { searchStations, featuredStations, filterStations, radioQuality, radioStreamSources, stepRadioStation, isReligiousRadio } from "./lib/radio.js";
import { recoverRadio, radioPlaybackState, radioCodecError } from "./lib/radioPlayback.js";
import {
  loadServer, saveServer, clearServer, pingServer, searchServer, loadServerAlbum } from
"./lib/subsonic.js";
import {
  CURATED as CURATED_PODCASTS, loadFeed, searchPodcasts, loadSubscriptions,
  saveSubscriptions, isSubscribed, toggleSubscription } from
"./lib/podcasts.js";
import {
  loadPlaylists, createPlaylist, addToPlaylist, removeFromPlaylist, deletePlaylist,
  exportPlaylist, importPlaylistFile } from
"./lib/playlists.js";
import { lookupCover } from "./lib/coverArt.js";
import { fetchLyrics, activeLineAt } from "./lib/lyrics.js";
import { dominantColour } from "./lib/colour.js";
import { ACTOR_NAMES } from "./lib/metadata.js";
import { saveDeviceTracks, loadDeviceTracks, removeDeviceTrack, releaseDeviceTracks } from "./lib/deviceLibrary.js";
import {
  loadRecent, pushRecent, clearRecent, saveResume, loadResume, clearResume } from
"./lib/history.js";
import {
  showNowPlaying, updatePlayState, clearNowPlaying, bindControls } from
"./lib/nativeAudio.js";
import { buildLibrary, searchTracks, searchEverything } from "./lib/grouping.js";

import { storedTrack, resolveTrack, loadQueue, saveQueue, loadFavorites, saveFavorites,
removeQueueTrack, moveQueueTrack } from "./lib/playerState.js";

import { RadioHome, StationGrid, StationList, StationArtwork, SleepTimer, RadioStatus, PlaybackError, RadioSongInfo, FavoriteStations } from "./components/RadioExperience.jsx";
import { I18nProvider, LanguageSwitch, useI18n } from "./components/I18n.jsx";
import { createTranslator } from "./lib/i18n.js";
import { loadStationLayout, saveStationLayout, orderStations, toggleStationPin, moveStation, forgetStation, restoreStation } from "./lib/stationLayout.js";
import { ConnectionBanner, FavoriteFeedback } from "./components/ListeningTools.jsx";
import { useRadioMetadata } from "./lib/useRadioMetadata.js";
import OnlineMusic from "./components/OnlineMusic.jsx";
import listeningScene from "./assets/ilayaraja-music-nature-v3-reference-bw.jpg";
import brandMark from "./assets/raagam-mark.svg";
import { PersonalHome, ListeningPreferences } from "./components/PersonalExperience.jsx";
import { ShareStationDialog, ListeningPulse } from "./components/DiscoveryExperience.jsx";
import { stationsForSounds } from "./lib/discovery.js";
import { stationIdFromUrl, resolveSharedStation } from "./lib/stationSharing.js";
import { DEFAULT_PREFERENCES, loadPreferences, savePreferences, loadTaste, saveTaste,
playableSongs, buildPersonalMix, personalCollections, isSong } from "./lib/personalization.js";

const NAV_ITEMS = [["For You", "for-you", Home], ["Radio", "radio", RadioTower], ["Favourites", "liked", Heart], ["Search", "search", Search], ["Library", "library", ListMusic]];
const TrackActions = createContext(null);

function fmtTime(s) {
  if (!s || Number.isNaN(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Work+Sans:ital,wght@0,400;0,500;0,600;0,700;1,500&display=swap');

.sur-root {
  --bg: #140B18;
  --surface: #1E1224;
  --surface-2: #2A182F;
  --marigold: #F2A93B;
  --rose: #EC5382;
  --text: #F6EDE7;
  --muted: #9C8AA6;
  --border: rgba(246,237,231,0.09);
  font-family: 'Work Sans', sans-serif;
  background: var(--bg);
  color: var(--text);
  height: 100dvh;
  width: 100vw;
  display: grid;
  grid-template-columns: 220px 1fr;
  grid-template-rows: 1fr auto;
  overflow: hidden;
  position: relative;
  padding-top: env(safe-area-inset-top);
}
.sur-root * { box-sizing: border-box; }
.sur-display { font-family: 'Baloo 2', sans-serif; }

/* ---- sidebar ---- */
.sur-sidebar {
  grid-row: 1 / 2;
  background: linear-gradient(180deg, var(--surface) 0%, var(--bg) 100%);
  border-right: 1px solid var(--border);
  padding: 22px 14px;
  display: flex;
  flex-direction: column;
  gap: 26px;
  overflow-y: auto;
}
.sur-logo {
  display: flex; align-items: center; gap: 8px;
  font-size: 22px; font-weight: 800; letter-spacing: 0.5px;
  color: var(--marigold);
  padding: 0 6px;
}
.sur-logo img { width:42px; height:42px; flex-shrink:0; border-radius:12px; }
.sur-logo-wordmark { display:flex; flex-direction:column; min-width:0; }
.sur-logo-wordmark strong { color:var(--text); line-height:1.1; font-size:26px; letter-spacing:-.6px; }
.sur-logo-wordmark small { color:var(--muted); font:500 9px 'Work Sans',sans-serif; letter-spacing:.3px; margin-top:6px; white-space:nowrap; }
.sur-nav { display: flex; flex-direction: column; gap: 3px; }
.sur-navbtn {
  display: flex; align-items: center; gap: 11px;
  padding: 9px 12px; border-radius: 9px; border: none;
  background: transparent; color: var(--muted);
  font-family: inherit; font-size: 14.5px; font-weight: 600;
  cursor: pointer; text-align: left; transition: background .15s, color .15s;
}
.sur-navbtn:hover { background: var(--surface-2); color: var(--text); }
.sur-navbtn.active { background: var(--surface-2); color: var(--marigold); }
.sur-navbtn svg { flex-shrink: 0; }

.sur-genres { margin-top: 6px; }
.sur-genres-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1.2px; color: var(--muted); padding: 0 12px 8px; }
.sur-genrebtn {
  display: block; width: 100%; text-align: left; padding: 7px 12px; border-radius: 8px;
  border: none; background: transparent; color: var(--muted); font-family: inherit;
  font-size: 13.5px; cursor: pointer; transition: color .15s, background .15s;
}
.sur-genrebtn:hover, .sur-genrebtn.active { color: var(--text); background: var(--surface-2); }

/* ---- main ---- */
.sur-main { grid-row: 1 / 2; overflow-y: auto; padding: 24px 30px 100px; }
.sur-topbar { display: flex; align-items: center; gap: 14px; margin-bottom: 26px; }
.sur-searchwrap {
  flex: 1; max-width: 420px; display: flex; align-items: center; gap: 9px;
  background: var(--surface); border: 1px solid var(--border); border-radius: 999px;
  padding: 9px 16px;
}
.sur-searchwrap input {
  background: transparent; border: none; outline: none; color: var(--text);
  font-family: inherit; font-size: 14px; width: 100%;
}
.sur-searchwrap input::placeholder { color: var(--muted); }
.sur-searchwrap svg { color: var(--muted); flex-shrink: 0; }

.sur-heading { font-size: 30px; margin: 0 0 4px; }
.sur-subtext { color: var(--muted); font-size: 14px; margin: 0 0 22px; }

.sur-section { margin-bottom: 34px; }
.sur-section-title { display: flex; align-items: baseline; gap: 10px; margin-bottom: 14px; }
.sur-section-title h2 { font-size: 18px; margin: 0; }
.sur-section-title .tag { font-size: 11px; color: var(--marigold); background: rgba(242,169,59,0.12); padding: 2px 9px; border-radius: 999px; font-weight: 600; letter-spacing: 0.3px; }

.sur-row { display: flex; gap: 16px; overflow-x: auto; padding-bottom: 6px; }
.sur-card {
  flex: 0 0 148px; cursor: pointer; border-radius: 12px; padding: 10px;
  background: var(--surface); border: 1px solid transparent; transition: background .15s, border-color .15s, transform .15s;
}
.sur-card:hover { background: var(--surface-2); border-color: var(--border); transform: translateY(-2px); }
.sur-card-art { position: relative; width: 100%; aspect-ratio: 1; border-radius: 8px; overflow: hidden; margin-bottom: 10px; }
.sur-card-art img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sur-card-play {
  position: absolute; right: 8px; bottom: 8px; width: 34px; height: 34px; border-radius: 50%;
  background: var(--marigold); color: #1A0F1F; display: flex; align-items: center; justify-content: center;
  opacity: 0; transform: translateY(6px); transition: opacity .15s, transform .15s; border: none; cursor: pointer;
}
.sur-card:hover .sur-card-play { opacity: 1; transform: translateY(0); }
.sur-card-title { font-size: 13.5px; font-weight: 600; margin: 0 0 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sur-card-artist { font-size: 12px; color: var(--muted); margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.sur-list { display: flex; flex-direction: column; }
.sur-row-item {
  display: grid; grid-template-columns: 26px 42px 1fr auto auto; align-items: center; gap: 14px;
  padding: 9px 10px; border-radius: 9px; cursor: pointer; transition: background .15s;
}
.sur-row-item:hover { background: var(--surface); }
.sur-row-item.playing { background: rgba(242,169,59,0.08); }
.sur-idx { color: var(--muted); font-size: 13px; text-align: center; }
.sur-thumb { width: 42px; height: 42px; border-radius: 6px; overflow: hidden; }
.sur-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sur-meta .t { font-size: 14px; font-weight: 600; margin: 0; }
.sur-meta .a { font-size: 12.5px; color: var(--muted); margin: 1px 0 0; }
.sur-heart { background: none; border: none; cursor: pointer; color: var(--muted); display: flex; padding: 4px; }
.sur-heart.liked { color: var(--rose); }
.sur-heart:hover { color: var(--text); }
.sur-rowacts { display: flex; align-items: center; gap: 2px; }
.sur-dur { font-size: 12.5px; color: var(--muted); }

.sur-eq { display: flex; align-items: flex-end; gap: 2px; height: 13px; width: 14px; }
.sur-eq span { flex: 1; background: var(--marigold); border-radius: 1px; animation: sur-bounce 0.9s ease-in-out infinite; }
.sur-eq span:nth-child(2) { animation-delay: 0.15s; }
.sur-eq span:nth-child(3) { animation-delay: 0.3s; }
@keyframes sur-bounce { 0%,100% { height: 30%; } 50% { height: 100%; } }

.sur-empty { color: var(--muted); font-size: 14px; padding: 40px 0; text-align: center; }

/* ---- player bar ---- */
.sur-player {
  grid-column: 1 / 3; grid-row: 2 / 3;
  background: var(--surface); border-top: 1px solid var(--border);
  display: grid; grid-template-columns: 260px 1fr 180px; align-items: center;
  padding: 10px 18px calc(10px + env(safe-area-inset-bottom)) 18px; gap: 16px;
}
.sur-np { display: flex; align-items: center; gap: 12px; min-width: 0; }
.sur-vinyl-wrap { position: relative; width: 46px; height: 46px; flex-shrink: 0; cursor: pointer; }

/* ---- full-screen now playing ---- */
.sur-now {
  position: fixed; inset: 0; z-index: 60;
  background: var(--bg);
  display: grid; grid-template-rows: auto 1fr auto;
  animation: sur-rise .28s cubic-bezier(.2,.8,.3,1);
}
@keyframes sur-rise { from { transform: translateY(100%); } to { transform: translateY(0); } }
/* Tint comes from the cover art; --np-h is set inline per track. */
.sur-now::before {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background:
    radial-gradient(120% 80% at 50% -10%, hsl(var(--np-h, 280) 60% 32% / 0.85), transparent 70%),
    linear-gradient(180deg, hsl(var(--np-h, 280) 40% 18% / 0.9), var(--bg) 60%);
}
.sur-now > * { position: relative; }
.sur-now-top { display: flex; align-items: center; gap: 12px; padding: 16px 22px; }
.sur-now-top .label { flex: 1; font-size: 11px; letter-spacing: 1.4px; text-transform: uppercase; color: var(--muted); text-align: center; }
.sur-now-body { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 40px; padding: 0 40px; overflow: hidden; align-items: center; }
.sur-now-art {
  justify-self: end; width: min(46vh, 100%); aspect-ratio: 1;
  border-radius: 14px; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,.5);
}
.sur-now-side { display: flex; flex-direction: column; min-width: 0; height: min(46vh, 100%); }
.sur-now-title { font-size: 30px; margin: 0 0 6px; line-height: 1.15; }
.sur-now-artist { color: var(--muted); font-size: 15px; margin: 0 0 4px; }
.sur-now-album { color: var(--muted); font-size: 13px; margin: 0 0 18px; }
.sur-now-tabs { display: flex; gap: 6px; margin-bottom: 14px; flex-shrink: 0; }
.sur-tab {
  background: none; border: none; color: var(--muted); cursor: pointer;
  font-size: 13px; font-weight: 600; padding: 7px 14px; border-radius: 999px;
}
.sur-tab.active { background: rgba(255,255,255,.12); color: var(--text); }
.sur-now-panel { flex: 1; overflow-y: auto; min-height: 0; }

.sur-lyrics { display: flex; flex-direction: column; gap: 13px; padding: 8px 0 40vh; }
.sur-lyric {
  font-size: 19px; line-height: 1.4; color: var(--muted); opacity: .5;
  transition: opacity .25s, color .25s, transform .25s; transform-origin: left;
  background: none; border: none; text-align: left; padding: 0; cursor: pointer; font-family: inherit;
}
.sur-lyric.active { color: var(--text); opacity: 1; font-weight: 600; transform: scale(1.04); }
.sur-lyric.plain { cursor: default; opacity: .85; }
.sur-lyrics-note { color: var(--muted); font-size: 13.5px; padding: 20px 0; }

.sur-now-bottom { padding: 14px 40px 26px; display: flex; flex-direction: column; gap: 10px; }
.sur-now-seek { display: flex; align-items: center; gap: 10px; }
.sur-now-seek span { font-size: 11.5px; color: var(--muted); width: 38px; text-align: center; }
.sur-now-seek input[type=range] { flex: 1; accent-color: var(--marigold); height: 4px; }
.sur-now-controls { display: flex; align-items: center; justify-content: center; gap: 22px; }
.sur-now-controls .sur-playbtn { width: 52px; height: 52px; }

@media (max-width: 900px) {
  .sur-now-body { grid-template-columns: 1fr; gap: 18px; padding: 0 20px; align-content: start; overflow-y: auto; }
  .sur-now-art { justify-self: center; width: min(62vw, 300px); }
  .sur-now-side { height: auto; }
  .sur-now-title { font-size: 21px; }
  .sur-now-panel { max-height: 34vh; }
  .sur-now-bottom { padding: 10px 20px 20px; }
  .sur-lyric { font-size: 17px; }
}
.sur-vinyl-glow { position: absolute; inset: -4px; border-radius: 50%; background: radial-gradient(circle, rgba(242,169,59,0.35), transparent 70%); opacity: 0; transition: opacity .3s; }
.sur-vinyl-glow.on { opacity: 1; }
.sur-vinyl { width: 46px; height: 46px; border-radius: 50%; overflow: hidden; border: 2px solid var(--surface-2); position: relative; }
.sur-vinyl img { width: 100%; height: 100%; object-fit: cover; }
.sur-vinyl.spin { animation: sur-spin 3.2s linear infinite; }
@keyframes sur-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.sur-np-meta { min-width: 0; }
.sur-np-meta .t { font-size: 13.5px; font-weight: 600; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sur-np-meta .a { font-size: 12px; color: var(--muted); margin: 1px 0 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.sur-center { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.sur-controls { display: flex; align-items: center; gap: 16px; }
.sur-ctrlbtn { background: none; border: none; color: var(--text); cursor: pointer; display: flex; padding: 4px; opacity: 0.85; }
.sur-ctrlbtn:hover { opacity: 1; }
.sur-ctrlbtn.on { color: var(--marigold); opacity: 1; }
.sur-ctrlbtn:disabled { opacity: 0.3; cursor: default; }
.sur-playbtn {
  width: 34px; height: 34px; border-radius: 50%; background: var(--marigold); color: #1A0F1F;
  display: flex; align-items: center; justify-content: center; border: none; cursor: pointer;
}
.sur-seek { display: flex; align-items: center; gap: 8px; width: 100%; max-width: 460px; }
.sur-seek span { font-size: 11px; color: var(--muted); width: 34px; text-align: center; flex-shrink: 0; }
.sur-seek input[type=range] { flex: 1; accent-color: var(--marigold); height: 3px; }

.sur-right { display: flex; align-items: center; justify-content: flex-end; gap: 10px; }
.sur-right input[type=range] { width: 90px; accent-color: var(--rose); }

.sur-noqueue { text-align: center; color: var(--muted); font-size: 13px; }

@media (max-width: 720px) {
  .sur-root { grid-template-columns: 64px 1fr; }
  .sur-sidebar { padding: 16px 8px; gap: 12px; }
  .sur-logo span:not(:first-child) { display: none; }
  .sur-navbtn span { display: none; }
  .sur-genres-label { display: none; }
  .sur-navbtn { justify-content: center; }
  .sur-main { padding: 18px 14px 100px; }
  .sur-grid { grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 12px; }
  .sur-player { grid-template-columns: 1fr; grid-template-rows: auto auto; padding: 8px 12px; gap: 6px; }
  .sur-right { display: none; }
  .sur-np-meta { max-width: 140px; }
}

/* ---- browse grids (albums / music directors / genres) ---- */
.sur-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 16px; }
.sur-tile {
  cursor: pointer; border-radius: 12px; padding: 10px; background: var(--surface);
  border: 1px solid transparent; transition: background .15s, border-color .15s, transform .15s;
}
.sur-tile:hover { background: var(--surface-2); border-color: var(--border); transform: translateY(-2px); }
.sur-tile-art {
  position: relative; width: 100%; aspect-ratio: 1; border-radius: 8px; overflow: hidden;
  margin-bottom: 10px; background: linear-gradient(135deg, var(--surface-2), var(--bg));
  display: flex; align-items: center; justify-content: center; color: var(--marigold);
}
.sur-tile-art img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sur-tile-art.round { border-radius: 50%; }
.sur-tile-title { font-size: 13.5px; font-weight: 600; margin: 0 0 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sur-tile-sub { font-size: 12px; color: var(--muted); margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sur-tile-quality { font-size: 12px; color: var(--marigold); margin: 7px 0 0; line-height: 1.5; }
.sur-tile.active { border-color: var(--marigold); background: var(--surface-2); }

/* ---- toolbar / actions ---- */
.sur-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 22px; }
.sur-btn {
  display: inline-flex; align-items: center; gap: 8px; padding: 9px 15px; border-radius: 999px;
  border: 1px solid var(--border); background: var(--surface); color: var(--text);
  font-family: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer; transition: background .15s;
}
.sur-btn:hover { background: var(--surface-2); }
.sur-btn.primary { background: var(--marigold); color: #1A0F1F; border-color: transparent; }
.sur-btn.primary:hover { filter: brightness(1.07); }
.sur-btn:disabled { opacity: 0.55; cursor: default; }
.sur-spin-icon { animation: sur-spin 1s linear infinite; }

.sur-back { display: inline-flex; align-items: center; gap: 6px; background: none; border: none; color: var(--muted); font-family: inherit; font-size: 13px; cursor: pointer; padding: 0 0 12px; }
.sur-back:hover { color: var(--text); }

.sur-note { color: var(--muted); font-size: 12.5px; margin: 0 0 18px; line-height: 1.5; }
.sur-note a { color: var(--marigold); }
.sur-error { color: var(--rose); font-size: 13px; padding: 14px 0; }
.sur-badge { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.8px; color: var(--muted); border: 1px solid var(--border); border-radius: 999px; padding: 2px 8px; }
.sur-badge.owned { color: var(--marigold); border-color: rgba(242,169,59,0.45); background: rgba(242,169,59,0.1); }
.sur-buy { display: flex; gap: 10px; margin-top: 8px; }
.sur-buy a { font-size: 11.5px; color: var(--muted); text-decoration: none; border-bottom: 1px dotted var(--border); }
.sur-buy a:hover { color: var(--marigold); border-color: var(--marigold); }

.sur-resume {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px; margin-bottom: 22px;
  border-radius: 12px; background: var(--surface); border: 1px solid rgba(242,169,59,0.3);
}
.sur-resume > :first-child { width: 46px; height: 46px; border-radius: 8px; overflow: hidden; flex-shrink: 0; }
.sur-resume img { width: 100%; height: 100%; object-fit: cover; }
.sur-resume-meta { flex: 1; min-width: 0; }
.sur-resume-meta .t { font-size: 14px; font-weight: 600; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sur-resume-meta .a { font-size: 12.5px; color: var(--muted); margin: 2px 0 0; }
.sur-sleep { font-size: 11px; color: var(--marigold); min-width: 34px; }
.sur-progress { color: var(--muted); font-size: 13px; padding: 8px 0; }

.sur-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.sur-chip {
  padding: 6px 13px; border-radius: 999px; border: 1px solid var(--border);
  background: transparent; color: var(--muted); font-family: inherit; font-size: 12.5px;
  font-weight: 600; cursor: pointer; transition: color .15s, background .15s, border-color .15s;
}
.sur-chip:hover { color: var(--text); background: var(--surface); }
.sur-chip.active { color: #1A0F1F; background: var(--marigold); border-color: transparent; }

.sur-btn.warn { background: rgba(236,83,130,0.14); color: var(--rose); border-color: rgba(236,83,130,0.4); }
.sur-warn { color: var(--rose); border-left: 2px solid var(--rose); padding-left: 10px; }

.sur-genart {
  width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
  font-family: 'Baloo 2', sans-serif; font-weight: 800; color: rgba(246,237,231,0.82);
  letter-spacing: 0.5px;
}

.sur-chips-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1.2px; color: var(--muted); margin: 4px 0 8px; }

.sur-collection-head { display: flex; align-items: center; gap: 18px; margin-bottom: 18px; }
.sur-collection-art { width: 116px; height: 116px; border-radius: 12px; overflow: hidden; flex-shrink: 0; background: var(--surface-2); }
.sur-collection-art img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sur-collection-head h1 { margin-bottom: 2px; }

.sur-sources { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-bottom: 14px; }
.sur-source {
  display: flex; flex-direction: column; align-items: flex-start; gap: 4px;
  padding: 14px; border-radius: 12px; border: 1px solid var(--border);
  background: var(--surface); color: var(--text); cursor: pointer;
  font-family: inherit; text-align: left; transition: background .15s, transform .15s;
}
.sur-source:hover { background: var(--surface-2); transform: translateY(-2px); }
.sur-source svg { color: var(--marigold); margin-bottom: 4px; }
.sur-source .t { font-size: 14px; font-weight: 700; margin: 0; }
.sur-source .a { font-size: 12.5px; color: var(--muted); margin: 0 0 6px; }

.sur-sheet {
  position: fixed; inset: 0; background: rgba(10,6,12,0.66); z-index: 40;
  display: flex; align-items: center; justify-content: center; padding: 20px;
}
.sur-sheet-inner {
  background: var(--surface); border: 1px solid var(--border); border-radius: 14px;
  padding: 18px; width: min(380px, 100%); max-height: 70vh; overflow-y: auto;
}
.sur-sheet-inner h3 { margin: 0 0 12px; font-size: 16px; }
.sur-sheet-item {
  display: flex; align-items: center; gap: 10px; width: 100%; text-align: left;
  padding: 10px 12px; border-radius: 9px; border: none; background: transparent;
  color: var(--text); font-family: inherit; font-size: 14px; cursor: pointer;
}
.sur-sheet-item:hover { background: var(--surface-2); }

.sur-nav-foot { margin-top: auto; }
.sur-bottomnav { display: none; }
.sur-track-title { display: block; background: none; border: 0; color: inherit; font: inherit; font-size: 14px; font-weight: 600; padding: 0; text-align: left; cursor: pointer; }
.sur-meta { min-width: 0; }
.sur-track-title { width: 100%; overflow-wrap: anywhere; }
.sur-notice { color: var(--marigold); font-size: 13px; }
.sur-track-menu { position: relative; }
.sur-track-menu summary { list-style: none; cursor: pointer; display: flex; padding: 6px; }
.sur-track-menu summary::-webkit-details-marker { display: none; }
.sur-track-menu-items { position: absolute; right: 0; top: 100%; z-index: 85; min-width: 160px; padding: 6px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface-2); box-shadow: 0 8px 24px #0008; }
.sur-track-menu-items button { display: block; width: 100%; border: 0; background: none; color: var(--text); font: inherit; font-size: 13px; text-align: left; padding: 10px; cursor: pointer; }
.sur-track-menu-items button:hover { background: var(--surface); }
.sur-sheet { z-index: 90; }
.sur-root button:focus-visible, .sur-root summary:focus-visible, .sur-root input:focus-visible { outline: 2px solid var(--marigold); outline-offset: 3px; }
@media (max-width: 720px) {
  .sur-root { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto auto; }
  .sur-sidebar { display: none; }
  .sur-main { grid-column: 1; padding-bottom: 24px; }
  .sur-player { grid-column: 1; grid-row: 2; grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: auto; padding: 10px 12px; gap: 8px; }
  .sur-player .sur-seek { display: none; }
  .sur-player .sur-controls { gap: 8px; }
  .sur-player .sur-controls > button:not(.sur-playbtn):not(.rg-mini-next) { display: none; }
  .sur-player .sur-np > .sur-ctrlbtn { display: none; }
  .sur-player .sur-np { gap: 8px; }
  .sur-player .sur-playbtn { width: 36px; height: 36px; }
  .sur-bottomnav { grid-column: 1; grid-row: 3; display: flex; justify-content: space-around; background: var(--surface); border-top: 1px solid var(--border); padding: 6px 8px calc(6px + env(safe-area-inset-bottom)); }
  .sur-bottomnav .sur-navbtn { flex-direction: column; gap: 3px; font-size: 11px; padding: 6px 18px; }
  .sur-bottomnav .sur-navbtn span { display: block; }
  .sur-row-item { grid-template-columns: 20px 36px minmax(0, 1fr) auto; gap: 8px; }
  .sur-row-item > .sur-dur { display: none; }
  .sur-thumb { width: 36px; height: 36px; }
  .sur-rowacts > .sur-heart[title="Add to playlist"] { display: none; }
  .sur-np-meta { max-width: none; flex: 1; }
}
.sur-ctrlbtn { min-width:44px; min-height:44px; align-items:center; justify-content:center; }
.sur-now { grid-template-rows:auto minmax(0,1fr) auto; padding-top:env(safe-area-inset-top); padding-bottom:env(safe-area-inset-bottom); }
.sur-now .sur-heart, .sur-player .sur-heart { min-width:44px; min-height:44px; align-items:center; justify-content:center; }
.sur-playbtn { min-width:44px; min-height:44px; }
.sur-root button { font-family:inherit; }
.sur-btn { min-height:44px; }
.sur-np-meta { border:0; padding:0; background:none; color:var(--text); text-align:left; cursor:pointer; min-height:44px; }
.sur-np-meta .t,.sur-np-meta .a { display:block; }
.sur-root {
  background-image:linear-gradient(180deg,rgba(20,11,24,.83),rgba(20,11,24,.94)),var(--listening-scene);
  background-size:cover;
  background-position:center;
}
.sur-sidebar { background:linear-gradient(180deg,rgba(24,15,29,.94),rgba(20,11,24,.98)); }
.sur-main { isolation:isolate; }
.sur-now { background:var(--bg); }
.sur-now::before {
  background:linear-gradient(90deg,rgba(20,11,24,.91),rgba(20,11,24,.79)),var(--listening-scene) center / cover no-repeat;
}
.sur-player, .sur-bottomnav { background:rgba(26,16,32,.97); }
@media (max-width:900px) {
  .sur-now-body { display:flex; flex-direction:column; align-items:stretch; gap:20px; min-height:0; }
  .sur-now-art { flex-shrink:0; align-self:center; width:min(56vw,240px); }
  .sur-now-side { flex-shrink:0; width:100%; }
}
@media (max-width:720px) {
  .sur-bottomnav .sur-navbtn { flex:1; min-width:0; min-height:52px; padding:6px 2px; }
  .sur-player-radio .sur-np > .sur-heart { display:none; }
  .sur-player-radio .sur-controls { gap:2px; }
  .sur-root .sur-player.sur-player-radio .sur-controls > button { display:flex; min-width:44px; min-height:44px; }
  .sur-player-radio .sur-vinyl-wrap, .sur-player-radio .sur-vinyl { width:38px; height:38px; }
  .sur-player-radio .sur-np-meta .t { font-size:12px; }
  .sur-player-radio .sur-np-meta .a { font-size:11px; }
  .sur-now-controls { gap:12px; }
}
`;

export default function SurMusicPlayer() {
  const [preferences, setPreferences] = useState(loadPreferences);
  const tx = useMemo(() => createTranslator(preferences.language), [preferences.language]);
  const [stationLayout, setStationLayout] = useState(loadStationLayout);
  const [taste, setTaste] = useState(loadTaste);
  const [restored] = useState(loadQueue);
  const [favorites, setFavorites] = useState(loadFavorites);
  const [tracks, setTracks] = useState(() => {
    const entries = [...loadQueue().queue, ...loadFavorites()];
    return entries.filter((t, i) => t.source !== "local" && t.src && entries.findIndex((e) => e.id === t.id) === i);
  });
  const [sharedId, setSharedId] = useState(() => stationIdFromUrl(window.location.href));
  const [sharedStation, setSharedStation] = useState(null);
  const [sharedAttempt, setSharedAttempt] = useState(0);
  const [sharingStation, setSharingStation] = useState(null);
  const [view, setView] = useState(() => sharedId !== null ? "radio" : preferences.start);
  const [selected, setSelected] = useState(null); // { kind, name }
  const [query, setQuery] = useState("");
  const [queue, setQueue] = useState(restored.queue);
  const [currentIndex, setCurrentIndex] = useState(restored.currentIndex);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const volume = preferences.volume;
  const setVolume = (value) => setPreferences((old) => ({ ...old, volume: value }));
  const liked = useMemo(() => new Set(favorites.map((t) => resolveTrack(t, tracks)?.id || t.id)), [favorites, tracks]);
  const [scan, setScan] = useState(null);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [savedFolder, setSavedFolder] = useState(null);
  const [discoverQuery, setDiscoverQuery] = useState("");
  const [discoverResults, setDiscoverResults] = useState([]);
  const [discoverBusy, setDiscoverBusy] = useState(false);
  const [discoverCategory, setDiscoverCategory] = useState("all");
  // Default to licence-verified results; opting out is a deliberate act.
  const [freeOnly, setFreeOnly] = useState(true);
  const [hiddenByLicence, setHiddenByLicence] = useState(0);
  const [radioStations, setRadioStations] = useState(featuredStations);
  const [radioQuery, setRadioQuery] = useState("");
  const [radioCategory, setRadioCategory] = useState("all");
  const [radioSort, setRadioSort] = useState("featured");
  const [radioOnlyFavorites, setRadioOnlyFavorites] = useState(false);
  const [radioBrowseRequest, setRadioBrowseRequest] = useState(0);
  const radioBrowseHandled = useRef(0);
  const [radioMessage, setRadioMessage] = useState("");
  const [radioStatus, setRadioStatus] = useState("");
  const radioSearch = useRef(null);
  const radioLoaded = useRef(false);
  const radioRecovery = useRef(null);
  const [server, setServer] = useState(() => loadServer());
  const [serverForm, setServerForm] = useState({ url: "", user: "", password: "" });
  const [serverAlbums, setServerAlbums] = useState([]);
  const [serverQuery, setServerQuery] = useState("");
  const [serverBusy, setServerBusy] = useState(false);
  const [radioBusy, setRadioBusy] = useState(false);

  const [podcastSubs, setPodcastSubs] = useState(() => loadSubscriptions());
  const [podcastQuery, setPodcastQuery] = useState("");
  const [podcastResults, setPodcastResults] = useState([]);
  const [podcastBusy, setPodcastBusy] = useState(false);
  const [openShow, setOpenShow] = useState(null);

  const [nowOpen, setNowOpen] = useState(false);
  const [nowTab, setNowTab] = useState("lyrics");
  const [nowRadioTab, setNowRadioTab] = useState("stations");
  const nowDialog = useRef(null);
  const [lyrics, setLyrics] = useState(null);
  const [lyricsBusy, setLyricsBusy] = useState(false);
  const [tint, setTint] = useState(null);
  const shuffle = preferences.shuffle;
  const repeat = preferences.repeat;
  const setShuffle = (value) => setPreferences((old) => ({ ...old, shuffle: typeof value === "function" ? value(old.shuffle) : value }));
  const setRepeat = (value) => setPreferences((old) => ({ ...old, repeat: typeof value === "function" ? value(old.repeat) : value }));
  const [playlists, setPlaylists] = useState(() => loadPlaylists());
  const [activePlaylist, setActivePlaylist] = useState(null);
  const [addingTrack, setAddingTrack] = useState(null);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [recent, setRecent] = useState(() => loadRecent());
  const [resume, setResume] = useState(() => loadResume());
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [sleepLeft, setSleepLeft] = useState(0);
  const [error, setError] = useState("");
  const [buffering, setBuffering] = useState(false);
  const [playingTrack, setPlayingTrack] = useState(null);
  const [playbackErrorId, setPlaybackErrorId] = useState(null);
  const [unsupportedTrackId, setUnsupportedTrackId] = useState(null);
  const [notice, setNotice] = useState("");
  const [favoriteFeedback, setFavoriteFeedback] = useState(null);
  const dismissFavoriteFeedback = useCallback(() => setFavoriteFeedback(null), []);
  const pendingSeek = useRef(null);
  const playbackPosition = useRef(null);
  const shufflePlayed = useRef(new Set());
  const shuffleHistory = useRef([]);
  const nativeHandlers = useRef({});
  const audioRef = useRef(null);

  const currentEntry = currentIndex !== null ? queue[currentIndex] : null;
  const current = resolveTrack(currentEntry, tracks) || currentEntry;
  const audioPlaying = playingTrack?.id === current?.id && playingTrack?.src === current?.src;
  const radioSong = useRadioMetadata(current, Boolean(current?.live && isPlaying && audioPlaying && !buffering));
  const browserUnsupported = Boolean(current && unsupportedTrackId === current.id);
  const radioPlayback = radioPlaybackState({ isPlaying, audioPlaying, buffering, reconnecting: Boolean(radioStatus), error: playbackErrorId === current?.id, unsupported: browserUnsupported });
  const playbackState = useRef(null);
  playbackState.current = { id: current?.id, src: current?.src, isPlaying };
  const displayQueue = useMemo(() => queue.map((t) => resolveTrack(t, tracks) || t), [queue, tracks]);
  const playlistTracks = activePlaylist ? activePlaylist.tracks.map((t) => resolveTrack(t, tracks) || t) : [];
  const library = useMemo(() => buildLibrary(tracks), [tracks]);

  function stopPlaybackWithError(e, exhausted = false) {
    const unsupported = e?.name === "UnsupportedAudioFormatError";
    setUnsupportedTrackId(unsupported ? current?.id : null);
    setPlayingTrack(null);
    setRadioStatus("");
    setIsPlaying(false);
    setBuffering(false);
    setPlaybackErrorId(current?.id);
    setError(unsupported ?
    `${current.title} uses ${current.codec} audio, which this browser cannot play. Open Raagam in Chrome or Safari, or choose an MP3 station.` :
    e?.name === "NotAllowedError" ? "Tap Play to allow playback on this device." :
    current?.live ? exhausted ? "This station is unavailable after 3 reconnect attempts. Retry or choose another station." :
    "This station is unavailable. Retry or choose another station." :
    "Could not play this song. Check your connection or reopen your music folder, then retry.");
  }

  function playbackFailure(e) {
    if (e?.name === "AbortError") return;
    const failure = current?.live ? radioCodecError(audioRef.current, current, e) || e : e;
    if (current?.live && radioRecovery.current) {
      radioRecovery.current.retry(failure);
      return;
    }
    stopPlaybackWithError(failure);
  }

  function playAudio(audio) {
    setPlaybackErrorId(null);
    const unsupported = current?.live && radioCodecError(audio, current);
    if (unsupported) {playbackFailure(unsupported);return;}
    setUnsupportedTrackId(null);
    const requested = { id: current?.id, src: current?.src };
    audio.play().catch((error) => {
      const active = playbackState.current;
      if (active.isPlaying && active.id === requested.id && active.src === requested.src) playbackFailure(error);
    });
  }

  useEffect(() => {
    saveQueue(queue, currentIndex);
  }, [queue, currentIndex]);
  useEffect(() => {
    shufflePlayed.current = new Set();
    shuffleHistory.current = [];
  }, [queue]);
  useEffect(() => {saveFavorites(favorites);}, [favorites]);
  useEffect(() => {savePreferences(preferences);}, [preferences]);
  useEffect(() => {saveStationLayout(stationLayout);}, [stationLayout]);
  useEffect(() => {saveTaste(taste);}, [taste]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    setRadioStatus("");
    if (!current?.live || !current.src || !isPlaying || !audioRef.current) return;
    const recovery = recoverRadio(audioRef.current, {
      sources: radioStreamSources(current),
      checkSupport: (error) => radioCodecError(audioRef.current, current, error),
      onRetry: (attempt) => {setPlayingTrack(null);setBuffering(true);setRadioStatus(`Reconnecting to ${current.title}… (${attempt}/3)`);},
      onRecovered: () => setRadioStatus(""),
      onFailure: (e) => stopPlaybackWithError(e, true)
    });
    radioRecovery.current = recovery;
    return () => {recovery.dispose();radioRecovery.current = null;};
  }, [current?.id, current?.src, isPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setPlayingTrack(null);
    setCurrentTime(0);
    setDuration(0);
    setBuffering(false);
    setError("");
    if (!current?.src) {
      audio.removeAttribute("src");
      audio.load();
      if (isPlaying) {
        setIsPlaying(false);
        setError("Add this song again to play it. It is not saved on this device.");
      }
      return;
    }
    audio.src = current.src;
    audio.load();
    audio.volume = volume;
    if (isPlaying) {
      setBuffering(true);
      playAudio(audio);
    }
  }, [current?.id, current?.src]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying && current?.src) {
      setBuffering(true);
      if (current.live) {audio.src = current.src;audio.load();}
      playAudio(audio);
    } else {audio.pause();setBuffering(false);}
  }, [isPlaying]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (current && isPlaying && audioPlaying && !buffering) setRecent(pushRecent(current));
  }, [current?.id, isPlaying, audioPlaying, buffering]);

  // Native media notification: what keeps audio alive when the app is backgrounded.
  // Calls are wrapped so the handlers can be declared before next/prev exist.
  nativeHandlers.current = {
    play: () => setIsPlaying(true),
    pause: () => setIsPlaying(false),
    next: () => next(),
    prev: () => prev(),
    stop: () => {setIsPlaying(false);clearNowPlaying();}
  };

  useEffect(() => {
    let cleanup;
    bindControls(nativeHandlers).then((fn) => {cleanup = fn;});
    return () => cleanup?.();
  }, []);

  useEffect(() => {
    if (current) showNowPlaying({ ...current, title: radioSong?.title || current.title, artist: radioSong?.artist || current.artist, album: radioSong?.film || current.album }, { isPlaying });else
    clearNowPlaying();
  }, [current?.id, radioSong?.title, radioSong?.artist, radioSong?.film]);

  useEffect(() => {
    if (current) updatePlayState(isPlaying);
  }, [isPlaying, current?.id]);

  // Remember the position so playback can be picked up next session.
  useEffect(() => {
    if (!current || current.live) return;
    const save = () => {
      if (playbackPosition.current?.id === current.id) saveResume(current, playbackPosition.current.position);
    };
    const timer = setInterval(save, 5000);
    window.addEventListener("pagehide", save);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [current?.id]);

  // Sleep timer: pause when it runs out.
  useEffect(() => {
    if (!sleepMinutes) {setSleepLeft(0);return;}
    // Background tabs can throttle intervals: use a deadline, not tick counts.
    const deadline = Date.now() + sleepMinutes * 60000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSleepLeft(left);
      if (!left) {setIsPlaying(false);setSleepMinutes(0);}
    };
    tick();
    const timer = setInterval(tick, 1000);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [sleepMinutes]);

  // Lock-screen / notification controls and headset buttons.
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    if (!current) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = "none";
      return;
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: radioSong?.title || current.title,
      artist: radioSong?.artist || current.artist,
      album: radioSong?.film || current.album,
      artwork: current.cover ? [{ src: current.cover, sizes: "250x250", type: "image/jpeg" }] : []
    });
    navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";

    const seekBy = (offset) => {
      const audio = audioRef.current;
      if (audio) audio.currentTime = Math.max(0, audio.currentTime + offset);
    };
    const actions = [
    ["play", () => setIsPlaying(true)],
    ["pause", () => setIsPlaying(false)],
    ["previoustrack", prev],
    ["nexttrack", next],
    ["stop", () => setIsPlaying(false)],
    ["seekbackward", (d) => seekBy(-(d?.seekOffset || 10))],
    ["seekforward", (d) => seekBy(d?.seekOffset || 10)],
    ["seekto", (d) => {
      if (audioRef.current && d?.seekTime != null) audioRef.current.currentTime = d.seekTime;
    }]];

    for (const [action, handler] of actions) {
      const seek = ["seekbackward", "seekforward", "seekto"].includes(action);
      try {navigator.mediaSession.setActionHandler(action, current.live && seek ? null : handler);} catch {/* unsupported */}
    }
    return () => {
      for (const [action] of actions) {
        try {navigator.mediaSession.setActionHandler(action, null);} catch {/* unsupported */}
      }
    };
  }, [current?.id, isPlaying, shuffle, repeat, currentIndex, queue, radioSong?.title, radioSong?.artist, radioSong?.film]);

  // Gives the lock screen a real progress bar rather than just a title.
  useEffect(() => {
    if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) return;
    if (!current || current.live) {
      try {navigator.mediaSession.setPositionState();} catch {/* unsupported */}
      return;
    }
    if (!duration || !Number.isFinite(duration)) return;
    try {
      navigator.mediaSession.setPositionState({
        duration,
        position: Math.min(currentTime, duration),
        playbackRate: 1
      });
    } catch {/* Safari throws on odd values */}
  }, [current?.id, duration, Math.floor(currentTime)]);

  function addTracks(incoming) {
    setTracks((prev) => {
      const seen = new Set(prev.map((t) => t.id));
      return [...prev, ...incoming.filter((t) => !seen.has(t.id))];
    });
  }

  async function rememberLocal(files, parsed) {
    addTracks(parsed);
    try {
      await saveDeviceTracks(files, parsed);
      setNotice(`${parsed.length} song${parsed.length === 1 ? "" : "s"} saved on this device`);
      navigator.storage?.persist?.().catch(() => {});
    } catch {
      setError("Songs can play now, but could not be saved on this device. Free some browser storage and import them again.");
    }
  }

  useEffect(() => {
    let active = true;
    let loaded = [];
    loadDeviceTracks().then((saved) => {
      loaded = saved;
      if (active) addTracks(saved);else
      releaseDeviceTracks(saved);
    }).catch(() => {
      if (active) setError("Could not open saved music. You can still add songs for this session.");
    }).finally(() => {if (active) setLibraryLoading(false);});
    return () => {active = false;releaseDeviceTracks(loaded);};
  }, []);

  async function removeLocal(track) {
    try {
      await removeDeviceTrack(track.id);
      if (current?.id === track.id) setIsPlaying(false);
      setTracks((old) => old.filter((t) => t.id !== track.id));
      setQueue((old) => old.map((t) => t.id === track.id ? storedTrack(t) : t));
      setNotice("Removed from this device library. Your original file is unchanged.");
      releaseDeviceTracks([track]);
    } catch {setError("Could not remove the saved song. Please try again.");}
  }

  async function importLocal({ folder = true } = {}) {
    setError("");
    try {
      // A directory handle can be remembered; a plain file input cannot.
      if (folder && supportsPersistentFolder()) {
        const handle = await pickFolder();
        await loadFromHandle(handle);
        return;
      }
      const files = await pickLocalFiles({ folder });
      if (!files.length) return;
      setScan({ done: 0, total: files.length });
      const parsed = await buildLocalTracks(files, (done, total) => setScan({ done, total }));
      await rememberLocal(files, parsed);
      setView("songs");
    } catch (e) {
      if (e.name !== "AbortError") setError(`Could not read those files: ${e.message}`);
    } finally {
      setScan(null);
    }
  }

  async function loadFromHandle(handle) {
    setError("");
    try {
      if (!(await ensureReadPermission(handle, { request: true }))) {
        setError("Permission denied for that folder.");
        return;
      }
      setScan({ done: 0, total: 0 });
      const files = await filesFromHandle(handle);
      if (!files.length) {
        setError("No audio files found in that folder.");
        return;
      }
      setScan({ done: 0, total: files.length });
      const parsed = await buildLocalTracks(files, (done, total) => setScan({ done, total }));
      await rememberLocal(files, parsed);
      setSavedFolder(handle);
      setView("songs");
    } catch (e) {
      setError(`Could not read that folder: ${e.message}`);
    } finally {
      setScan(null);
    }
  }

  // A saved handle can't be reopened without a click, so surface it as one.
  useEffect(() => {
    if (!supportsPersistentFolder()) return;
    getFolderHandle().then((handle) => handle && setSavedFolder(handle));
  }, []);

  const runDiscover = useCallback(async (q, category, onlyFree) => {
    setDiscoverBusy(true);
    setError("");
    setHiddenByLicence(0);
    try {
      const results = await searchArchive({ query: q, category, freeOnly: onlyFree });
      setDiscoverResults(results);
      // An empty licence-filtered result is usually the filter, not the archive.
      if (onlyFree && results.length === 0) {
        setHiddenByLicence(await countArchive({ query: q, category, freeOnly: false }));
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setDiscoverBusy(false);
    }
  }, []);

  useEffect(() => {
    if (view === "discover") runDiscover(discoverQuery, discoverCategory, freeOnly);
  }, [view, discoverCategory, freeOnly]);

  async function openArchiveItem(item) {
    setDiscoverBusy(true);
    setError("");
    try {
      const albumTracks = await loadArchiveAlbum(item);
      if (!albumTracks.length) {
        setError(`"${item.title}" has no playable audio files.`);
        return;
      }
      addTracks(albumTracks);
      setQueue(albumTracks);
      setCurrentIndex(0);
      setIsPlaying(true);
      setSelected({ kind: "album", name: albumTracks[0].album });
      setView("albums");
    } catch (e) {
      setError(e.message);
    } finally {
      setDiscoverBusy(false);
    }
  }

  const runRadio = useCallback(async (q) => {
    radioSearch.current?.abort();
    const controller = new AbortController();
    radioSearch.current = controller;
    setRadioBusy(true);
    setRadioMessage("");
    setRadioStations(featuredStations(q));
    try {
      const stations = await searchStations({ query: q, signal: controller.signal,
        supportsHls: Boolean(audioRef.current?.canPlayType("application/vnd.apple.mpegurl")) });
      if (!controller.signal.aborted) setRadioStations(stations);
    } catch (e) {
      if (!controller.signal.aborted) setRadioMessage("Station directory unavailable. Matching featured stations are ready to play.");
    } finally {
      if (!controller.signal.aborted) setRadioBusy(false);
    }
  }, []);

  useEffect(() => {
    if (["for-you", "radio", "search"].includes(view) && (!radioLoaded.current || radioSearch.current?.signal.aborted)) {
      radioLoaded.current = true;
      runRadio("");
    }
  }, [view, runRadio]);
  useEffect(() => () => radioSearch.current?.abort(), []);

  useEffect(() => {
    if (view !== "radio" || radioBrowseRequest <= radioBrowseHandled.current) return;
    const frame = requestAnimationFrame(() => {
      const input = document.querySelector("#radio-browse input[type=search]");
      input?.focus({ preventScroll: true });
      document.getElementById("radio-browse")?.scrollIntoView({ block: "start" });
      radioBrowseHandled.current = radioBrowseRequest;
    });
    return () => cancelAnimationFrame(frame);
  }, [view, radioBrowseRequest]);

  useEffect(() => {
    const onLocation = () => setSharedId(stationIdFromUrl(window.location.href));
    window.addEventListener("popstate", onLocation);
    return () => window.removeEventListener("popstate", onLocation);
  }, []);
  useEffect(() => {
    if (sharedId === null) { setSharedStation(null); return; }
    const controller = new AbortController();
    setView("radio");
    setSharedStation({ phase: "loading" });
    resolveSharedStation(sharedId, { signal: controller.signal,
      supportsHls: Boolean(audioRef.current?.canPlayType("application/vnd.apple.mpegurl")) })
      .then(station => { if (!controller.signal.aborted) setSharedStation({ phase: "ready", station }); })
      .catch(error => { if (!controller.signal.aborted) setSharedStation({ phase: "error", message: error.message }); });
    return () => controller.abort();
  }, [sharedId, sharedAttempt]);

  function dismissSharedStation() {
    const url = new URL(window.location.href);
    url.searchParams.delete("station");
    window.history.replaceState(null, "", url.href);
    setSharedId(null);
  }

  const runServer = useCallback(async (cfg, q) => {
    if (!cfg) return;
    setServerBusy(true);
    setError("");
    try {
      setServerAlbums(await searchServer(cfg, { query: q }));
    } catch (e) {
      setError(e.message);
    } finally {
      setServerBusy(false);
    }
  }, []);

  useEffect(() => {
    if (view === "server" && server && !serverAlbums.length && !serverBusy) runServer(server, "");
  }, [view, server]);

  async function connectServer() {
    setServerBusy(true);
    setError("");
    try {
      const cfg = saveServer(serverForm);
      await pingServer(cfg);
      setServerForm({ url: "", user: "", password: "" });
      setServer(cfg);
      setServerAlbums([]);
    } catch (e) {
      clearServer();
      setError(e.message);
    } finally {
      setServerBusy(false);
    }
  }

  function disconnectServer() {
    clearServer();
    setServer(null);
    setServerAlbums([]);
    setServerQuery("");
  }

  async function openServerAlbum(album) {
    setServerBusy(true);
    setError("");
    try {
      const albumTracks = await loadServerAlbum(server, album);
      if (!albumTracks.length) {
        setError(`"${album.title}" has no playable tracks.`);
        return;
      }
      addTracks(albumTracks);
      setQueue(albumTracks);
      setCurrentIndex(0);
      setIsPlaying(true);
      setSelected({ kind: "album", name: albumTracks[0].album });
      setView("albums");
    } catch (e) {
      setError(e.message);
    } finally {
      setServerBusy(false);
    }
  }

  const openPodcast = useCallback(async (show) => {
    setPodcastBusy(true);
    setError("");
    try {
      setOpenShow(await loadFeed(show.feed));
    } catch (e) {
      setError(e.message);
    } finally {
      setPodcastBusy(false);
    }
  }, []);

  // A pasted feed URL skips search entirely — that's the route with full coverage.
  const runPodcastSearch = useCallback(async (raw) => {
    const q = raw.trim();
    if (!q) return;
    if (/^https?:\/\//i.test(q)) return openPodcast({ feed: q });

    setPodcastBusy(true);
    setError("");
    try {
      const found = await searchPodcasts(q);
      setPodcastResults(found);
      if (!found.length) setError(`No podcast directory match for "${q}". If you have the feed URL, paste it instead.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setPodcastBusy(false);
    }
  }, [openPodcast]);

  function togglePodcastSub(show) {
    const next = toggleSubscription(podcastSubs, show);
    setPodcastSubs(next);
    saveSubscriptions(next);
  }

  useEffect(() => {
    if (!current) {setLyrics(null);return;}
    let cancelled = false;
    setLyrics(null);
    setLyricsBusy(true);
    fetchLyrics(current).
    then((found) => {if (!cancelled) setLyrics(found);}).
    finally(() => {if (!cancelled) setLyricsBusy(false);});
    return () => {cancelled = true;};
  }, [current?.id]);

  useEffect(() => {
    let cancelled = false;
    dominantColour(current?.cover).then((c) => {if (!cancelled) setTint(c);});
    return () => {cancelled = true;};
  }, [current?.cover]);

  const activeLyric = useMemo(
    () => lyrics?.synced?.length ? activeLineAt(lyrics.synced, currentTime + 0.35) : -1,
    [lyrics, currentTime]
  );

  useEffect(() => {
    if (!nowOpen || sharingStation || !nowDialog.current) return;
    const previous = document.activeElement;
    const dialog = nowDialog.current;
    dialog.querySelector("button")?.focus();
    const onKey = (e) => {
      if (e.defaultPrevented) return;
      if (e.key === "Escape") setNowOpen(false);
      if (e.key !== "Tab") return;
      const controls = [...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), select, a[href]')].
      filter((el) => el.getClientRects().length);
      const first = controls[0],last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) {e.preventDefault();last?.focus();} else
      if (!e.shiftKey && document.activeElement === last) {e.preventDefault();first?.focus();}
    };
    window.addEventListener("keydown", onKey);
    return () => {window.removeEventListener("keydown", onKey);previous?.focus?.();};
  }, [nowOpen, sharingStation]);

  async function importPlaylist() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        setPlaylists(await importPlaylistFile(playlists, file));
        setError("");
      } catch (e) {
        setError(e.message);
      }
    };
    input.click();
  }

  function sharePlaylist(playlist) {
    const skipped = exportPlaylist(playlist);
    setError(skipped ?
    `Shared ${playlist.tracks.length - skipped} streamable songs. ${skipped} local file${skipped === 1 ? "" : "s"} left out — only you have those.` :
    "");
  }

  function playRecent(entry) {
    const track = resolveTrack(entry, tracks);
    if (!track) {
      setError(`“${entry.title}” is one of your own files — reopen your music folder to play it.`);
      return;
    }
    playFrom([track], 0);
  }

  function continueListening() {
    const track = resolveTrack(resume.track, tracks);
    if (!track) {
      setError(`“${resume.track.title}” is one of your own files — reopen your music folder to play it.`);
      return;
    }
    playFrom([track], 0);
    // loadedmetadata applies this seek once the source is ready.
    pendingSeek.current = { id: track.id, position: resume.position };
    if (audioRef.current?.readyState >= 1 && current?.id === track.id) {
      audioRef.current.currentTime = Math.min(resume.position, audioRef.current.duration || resume.position);
      pendingSeek.current = null;
    }
    clearResume();
    setResume(null);
  }

  function playFrom(list, index) {
    if (isReligiousRadio(list[index])) {setError("Religious radio stations are unavailable in Raagam.");return;}
    const track = resolveTrack(list[index], tracks);
    if (!track) {setError("Add this song again to play it. It is not saved on this device.");return;}
    pendingSeek.current = null;
    const choices = list.map((entry, originalIndex) => ({ track: resolveTrack(entry, tracks) || entry, originalIndex }))
      .filter(({ track: entry }) => !isReligiousRadio(entry));
    const selected = choices.findIndex(({ originalIndex }) => originalIndex === index);
    shufflePlayed.current = new Set([selected]);
    shuffleHistory.current = [];
    setQueue(choices.map(({ track: entry }) => entry));
    setCurrentIndex(selected);
    setError("");
    if (!track.live && current?.id === track.id && audioRef.current?.ended) audioRef.current.currentTime = 0;
    setIsPlaying(true);
  }

  function updatePreferences(patch) {
    setPreferences((old) => ({ ...old, ...patch, ...("keepPlaying" in patch ?
      { repeat: patch.keepPlaying ? "all" : "off" } : {}) }));
  }

  function playPersonalMix(entries) {
    const songs = playableSongs(entries, tracks, taste);
    if (!songs.length) {setNotice("Add and heart some songs to start your personal mix.");return;}
    setRepeat(preferences.keepPlaying ? "all" : "off");
    playFrom(songs, preferences.shuffle ? Math.floor(Math.random() * songs.length) : 0);
    setNotice(`${songs.length} songs · ${preferences.keepPlaying ? "Keep playing is on" : "Stops at the end"}`);
  }

  function updateTaste(id, preference) {
    setTaste((old) => {
      const next = { ...old };
      if (preference) next[id] = preference;else delete next[id];
      return next;
    });
    setNotice(preference === "hidden" ? "Hidden from your next personal mix. Your favourite is still saved." :
    preference === "less" ? "Your next discovery mix will favour other songs." :
    preference === "more" ? "Your next discovery mix will include more like this." : "Song feedback reset.");
  }

  function openRadioFor(term) {
    setRadioQuery(term);setRadioCategory("all");setRadioSort("featured");setRadioOnlyFavorites(false);setView("radio");
    setRadioBrowseRequest(value => value + 1);
  }

  function resetRadioFilters() {
    setRadioQuery("");setRadioCategory("all");setRadioSort("featured");setRadioOnlyFavorites(false);
  }

  function playRadio(station, list = radioStations) {
    if (current?.id === station.id && isPlaying) {setIsPlaying(false);return;}
    const choices = list.some((s) => s.id === station.id) ? list : [station, ...list];
    playFrom(choices, choices.findIndex((s) => s.id === station.id));
  }

  function enqueue(track, next = false) {
    const resolved = resolveTrack(track, tracks);
    if (!resolved) {setError("Add this song to your device library first.");return;}
    setQueue((old) => {
      const copy = [...old];
      copy.splice(next && currentIndex !== null ? currentIndex + 1 : copy.length, 0, resolved);
      return copy;
    });
    if (!queue.length) setCurrentIndex(0);
    shufflePlayed.current = new Set();
    shuffleHistory.current = [];
    setNotice(next ? "Playing next" : "Added to queue");
  }

  function clearQueue() {
    setIsPlaying(false);
    setQueue([]);
    setCurrentIndex(null);
    pendingSeek.current = null;
    shufflePlayed.current = new Set();
    shuffleHistory.current = [];
  }

  function moveQueue(from, to) {
    const moved = moveQueueTrack(queue, currentIndex, from, to);
    setQueue(moved.queue);
    setCurrentIndex(moved.currentIndex);
    shufflePlayed.current = new Set();
    shuffleHistory.current = [];
  }

  function saveQueuePlaylist() {
    if (!queue.length) return;
    const name = `Listening queue ${new Date().toLocaleDateString()}`;
    let updated = createPlaylist(playlists, name);
    const id = updated[updated.length - 1].id;
    for (const track of queue) updated = addToPlaylist(updated, id, track);
    setPlaylists(updated);
    setNotice("Queue saved as a playlist");
  }

  function togglePlay() {
    if (!current) return;
    if (!resolveTrack(current, tracks)) {setError("Add this song again to play it. It is not saved on this device.");return;}
    setError("");
    setIsPlaying((p) => !p);
  }

  function retryPlayback() {
    if (!current?.src || !audioRef.current) return;
    setError("");
    setPlayingTrack(null);
    setBuffering(true);
    if (!isPlaying) setIsPlaying(true);else
    {audioRef.current.load();playAudio(audioRef.current);}
  }

  function chooseAnotherStation() {
    setNowOpen(false);
    openRadioFor("");
    requestAnimationFrame(() => document.getElementById("radio-browse")?.scrollIntoView({ behavior: "smooth" }));
  }

  async function copyAppLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setNotice("App link copied. Paste it into Chrome or Safari to listen.");
    } catch {
      setNotice(`Open ${window.location.href} in Chrome or Safari to listen.`);
    }
  }

  /** Step through the queue honouring shuffle and repeat. */
  function step(delta) {
    if (currentIndex === null || !queue.length) return;
    if (current?.live && current.source === "radio") {
      const station = stepRadioStation(queue, currentIndex, delta, radioStations);
      if (!station) return;
      pendingSeek.current = null;
      setError("");
      if (station.queue !== queue) setQueue(station.queue);
      setCurrentIndex(station.currentIndex);
      setIsPlaying(true);
      return;
    }
    if (shuffle && queue.length > 1) {
      if (delta < 0 && shuffleHistory.current.length) {
        setCurrentIndex(shuffleHistory.current.pop());
        setIsPlaying(true);
        return;
      }
      shufflePlayed.current.add(currentIndex);
      let available = queue.map((_, i) => i).filter((i) => !shufflePlayed.current.has(i));
      if (!available.length) {
        if (repeat === "off") {setIsPlaying(false);return;}
        shufflePlayed.current = new Set([currentIndex]);
        available = queue.map((_, i) => i).filter((i) => i !== currentIndex);
      }
      const n = available[Math.floor(Math.random() * available.length)];
      shuffleHistory.current.push(currentIndex);
      shufflePlayed.current.add(n);
      setCurrentIndex(n);
      if (queue[n]?.id === current?.id && audioRef.current) {
        if (current.live) audioRef.current.load();else
        audioRef.current.currentTime = 0;
        playAudio(audioRef.current);
      }
      setIsPlaying(true);
      return;
    }
    const n = currentIndex + delta;
    if (n >= queue.length) {
      if (repeat === "off") {setIsPlaying(false);return;}
      setCurrentIndex(0);
    } else if (n < 0) {
      setCurrentIndex(queue.length - 1);
    } else {
      setCurrentIndex(n);
    }
    const destination = n >= queue.length ? 0 : n < 0 ? queue.length - 1 : n;
    if (queue[destination]?.id === current?.id && audioRef.current) {
      if (current.live) audioRef.current.load();else
      audioRef.current.currentTime = 0;
      playAudio(audioRef.current);
    }
    setIsPlaying(true);
  }

  const next = () => step(1);
  const prev = () => {
    if (!current?.live && audioRef.current?.currentTime > 3) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
    } else step(-1);
  };

  function onTrackEnded() {
    if (current?.live) return;
    if (repeat === "one" && audioRef.current) {
      audioRef.current.currentTime = 0;
      playAudio(audioRef.current);
      return;
    }
    next();
  }

  function removeFromQueue(index) {
    const next = removeQueueTrack(queue, currentIndex, index);
    setQueue(next.queue);
    setCurrentIndex(next.currentIndex);
    if (next.currentIndex === null) setIsPlaying(false);
    shufflePlayed.current = new Set();
    shuffleHistory.current = [];
  }

  function toggleLike(id, station = null) {
    const entry = station || [...tracks, ...queue, ...recent, ...favorites].find((t) => t.id === id);
    if (!entry) return;
    const index = favorites.findIndex(t => (resolveTrack(t, tracks)?.id || t.id) === id);
    const removed = index >= 0;
    if (entry.source === "radio" && removed) setStationLayout((old) => forgetStation(old, id));
    setFavorites(old => removed ? old.filter(t => (resolveTrack(t, tracks)?.id || t.id) !== id) : [...old, storedTrack(entry)]);
    setFavoriteFeedback({ title: entry.title, removed, id, index, entry: removed ? favorites[index] : entry, layout: stationLayout });
  }

  function undoFavoriteRemoval() {
    if (!favoriteFeedback?.removed) return;
    const { entry, index, id, layout } = favoriteFeedback;
    setFavorites(old => {
      if (old.some(t => (resolveTrack(t, tracks)?.id || t.id) === id)) return old;
      const next = [...old];next.splice(Math.min(index, next.length), 0, entry);return next;
    });
    if (entry.source === "radio") setStationLayout(old => restoreStation(old, layout, id));
    setFavoriteFeedback(null);
  }

  function openCollection(kind, name) {
    setSelected({ kind, name });
    setView(kind === "album" ? "albums" : kind === "director" ? "directors" : kind === "actor" ? "actors" : "genres");
  }

  const searchResults = useMemo(
    () => searchEverything(query, {
      tracks,
      directors: library.directors.map((c) => c.name),
      actors: library.actors.map((c) => c.name)
    }),
    [tracks, library, query]
  );
  const likedTracks = useMemo(() => favorites.map((t) => resolveTrack(t, tracks) || t), [tracks, favorites]);
  const favoriteAlbums = useMemo(() => buildLibrary(likedTracks).albums, [likedTracks]);
  const favoriteStations = useMemo(() => orderStations(likedTracks.filter((t) => t.source === "radio"), stationLayout), [likedTracks, stationLayout]);
  const visibleStations = useMemo(() => filterStations(radioOnlyFavorites ? favoriteStations : radioStations,
    { query: radioQuery, category: radioCategory, sort: radioSort }), [radioOnlyFavorites, favoriteStations, radioStations, radioQuery, radioCategory, radioSort]);
  const favoriteSongs = likedTracks.filter((t) => t.source !== "radio");
  const personalFavorites = useMemo(() => playableSongs(favorites, tracks, taste), [favorites, tracks, taste]);
  const personalMix = useMemo(() => buildPersonalMix({ library: tracks, favorites, recent, taste, mode: preferences.mixMode }),
  [tracks, favorites, recent, taste, preferences.mixMode]);
  const songCollections = useMemo(() => personalCollections(personalFavorites), [personalFavorites]);
  const recentSongs = playableSongs(recent, tracks, taste).slice(0, 6);
  const resumeSong = resolveTrack(resume?.track, tracks);
  const continueSong = isSong(current) && current.src ? current : isSong(resumeSong) ? resumeSong : null;
  const tasteEntries = Object.entries(taste).map(([id, preference]) => ({ id, preference,
    title: [...tracks, ...favorites, ...recent].find((track) => track.id === id)?.title || "Saved song" }));
  const recentStations = recent.filter((t) => t.source === "radio" && t.src);
  const heroStation = current?.source === "radio" ? current : recentStations[0] || stationsForSounds(preferences.sounds)[0];
  const radioChoices = current?.source === "radio" ?
  (stepRadioStation(displayQueue, currentIndex, 0, radioStations)?.queue || radioStations).filter((t) => t.source === "radio") : [];
  const searchedStations = query.trim() ? filterStations(radioStations, { query }).slice(0, 12) : [];
  const stationProps = { current, isPlaying, radioPlayback, radioSong, liked, onPlay: playRadio, onFavorite: (station) => toggleLike(station.id, station),
    onShare: setSharingStation,
    onPlayCollection: (stations) => playFrom(stations, 0),
    pinnedStations: stationLayout.pinned,
    onPinStation: (id) => setStationLayout((old) => toggleStationPin(old, id)),
    onMoveStation: (id, delta) => setStationLayout((old) => moveStation(favoriteStations, old, id, delta)) };

  const collectionsFor = library;
  const activeCollection = selected ?
  collectionsFor[selected.kind === "album" ? "albums" :
  selected.kind === "director" ? "directors" :
  selected.kind === "actor" ? "actors" : "genres"].
  find((c) => c.name === selected.name) :
  null;

  const isEmpty = tracks.length === 0;
  const songViewTracks = view === "saved-songs" ? tracks.filter(track => track.source === "local") : tracks;

  return (
    <I18nProvider language={preferences.language}>
    <TrackActions.Provider value={{ enqueue, onAdd: setAddingTrack, removeLocal, onTaste: updateTaste, taste }}>
    <div className={`sur-root rg-theme-${preferences.theme}${preferences.largeText ? " rg-large-text" : ""}`} style={{ "--listening-scene": `url("${listeningScene}")` }}>
      <style>{STYLES}</style>
      <audio
            ref={audioRef}
            preload="none"
            onTimeUpdate={(e) => {setCurrentTime(e.target.currentTime);playbackPosition.current = { id: current?.id, position: e.target.currentTime };}}
            onLoadedMetadata={(e) => {
              setDuration(Number.isFinite(e.target.duration) ? e.target.duration : 0);
              if (pendingSeek.current?.id === current?.id) {
                e.target.currentTime = Math.min(pendingSeek.current.position, e.target.duration || pendingSeek.current.position);
                pendingSeek.current = null;
              }
            }}
            onError={() => {if (!current?.live && audioRef.current?.hasAttribute("src")) playbackFailure();}}
            onWaiting={() => {setPlayingTrack(null);if (isPlaying) setBuffering(true);}}
            onStalled={(e) => {if (isPlaying && e.currentTarget.readyState < 3) {setPlayingTrack(null);setBuffering(true);}}}
            onPause={() => {setPlayingTrack(null);setBuffering(false);}}
            onPlaying={() => {setPlayingTrack({ id: current?.id, src: current?.src });setBuffering(false);setError("");}}
            onEnded={onTrackEnded} />


      <aside className="sur-sidebar" inert={nowOpen ? "" : undefined}>
        <div className="sur-logo sur-display" aria-label={tx("Raagam — Tamil radio & music")}>
          <img src={brandMark} alt="" />
          <span className="sur-logo-wordmark"><strong>{tx("raagam")}</strong><small>{tx("Tamil radio & music")}</small></span>
        </div>
        <nav className="sur-nav" aria-label={tx("Main navigation")}>
          {NAV_ITEMS.map(([label, target, Icon]) => <button key={target}
              className={`sur-navbtn ${view === target || target === "library" && !["for-you", "radio", "liked", "search", "online", "preferences"].includes(view) ? "active" : ""}`}
              aria-current={view === target ? "page" : undefined} onClick={() => {setView(target);setSelected(null);}}>
            <Icon size={18} /><span>{tx(label)}</span>
          </button>)}
          <button className={`sur-navbtn ${view === "online" ? "active" : ""}`} aria-current={view === "online" ? "page" : undefined}
              onClick={() => setView("online")}><Globe size={18} /><span>{tx("Online songs")}</span></button>
        </nav>
        <nav className="sur-nav sur-nav-foot">
          <button className={`sur-navbtn ${view === "preferences" ? "active" : ""}`} onClick={() => setView("preferences")}><Settings2 size={18} /><span>{tx("Make it yours")}</span></button>
          <button className="sur-navbtn" title={tx("Add songs")} onClick={() => importLocal({ folder: false })} disabled={!!scan || libraryLoading}>
            {scan ? <Loader2 size={17} className="sur-spin-icon" /> : <FolderPlus size={17} />}
            <span>{tx(scan ? "Scanning…" : "Add my music")}</span>
          </button>
        </nav>
      </aside>

      <main className="sur-main" inert={nowOpen ? "" : undefined}>
        <div className="rg-utility-bar"><LanguageSwitch language={preferences.language} onChange={(language) => updatePreferences({ language })} /></div>
        <ConnectionBanner onSavedSongs={() => setView("saved-songs")} />
        {!["for-you", "radio", "online", "preferences"].includes(view) && <div className="sur-topbar">
          <div className="sur-searchwrap">
            <Search size={15} />
            <input
                  aria-label={tx("Search music and stations")}
                  placeholder={tx("Search stations, songs and artists")}
                  value={query}
                  onChange={(e) => {setQuery(e.target.value);setView("search");}} />

          </div>
        </div>}

        {tx(error && <PlaybackError message={error} unsupported={browserUnsupported} onCopyLink={copyAppLink}
            live={current?.live && playbackErrorId === current.id} onRetry={current?.src ? retryPlayback : null} onChooseStation={chooseAnotherStation} />)}
        {tx(notice && <p className="sur-notice" role="status">{notice}</p>)}
        {buffering && <p className="sur-progress" role="status"><Loader2 size={14} className="sur-spin-icon" /> {tx(radioStatus || "Buffering…")}</p>}

        {sharedId !== null && <section className="rg-shared-station" aria-label={tx("Shared station")}>
          <div><p className="rg-eyebrow">{tx("SOMEONE SENT YOU A LITTLE MUSIC")}</p>
            <strong>{sharedStation?.station?.title || tx(sharedStation?.phase === "error" ? "Station unavailable" : "Finding your station…")}</strong>
            <p role="status">{tx(sharedStation?.phase === "error" ? sharedStation.message : "Ready when you are. Tap Play to start listening.")}</p></div>
          {sharedStation?.phase === "ready" && <button className="sur-btn primary" onClick={() => playRadio(sharedStation.station, [sharedStation.station])}>
            {current?.id === sharedStation.station.id && isPlaying ? <Pause size={18} /> : <Play size={18} />}
            {tx(current?.id === sharedStation.station.id && isPlaying ? "Pause" : "Play station")}</button>}
          {sharedStation?.phase === "error" && <button className="sur-btn" onClick={() => setSharedAttempt(value => value + 1)}>{tx("Retry")}</button>}
          <button className="sur-ctrlbtn" aria-label={tx("Dismiss shared station")} onClick={dismissSharedStation}><ChevronDown size={20} /></button>
        </section>}

        {view === "for-you" && <PersonalHome preferences={preferences} onPreferences={updatePreferences}
            mix={personalMix} favoriteCount={favoriteSongs.filter(isSong).length}
            hiddenOnly={personalMix.length === 0 && playableSongs(favorites, tracks).length > 0}
            collections={songCollections} recentSongs={recentSongs} current={current} isPlaying={isPlaying}
            heroStation={heroStation} favoriteStations={favoriteStations} recentStations={recentStations} stationProps={stationProps}
            busy={libraryLoading || Boolean(scan)} onPlayMix={playPersonalMix}
            onChooseSongs={() => setView("library")} onRadio={openRadioFor} onFavorites={() => setView("liked")} onSavedSongs={() => setView("saved-songs")} onSettings={() => setView("preferences")}
            continueTrack={continueSong} onContinue={() => {
              if (current?.id === continueSong?.id) setIsPlaying(true);else continueListening();
            }} renderSongs={(songs) => <TrackList tracks={songs} onPlay={(index) => playFrom(songs, index)} currentId={current?.id}
            isPlaying={isPlaying} liked={liked} onToggleLike={toggleLike} onAdd={setAddingTrack} />} />}

        {view === "preferences" && <ListeningPreferences preferences={preferences} onChange={updatePreferences}
            onBack={() => setView("for-you")} tasteEntries={tasteEntries} onTaste={updateTaste} onReset={() => {
              setPreferences({ ...DEFAULT_PREFERENCES });setTaste({});setNotice("Listening preferences reset. Your favourites and music are still here.");
            }} />}

        {["songs", "saved-songs"].includes(view) && <>
          <h1 className="sur-heading sur-display">{tx(view === "saved-songs" ? "Saved on this device" : "My songs")}</h1>
          <p className="sur-subtext">{songViewTracks.length}{" "}{tx("songs in your library")}</p>
          <div className="sur-actions">
            <button className="sur-btn primary" onClick={() => importLocal({ folder: false })} disabled={!!scan || libraryLoading}><Plus size={16} />{" "}{tx("Add songs")}</button>
            <button className="sur-btn" onClick={() => importLocal()} disabled={!!scan || libraryLoading}><FolderPlus size={16} />{" "}{tx("Add music folder")}</button>
          </div>
          {!songViewTracks.length ? <p className="sur-empty">{tx(libraryLoading ? "Loading saved songs…" : view === "saved-songs" ? "No saved songs yet. Add audio files to listen on this device, even offline." : "Add song files to start listening.")}</p> :
              <TrackList tracks={songViewTracks} onPlay={(idx) => playFrom(songViewTracks, idx)} currentId={current?.id} isPlaying={isPlaying}
              liked={liked} onToggleLike={toggleLike} onAdd={setAddingTrack} />}
        </>}
        {view === "library" && <>
          <h1 className="sur-heading sur-display">{tx("Your library")}</h1>
          <p className="sur-subtext">{tx("Your music, your playlists. No subscription.")}</p>
          <div className="sur-sources">
            {[["All songs", "songs", Music2], ["Favourites", "liked", Heart], ["Albums", "albums", Disc3], ["Playlists", "playlists", ListMusic],
                ["Up next", "queue", ListPlus], ["Music directors", "directors", UserRound], ["Actors", "actors", Clapperboard],
                ["Genres", "genres", Tags], ["Free music", "discover", Globe],
                ["Tamil radio", "radio", RadioTower], ["Online songs", "online", Globe], ["Podcasts", "podcasts", Mic], ["My server", "server", Server]].map(([label, target, Icon]) =>
                <button key={target} className="sur-source" onClick={() => {
                  setView(target);setSelected(null);setActivePlaylist(null);setOpenShow(null);
                }}><Icon size={22} /><span className="t">{tx(label)}</span></button>)}
          </div>
          <button className="sur-btn primary" onClick={importLocal} disabled={!!scan || libraryLoading}><FolderPlus size={16} />{" "}{tx("Add my music")}</button>
        </>}
        {libraryLoading && <p className="sur-progress" role="status">{tx("Opening your music…")}</p>}
        {scan && <p className="sur-progress">{tx("Reading tags…")}{" "}{scan.done} / {scan.total}</p>}

        {view === "home" &&
            <>
            <h1 className="sur-heading sur-display">{tx("Welcome back")}</h1>
            <p className="sur-subtext">
              {tx(isEmpty ? "Add your songs or tune in to Tamil radio." : `${tracks.length} songs ready to play.`)}
            </p>
            <div className="sur-actions">
              <button className="sur-btn primary" onClick={() => importLocal({ folder: false })} disabled={!!scan || libraryLoading}><Plus size={16} />{" "}{tx("Add songs")}</button>
              <button className="sur-btn" onClick={importLocal} disabled={!!scan || libraryLoading}>
                {scan ? <Loader2 size={16} className="sur-spin-icon" /> : <FolderPlus size={16} />}
                {tx(scan ? "Scanning…" : "Add music folder")}
              </button>
              {savedFolder && isEmpty &&
                <button className="sur-btn" onClick={() => loadFromHandle(savedFolder)} disabled={!!scan || libraryLoading}>
                  <FolderPlus size={16} />{" "}{tx("Reopen “")}{savedFolder.name}”
                </button>
                }
              {savedFolder &&
                <button
                  className="sur-btn"
                  title={tx("Forget the saved folder")}
                  onClick={() => {clearFolderHandle();setSavedFolder(null);}}>

                  <Trash2 size={16} />{" "}{tx("Forget folder")}
                </button>
                }
              <button className="sur-btn" onClick={() => setView("songs")}>{tx("My songs")}</button>
              <button className="sur-btn" onClick={() => setView("radio")}>
                <RadioTower size={16} />{" "}{tx("Listen to Tamil radio")}
                </button>
            </div>
            <p className="sur-note">{tx("Imported songs are stored on this device and reopen automatically. Nothing is uploaded. Browser storage uses device space; clearing site data removes these copies.")}
              </p>
            {isEmpty &&
              <p className="sur-note">{tx("Your files stay on this device — nothing is uploaded. Album, music director and genre are read from each file's tags, or from the folder names when tags are missing.")}


                {tx(supportsPersistentFolder() ?
                " The folder is remembered, so next time it's one click to reopen." :
                " This browser can't remember folders — Chrome or Edge can.")}
              </p>
              }

            {resume &&
              <div className="sur-resume">
                <Cover src={resume.track.cover} seed={resume.track.album || resume.track.title} size={20} />
                <div className="sur-resume-meta">
                  <p className="t">{tx("Continue —")}{" "}{resume.track.title}</p>
                  <p className="a">{resume.track.artist}{" "}{tx("· stopped at")}{" "}{fmtTime(resume.position)}</p>
                </div>
                <button className="sur-btn primary" onClick={continueListening}>
                  <Play size={15} />{" "}{tx("Resume")}
                </button>
                <button className="sur-btn" onClick={() => {clearResume();setResume(null);}}>{tx("Dismiss")}

                </button>
              </div>
              }

            {recent.length > 0 &&
              <div className="sur-section">
                <div className="sur-section-title">
                  <h2>{tx("Recently played")}</h2>
                  <span className="tag">{recent.length}</span>
                  <button
                    className="sur-heart"
                    title={tx("Clear history")}
                    onClick={() => {clearRecent();setRecent([]);}}>

                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="sur-row">
                  {recent.slice(0, 12).map((entry) =>
                  <div className="sur-card" key={entry.id} onClick={() => playRecent(entry)}>
                      <div className="sur-tile-art" style={{ marginBottom: 10 }}>
                        <Cover src={entry.cover} seed={entry.album || entry.title} size={24} />
                      </div>
                      <p className="sur-card-title">{entry.title}</p>
                      <p className="sur-card-artist">{entry.artist}</p>
                    </div>
                  )}
                </div>
              </div>
              }

            {likedTracks.length > 0 && <div className="sur-section">
              <div className="sur-section-title"><h2>{tx("Your favorites")}</h2><button className="sur-btn" onClick={() => setView("liked")}>{tx("See all")}</button></div>
              <TrackList tracks={likedTracks.slice(0, 5)} onPlay={(idx) => playFrom(likedTracks, idx)} currentId={current?.id}
                isPlaying={isPlaying} liked={liked} onToggleLike={toggleLike} onAdd={setAddingTrack} />
            </div>}
            {favoriteAlbums.length > 0 && <SectionRow title={tx("Favorite albums")} items={favoriteAlbums.slice(0, 10)} onOpen={(album) => {
                const loaded = library.albums.find((a) => a.name === album.name);
                if (loaded) openCollection("album", album.name);else
                playFrom(album.tracks, 0);
              }} />}
            {playlists.length > 0 && <div className="sur-section">
              <div className="sur-section-title"><h2>{tx("Made by you")}</h2></div>
              <div className="sur-sources">{playlists.slice(0, 6).map((playlist) => <button className="sur-source" key={playlist.id}
                  onClick={() => {setActivePlaylist(playlist);setView("playlists");}}><ListMusic size={22} />
                <span className="t">{playlist.name}</span><span className="a">{playlist.tracks.length}{" "}{tx("songs")}</span></button>)}</div>
            </div>}
            <div className="sur-section">
              <div className="sur-section-title"><h2>{tx("Start listening")}</h2></div>
              <div className="sur-sources">
                {[
                  { icon: FolderPlus, name: "My music", music: "Whatever you own", keep: "Yours to keep", go: importLocal },
                  { icon: RadioTower, name: "Tamil Radio", music: "Current hits, live", keep: "Listen only", go: () => setView("radio") }].
                  map((s) =>
                  <button className="sur-source" key={s.name} onClick={s.go}>
                    <s.icon size={18} />
                    <p className="t">{s.name}</p>
                    <p className="a">{s.music}</p>
                    <span className="sur-badge">{s.keep}</span>
                  </button>
                  )}
              </div>
              <p className="sur-note">{tx("Add your song files once and listen from your device library. Radio stations stream live; the music and any advertisements come from the station.")}


                </p>
            </div>
            {!isEmpty &&
              <>
                <SectionRow title={tx("Albums")} items={library.albums.slice(0, 12)} onOpen={(c) => openCollection("album", c.name)} />
                <SectionRow title={tx("Music Directors")} items={library.directors.slice(0, 12)} round onOpen={(c) => openCollection("director", c.name)} />
                <SectionRow title={tx("Genres")} items={library.genres.slice(0, 12)} onOpen={(c) => openCollection("genre", c.name)} />
              </>
              }
          </>
            }

        {["albums", "directors", "actors", "genres"].includes(view) && (
            activeCollection ?
            <>
              <button className="sur-back" onClick={() => setSelected(null)}>
                <ArrowLeft size={14} />{" "}{tx("Back")}
              </button>
              <div className="sur-collection-head">
                <div className="sur-collection-art">
                  <Cover
                    src={activeCollection.cover}
                    seed={activeCollection.name}
                    size={34}
                    lookup={selected.kind === "album" ?
                    { album: activeCollection.name, artist: activeCollection.subtitle } :
                    null} />

                </div>
                <div>
                  <h1 className="sur-heading sur-display">{activeCollection.name}</h1>
                  <p className="sur-subtext">{activeCollection.subtitle} · {activeCollection.count}{" "}{tx("songs")}</p>
                </div>
              </div>
              {activeCollection.tracks.length === 0 ?
              <>
                  <p className="sur-empty" style={{ padding: "6px 0" }}>{tx("Nothing by")}{" "}
                  {activeCollection.name}{" "}{tx("in your library yet.")}
                </p>
                  <div className="sur-actions">
                    <button
                    className="sur-btn"
                    onClick={() => {
                      setDiscoverQuery(activeCollection.name);
                      setView("discover");
                      runDiscover(activeCollection.name, "all", freeOnly);
                    }}>

                      <Globe size={16} />{" "}{tx("Look in Discover")}
                  </button>
                  </div>
                </> :

              <>
                  <div className="sur-actions">
                    <button className="sur-btn primary" onClick={() => playFrom(activeCollection.tracks, 0)}>
                      <Play size={16} />{" "}{tx("Play all")}
                  </button>
                    <button
                    className="sur-btn"
                    onClick={() => {
                      setShuffle(true);
                      playFrom(activeCollection.tracks, Math.floor(Math.random() * activeCollection.tracks.length));
                    }}>

                      <Shuffle size={16} />{" "}{tx("Shuffle")}
                  </button>
                  </div>
                  <TrackList
                  tracks={activeCollection.tracks}
                  onPlay={(idx) => playFrom(activeCollection.tracks, idx)}
                  currentId={current?.id}
                  isPlaying={isPlaying}
                  liked={liked}
                  onToggleLike={toggleLike}
                  onAdd={setAddingTrack} />

                </>
              }
            </> :

            <>
              <h1 className="sur-heading sur-display">
                {tx(view === "albums" ? "Albums" :
                view === "directors" ? "Music Directors" :
                view === "actors" ? "Actors" : "Genres")}
              </h1>
              <p className="sur-subtext">
                {tx(view === "directors" || view === "actors" ?
                `${library[view].length} in your library` :
                `${collectionsFor[view].length} in your library`)}
              </p>
              {isEmpty && view !== "directors" && view !== "actors" ?
              <p className="sur-empty">{tx("Nothing here yet — add your music folder from Home.")}</p> :

              <CollectionGrid
                items={collectionsFor[view]}
                round={view === "directors" || view === "actors"}
                icon={view === "albums" ? Disc3 : view === "genres" ? Tags : UserRound}
                onOpen={(c) => openCollection(c.kind, c.name)} />

              }
            </>)

            }

        {view === "search" &&
            <>
            <h1 className="sur-heading sur-display">{tx("Search")}</h1>
            {query.trim() === "" &&
              <p className="sur-empty">{tx("Find a station, a song or an artist. Explore the online catalogue for more music.")}</p>
              }
            <button className="sur-btn" onClick={() => setView("online")}><Globe size={16} />{" "}{tx("Search online songs")}</button>
            {searchedStations.length > 0 && <section className="rg-radio-section" aria-label={tx("Station search results")}>
              <h2>{tx("Radio stations")}</h2><StationGrid stations={searchedStations} {...stationProps} />
            </section>}
            {query.trim() !== "" && searchResults.total === 0 && !searchedStations.length &&
              <p className="sur-empty">{tx("No results for “")}{query}”.</p>
              }

            {searchResults.tracks.length > 0 &&
              <>
                <p className="sur-chips-label">{tx("Songs in your library (")}{searchResults.tracks.length})</p>
                <TrackList
                  tracks={searchResults.tracks}
                  onPlay={(idx) => playFrom(searchResults.tracks, idx)}
                  currentId={current?.id}
                  isPlaying={isPlaying}
                  liked={liked}
                  onToggleLike={toggleLike}
                  onAdd={setAddingTrack} />

              </>
              }

            {[["Music Directors", searchResults.directors, "director"],
              ["Actors", searchResults.actors, "actor"]].map(([label, names, kind]) =>
              names.length > 0 ?
              <React.Fragment key={kind}>
                  <p className="sur-chips-label">{tx(label)} ({names.length})</p>
                  <div className="sur-chips" style={{ marginBottom: 20 }}>
                    {names.map((name) =>
                  <button key={name} className="sur-chip" onClick={() => openCollection(kind, name)}>
                        {name}
                      </button>
                  )}
                  </div>
                </React.Fragment> :
              null
              )}
          </>
            }

        {view === "discover" &&
            <>
            <h1 className="sur-heading sur-display">{tx("Discover")}</h1>
            <p className="sur-subtext">{tx("Free Tamil audio hosted publicly on the Internet Archive.")}</p>
            <div className="sur-actions">
              <div className="sur-searchwrap">
                <Search size={15} />
                <input
                    placeholder={tx("Try a singer, film, or music director")}
                    value={discoverQuery}
                    onChange={(e) => setDiscoverQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && runDiscover(discoverQuery, discoverCategory, freeOnly)} />

              </div>
              <button className="sur-btn" onClick={() => runDiscover(discoverQuery, discoverCategory, freeOnly)} disabled={discoverBusy}>
                {discoverBusy ? <Loader2 size={16} className="sur-spin-icon" /> : <Search size={16} />}{" "}{tx("Search")}
                </button>
              <button
                  className={`sur-btn ${freeOnly ? "primary" : "warn"}`}
                  onClick={() => setFreeOnly((v) => !v)}
                  title={tx("Only items carrying an explicit Creative Commons or public-domain licence")}>

                {freeOnly ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
                {tx(freeOnly ? "Free-licensed only" : "Unverified uploads")}
              </button>
            </div>
            <div className="sur-chips">
              {CATEGORIES.map((c) =>
                <button
                  key={c.id}
                  className={`sur-chip ${discoverCategory === c.id ? "active" : ""}`}
                  onClick={() => setDiscoverCategory(c.id)}>

                  {tx(c.label)}
                </button>
                )}
            </div>
            <p className="sur-chips-label">{tx("Search by actor")}</p>
            <div className="sur-chips">
              {ACTOR_NAMES.map((name) =>
                <button
                  key={name}
                  className={`sur-chip ${discoverQuery === name ? "active" : ""}`}
                  onClick={() => {setDiscoverQuery(name);runDiscover(name, discoverCategory, freeOnly);}}>

                  {name}
                </button>
                )}
            </div>
            <p className="sur-chips-label">{tx("By era")}</p>
            <div className="sur-chips">
              {["1980s", "1990s", "2000s", "2010s"].map((era) =>
                <button
                  key={era}
                  className={`sur-chip ${discoverQuery === era ? "active" : ""}`}
                  onClick={() => {setDiscoverQuery(era);runDiscover(era, discoverCategory, freeOnly);}}>

                  {era}
                </button>
                )}
            </div>
            <p className={`sur-note ${freeOnly ? "" : "sur-warn"}`}>
              {tx(freeOnly ?
                "Showing only uploads with an explicit Creative Commons or public-domain licence — safe to keep and share. Commercial film music is licensed, so film albums, BGM and OST are almost empty here." :
                "Warning: these are unverified user uploads. Most commercial Tamil film music on archive.org was posted without permission — playing or sharing it carries the copyright risk you asked to avoid. Switch back to “Free-licensed only”.")}
            </p>
            {discoverBusy && !discoverResults.length && <p className="sur-progress">{tx("Searching…")}</p>}
            {!discoverBusy && !discoverResults.length && hiddenByLicence > 0 &&
              <div className="sur-empty">
                <p>{tx("Nothing free-licensed matches, but")}{" "}
                  <strong>{hiddenByLicence}</strong>{" "}{tx("unverified upload")}
                  {tx(hiddenByLicence === 1 ? "" : "s")}{" "}{tx("do.")}
                </p>
                <p className="sur-note" style={{ margin: "8px 0 0" }}>{tx("Those are commercial recordings posted without a licence — the copyright risk you asked to avoid.")}


                </p>
                <button className="sur-btn warn" style={{ marginTop: 12 }} onClick={() => setFreeOnly(false)}>
                  <ShieldAlert size={16} />{" "}{tx("Show them anyway")}
                </button>
              </div>
              }
            {!discoverBusy && !discoverResults.length && hiddenByLicence === 0 &&
              <p className="sur-empty">{tx("No results — try another category or search.")}</p>
              }
            <CollectionGrid
                items={discoverResults.map((r) => ({ ...r, subtitle: r.licence || r.creator || r.genre }))}
                icon={Disc3}
                onOpen={openArchiveItem} />

          </>
            }

        {view === "radio" && <RadioHome stations={visibleStations} favorites={favoriteStations} recent={recentStations}
            hero={heroStation} {...stationProps} query={radioQuery} onQuery={value => {setRadioQuery(value);if (value.trim()) setRadioCategory("all");}}
            category={radioCategory} onCategory={setRadioCategory} sort={radioSort} onSort={setRadioSort}
            onlyFavorites={radioOnlyFavorites} onOnlyFavorites={setRadioOnlyFavorites} layout={preferences.radioLayout} onLayout={radioLayout => updatePreferences({ radioLayout })} onResetFilters={resetRadioFilters}
            busy={radioBusy} message={radioMessage} onRefresh={() => runRadio("")} onOnline={() => setView("online")} />}

        {view === "online" && <OnlineMusic initialQuery={query} current={current} isPlaying={isPlaying} onPause={() => setIsPlaying(false)}
            onRadio={openRadioFor}
            onPlay={(songs, index) => {addTracks(songs);playFrom(songs, index);}} />}

        {view === "server" &&
            <>
            <h1 className="sur-heading sur-display">{tx("My Server")}</h1>
            <p className="sur-subtext">{tx("Your own library, streamed from your own machine — no ads, no licence filter, every device.")}

              </p>

            {!server ?
              <>
                <div className="sur-actions" style={{ flexWrap: "wrap" }}>
                  <div className="sur-searchwrap">
                    <Server size={15} />
                    <input
                      placeholder={tx("https://music.example.com")}
                      value={serverForm.url}
                      onChange={(e) => setServerForm({ ...serverForm, url: e.target.value })} />

                  </div>
                  <div className="sur-searchwrap">
                    <UserRound size={15} />
                    <input
                      placeholder={tx("Username")}
                      autoComplete="username"
                      value={serverForm.user}
                      onChange={(e) => setServerForm({ ...serverForm, user: e.target.value })} />

                  </div>
                  <div className="sur-searchwrap">
                    <KeyRound size={15} />
                    <input
                      type="password"
                      placeholder={tx("Password")}
                      autoComplete="current-password"
                      value={serverForm.password}
                      onChange={(e) => setServerForm({ ...serverForm, password: e.target.value })}
                      onKeyDown={(e) => e.key === "Enter" && connectServer()} />

                  </div>
                  <button
                    className="sur-btn primary"
                    disabled={serverBusy || !serverForm.url.trim() || !serverForm.user.trim()}
                    onClick={connectServer}>

                    {serverBusy ? <Loader2 size={16} className="sur-spin-icon" /> : <ShieldCheck size={16} />}{" "}{tx("Connect")}
                  </button>
                </div>
                <p className="sur-note">{tx("Works with any Subsonic-compatible server —")}{" "}
                  <strong>{tx("Navidrome")}</strong>{tx(", Airsonic, Gonic, or Jellyfin with its Subsonic plugin. Point it at a folder of music you own and it becomes your private, ad-free catalogue.")}


                </p>
                <p className="sur-note">{tx("Your password is hashed with a random salt before anything is stored, so only the salted token is kept on this device — never the password itself.")}


                </p>
              </> :

              <>
                <div className="sur-actions">
                  <div className="sur-searchwrap">
                    <Search size={15} />
                    <input
                      placeholder={tx("Search your library")}
                      value={serverQuery}
                      onChange={(e) => setServerQuery(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && runServer(server, serverQuery)} />

                  </div>
                  <button className="sur-btn" onClick={() => runServer(server, serverQuery)} disabled={serverBusy}>
                    {serverBusy ? <Loader2 size={16} className="sur-spin-icon" /> : <Search size={16} />}{" "}{tx("Search")}
                  </button>
                  <button className="sur-btn" onClick={disconnectServer}>
                    <LogOut size={16} />{" "}{tx("Sign out")}
                  </button>
                </div>
                <p className="sur-note">{tx("Connected to")}{" "}
                  <strong>{server.url}</strong>{" "}{tx("as")}{" "}{server.user}.
                </p>
                {serverBusy && !serverAlbums.length && <p className="sur-progress">{tx("Loading albums…")}</p>}
                {!serverBusy && !serverAlbums.length &&
                <p className="sur-empty">{tx("No albums found on the server.")}</p>
                }
                <CollectionGrid items={serverAlbums} icon={Disc3} onOpen={openServerAlbum} />
              </>
              }
          </>
            }

        {view === "podcasts" &&
            <>
            {openShow ?
              <>
                <button className="sur-btn" onClick={() => setOpenShow(null)}>
                  <ArrowLeft size={16} />{" "}{tx("Podcasts")}
                </button>
                <h1 className="sur-heading sur-display" style={{ marginTop: 16 }}>{openShow.title}</h1>
                <p className="sur-subtext">{openShow.episodes.length}{" "}{tx("episodes")}</p>
                <div className="sur-actions">
                  <button className="sur-btn primary" onClick={() => playFrom(openShow.episodes, 0)} disabled={!openShow.episodes.length}>
                    <Play size={16} />{" "}{tx("Play latest")}
                  </button>
                  <button className="sur-btn" onClick={() => togglePodcastSub(openShow)}>
                    {isSubscribed(podcastSubs, openShow.feed) ? <Trash2 size={16} /> : <Plus size={16} />}
                    {tx(isSubscribed(podcastSubs, openShow.feed) ? " Unfollow" : " Follow")}
                  </button>
                </div>
                <TrackList
                  tracks={openShow.episodes}
                  onPlay={(idx) => playFrom(openShow.episodes, idx)}
                  currentId={current?.id}
                  isPlaying={isPlaying}
                  liked={liked}
                  onToggleLike={toggleLike}
                  onAdd={setAddingTrack} />

              </> :

              <>
                <h1 className="sur-heading sur-display">{tx("Podcasts")}</h1>
                <p className="sur-subtext">{tx("Open RSS feeds — no account, no platform ads.")}</p>
                <div className="sur-actions">
                  <div className="sur-searchwrap">
                    <Rss size={15} />
                    <input
                      placeholder={tx("Paste a podcast RSS feed URL, or search by name")}
                      value={podcastQuery}
                      onChange={(e) => setPodcastQuery(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && runPodcastSearch(podcastQuery)} />

                  </div>
                  <button className="sur-btn" onClick={() => runPodcastSearch(podcastQuery)} disabled={podcastBusy}>
                    {podcastBusy ? <Loader2 size={16} className="sur-spin-icon" /> : <Search size={16} />}{" "}{tx("Open")}
                  </button>
                </div>
                <p className="sur-note">{tx("Podcasts publish an open RSS feed so any app can read it — there is no licence to buy and no ad to skip. Search by name, or paste a feed URL directly if you have one.")}


                </p>

                {podcastSubs.length > 0 &&
                <SectionRow
                  title={tx("Following")}
                  items={podcastSubs.map((s) => ({ ...s, kind: "podcast", name: s.title, cover: s.image, subtitle: "Followed" }))}
                  onOpen={openPodcast} />

                }

                {podcastResults.length > 0 &&
                <SectionRow
                  title={tx("Search results")}
                  items={podcastResults.map((s) => ({ ...s, kind: "podcast", name: s.title, cover: s.image, subtitle: s.note }))}
                  onOpen={openPodcast} />

                }

                <SectionRow
                  title={tx("Tamil podcasts to start with")}
                  items={CURATED_PODCASTS.map((s) => ({ ...s, kind: "podcast", name: s.title, cover: null, subtitle: s.note }))}
                  onOpen={openPodcast} />

              </>
              }
          </>
            }

        {view === "queue" &&
            <>
            <h1 className="sur-heading sur-display">{tx("Up Next")}</h1>
            {queue.length > 0 && <div className="sur-actions">
              <button className="sur-btn" onClick={saveQueuePlaylist}><ListMusic size={16} />{" "}{tx("Save as playlist")}</button>
              <button className="sur-btn" onClick={clearQueue}><Trash2 size={16} />{" "}{tx("Clear queue")}</button>
            </div>}
            <p className="sur-subtext">
              {tx(queue.length ? `${queue.length} in queue${shuffle ? " · shuffling" : ""}` : "Nothing queued.")}
            </p>
            {queue.length > 0 &&
              <TrackList
                tracks={displayQueue}
                onMove={moveQueue}
                onPlay={(idx) => playFrom(displayQueue, idx)}
                currentId={current?.id}
                isPlaying={isPlaying}
                liked={liked}
                onToggleLike={toggleLike}
                onAdd={setAddingTrack}
                onRemove={removeFromQueue} />

              }
          </>
            }

        {view === "playlists" && (
            activePlaylist ?
            <>
              <button className="sur-back" onClick={() => setActivePlaylist(null)}>
                <ArrowLeft size={14} />{" "}{tx("Playlists")}
              </button>
              <h1 className="sur-heading sur-display">{activePlaylist.name}</h1>
              <p className="sur-subtext">{activePlaylist.tracks.length}{" "}{tx("songs")}</p>
              <div className="sur-actions">
                <button className="sur-btn" onClick={() => sharePlaylist(activePlaylist)}>
                  <Share2 size={16} />{" "}{tx("Share as file")}
                </button>
              </div>
              {activePlaylist.tracks.length === 0 ?
              <p className="sur-empty">{tx("Empty — use the + on any song to add it here.")}</p> :

              <TrackList
                tracks={playlistTracks}
                onPlay={(idx) => playFrom(playlistTracks, idx)}
                currentId={current?.id}
                isPlaying={isPlaying}
                liked={liked}
                onToggleLike={toggleLike}
                onRemove={(idx) => {
                  const updated = removeFromPlaylist(playlists, activePlaylist.id, activePlaylist.tracks[idx].id);
                  setPlaylists(updated);
                  setActivePlaylist(updated.find((p) => p.id === activePlaylist.id));
                }} />

              }
            </> :

            <>
              <h1 className="sur-heading sur-display">{tx("Playlists")}</h1>
              <p className="sur-subtext">{tx("Saved on this device.")}</p>
              <div className="sur-actions">
                <div className="sur-searchwrap">
                  <ListMusic size={15} />
                  <input
                    placeholder={tx("New playlist name")}
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newPlaylistName.trim()) {
                        setPlaylists(createPlaylist(playlists, newPlaylistName));
                        setNewPlaylistName("");
                      }
                    }} />

                </div>
                <button
                  className="sur-btn primary"
                  disabled={!newPlaylistName.trim()}
                  onClick={() => {setPlaylists(createPlaylist(playlists, newPlaylistName));setNewPlaylistName("");}}>

                  <Plus size={16} />{" "}{tx("Create")}
                </button>
                <button className="sur-btn" onClick={importPlaylist}>
                  <Download size={16} />{" "}{tx("Import shared playlist")}
                </button>
              </div>
              <p className="sur-note">{tx("Playlists live on this device only. “Share as file” exports the streamable tracks so a friend can import them — your own files stay out, since only you have those.")}


              </p>
              {playlists.length === 0 && <p className="sur-empty">{tx("No playlists yet.")}</p>}
              <div className="sur-list">
                {playlists.map((p) =>
                <div key={p.id} className="sur-row-item" onClick={() => setActivePlaylist(p)}>
                    <div className="sur-idx"><ListMusic size={15} /></div>
                    <div className="sur-thumb"><Cover src={p.tracks[0]?.cover} seed={p.name} size={14} /></div>
                    <div className="sur-meta">
                      <p className="t">{p.name}</p>
                      <p className="a">{p.tracks.length}{" "}{tx("songs")}</p>
                    </div>
                    <button
                    className="sur-heart"
                    title={tx("Delete playlist")}
                    onClick={(e) => {e.stopPropagation();setPlaylists(deletePlaylist(playlists, p.id));}}>

                      <Trash2 size={15} />
                    </button>
                    <span className="sur-dur" />
                  </div>
                )}
              </div>
            </>)

            }

        {view === "liked" && <div className="rg-favorites-page">
          <p className="rg-eyebrow">{tx("THE ONES YOU COME BACK TO")}</p>
          <h1 className="sur-heading sur-display">{tx("Your favourites")}</h1>
          <p className="sur-subtext">{tx("A familiar station. A song you love. All right here.")}</p>
          {favoriteStations.length > 0 ? <FavoriteStations title={tx("Radio stations")} stations={favoriteStations} {...stationProps} /> :
              <div className="rg-empty"><Heart size={30} /><p>{tx("Save a station with its heart button.")}<br />{tx("Your favourites will be waiting here.")}</p>
              <button className="sur-btn primary" onClick={() => setView("radio")}>{tx("Find stations")}</button></div>}
          {favoriteSongs.length > 0 && <><h2>{tx("Songs")}</h2>
            <div className="sur-actions"><button className="sur-btn primary" onClick={() => playPersonalMix(personalFavorites)} disabled={libraryLoading || !personalFavorites.length}>
              <Play size={17} />{tx("Play my favourites")}</button>
              <button className="sur-btn" onClick={() => setView("for-you")}>{tx("Song order & keep playing")}</button></div><TrackList tracks={favoriteSongs}
                onPlay={(idx) => playFrom(favoriteSongs, idx)} currentId={current?.id} isPlaying={isPlaying}
                liked={liked} onToggleLike={toggleLike} onAdd={setAddingTrack} /></>}
        </div>}
      </main>

      {addingTrack &&
          <div className="sur-sheet" onClick={() => setAddingTrack(null)}>
          <div className="sur-sheet-inner" onClick={(e) => e.stopPropagation()}>
            <h3>{tx("Add “")}{addingTrack.title}{tx("” to…")}</h3>
            {playlists.length === 0 && <p className="sur-note">{tx("No playlists yet — create one first.")}</p>}
            {playlists.map((p) =>
              <button
                key={p.id}
                className="sur-sheet-item"
                onClick={() => {setPlaylists(addToPlaylist(playlists, p.id, addingTrack));setAddingTrack(null);}}>

                <ListMusic size={15} /> {p.name} <span className="sur-dur">{p.tracks.length}</span>
              </button>
              )}
            <button
                className="sur-sheet-item"
                onClick={() => {
                  const updated = createPlaylist(playlists, newPlaylistName.trim() || `Playlist ${playlists.length + 1}`);
                  setPlaylists(addToPlaylist(updated, updated[updated.length - 1].id, addingTrack));
                  setNewPlaylistName("");
                  setAddingTrack(null);
                }}>

              <Plus size={15} />{" "}{tx("New playlist")}
              </button>
          </div>
        </div>
          }

      {nowOpen && current &&
          <div className="sur-now" ref={nowDialog} role="dialog" aria-modal="true" aria-label={tx(current.live ? "Radio now playing" : "Now playing")}
          style={tint ? { "--np-h": Math.round(tint.h) } : undefined}>
          <div className="sur-now-top">
            <button className="sur-ctrlbtn" onClick={() => setNowOpen(false)} title={tx("Close")}>
              <ChevronDown size={22} />
            </button>
            <span className="label">{tx(current.live ? <RadioStatus playback={radioPlayback} /> : "Now playing")}</span>
            <button
                className={`sur-heart ${liked.has(current.id) ? "liked" : ""}`}
                aria-label={tx(liked.has(current.id) ? "Remove from favourites" : "Add to favourites")}
                aria-pressed={liked.has(current.id)}
                onClick={() => toggleLike(current.id)}>

              <Heart size={19} fill={liked.has(current.id) ? "currentColor" : "none"} />
            </button>
          </div>

          <div className="sur-now-body">
            <div className="sur-now-art">
              {current.live ? <StationArtwork key={current.id} station={current} large playing={radioPlayback.phase === "live"} /> : <Cover
                  src={current.cover}
                  seed={current.album || current.title}
                  size={64}
                  lookup={{ album: current.album, artist: current.director }} />
                }
            </div>

            <div className="sur-now-side">
              <div className="rg-immersive-heading"><ListeningPulse active={current.live ? radioPlayback.phase === "live" : isPlaying && audioPlaying && !buffering} />
                <span className="rg-eyebrow">{tx(current.live ? "YOUR RADIO MOMENT" : "YOUR MUSIC MOMENT")}</span></div>
              <h2 className="sur-now-title sur-display">{current.live && radioSong ? radioSong.title : current.title}</h2>
              <p className="sur-now-artist">{current.live && radioSong ? current.title : current.artist}</p>
              {current.live && radioSong?.artist && <p className="sur-now-artist">{radioSong.artist}</p>}
              {current.live && radioSong?.film && <p className="sur-now-artist">{tx("Film:")} {radioSong.film}</p>}
              {current.live && !radioSong && radioPlayback.phase === "live" && <p className="rg-song-unavailable">{tx("Song details aren’t shared by this station right now.")}</p>}
              {current.live && <button className="rg-now-share" onClick={() => setSharingStation(current)}><Share2 size={16} />{tx("Share station")}</button>}
              {current.album && current.album !== current.title &&
                <p className="sur-now-album">
                  {tx(current.live ? `Live radio · ${radioQuality(current)}` : current.album)}
                  {tx(current.director && current.director !== "Unknown" ? ` · ${current.director}` : "")}
                </p>
                }

              {current.live ? <div className="rg-now-tabs">
                <button className={`sur-tab ${nowRadioTab === "stations" ? "active" : ""}`} aria-pressed={nowRadioTab === "stations"}
                  onClick={() => setNowRadioTab("stations")}>{tx("Stations")}</button>
                <button className={`sur-tab ${nowRadioTab === "favorites" ? "active" : ""}`} aria-pressed={nowRadioTab === "favorites"}
                  onClick={() => setNowRadioTab("favorites")}>{tx("Favourites")}</button>
              </div> : <div className="sur-now-tabs">
                <button className={`sur-tab ${nowTab === "lyrics" ? "active" : ""}`} onClick={() => setNowTab("lyrics")}>{tx("Lyrics")}

                  </button>
                <button className={`sur-tab ${nowTab === "queue" ? "active" : ""}`} onClick={() => setNowTab("queue")}>{tx("Up Next")}
                    {tx(queue.length ? ` (${queue.length})` : "")}
                </button>
              </div>}

              {tx(error && <PlaybackError message={error} unsupported={browserUnsupported} onCopyLink={copyAppLink}
                live={current.live && playbackErrorId === current.id} onRetry={retryPlayback} onChooseStation={chooseAnotherStation} />)}
              {buffering && <p className="sur-progress" role="status">{tx(radioStatus || "Buffering…")}</p>}
              {tx(notice && <p className="sur-notice" role="status">{notice}</p>)}
              {!current.live && current.source !== "podcast" && <details className="sur-track-menu rg-now-taste">
                <summary><Settings2 size={15} />{tx("Personalise this song")}</summary><div className="sur-track-menu-items">
                  {[["more", "More like this"], ["less", "Less like this"], ["hidden", "Hide from my mix"]].map(([value, label]) =>
                    <button key={value} aria-pressed={taste[current.id] === value} onClick={(event) => {
                      updateTaste(current.id, taste[current.id] === value ? null : value);event.currentTarget.closest("details").open = false;
                    }}>{tx(label)}</button>)}
                </div></details>}
              <div className="sur-now-panel">
                {current.live ? <>
                  <StationList stations={nowRadioTab === "favorites" ? favoriteStations : radioChoices} {...stationProps} />
                  {nowRadioTab === "favorites" && !favoriteStations.length && <p className="sur-note">{tx("Tap a station’s heart to save it here.")}</p>}
                </> : nowTab === "lyrics" ?
                  <LyricsPanel
                    lyrics={lyrics}
                    busy={lyricsBusy}
                    active={activeLyric}
                    live={current.live}
                    onSeek={(t) => {
                      if (audioRef.current) audioRef.current.currentTime = t;
                      setCurrentTime(t);
                    }} /> :


                  <>
                  <div className="sur-actions">
                    <button className="sur-btn" onClick={saveQueuePlaylist}>{tx("Save as playlist")}</button>
                    <button className="sur-btn" onClick={() => {clearQueue();setNowOpen(false);}}>{tx("Clear queue")}</button>
                  </div>
                  <TrackList
                      tracks={displayQueue}
                      onMove={moveQueue}
                      onRemove={removeFromQueue}
                      onPlay={(idx) => playFrom(displayQueue, idx)}
                      currentId={current.id}
                      isPlaying={isPlaying}
                      liked={liked}
                      onToggleLike={toggleLike}
                      onAdd={setAddingTrack} />

                  </>
                  }
              </div>
            </div>
          </div>

          <div className="sur-now-bottom">
            {favoriteFeedback && <FavoriteFeedback feedback={favoriteFeedback} onUndo={undoFavoriteRemoval} onDismiss={dismissFavoriteFeedback} />}
            <SleepTimer minutes={sleepMinutes} left={sleepLeft} onChange={setSleepMinutes} />
            {current.live ? <p className={`rg-radio-status ${radioPlayback.phase === "live" ? "is-playing" : ""}`} role="status">
              <RadioStatus playback={radioPlayback} />
            </p> : <div className="sur-now-seek">
              <span>{tx(current.live ? "LIVE" : fmtTime(currentTime))}</span>
              <input
                  type="range"
                  min={0}
                  max={duration || 0}
                  value={currentTime}
                  onChange={(e) => {
                    const t = Number(e.target.value);
                    setCurrentTime(t);
                    if (audioRef.current) audioRef.current.currentTime = t;
                  }}
                  disabled={current.live} />

              <span>{current.live ? "●" : fmtTime(duration)}</span>
            </div>}
            <div className="sur-now-controls">
              {!current.live && <button className={`sur-ctrlbtn ${shuffle ? "on" : ""}`} onClick={() => setShuffle((s) => !s)} title={tx("Shuffle")}>
                <Shuffle size={18} />
              </button>}
              <button className="sur-ctrlbtn" aria-label={tx(current?.live ? "Previous station" : "Previous song")} onClick={prev}><SkipBack size={24} fill="currentColor" /></button>
              <button className="sur-playbtn" aria-label={tx(isPlaying ? "Pause" : "Play")} onClick={togglePlay}>
                {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" style={{ marginLeft: 3 }} />}
              </button>
              <button className="sur-ctrlbtn" aria-label={tx(current?.live ? "Next station" : "Next song")} onClick={next}><SkipForward size={24} fill="currentColor" /></button>
              {!current.live && <button
                  className={`sur-ctrlbtn ${repeat !== "off" ? "on" : ""}`}
                  onClick={() => setRepeat((r) => r === "off" ? "all" : r === "all" ? "one" : "off")}
                  title={tx("Repeat: {v0}", { v0: repeat })}>

                {repeat === "one" ? <Repeat1 size={18} /> : <Repeat size={18} />}
              </button>}
            </div>
          </div>
        </div>
          }

      {sharingStation && <ShareStationDialog key={sharingStation.id} station={sharingStation} onClose={() => setSharingStation(null)} />}

      {current && <div className={`sur-player ${current.live ? "sur-player-radio" : ""}`} inert={nowOpen ? "" : undefined}>        <div className="sur-np">
          {current ?
              <>
              <div className="sur-vinyl-wrap" onClick={() => setNowOpen(true)} title={tx("Open now playing")}>
                <div className={`sur-vinyl-glow ${isPlaying && audioPlaying && !buffering ? "on" : ""}`} />
                <div className={`sur-vinyl ${isPlaying && audioPlaying && !buffering ? "spin" : ""}`}>
                  <Cover
                      src={current.cover}
                      seed={current.album || current.title}
                      size={16}
                      lookup={{ album: current.album, artist: current.director }} />

                </div>
              </div>
              <button className="sur-np-meta" aria-label={tx("Open now playing")} onClick={() => setNowOpen(true)}>
                <span className="t">{current.title}</span>
                <span className="a">{current.live ? <><RadioStatus playback={radioPlayback} />{radioSong && <span className="rg-mini-song"> · {radioSong.title}</span>}</> : current.artist}</span>
              </button>
              <button className="sur-ctrlbtn" onClick={() => setNowOpen(true)} title={tx("Open now playing")}>
                <ChevronUp size={16} />
              </button>
              <button className={`sur-heart ${liked.has(current.id) ? "liked" : ""}`} onClick={() => toggleLike(current.id)}
                aria-label={tx(liked.has(current.id) ? "Remove from favourites" : "Add to favourites")} aria-pressed={liked.has(current.id)}>
                <Heart size={16} fill={liked.has(current.id) ? "currentColor" : "none"} />
              </button>
            </> :

              <p className="sur-noqueue">{tx("Nothing playing yet")}</p>
              }
        </div>

        <div className="sur-center">
          <div className="sur-controls">
            {!current?.live && <button
                  className={`sur-ctrlbtn ${shuffle ? "on" : ""}`}
                  onClick={() => setShuffle((s) => !s)}
                  title={tx(shuffle ? "Shuffle on" : "Shuffle off")}>

              <Shuffle size={15} />
            </button>}
            <button className="sur-ctrlbtn" aria-label={tx(current?.live ? "Previous station" : "Previous song")} onClick={prev} disabled={!current}><SkipBack size={17} fill="currentColor" /></button>
            <button className="sur-playbtn" aria-label={tx(isPlaying ? "Pause" : "Play")} onClick={togglePlay} disabled={!current}>
              {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" style={{ marginLeft: 2 }} />}
            </button>
            <button className="sur-ctrlbtn rg-mini-next" aria-label={tx(current?.live ? "Next station" : "Next song")} onClick={next} disabled={!current}><SkipForward size={17} fill="currentColor" /></button>
            {!current?.live && <button
                  className={`sur-ctrlbtn ${repeat !== "off" ? "on" : ""}`}
                  onClick={() => setRepeat((r) => r === "off" ? "all" : r === "all" ? "one" : "off")}
                  title={tx("Repeat: {v0}", { v0: repeat })}>

              {repeat === "one" ? <Repeat1 size={15} /> : <Repeat size={15} />}
            </button>}
          </div>
          {!current?.live && <div className="sur-seek">
            <span>{tx(current?.live ? "LIVE" : fmtTime(currentTime))}</span>
            <input
                  type="range"
                  min={0}
                  max={duration || 0}
                  value={currentTime}
                  onChange={(e) => {
                    const t = Number(e.target.value);
                    setCurrentTime(t);
                    if (audioRef.current) audioRef.current.currentTime = t;
                  }}
                  disabled={!current || current.live} />

            <span>{current?.live ? "●" : fmtTime(duration)}</span>
          </div>}
        </div>

        <div className="sur-right">
          <button
                className={`sur-ctrlbtn ${sleepLeft ? "on" : ""}`}
                title={tx(sleepLeft ? `Sleep in ${fmtTime(sleepLeft)}` : "Sleep timer")}
                onClick={() => setNowOpen(true)}>

            <Moon size={15} />
          </button>
          {sleepLeft > 0 && <span className="sur-sleep">{fmtTime(sleepLeft)}</span>}
          {volume === 0 ? <VolumeX size={16} color="var(--muted)" /> : <Volume2 size={16} color="var(--muted)" />}
          <input type="range" aria-label={tx("Volume")} min={0} max={1} step={0.01} value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
        </div>
      </div>}
      {!nowOpen && favoriteFeedback && <FavoriteFeedback feedback={favoriteFeedback} onUndo={undoFavoriteRemoval} onDismiss={dismissFavoriteFeedback} />}
      <nav className="sur-bottomnav" aria-label={tx("Main navigation")} inert={nowOpen ? "" : undefined}>
        {NAV_ITEMS.map(([label, target, Icon]) =>
            <button key={target} className={`sur-navbtn ${view === target || target === "library" && !["for-you", "radio", "liked", "search", "preferences"].includes(view) ? "active" : ""}`}
            aria-current={view === target ? "page" : undefined}
            onClick={() => {setView(target);setSelected(null);}}><Icon size={20} /><span>{tx(label)}</span></button>)}
      </nav>
    </div>
    </TrackActions.Provider>
    </I18nProvider>);

}

function LyricsPanel({ lyrics, busy, active, live, onSeek }) {
  const { t: tx } = useI18n();
  const activeRef = useRef(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [active]);

  if (live) return <p className="sur-lyrics-note">{tx("Live radio doesn't carry lyrics.")}</p>;
  if (busy) return <p className="sur-lyrics-note">{tx("Looking for lyrics…")}</p>;
  if (!lyrics) return <p className="sur-lyrics-note">{tx("No lyrics found for this track.")}</p>;

  if (!lyrics.synced.length) {
    return (
      <div className="sur-lyrics">
        {lyrics.plain.split("\n").map((line, i) =>
        <span className="sur-lyric plain" key={i}>{line || "\u00a0"}</span>
        )}
      </div>);

  }

  return (
    <div className="sur-lyrics">
      {lyrics.synced.map((line, i) =>
      <button
        key={`${line.time}-${i}`}
        ref={i === active ? activeRef : null}
        className={`sur-lyric ${i === active ? "active" : ""}`}
        onClick={() => onSeek(line.time)}
        title={tx("Jump to this line")}>

          {line.text || "\u00a0"}
        </button>
      )}
    </div>);

}

function Cover({ src, seed = "", alt = "", size = 18, lookup = null }) {
  const { t: tx } = useI18n();
  const [failed, setFailed] = useState(false);
  const [found, setFound] = useState(null);

  useEffect(() => {
    // Only reach out for art when there's nothing usable to show.
    if (!lookup || src && !failed) return;
    let live = true;
    lookupCover(lookup.album, lookup.artist).then((url) => live && url && setFound(url));
    return () => {live = false;};
  }, [lookup?.album, lookup?.artist, src, failed]);

  const url = found || (failed ? null : src);
  if (url) {
    return (
      <img
        src={url}
        alt={tx(alt)}
        onError={() => setFailed(true)}
        // archive.org auto-generates a 180x45 waveform for every audio item;
        // it isn't cover art and makes every album look identical.
        onLoad={(e) => {
          const { naturalWidth: w, naturalHeight: h } = e.target;
          if (h && (h < 80 || w / h > 2)) setFailed(true);
        }} />);


  }
  return <GeneratedArt seed={seed} size={size} />;
}

// A deterministic tile so every album is visually distinct even with no artwork.
function GeneratedArt({ seed, size }) {
  const text = String(seed || "?");
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) % 360;
  const initials = text.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/).
  slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  return (
    <div
      className="sur-genart"
      style={{ background: `linear-gradient(135deg, hsl(${hash} 55% 32%), hsl(${(hash + 48) % 360} 60% 18%))` }}>

      <span style={{ fontSize: Math.max(11, size) }}>{initials}</span>
    </div>);

}

function CollectionGrid({ items, onOpen, round = false, icon = Disc3 }) {
  const { t: tx } = useI18n();
  return (
    <div className="sur-grid">
      {items.map((item) =>
      <div className={`sur-tile ${item.active ? "active" : ""}`} key={item.id || `${item.kind}:${item.name}`} role="button" tabIndex={0}
      aria-pressed={item.live ? Boolean(item.active) : undefined}
      onKeyDown={(e) => {if (["Enter", " "].includes(e.key)) {e.preventDefault();onOpen(item);}}} onClick={() => onOpen(item)}>
          <div className={`sur-tile-art ${round ? "round" : ""}`}>
            <Cover src={item.cover} seed={item.name || item.title} size={26} />
          </div>
          <p className="sur-tile-title">{item.name || item.title}</p>
          <p className="sur-tile-sub">{item.subtitle}</p>
          {item.detail && <p className="sur-tile-quality">{tx(item.active ? "Playing · " : "")}{item.detail}</p>}
        </div>
      )}
    </div>);

}

function SectionRow({ title, items, onOpen, round = false }) {
  const { t: tx } = useI18n();
  if (!items.length) return null;
  return (
    <div className="sur-section">
      <div className="sur-section-title">
        <h2>{tx(title)}</h2>
        <span className="tag">{items.length}</span>
      </div>
      <div className="sur-row">
        {items.map((item) =>
        <div className="sur-card" key={`${item.kind}:${item.name}`} role="button" tabIndex={0}
        onKeyDown={(e) => {if (["Enter", " "].includes(e.key)) {e.preventDefault();onOpen(item);}}} onClick={() => onOpen(item)}>
            <div className={`sur-tile-art ${round ? "round" : ""}`} style={{ marginBottom: 10 }}>
              <Cover src={item.cover} seed={item.name} size={24} />
            </div>
            <p className="sur-card-title">{item.name}</p>
            <p className="sur-card-artist">{item.subtitle}</p>
          </div>
        )}
      </div>
    </div>);

}

function TrackList({ tracks, onPlay, currentId, isPlaying, liked, onToggleLike, onAdd, onRemove, onMove }) {
  const { t: tx } = useI18n();
  const actions = useContext(TrackActions);
  return (
    <div className="sur-list">
      {tracks.map((t, idx) => {
        const active = currentId === t.id;
        return (
          <div key={`${t.id}:${idx}`} className={`sur-row-item ${active ? "playing" : ""}`}
          draggable={Boolean(onMove)} onDragStart={(e) => e.dataTransfer.setData("text/plain", String(idx))}
          onDragOver={(e) => {if (onMove) e.preventDefault();}}
          onDrop={(e) => {if (!onMove) return;e.preventDefault();const data = e.dataTransfer.getData("text/plain");
            if (/^\d+$/.test(data)) onMove(Number(data), idx);}}>

            <div className="sur-idx">
              {active && isPlaying ?
              <div className="sur-eq"><span /><span /><span /></div> :

              idx + 1
              }
            </div>
            <div className="sur-thumb"><Cover src={t.cover} seed={t.album || t.title} size={14} /></div>
            <div className="sur-meta">
              <button className="sur-track-title" onClick={() => onPlay(idx)} aria-label={tx("Play {v0}", { v0: t.title })}>{t.title}</button>
              <p className="a">
                {tx(t.director && t.director !== "Unknown" && t.director !== t.artist ?
                `${t.artist} · ${t.director}` :
                t.artist)}
              </p>
            </div>
            <div className="sur-rowacts">
              <button
                className={`sur-heart ${liked.has(t.id) ? "liked" : ""}`}
                aria-label={tx(liked.has(t.id) ? "Remove {station} from favourites" : "Add {station} to favourites", { station: t.title })} aria-pressed={liked.has(t.id)}
                onClick={(e) => {e.stopPropagation();onToggleLike(t.id);}}>

                <Heart size={15} fill={liked.has(t.id) ? "currentColor" : "none"} />
              </button>
              <details className="sur-track-menu">
                <summary aria-label={tx("Options for {v0}", { v0: t.title })}><MoreHorizontal size={18} /></summary>
                <div className="sur-track-menu-items">
                  <button onClick={(e) => {actions?.enqueue(t, true);e.currentTarget.closest("details").open = false;}}>{tx("Play next")}</button>
                  <button onClick={(e) => {actions?.enqueue(t);e.currentTarget.closest("details").open = false;}}>{tx("Add to queue")}</button>
                  <button onClick={(e) => {(onAdd || actions?.onAdd)?.(t);e.currentTarget.closest("details").open = false;}}>{tx("Add to playlist")}</button>
                  {isSong(t) && actions?.onTaste && <>
                    {[["more", "More like this"], ["less", "Less like this"], ["hidden", "Hide from my mix"]].map(([value, label]) =>
                    <button key={value} aria-pressed={actions.taste[t.id] === value} onClick={(event) => {
                      actions.onTaste(t.id, actions.taste[t.id] === value ? null : value);event.currentTarget.closest("details").open = false;
                    }}>{tx(label)}</button>)}
                  </>}
                  {t.source === "local" && <button onClick={(e) => {actions?.removeLocal(t);e.currentTarget.closest("details").open = false;}}>{tx("Remove from device library")}</button>}
                </div>
              </details>
              {onMove && <>
                <button className="sur-heart" aria-label={tx("Move {v0} up", { v0: t.title })} disabled={idx === 0} onClick={() => onMove(idx, idx - 1)}><ChevronUp size={15} /></button>
                <button className="sur-heart" aria-label={tx("Move {v0} down", { v0: t.title })} disabled={idx === tracks.length - 1} onClick={() => onMove(idx, idx + 1)}><ChevronDown size={15} /></button>
              </>}
              {onAdd &&
              <button className="sur-heart" title={tx("Add to playlist")} onClick={(e) => {e.stopPropagation();onAdd(t);}}>
                  <Plus size={15} />
                </button>
              }
              {onRemove &&
              <button className="sur-heart" title={tx("Remove")} onClick={(e) => {e.stopPropagation();onRemove(idx);}}>
                  <Trash2 size={14} />
                </button>
              }
            </div>
            <span className="sur-dur">{tx(t.live ? "LIVE" : t.duration ? fmtTime(t.duration) : "—")}</span>
          </div>);

      })}
    </div>);

}
