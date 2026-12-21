# Raagam

A personal music player with an on-device library and Tamil radio. No account,
subscription, or app-inserted advertisements are required for local playback.
Radio streams may contain the station's own advertisements.

## Finding and managing music

Home includes a station/artist search and direct **My favourites** and
**My saved songs** shortcuts. Submitting a search or choosing an artist opens
Radio at the matching results with the search field focused. Returning listeners
see a compact artist-preference summary, with favourites, recent stations and
their own songs ahead of discovery collections.

Radio opens directly on search and station results. Use **All stations** or
**My favourites** to change the source, and **Cards** or **List** to change the
layout. The layout is remembered on this device. The favourites filter includes
saved stations even when they are absent from the current directory results.
Choosing a category clears an older search; entering a search resets the category
to All. Result counts, an explicit empty state and **Clear filters** explain what
is shown and let listeners recover from an empty search.

Heart actions show a confirmation beside the player. Removing a favourite offers
**Undo**, which remains available until dismissed or replaced by another heart
action. Undo restores the favourite's position and any saved station pin/order,
preserving later edits to other stations. These actions leave playback alone.

When the browser reports no network connection, a banner links to songs saved
on this device. That view shows local audio files, excluding remote radio and
online tracks, and explains how to add files when empty. The banner clears when
the browser reports reconnection; it does not stop buffered or local playback.
Mobile Next controls work in both English and Tamil.

## Discovering and sharing stations

The For You screen keeps the existing Ilaiyaraaja background photograph and adds
a larger listening hero, original station artwork and artist/era shortcuts.
Choose **Pick your sound** on the first visit to personalise the opening station
and artist order. Changes apply immediately and stay on this device. Choose
**Maybe later** to skip; use **Edit choices** or **Make it yours** to revisit them.
Artist choices are separate from hearted favourites and do not alter station pins
or the active playback queue.

**Find your feeling** includes Late-night Melodies, 90s Memories, Travel Companion
and Raaja Evenings. These are collections of live stations, not on-demand song
playlists. Select a collection to preview its stations; **Play collection** starts
its first station and gives the player that collection as its station queue.
Broadcasters choose the songs. **Today’s station** is an editorial pick that stays
stable for the listener's local calendar day, rotates daily, and uses selected
artists when at least two are chosen. It does not claim to be a popularity chart.

Open Now Playing for larger station art, available song/artist/film details and a
small equalizer animation. Animation follows actual playback and respects the
device's reduced-motion preference. Song details fall back to the station name
when the broadcaster does not supply them.

Use a station's **Share** button or **Share station** in Now Playing to preview a
1080 × 1350 PNG card. **Share image** uses the device share sheet when file sharing
is supported and downloads the card otherwise. **Save image**, **Copy station link**
and a WhatsApp compose link are also available. Add the saved card and station
link to an Instagram story manually; Raagam does not post to social accounts.
The image is drawn locally without downloading third-party artwork.

Station links use `?station=radio:featured:simbu` or a Radio Browser station UUID.
Featured links work without the directory; other links resolve the exact station
using the directory's UUID endpoint and the existing HTTPS, format and religious
station filters. Opening a link shows a station card and waits for a Play tap.
Invalid, unavailable or filtered stations show an error with retry/dismiss controls.

## Language, favourite order and current songs

Use **Language / மொழி** above the page, or the language setting under
**Make it yours**, to switch between English and Tamil. Navigation, settings,
radio controls and playback messages follow the selection immediately and it
is remembered on this device. Station names and broadcaster song titles stay
as supplied. Older saved preferences continue to open in English.

In a favourite-station section, choose **Arrange**. Pin stations to keep them
first, then use the up/down buttons to order stations within the pinned or
unpinned group. Choose **Done** to return to listening. The same saved order
appears on For You, Radio, Favourites and the Now Playing favourites list.
Changing this order leaves the current playback queue untouched. Removing a
favourite also removes its saved pin; adding new favourites keeps existing order.

While supported Zeno stations play, Raagam reads the broadcaster's public
metadata feed and shows the current title and artist on Home and Now Playing,
with the title in the mini-player and device media controls. A film name appears
only if the broadcaster explicitly supplies an album/film field; it is never
guessed from a song title. Metadata stops when playback pauses, clears on station
changes or feed errors, and never replaces saved station names or queue entries.
Stations without a supported feed, including the current SouthRadios mounts,
show the station and playback status; Now Playing explains when song details
aren't available. Feed outages do not interrupt audio. No music API key is needed.

## Add and listen to your songs

1. Open **Library**, then **All songs**, and choose **Add songs** or **Add music folder**.
2. Select audio files from your computer or phone. On browsers without folder
   selection, use **Add songs** to select individual files.
3. Imported songs appear in **My songs**, ready to play. Albums, favorites,
   playlists, search, and the listening queue are available in **My library**.

The app copies imported audio and embedded artwork into this browser's IndexedDB
storage. Songs automatically reopen on this device; they are never uploaded.
Importing another folder adds to the library. Removing a song from its options
menu deletes the app's stored copy and leaves the original file unchanged.
Keep your original files: clearing site data, private browsing, or browser storage
cleanup can remove the stored copies. Storage limits depend on your device and
browser; failed saves show a message and still allow playback for that session.
Different browsers and devices have separate libraries.

After the production app has loaded online and installed its offline cache,
the app and saved songs can open offline. Radio and other external sources need
an internet connection. YouTube playback, search, movie previews, and their API
functions have been removed.

## Radio and online listening

Raagam opens on **For You**, with a compact **Continue listening** radio card
and favourite stations at the top. New listeners get featured stations they can
play directly. Recent stations follow without repeating the current station or
favourites. Song import lives in **Library**; a song-mix card appears when song
favourites exist, with shuffle, repeat and discovery choices under **Mix options**.
**Play my favourites** creates a song-only queue, skips unavailable local files,
and offers sequential order or shuffle without repeats until the cycle completes.
**Keep playing** repeats the queue; turning it off stops at the end. Sleep timers
still stop playback. Favourites has the same one-tap song-mix action.

For You includes playable recent songs, song resume, favourite stations and
STR/Yuvan/Ilaiyaraaja/90s shortcuts built from actual song favourites. Discovery
uses related songs already available in the library, based on liked-song metadata
and explicit More/Less feedback. Hidden songs stay out of personal mixes without
being deleted or unliked. Feedback applies the next time a mix is started.

**Make it yours** saves an optional name, starting screen, background, larger-text
mode, shuffle, repeat, keep-playing and volume on this device. Choose Ilaiyaraaja,
a nature-inspired green gradient or plain dark. Resetting preferences also clears
mix feedback, while keeping music, favourites and playlists. Playback waits for a
user action after reopening. There is no account or cross-device preference sync.

For You, Radio, Favourites, Search and Library have direct mobile tabs. Radio
offers favourite/recent stations, a single station search and composer/era filters.
Ajith Kumar has a dedicated station shortcut and search supports Ajithkumar,
Ajith Kumar, Thala and Tamil spellings.
Station hearts save favourites even before the station has been played.
The player has large Previous/Play/Next controls; its radio view includes a
station list, favourites and an explicit Off/15/30/60-minute sleep timer.

**Free music** is an independent catalogue that works without existing audio
files, a subscription, account or API key. It searches original releases published
by **blocSonic** and hosted by Internet Archive, rather than arbitrary Tamil film
uploads. The app lists only the publisher's `BSOG` and `BS45` release series in
its Archive collection with recognised Creative Commons licence URLs. netBloc
compilations are excluded because their track licences may differ from the
compilation's artwork/booklet licence. This is not a commercial Tamil-film catalogue.

Open **Browse free music** on Home or **Free music** in the sidebar/Library.
Albums load immediately; search an artist or album, choose a style, or load more
albums. Open a release to play any song, play the album, start at a random song,
heart songs, add them to playlists or queue them. This uses the existing player,
shuffle/repeat, song mixes and device media controls. Free music can also be
selected as the starting screen under **Make it yours**.

**Save offline** downloads the publisher's original MP3 unchanged into the same
on-device storage used by imported songs. The button shows the file size; progress
and cancellation are available, and a 64 MiB per-song limit prevents unexpectedly
large downloads. Licence and publisher metadata are checked again before each
download. Only complete audio responses are persisted. Storage failures are
reported without replacing a working saved song or interrupting playback.

Saved copies retain their song IDs, so existing favourites and playlists resolve
to the local copy after reload. Online browsing cannot overwrite a saved copy.
Saving a currently playing song leaves its active audio source alone; selecting
it again or reopening the app uses the offline copy. **Saved songs** opens the
on-device library. Removing a saved copy leaves the publisher's online release
available; browser storage cleanup may remove local copies, so keep backups of
important files.

**Source, credits & licence** is available on the album and in Now Playing,
including after offline saving. These are Creative Commons releases, including
non-commercial/no-derivatives variants; retain the supplied credits and follow
the displayed licence. The publisher's metadata is not an independent audit of
all underlying rights. Sources: [blocSonic's licence explanation](https://blocsonic.com/creative-commons-music/)
and the [Creative Commons BY-NC-ND 3.0 deed](https://creativecommons.org/licenses/by-nc-nd/3.0/).
No YouTube or commercial subscription catalogue is integrated.
Film songs has its own catalogue filter. Since freely shared film recordings are
scarce, the page also offers shortcuts to Ajith, Ilaiyaraaja and 90s live radio.
**Simbu Hits** is available directly in the player. Its public Zeno entry URL
`https://stream.zeno.fm/01p3nvuq538uv` and alternate entry on `stream.zenolive.com`
returned MP3 audio at 128 kbps on 16 December 2026, and browser playback was
verified. Use **Simbu / STR** in Radio, the radio category, or search
Silambarasan, Silambarasan TR, Simbu, STR, S.T.R. or Tamil spellings. The station
supports favourites, recent listening and station navigation like other radio.
Keep the public entry URLs rather than the short-lived signed CDN redirects.

## Other library options

Tamil radio opens with featured 90s Tamil Melodies, Ilayaraja Radio, Raja FM,
Rahmania, Mellisai FM, SouthRadios Ajith Radio, Yuvan Shankar Raja Radio and Simbu Hits streams,
followed by Tamil stations from Radio Browser. YSR uses the broadcaster's direct
HTTPS mount at `https://psrlive3.listenon.in/ysr?station=ysrradio`, verified to return
AAC+ audio at 48 kbps on 15 December 2026. The station website's router redirects
to HTTP, and its `psrlive2` server times out over HTTPS. Saved YSR favourites,
queues, playlists and recent entries refresh to the working stream at playback.
Search Yuvan, YSR, U1 or Tamil spellings to find it.
Use the Simbu / STR, 90s, Ilaiyaraaja, Yuvan, Rahman, Melodies and Ajith Kumar filters, or search by name. Featured
stations remain available if the directory is down; directory requests also try
a second server. Only HTTPS streams are listed, and HLS stations appear only on
browsers with native HLS support.

Religious and devotional radio stations are excluded using their station names,
descriptions and category tags, including Tamil labels. This also applies to
previously saved radio favourites, queues, recent listening and imported playlists.
Music stations such as Rahmania and Deva remain available. Local songs and
podcasts are unaffected. This classifies stations, not individual broadcasts;
an unlabelled station or a music station's occasional devotional song may remain.

Station cards and Now Playing show the broadcast bitrate and format. Choose
**Highest bitrate first** to compare sources; bitrate alone does not guarantee
clarity across different codecs or recordings. Audio plays directly without
transcoding or artificial enhancement. The featured streams returned audio
on 21 October 2026; their rates are snapshots from the response headers, while
directory rates come from Radio Browser. Broadcasters may change their streams.
Cards, station lists, home and the player share **Connecting**, **Live**,
**Reconnecting**, **Paused** and **Unable to play** states. Live appears only once
the audio starts playing. Radio reconnects to the same station up to three times
after a disconnect or 12 seconds without playback progress. YSR retries use its
verified HTTPS mounts on `psrlive1` and `psrlive4` before retrying the primary
mount; stations without known alternatives reconnect to their original stream.
Pausing or changing stations cancels pending retries. Resuming joins the live
broadcast again. If recovery fails, **Retry** starts a fresh attempt and
**Choose another station** opens the station browser, including from Now Playing.
Yuvan and some other stations broadcast AAC/AAC+ audio. Embedded browsers such
as VS Code's preview may lack the required decoder. Raagam checks AAC support
before starting playback and recognizes missing-decoder errors: these show
**Browser unsupported** with a **Copy app link** action instead of retrying and
claiming the station is offline. Open that link in Chrome or Safari to listen.
MP3 stations remain available in browsers without AAC support. Network failures
in a browser that supports AAC still use the normal backup/retry flow.
Lock-screen Next and Previous switch stations in the current radio queue and
wrap at either end, regardless of song shuffle or repeat settings. A station
opened alone (for example from Favorites) gets alternatives from the catalogue.
The same station controls work in the app and through native media controls.

Optional Internet Archive discovery, podcasts, and a Subsonic-compatible personal server
remain accessible from My library. Use files and streams you have permission to
access; importing files does not grant redistribution rights.

## Visual theme

Raagam keeps its name with a custom marigold record and rose broadcast-wave mark,
the tagline "Tamil radio & music", and matching favicon and home-screen icons.
Run `node scripts/make-icons.mjs` to regenerate the SVG and PNGs from one geometry
definition. The app-icon foreground fits the maskable safe area.

The radio banner and player backdrop use original AI-created tribute artwork
featuring a young Ilaiyaraaja likeness based on the user-supplied studio portrait,
a veena, violin, flute, piano and a misty lake setting, in black and white.
The image was generated with the built-in image generation tool, then converted
to an optimized JPEG for the app. Dark overlays keep text and controls readable;
the banner uses different framing on phones. The bundled image is included in
the offline app cache.

Asset: `src/assets/ilayaraja-music-nature-v3-reference-bw.jpg`.
Generation prompt: `src/assets/ilayaraja-music-nature-v3-reference-bw.prompt.txt`.

## Development and deployment

```bash
npm install
npm run dev
npm test
npm run build
npm run preview
```

Netlify builds the app with `npm test && npm run build` and publishes `dist`.
Local music and radio need no API keys. Docker is optional and is not required
for the Netlify deployment.

## Native apps

The Capacitor projects are in `android/` and `ios/`.

```bash
npm run cap:android
npm run cap:ios
```

These commands build and sync the web assets, then open Android Studio or Xcode.
Native file picking and audio behavior should also be checked on physical devices.
