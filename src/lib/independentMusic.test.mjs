import test from "node:test";
import assert from "node:assert/strict";
import { independentLicence, searchIndependentMusic, independentAlbumTracks, loadIndependentAlbum, downloadIndependentSong, MAX_OFFLINE_SONG_BYTES } from "./independentMusic.js";
const id = "BSOG0008";
const metadata = { collection: ["blocsonic", "netlabels"], title: "Artist - Album", creator: "Artist", licenseurl: "http://creativecommons.org/licenses/by-nc-nd/3.0/", subject: ["electropop"] };
const audio = (extra = {}) => ({ name: "01-Song_192kb.mp3", title: "01 - Song", source: "original", format: "192Kbps MP3", track: "1", length: "03:50", size: "3", ...extra });
const data = (files = [audio()]) => ({ metadata, files });
const song = () => independentAlbumTracks(id, data()).tracks[0];

test("only recognised Creative Commons licences are accepted, with their actual restrictions retained", () => {
  assert.deepEqual(independentLicence(metadata.licenseurl), { label: "CC BY-NC-ND 3.0", url: "https://creativecommons.org/licenses/by-nc-nd/3.0/", nonCommercial: true, noDerivatives: true });
  assert.equal(independentLicence("https://creativecommons.org/licenses/by/4.0/").nonCommercial, false);
  for (const invalid of ["https://evil.test/licenses/by/4.0/", "https://creativecommons.org.evil.test/licenses/by/4.0/", "https://creativecommons.org/licenses/made-up/4.0/", "https://creativecommons.org:8080/licenses/by/4.0/", null, [], [metadata.licenseurl,"all rights reserved"]]) assert.equal(independentLicence(invalid), null);
});
test("search stays within publisher originals and filters missing licences and compilations", async t => {
  let request;
  t.mock.method(globalThis,"fetch",async url => { request = new URL(url); return {ok:true,json:async()=>({response:{numFound:50,docs:[{...metadata,identifier:id}, {...metadata,identifier:"BSCOMP001"}, {...metadata,identifier:"BSOG9999",licenseurl:"https://fake.test/free"}, {...metadata,identifier:"BSOG8888",collection:["other"]}]}})}; });
  const result = await searchIndependentMusic({query:'Garmisch" OR collection:other',genre:"electronic",page:2});
  assert.deepEqual(result.albums.map(album=>album.id),[id]);
  assert.equal(result.hasMore,true);
  assert.equal(request.searchParams.get("page"),"2");
  assert.ok(request.searchParams.get("q").includes("collection:blocsonic AND (identifier:BSOG* OR identifier:BS45*)"));
  assert.ok(!request.searchParams.get("q").includes('Garmisch" OR'));
});
test("album expansion uses original MP3 files, deduplicates qualities, parses durations and retains credits", () => {
  const result = independentAlbumTracks(id,data([audio(),audio({name:"01-Song_320kb.mp3",format:"320Kbps MP3",size:8}),audio({name:"derived.mp3",source:"derivative"}),audio({name:"private.mp3",private:"true"}),audio({name:"zip.mp3",format:"ZIP"}),audio({name:"bad.mp3",licenseurl:"https://fake.test"}),audio({name:"../escape.mp3"})]));
  assert.equal(result.tracks.length,1);
  const track=result.tracks[0];
  assert.equal(track.duration,230);assert.equal(track.title,"Song");assert.equal(track.album,"Album");
  assert.equal(track.size,8);assert.equal(track.source,"archive");assert.equal(track.provider,"blocsonic");
  assert.equal(track.pageUrl,`https://archive.org/details/${id}`);
  assert.equal(track.licenceUrl,"https://creativecommons.org/licenses/by-nc-nd/3.0/");
  assert.equal(independentAlbumTracks("BS450014",data()).tracks.length,1,"fortyFive IDs use BS45 plus four digits");
  assert.throws(()=>independentAlbumTracks("BSCOMP001",data()),/supported/);
  assert.throws(()=>independentAlbumTracks(id,{metadata:{...metadata,licenseurl:null},files:[audio()]}),/supported/);
});
test("invalid IDs do not request metadata and failed catalogue responses are explicit", async t => {
  let calls=0;t.mock.method(globalThis,"fetch",async()=>{calls++;return {ok:false};});
  await assert.rejects(loadIndependentAlbum("../../whatever"),/Unsupported/);assert.equal(calls,0);
  await assert.rejects(searchIndependentMusic(),/catalogue/);
});
test("offline saving rechecks metadata and downloads the current original rather than an injected URL", async t => {
  const requests=[], progress=[];
  t.mock.method(globalThis,"fetch",async url=>{requests.push(url);return url.includes("/metadata/")?{ok:true,json:async()=>data()}:new Response(new Uint8Array([73,68,51]),{headers:{"content-type":"audio/mpeg","content-length":"3"}});});
  const downloaded=await downloadIndependentSong({...song(),src:"https://evil.test/song"},{onProgress:value=>progress.push(value)});
  assert.equal(downloaded.file.size,3);assert.equal(downloaded.track.title,"Song");
  assert.equal(requests.length,2);assert.ok(requests[1].startsWith(`https://archive.org/download/${id}/`));
  assert.deepEqual(progress.at(-1),{received:3,total:3});
});
test("offline saving rejects revoked licences, missing tracks, HTML, empty and oversized audio", async t => {
  t.mock.method(globalThis,"fetch",async()=>({ok:true,json:async()=>({metadata:{...metadata,licenseurl:null},files:[audio()]})}));
  await assert.rejects(downloadIndependentSong(song()),/supported/);
  t.mock.method(globalThis,"fetch",async()=>({ok:true,json:async()=>data([])}));
  await assert.rejects(downloadIndependentSong(song()),/no longer/);
  for (const response of [new Response("<html>error</html>",{headers:{"content-type":"text/html"}}),new Response(new Uint8Array(),{headers:{"content-type":"audio/mpeg"}}),new Response("ID",{headers:{"content-type":"audio/mpeg","content-length":"2"}}),new Response("ID3",{headers:{"content-type":"audio/mpeg","content-length":String(MAX_OFFLINE_SONG_BYTES+1)}})]) {
    t.mock.method(globalThis,"fetch",async url=>url.includes("/metadata/")?{ok:true,json:async()=>data()}:response);
    await assert.rejects(downloadIndependentSong(song()),/audio file|empty|too large|interrupted/);
  }
});
test("cancelled downloads do not return a file to persist", async t => {
  const controller = new AbortController();
  t.mock.method(globalThis,"fetch",async url=>{if(url.includes("/metadata/"))return {ok:true,json:async()=>data()};controller.abort();throw new DOMException("Cancelled","AbortError");});
  await assert.rejects(downloadIndependentSong(song(),{signal:controller.signal}),{name:"AbortError"});
});
