import React, { useEffect, useState } from "react";
import { Search, Heart, Music2, ArrowRight, WifiOff, X, Check } from "lucide-react";
import { useI18n } from "./I18n.jsx";
import "./listeningTools.css";

export function HomeShortcuts({ onRadio, onFavorites, onLibrary }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  return <div className="rg-home-shortcuts">
    <form className="rg-home-search" role="search" aria-label={t("Find a radio station")} onSubmit={event => { event.preventDefault(); onRadio(query.trim()); }}>
      <Search size={19} /><input type="search" aria-label={t("Search stations from home")} placeholder={t("Search stations or artists…")} value={query} onChange={event => setQuery(event.target.value)} />
      <button type="submit" aria-label={t("Find stations")}><ArrowRight size={21} /></button>
    </form>
    <div className="rg-shortcut-actions"><button className="sur-btn" onClick={onFavorites}><Heart size={16} />{t("My favourites")}</button>
      <button className="sur-btn" onClick={onLibrary}><Music2 size={16} />{t("My saved songs")}</button></div>
  </div>;
}

export function ConnectionBanner({ onSavedSongs }) {
  const { t } = useI18n();
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine !== false);
    window.addEventListener("online", update); window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  if (online) return null;
  return <aside className="rg-connection-banner" aria-label={t("Connection status")}><WifiOff size={20} />
    <div role="status"><strong>{t("You’re offline")}</strong><p>{t("Radio needs an internet connection. Songs saved on this device can still play.")}</p></div>
    <button className="sur-btn" onClick={onSavedSongs}>{t("Open saved songs")}</button></aside>;
}

export function FavoriteFeedback({ feedback, onUndo, onDismiss }) {
  const { t } = useI18n();
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!feedback || feedback.removed || paused) return;
    const timer = setTimeout(onDismiss, 4500);
    return () => clearTimeout(timer);
  }, [feedback, paused, onDismiss]);
  if (!feedback) return null;
  return <div className="rg-favorite-feedback" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
    onFocus={() => setPaused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}>
    <Check size={18} /><div role="status"><strong>{t(feedback.removed ? "Removed from favourites" : "Saved to favourites")}</strong><span>{feedback.title}</span></div>
    {feedback.removed && <button className="rg-undo-favorite" onClick={onUndo}>{t("Undo")}</button>}
    <button className="sur-ctrlbtn" aria-label={t("Dismiss favourite message")} onClick={onDismiss}><X size={18} /></button>
  </div>;
}
