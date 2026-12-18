# Dial

A small web radio with three stations on one FM dial:

| Preset | Station | Where it sits on the dial | Plays from |
|---|---|---|---|
| 1 | GTA VI Radio | 96.0 | The official *Grand Theft Auto VI: The Album (Deluxe Edition)* playlist on YouTube, 61 tracks on shuffle |
| 2 | Magic 106.7 | 106.7 | The live Audacy stream of WMJX Boston |
| 3 | Radio Mirror Park | 88.9 (its frequency in GTA V) | A fan-made YouTube playlist of the GTA V station's songs, with a second one as backup |

Drag the dial to tune, with static between stations, or press a preset. While music plays, the page takes on the main color of the current song's artwork, the way Apple Music does.

It's plain HTML, CSS and JavaScript with no build step, so it runs as-is on GitHub Pages.

## Put it on GitHub Pages

**In the browser (no tools needed)**

1. On GitHub, create a new repository, for example `radio`. Make it **public** (Pages on a free account needs a public repo).
2. Choose **Add file → Upload files**, and drag in everything from this folder (`index.html`, `styles.css`, `app.js`, `stations.js`, `README.md` and the `assets` folder). Commit.
3. Open **Settings → Pages**. Under *Build and deployment*, set **Source** to *Deploy from a branch*, pick **main** and **/ (root)**, then **Save**.
4. After a minute or two the site is live at `https://YOUR-USERNAME.github.io/radio/`.

**With git**

```bash
cd dial
git init
git add .
git commit -m "Dial radio"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/radio.git
git push -u origin main
```

Then turn on Pages as in step 3 above.

## Using it

- **Play** turns the radio on. **Stop** turns it off.
- **Drag the dial**, or use the arrow keys when it's focused, to move between stations. Let go and the needle settles on the nearest one.
- **Presets 1–3**, or the number keys, jump straight to a station.
- **Space** turns the radio on or off.
- **sleep** cycles through 15, 30, 60 and 90 minutes, then off.
- **static** turns the tuning hiss on or off.
- Volume and your last station are remembered in that browser.

## Good to know

- **Magic 106.7 outside the US.** Audacy limits some of its streams to US listeners. If Magic won't play where you are, the radio says so and links to the station's own page. Anything that makes your connection appear to be in the US will usually fix it.
- **YouTube stations on phones.** Phones pause YouTube when the screen locks or the browser goes to the background, so the GTA stations stop with the screen. Magic keeps playing with the screen off, with controls on the lock screen. On some iPhones the first song needs a tap on the artwork to start; the radio will ask when that happens.
- **The page color.** For YouTube stations, colors come from each song's thumbnail. If the browser can't read the thumbnail directly, it asks images.weserv.nl, a free image service, for a small copy. You can turn that off by setting `COLOR_PROXY = ""` near the top of `app.js`. Magic's stream doesn't publish album art, so while it plays the page uses Magic's own blues (`backdrop` in `stations.js`).
- **Magic's on-air names** come from the station's published weekday lineup and are shown in Boston time. Edit `schedule` in `stations.js` if it changes.
- **Radio Mirror Park** has no official playlist from Rockstar, so it plays a fan-made one. If songs disappear from it, the radio skips them. If the whole playlist stops working, it switches to the backup.

## Add or change a station

Everything lives in `stations.js`. Copy one of the entries and change the details:

```js
{
  id: "mystation",            // any unique word
  name: "My Station",
  short: "Mine",              // label on the dial and the preset key
  numeral: "101.1",           // the big number on the radio
  dial: 101.1,                // where it sits, between 88 and 108; keep stations apart
  tagline: "Somewhere, Earth",
  kind: "stream",             // "stream" for a radio URL, "youtube" for a playlist
  streams: ["https://example.com/live.mp3"],   // must be https
  colors: ["#335", "#113"],   // artwork gradient for stations without a custom design
  backdrop: ["#3355AA", "#112244"],            // page color while it plays
  description: "One or two sentences for the station list.",
  source: "Where the audio comes from.",
  link: "https://example.com",
  linkLabel: "Open the station",
  errorText: "What to say if it won't load."
}
```

For a YouTube station use `kind: "youtube"` and `playlist: "PL…"`, the part after `list=` in the playlist's address.

## Files

```
index.html        the page
styles.css        the look, including light and dark mode
app.js            the radio: tuning, static, playback, page color
stations.js       the station list (edit this one)
assets/           icon, station artwork, and the Inter font for non-Apple devices
```

Dial is an unofficial player for personal listening. Magic 106.7 is an Audacy station. Grand Theft Auto VI, Grand Theft Auto V and their music belong to Rockstar Games and the artists. The site doesn't host any audio. It plays streams and playlists from their owners.
