import test from "node:test";
import assert from "node:assert/strict";
import { metadataFeed, parseRadioMetadata } from "./radioMetadata.js";
test("provider feed URLs use stable public mount IDs and reject other hosts", () => {
  assert.equal(metadataFeed({ source: "radio", src: "https://stream.zeno.fm/01p3nvuq538uv" }), "https://api.zeno.fm/mounts/metadata/subscribe/01p3nvuq538uv");
  assert.equal(metadataFeed({ source: "radio", src: "https://stream.zenolive.com/01p3nvuq538uv.aac" }), "https://api.zeno.fm/mounts/metadata/subscribe/01p3nvuq538uv");
  assert.equal(metadataFeed({ source: "radio", src: "https://stream.zeno.fm.evil.test/mount" }), null);
  assert.equal(metadataFeed({ source: "local", src: "blob:song" }), null);
});
test("real stream metadata is parsed without inventing film names or persisting stale songs", () => {
  assert.deepEqual(parseRadioMetadata('{"streamTitle":"Dharan Kumar, Benny Dayal, Andrea Jeremiah - Podaa Podi"}'),
    { title: "Podaa Podi", artist: "Dharan Kumar, Benny Dayal, Andrea Jeremiah", film: "" });
  assert.deepEqual(parseRadioMetadata({ streamTitle: "Kannukulle Kadhala" }), { title: "Kannukulle Kadhala", artist: "", film: "" });
  assert.deepEqual(parseRadioMetadata({ title: "Song", artist: "Singer", album: "Film" }), { title: "Song", artist: "Singer", film: "Film" });
  for (const data of ["broken", null, {}, { streamTitle: "" }, { streamTitle: "Advertisement" }, { streamTitle: "Offline" }]) assert.equal(parseRadioMetadata(data), null);
});
