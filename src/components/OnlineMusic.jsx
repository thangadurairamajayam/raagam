import { useI18n } from "./I18n.jsx";
import React, { useEffect, useRef, useState } from "react";
import { Search, Play, Pause, ArrowLeft, Loader2, Disc3, Download, Heart, ListPlus, Check, ListEnd, Headphones } from "lucide-react";
import { searchIndependentMusic, loadIndependentAlbum, independentLicence, FREE_MUSIC_GENRES, MUSIC_PUBLISHER } from "../lib/independentMusic.js";
import "./freeMusic.css";
const duration = seconds => seconds > 0 ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2,"0")}` : "";
const megabytes = bytes => `${(bytes/1024/1024).toFixed(1)} MB`;
export function MusicCredits({ song }) {
  const { t } = useI18n();
  const licence = independentLicence(song?.licenceUrl);
  if (!licence || !/^https:\/\/archive\.org\/details\/[A-Za-z0-9._-]+$/.test(song?.pageUrl || "")) return null;
  return <details className="rg-song-credits"><summary>{t("Source, credits & licence")}</summary>
    <p>{song.title} — {song.artist || song.creator}</p><p>{song.publisher || ""} · {song.licence}</p>
    <p><a href={song.pageUrl} target="_blank" rel="noreferrer">{t("Source & credits")}</a> · <a href={licence.url} target="_blank" rel="noreferrer">{t("Licence")}</a>
      {song.publisherUrl === MUSIC_PUBLISHER.url && <> · <a href={MUSIC_PUBLISHER.url} target="_blank" rel="noreferrer">{t("Publisher")}</a></>}</p>
    {song.nonCommercial && <p>{t("For personal, non-commercial listening. Keep the artist credits and licence with any copy.")}</p>}
    <p>{t("Audio is kept unchanged. Saving a song does not grant extra usage rights.")}</p>
  </details>;
}
function AlbumArt({ album, className="rg-free-art" }) {
  const [failed,setFailed] = useState(false);
  return <div className={className} aria-hidden="true">{failed ? <Disc3 /> : <img src={album.cover} alt="" loading="lazy" onError={()=>setFailed(true)} />}</div>;
}
export default function OnlineMusic({ current, isPlaying, onPlay, onPause, onFavorite, liked, onAdd, onQueue, onSave, onCancelSave, savedIds, download, onSavedSongs }) {
  const { t } = useI18n();
  const [query,setQuery] = useState(""), [genre,setGenre] = useState("all");
  const [results,setResults] = useState([]), [album,setAlbum] = useState(null), [songs,setSongs] = useState([]);
  const [busy,setBusy] = useState(false), [error,setError] = useState("");
  const [page,setPage] = useState(1), [hasMore,setHasMore] = useState(false);
  const request = useRef(0), activeRequest = useRef(null), lastSearch = useRef({query:"",genre:"all"});
  const albumHeading = useRef(null), resultsHeading = useRef(null);
  useEffect(()=>{search("","all");return ()=>{request.current++;activeRequest.current?.abort();};},[]);
  function startRequest() {
    const id=++request.current;activeRequest.current?.abort();
    const controller=new AbortController();activeRequest.current=controller;
    return {id,controller,timeout:setTimeout(()=>controller.abort(),20000)};
  }
  async function search(term=query,nextGenre=genre,nextPage=1) {
    const {id,controller,timeout}=startRequest();
    if(nextPage===1){setGenre(nextGenre);setResults([]);setAlbum(null);setSongs([]);lastSearch.current={query:term,genre:nextGenre};}
    setError("");setBusy(true);
    try {
      const found=await searchIndependentMusic({query:term,genre:nextGenre,page:nextPage,signal:controller.signal});
      if(id===request.current){setResults(old=>nextPage===1?found.albums:[...old,...found.albums.filter(item=>!old.some(existing=>existing.id===item.id))]);setPage(nextPage);setHasMore(found.hasMore);}
    } catch {if(id===request.current)setError("Couldn’t reach the free music catalogue. Please try again.");}
    finally {clearTimeout(timeout);if(id===request.current)setBusy(false);}
  }
  async function open(item) {
    const {id,controller,timeout}=startRequest();setAlbum(item);setSongs([]);setError("");setBusy(true);
    requestAnimationFrame(()=>{albumHeading.current?.focus({preventScroll:true});albumHeading.current?.scrollIntoView({block:"start"});});
    try {const loaded=await loadIndependentAlbum(item.id,{signal:controller.signal});if(id===request.current){setAlbum(loaded.album);setSongs(loaded.tracks);}}
    catch(error){if(id===request.current)setError(error.message||"Couldn’t open this album. Please try again.");}
    finally{clearTimeout(timeout);if(id===request.current)setBusy(false);}
  }
  function back(){request.current++;activeRequest.current?.abort();setAlbum(null);setSongs([]);setBusy(false);setError("");requestAnimationFrame(()=>{resultsHeading.current?.focus({preventScroll:true});resultsHeading.current?.scrollIntoView({block:"start"});});}
  const saving=["downloading","saving"].includes(download?.status);
  return <div className="rg-online-page rg-free-music">
    <p className="rg-eyebrow">{t("YOUR OWN COLLECTION STARTS HERE")}</p>
    <div className="rg-free-heading"><h1 className="sur-heading sur-display">{t("Free music")}</h1><button className="sur-btn" onClick={onSavedSongs}><Download size={17}/>{t("Saved songs")}{savedIds.size?` (${savedIds.size})`:""}</button></div>
    {!album&&<><section className="rg-free-intro"><h2>{t("No files? No subscription? Start here.")}</h2><p>{t("Discover independent artists, choose the exact song you want, and build a collection you can play offline.")}</p>
      <div className="rg-free-steps"><span><Headphones size={17}/>{t("1. Find an album")}</span><span><Play size={17}/>{t("2. Play any song")}</span><span><Download size={17}/>{t("3. Save your favourites offline")}</span></div></section>
      <form className="rg-online-search" role="search" aria-label={t("Search independent music")} onSubmit={event=>{event.preventDefault();search();}}>
        <div className="rg-station-search"><Search size={18}/><input type="search" aria-label={t("Search free music")} placeholder={t("Search an independent artist, album or style")} value={query} onChange={event=>setQuery(event.target.value)}/></div>
        <button className="sur-btn primary" type="submit" disabled={busy}><Search size={17}/><span>{t("Search")}</span></button></form>
      <div className="rg-categories" aria-label={t("Independent music styles")}>{FREE_MUSIC_GENRES.map(item=><button key={item.id} className={`sur-chip ${genre===item.id?"active":""}`} aria-pressed={genre===item.id} onClick={()=>{setQuery("");search("",item.id);}}>{t(item.label)}</button>)}</div>
      <p className="rg-free-note">{t("Independent releases from blocSonic, hosted by Internet Archive. This is not a commercial Tamil film-song catalogue.")}</p>
      <p className="rg-free-note">{t("Offline copies stay in this browser. Clearing site data removes them.")}</p></>}
    {saving&&<div className="rg-offline-job"><div><Loader2 size={18} className="sur-spin-icon"/><p role="status">{download.title} · {t(download.status==="saving"?"Saving on this device…":"Downloading…")}{download.status==="downloading"&&download.received>0?` ${megabytes(download.received)}${download.total?` / ${megabytes(download.total)}`:""}`:""}</p>
      {download.status==="downloading"&&<button className="sur-btn" onClick={onCancelSave}>{t("Cancel download")}</button>}</div><progress aria-label={t("Offline download progress")} max={download.total||undefined} value={download.total?download.received:undefined}/></div>}
    {download?.status==="error"&&<p className="sur-error" role="alert">{t(download.error)}</p>}
    {download?.status==="done"&&<p className="sur-notice" role="status">{t("{song} is saved offline.",{song:download.title})}</p>}
    {download?.status==="cancelled"&&<p className="sur-note" role="status">{t("Download cancelled. You can try again anytime.")}</p>}
    {error&&<div className="sur-error" role="alert"><p>{t(error)}</p><button className="sur-btn" onClick={()=>album?open(album):search(lastSearch.current.query,lastSearch.current.genre)}>{t("Retry")}</button></div>}
    {album?<><button className="sur-btn" onClick={back}><ArrowLeft size={16}/>{t("Back to albums")}</button>
      <div className="rg-free-album-header"><AlbumArt key={album.id} album={album} className="rg-free-album-art"/><div><h2 ref={albumHeading} tabIndex={-1}>{album.title}</h2><p>{album.creator}</p><p>{album.licence}</p></div></div><MusicCredits song={album}/>
      {songs.length>0&&<div className="rg-free-album-actions"><button className="sur-btn primary" onClick={()=>onPlay(songs,0)}><Play size={18} fill="currentColor"/>{t("Play album")}</button>
        <button className="sur-btn" onClick={()=>onPlay(songs,Math.floor(Math.random()*songs.length))}><Play size={17}/>{t("Start with a random song")}</button></div>}
      <div className="rg-online-song-list" aria-label={t("Songs in {v0}",{v0:album.title})}>{songs.map((song,index)=>{
        const playing=current?.id===song.id&&isPlaying,saved=savedIds.has(song.id),activeDownload=download?.id===song.id&&saving;
        return <article className="rg-free-song" key={song.id}><div className="rg-free-song-main"><button className="rg-free-song-play" aria-label={t(playing?"Pause {station}":"Play {station}",{station:song.title})} onClick={()=>playing?onPause():onPlay(songs,index)}>
          {playing?<Pause size={20}/>:<Play size={20}/>}<span><strong>{song.title}</strong><small>{song.artist}</small></span></button><span className="rg-free-song-time">{duration(song.duration)}</span>
          <div className="rg-free-song-actions"><button className="rg-favorite" aria-label={t(liked.has(song.id)?"Remove {station} from favourites":"Add {station} to favourites",{station:song.title})} aria-pressed={liked.has(song.id)} onClick={()=>onFavorite(song)}><Heart size={18} fill={liked.has(song.id)?"currentColor":"none"}/></button>
            <button className="sur-ctrlbtn" aria-label={t("Add {song} to a playlist",{song:song.title})} onClick={()=>onAdd(song)}><ListPlus size={19}/></button>
            <button className="sur-ctrlbtn" aria-label={t("Queue {song}",{song:song.title})} onClick={()=>onQueue(song)}><ListEnd size={19}/></button>
            <button className="sur-btn rg-free-save" aria-label={t(saved?"{song} is saved offline":"Save {song} offline",{song:song.title})} disabled={saved||saving} onClick={()=>onSave(song)}>
              {saved?<Check size={16}/>:activeDownload?<Loader2 size={16} className="sur-spin-icon"/>:<Download size={16}/>} {t(saved?"Saved":activeDownload?"Saving…":"Save offline")}{!saved&&!activeDownload&&song.size>0?` · ${megabytes(song.size)}`:""}</button>
          </div></div></article>;
      })}</div>{!busy&&!error&&!songs.length&&<p className="sur-empty">{t("No original MP3 songs are available in this release. Try another album.")}</p>}
    </>:<><h2 ref={resultsHeading} tabIndex={-1}>{t(lastSearch.current.query.trim()?"Matching albums":"Start with an album")}</h2>
      <div className="rg-online-results">{results.map(item=><button className="rg-online-result" key={item.id} onClick={()=>open(item)} aria-label={t("View songs in {v0}",{v0:item.title})}><AlbumArt album={item}/><strong>{item.title}</strong><small>{item.creator}</small><small>{item.licence}</small><span>{t("Choose songs →")}</span></button>)}</div>
      {!busy&&!error&&!results.length&&<div className="rg-empty"><Disc3 size={30}/><p>{t("No independent albums match. Try another artist or choose All music.")}</p><button className="sur-btn" onClick={()=>{setQuery("");search("","all");}}>{t("Browse all free music")}</button></div>}
      {hasMore&&!error&&<div className="rg-free-more"><button className="sur-btn" disabled={busy} onClick={()=>search(lastSearch.current.query,lastSearch.current.genre,page+1)}>{t("More albums")}</button></div>}</>}
    {busy&&<p className="sur-progress" role="status"><Loader2 size={17} className="sur-spin-icon"/>{t(album?"Opening songs…":"Finding free albums…")}</p>}
    <p className="rg-free-publisher"><Disc3 size={18}/><span>{t("Publisher:")} <a href={MUSIC_PUBLISHER.url} target="_blank" rel="noreferrer">{MUSIC_PUBLISHER.name}</a> · {t("Licences and artist credits stay with saved songs. No account or API key needed.")}</span></p>
  </div>;
}
