# Dial

A web radio with fourteen stations on one FM dial. Drag the dial to tune, with static between stations, or press a preset. While music plays, the page takes on the main color of the current song's artwork, the way Apple Music does.

| Preset | Station | On the dial | Plays from | Screen off on a phone |
|---|---|---|---|---|
| 1 | GTA VI Radio | 96.0 | The official *Grand Theft Auto VI: The Album (Deluxe Edition)* playlist on YouTube, 61 tracks | Stops |
| 2 | Emotion 98.3 | 98.3 | A fan-made YouTube playlist of the GTA VI station's 35 songs | Stops |
| 3 | Flash FM | 92.7 | A fan-made YouTube playlist of the GTA VI station, 84 songs | Stops |
| 4 | Vice City FM | 100.5 | A fan-made YouTube playlist of the GTA VI station, 70 songs | Stops |
| 5 | V-Rock | 94.3 | A fan-made YouTube playlist of the GTA VI station, 70 songs | Stops |
| 6 | Back Country Radio | 91.6 | A fan-made YouTube playlist of the GTA VI country station, 24 songs | Stops |
| 7 | Radio Mirror Park | 88.9 (its frequency in GTA V) | A fan-made YouTube playlist of the GTA V station's songs | Stops |
| 8 | Daydream | 104.1 | A never-ending flow: starts from Her's, Far Caspian and Cold Roses, then follows YouTube's Mix of related songs, avoiding repeats | Stops |
| 9 | BAGeL Radio | 102.5 | The live stream of BAGeL Radio, hand-picked alternative rock, 24/7 | Keeps playing |
| 10 | KEXP 90.3 | 90.3 (its real frequency) | KEXP Seattle's live stream: indie, alternative and new music, with DJs | Keeps playing |
| 11 | Awesome 80s | 97.1 | 181.FM's live '80s hits channel | Keeps playing |
| 12 | Radio Paradise Rock Mix | 99.4 | Radio Paradise's live classic and modern rock mix | Keeps playing |
| 13 | Highway 181 | 105.4 | 181.FM's live classic country channel | Keeps playing |
| 14 | Magic 106.7 | 106.7 | The live Audacy stream of WMJX Boston (US connections only) | Keeps playing |

Awesome 80s and Radio Paradise sit among the Vice City stations they stand in for. Every live station here was checked to play from India; SomaFM was tried first but refuses connections from there.

The YouTube stations read their playlists' song lists, shuffle them, and join part-way through a song, like tuning in. One player plays all of them, and it picks every song by its exact ID, so a station only ever plays its own songs. If a playlist stops working, the station switches to a backup playlist on its own. Song lists are remembered in the browser for three days.

It's plain HTML, CSS and JavaScript with no build step, so it runs as-is on GitHub Pages.

## Put it on GitHub Pages

1. On GitHub, create a new **public** repository, for example `radio`.
2. Choose **Add file → Upload files**. Drag in everything inside this folder (`index.html`, `styles.css`, `app.js`, `stations.js`, `README.md` and the `assets` folder) and commit. Check that the upload list shows files starting with `assets/`.
3. Open **Settings → Pages**. Set Source to *Deploy from a branch*, pick **main** and **/ (root)**, then **Save**.
4. After a minute or two the site is live at `https://YOUR-USERNAME.github.io/radio/`.

**Updating it later:** upload the changed files the same way. GitHub replaces files that have the same name, and the site republishes itself within a minute or so. If you still see the old version, hard-refresh with Ctrl+Shift+R (Cmd+Shift+R on a Mac).

## Using it

- **Play** turns the radio on. **Stop** turns it off.
- **Drag the dial**, or use the arrow keys when it's focused, to move between stations. Let go and the needle settles on the nearest one.
- **Presets** jump straight to a station. On a keyboard, number keys 1–9 and 0 pick the first ten.
- **Space** turns the radio on or off.
- **sleep** cycles through 15, 30, 60 and 90 minutes, then off.
- **static** turns the tuning hiss on or off.
- Volume and your last station are remembered in that browser.

## Good to know

- **Magic 106.7 only plays on US connections.** Audacy limits the stream to US listeners. Elsewhere the radio says so and links to the station's own page.
- **The GTA stations use fan-made playlists.** Rockstar doesn't publish its station playlists on YouTube, so these are put together by fans from the artists' own uploads. If a song is removed or can't be played on other sites, the radio skips it.
- **On an iPhone, tap the artwork once.** iPhones only let YouTube start playing from a tap on the YouTube player itself. The first time you tune to a YouTube station, the radio shows the song's artwork with YouTube's play button and says "Tap to start". After that one tap, every station and song plays on its own for the rest of the visit.
- **Listening with the screen off.** The live stations (BAGeL Radio, KEXP, Awesome 80s, Radio Paradise Rock Mix, Highway 181 and Magic) keep playing when you lock your phone or switch apps, with play, pause and skip on the lock screen. Skipping from the lock screen moves between live stations only. The YouTube stations stop when the screen locks: YouTube only allows background play in its own app, with YouTube Premium.
- **On iPhone, open Dial in Safari to listen in your pocket.** iPhone stops the sound of apps added to the Home Screen as soon as you leave them, so the screen-off listening above works in a Safari tab, not from a Home Screen icon. If you added Dial to your Home Screen, you can delete the icon and add it again with **Open as Web App** turned off, so the icon opens Dial in Safari.
- **Songs on the live stations.** KEXP publishes the song it's playing along with the album cover, so the radio shows both and the page takes the cover's color. While a DJ is talking, it shows the station instead. The other live stations don't let other sites read their song info, so they show the station. With the phone locked, the lock screen shows the station's name, because the page may be asleep and can't promise the song is still current.
- **The page color.** For YouTube stations, colors come from each song's thumbnail. If the browser can't read the thumbnail directly, it asks images.weserv.nl, a free image service, for a small copy. You can turn that off by setting `COLOR_PROXY = ""` near the top of `app.js`. For KEXP, colors come from the album cover it shares. The other live stations don't share covers, so while they play the page uses the station's own colors (`backdrop` in `stations.js`).
- **Magic's on-air names** come from the station's published weekday lineup, shown in Boston time. Edit `schedule` in `stations.js` if it changes.

## Add or change a station

Everything lives in `stations.js`. Copy one of the entries and change the details:

```js
{
  id: "mystation",            // any unique word
  group: "Live radio",        // heading in the station list
  name: "My Station",
  short: "Mine",              // label on the preset key and the dial
  numeral: "101.1",           // the big number on the radio
  dial: 101.1,                // where it sits, 88–108; keep 1 away from others
  tagline: "What it plays",
  kind: "stream",             // "stream" for a radio URL, "youtube" for a playlist
  streams: ["https://example.com/live.mp3"],   // must be https
  colors: ["#335599", "#112244"],              // artwork gradient
  backdrop: ["#3355AA", "#112244"],            // page color while it plays
  description: "One or two sentences for the station list.",
  source: "Where the audio comes from.",
  link: "https://example.com",
  linkLabel: "Open the station"
}
```

For KEXP, `nowPlaying: { from: "kexp" }` shows the current song. Before adding a live station, check its stream plays from where you listen: some stations block certain countries.

For a YouTube station use `kind: "youtube"`, `playlist: "PL…"` (the part after `list=` in the playlist's address), and `trackCount` (roughly how many songs it has). Add `fallbackPlaylist` if you have a second playlist to fall back on.

To mix several playlists into one station, use `sources` instead of `playlist`. Each entry has a `list` and a `weight`; a playlist with weight 2 comes up twice as often as one with weight 1.

**Endless stations.** Daydream uses `flow` instead: a list of artists, each with a few song IDs (`videos`, the part after `watch?v=` in a YouTube link) and/or album `playlists`. The station starts with a song by one of them, then plays songs from YouTube's Mix (its endless chain of related songs) built from that song. It starts a fresh Mix every few songs (`songsPerMix`), and every few songs (`artistEvery`) it comes back to one of your artists so it doesn't drift off. Songs you've heard are remembered in your browser and skipped for two weeks. To change the station's sound, add or swap artists in its `flow`. If YouTube ever stops serving Mixes to embedded players, the station keeps going on your artists' own songs.

**After you change `app.js`, `styles.css` or `stations.js`,** bump the `?v=` number on its line in `index.html` (for example `?v=6` to `?v=7`). Phones keep old copies of these files, and the new number makes them fetch the new one.

## Files

```
index.html        the page
styles.css        the look, including light and dark mode
app.js            the radio: tuning, static, playback, page color
stations.js       the station list (edit this one)
assets/           icon, station artwork, and the Inter font for non-Apple devices
```

Dial is an unofficial player for personal listening. It doesn't host any audio: it plays streams and playlists from their owners. Magic 106.7 is an Audacy station. BAGeL Radio, KEXP and Radio Paradise are listener-supported stations, and 181.FM is a free internet radio network. Grand Theft Auto VI, Grand Theft Auto V and their music belong to Rockstar Games and the artists.
