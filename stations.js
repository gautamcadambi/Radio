/*
  Dial — station list.

  Edit this file to change or add stations. Each station needs a unique `id`
  and its own spot on the dial between 88 and 108 (`dial`); keep stations at
  least 1.5 apart so the tuning has room. Two kinds are supported:

    kind: "stream"   any direct HTTPS radio stream (MP3 or AAC), via `streams`
    kind: "youtube"  a YouTube playlist ID, played on shuffle, via `playlist`
                     (optional `fallbackPlaylist` is tried if the first won't play),
                     or several playlists mixed together, via `sources`

  name        full name, shown on the radio and in the station list
  short       label on the preset key
  mark        label on the dial (defaults to `short`)
  numeral     the big number on the radio
  group       heading the station sits under in the station list
  colors      artwork gradient, for stations without a custom design (`theme`)
  backdrop    page colors while the station plays without album art

  Stations appear on the presets in the order they're listed here. Number keys
  1–9 and 0 follow the same order.
*/
window.DIAL_STATIONS = [
  /* ───────── Grand Theft Auto VI ───────── */
  {
    id: "gta6",
    group: "Grand Theft Auto VI",
    name: "GTA VI Radio",
    short: "GTA VI",
    numeral: "VI",
    dial: 96.0,
    tagline: "Vice City, Leonida",
    kind: "youtube",
    // Grand Theft Auto VI: The Album (Deluxe Edition), the official release on YouTube
    playlist: "OLAK5uy_nS2GuWSkIGQ9rFHpr6fYkGHqyawmAkI6U",
    trackCount: 61,
    albumLine: "From Grand Theft Auto VI: The Album",
    theme: "gta",
    art: { word: "GTA VI", num: "Radio", place: "Vice City, Leonida" },
    artwork: "assets/art-gta6.png",
    backdrop: ["#9B2C6E", "#E4683F"],
    description:
      "All 61 tracks from Grand Theft Auto VI: The Album (Deluxe Edition), on shuffle. You join mid-song, the way you would tuning in.",
    source: "Plays the official album playlist from YouTube.",
    link: "https://www.youtube.com/playlist?list=OLAK5uy_nS2GuWSkIGQ9rFHpr6fYkGHqyawmAkI6U",
    linkLabel: "Open on YouTube"
  },
  {
    id: "emotion",
    group: "Grand Theft Auto VI",
    name: "Emotion 98.3",
    short: "Emotion",
    numeral: "98.3",
    dial: 98.3,
    tagline: "Soft rock and power ballads",
    kind: "youtube",
    playlist: "PLWAtbjS-ZcEI",
    fallbackPlaylist: "PLZ7CVKcqm7ms",
    trackCount: 35,
    albumLine: "Songs from the station in Grand Theft Auto VI",
    colors: ["#E77C9C", "#5B2A86"],
    art: { word: "Emotion", num: "98.3", place: "Vice City" },
    artwork: "assets/art-emotion.png",
    backdrop: ["#B4456E", "#5B2A86"],
    description:
      "Vice City\u2019s home of soft rock and power ballads, back from the original game. All 35 songs from the GTA VI station, on shuffle.",
    source: "Plays a fan-made playlist of the station\u2019s songs from YouTube.",
    link: "https://www.youtube.com/playlist?list=PLWAtbjS-ZcEI",
    linkLabel: "Open on YouTube"
  },
  {
    id: "flash",
    group: "Grand Theft Auto VI",
    name: "Flash FM",
    short: "Flash FM",
    mark: "Flash",
    numeral: "92.7",
    dial: 92.7,
    tagline: "Pop, with Robyn and Alex",
    kind: "youtube",
    playlist: "PLaAvoU8uVr7k",
    fallbackPlaylist: "PLT-Ik6LOS1n0",
    trackCount: 84,
    albumLine: "Songs from the station in Grand Theft Auto VI",
    colors: ["#FF3E8A", "#FF9F1C"],
    art: { word: "Flash", num: "FM", place: "Vice City" },
    artwork: "assets/art-flash.png",
    backdrop: ["#C2205F", "#D9730F"],
    description:
      "Vice City\u2019s pop station, from Chappell Roan and Dua Lipa to Daft Punk and Madonna. Every song from the GTA VI station, on shuffle.",
    source: "Plays a fan-made playlist of the station\u2019s songs from YouTube.",
    link: "https://www.youtube.com/playlist?list=PLaAvoU8uVr7k",
    linkLabel: "Open on YouTube"
  },
  {
    id: "vicecityfm",
    group: "Grand Theft Auto VI",
    name: "Vice City FM",
    short: "Vice City",
    numeral: "100.5",
    dial: 100.5,
    tagline: "1980s pop and new wave",
    kind: "youtube",
    playlist: "PLZwups0Pb7_4",
    fallbackPlaylist: "PLVQY7ZupYvxw",
    trackCount: 70,
    albumLine: "Songs from the station in Grand Theft Auto VI",
    colors: ["#18C3C8", "#D9449C"],
    art: { word: "Vice City", num: "FM", place: "Leonida" },
    artwork: "assets/art-vicecityfm.png",
    backdrop: ["#127F86", "#A2306F"],
    description:
      "Synths, new wave and \u201980s pop: Depeche Mode, Tears for Fears, A Flock of Seagulls and more. The full GTA VI station, on shuffle.",
    source: "Plays a fan-made playlist of the station\u2019s songs from YouTube.",
    link: "https://www.youtube.com/playlist?list=PLZwups0Pb7_4",
    linkLabel: "Open on YouTube"
  },
  {
    id: "vrock",
    group: "Grand Theft Auto VI",
    name: "V-Rock",
    short: "V-Rock",
    numeral: "94.3",
    dial: 94.3,
    tagline: "Classic rock",
    kind: "youtube",
    playlist: "PLDFfDhPBhv7A",
    fallbackPlaylist: "PLN7bYuAUqXIc",
    trackCount: 70,
    albumLine: "Songs from the station in Grand Theft Auto VI",
    colors: ["#C8161F", "#1B0A0B"],
    art: { word: "V-Rock", num: "", place: "Vice City" },
    artwork: "assets/art-vrock.png",
    backdrop: ["#A1141C", "#3A0D10"],
    description:
      "Arena rock and highway anthems, hosted in the game by Lindsey Buckingham and Michael McDonald. The full GTA VI station, on shuffle.",
    source: "Plays a fan-made playlist of the station\u2019s songs from YouTube.",
    link: "https://www.youtube.com/playlist?list=PLDFfDhPBhv7A",
    linkLabel: "Open on YouTube"
  },
  {
    id: "backcountry",
    group: "Grand Theft Auto VI",
    name: "Back Country Radio",
    short: "Country",
    mark: "Country",
    numeral: "90.5",
    dial: 90.5,
    tagline: "Renegade country from Grassrivers",
    kind: "youtube",
    playlist: "PLeRpZgQ4wIBk",
    fallbackPlaylist: "PLczTFE-RleBk",
    trackCount: 24,
    albumLine: "Songs from the station in Grand Theft Auto VI",
    colors: ["#D08A3E", "#3A2718"],
    art: { word: "Back Country", num: "Radio", place: "Grassrivers, Leonida" },
    artwork: "assets/art-backcountry.png",
    backdrop: ["#9A5F24", "#3A2718"],
    description:
      "Outlaw and classic country, hosted in the game by Morgan Wallen and Lana Del Rey. All 24 songs from the GTA VI station, on shuffle.",
    source: "Plays a fan-made playlist of the station\u2019s songs from YouTube.",
    link: "https://www.youtube.com/playlist?list=PLeRpZgQ4wIBk",
    linkLabel: "Open on YouTube"
  },

  /* ───────── More stations ───────── */
  {
    id: "mirrorpark",
    group: "More stations",
    name: "Radio Mirror Park",
    short: "Mirror Park",
    numeral: "88.9",
    dial: 88.9,
    tagline: "East Vinewood, Los Santos",
    kind: "youtube",
    // Fan-made playlists of the GTA V station's songs (Rockstar doesn't publish one)
    playlist: "PLgbI0QcBNn5h1VsNjk87NmO5raQhBuTA2",
    fallbackPlaylist: "PLffQpMcmLcI_iUzuhpVQnoVtf9qPQL91I",
    trackCount: 31,
    albumLine: "Songs from the Grand Theft Auto V station",
    theme: "mirrorpark",
    art: { word: "Mirror Park", num: "88.9", place: "Los Santos" },
    artwork: "assets/art-mirrorpark.png",
    backdrop: ["#3B5C93", "#A3709F"],
    description:
      "Indie, synth-pop and chillwave from Grand Theft Auto V\u2019s Radio Mirror Park, the station Twin Shadow hosts, on shuffle.",
    source: "Plays a fan-made playlist of the station\u2019s songs from YouTube.",
    link: "https://www.youtube.com/playlist?list=PLgbI0QcBNn5h1VsNjk87NmO5raQhBuTA2",
    linkLabel: "Open on YouTube"
  },
  {
    id: "bagel",
    group: "More stations",
    name: "BAGeL Radio",
    short: "BAGeL",
    numeral: "102.5",
    dial: 102.5,
    tagline: "Alternative rock, live",
    kind: "stream",
    // BAGeL Radio's own stream, AAC first, MP3 as a backup
    streams: [
      "https://ais-sa3.cdnstream1.com/2606_128.aac",
      "https://ais-sa3.cdnstream1.com/2606_128.mp3"
    ],
    city: "New York",
    timeZone: "America/New_York",
    colors: ["#34343A", "#C9962E"],
    art: { word: "BAGeL", num: "Radio", place: "New York" },
    artwork: "assets/art-bagel.png",
    backdrop: ["#3A3A42", "#8A6418"],
    description:
      "Hand-picked alternative and indie rock around the clock: post-punk, garage, noise pop and new finds, from a library of thousands of songs.",
    source: "Live stream from BAGeL Radio.",
    link: "https://bagelradio.com/listen",
    linkLabel: "Open BAGeL Radio",
    errorText:
      "BAGeL Radio isn\u2019t reaching this browser. Check your connection, then try again."
  },
  {
    id: "daydream",
    group: "More stations",
    name: "Daydream",
    short: "Daydream",
    numeral: "104.1",
    dial: 104.1,
    tagline: "Dream pop, in the spirit of Her\u2019s",
    kind: "youtube",
    // Several playlists mixed into one station. A higher weight means that
    // playlist comes up more often. Add or remove albums freely.
    sources: [
      { list: "PLjEzkefY3NzR7xcuUaePU3b-fUcaiDOZ5", weight: 2 },   // Her's – Songs of Her's (Heist or Hit)
      { list: "PLjEzkefY3NzShSmokuidJfsp-3ixZO5AD", weight: 2 },   // Her's – Invitation to Her's (Heist or Hit)
      { list: "OLAK5uy_nNyWptrp0g5Gv-DAdT7F9MnuM6OZs1sWs", weight: 1 }, // Men I Trust – Oncle Jazz
      { list: "PLH3khpSaI6b0t_UMYdmIoVhgb2pHHML57", weight: 1 },   // boy pablo – Wachito Rico
      { list: "OLAK5uy_lJhgJGovF9f5UQxgIRYbl5-AedHEqaMBs", weight: 1 }, // Beach Fossils – Beach Fossils
      { list: "PLZqsyBiYZFQ3L7m3H3heAFw9NuHgn9wyH", weight: 1 },   // Wild Nothing – Nocturne
      { list: "PLt3OH689GzU4hk0-5MarMhrZzHkYsB9yT", weight: 1 },   // Mac DeMarco – Salad Days and more
      { list: "PLMpyjBqdh8YaDOZFIeEUfTrLTlxo11-HW", weight: 1 }    // BIRP! – bedroom pop and dream pop, 2018
    ],
    shuffleLine: "Her\u2019s, and bands like them",
    albumLine: "Men I Trust, boy pablo, Beach Fossils, Wild Nothing and more",
    colors: ["#E58FAE", "#5D86D6"],
    art: { word: "Daydream", num: "", place: "Dream pop" },
    artwork: "assets/art-daydream.png",
    backdrop: ["#B85B80", "#3F64B0"],
    description:
      "Her\u2019s two albums mixed with jangly, hazy records from Men I Trust, boy pablo, Beach Fossils, Wild Nothing and Mac DeMarco, on shuffle.",
    source: "Plays albums from YouTube, mostly from the bands\u2019 own labels.",
    link: "https://www.youtube.com/playlist?list=PLjEzkefY3NzR7xcuUaePU3b-fUcaiDOZ5",
    linkLabel: "Open Songs of Her\u2019s on YouTube"
  },
  {
    id: "magic",
    group: "More stations",
    name: "Magic 106.7",
    short: "Magic",
    numeral: "106.7",
    dial: 106.7,
    tagline: "Relax and unwind",
    // Shown instead of the tagline between these dates (month-day, station's time zone)
    seasonal: { from: "11-14", to: "12-26", text: "Boston\u2019s Christmas Station" },
    kind: "stream",
    // WMJX Boston, AAC stream from Audacy. Audacy only serves it to US listeners.
    streams: ["https://live.amperwave.net/direct/audacy-wmjxfmaac-imc"],
    city: "Boston",
    timeZone: "America/New_York",
    // Weekly lineup in Boston time. days: 0 = Sunday … 6 = Saturday.
    schedule: [
      { days: [1, 2, 3, 4, 5], start: "05:30", end: "10:00", show: "Morning Magic with David, Sue & Kendra" },
      { days: [1, 2, 3, 4, 5], start: "10:00", end: "15:00", show: "Nancy Quill" },
      { days: [1, 2, 3, 4, 5], start: "15:00", end: "20:00", show: "Mark Laurence" },
      { days: [1, 2, 3, 4, 5], start: "20:00", end: "24:00", show: "Bedtime Magic with David Allan Boucher" },
      { days: [0, 6], start: "00:00", end: "06:00", show: "Magic Weekend" }
    ],
    theme: "magic",
    art: { word: "magic", num: "106.7", place: "Boston" },
    artwork: "assets/art-magic.png",
    backdrop: ["#2448B8", "#5A2FCF"],
    description:
      "Boston\u2019s soft favorites, live on 106.7 FM, with Christmas music all through the holidays. Plays only on US connections.",
    source: "Live stream from Audacy.",
    link: "https://www.audacy.com/magic1067",
    linkLabel: "Open on Audacy",
    errorText:
      "Magic 106.7 isn\u2019t reaching this browser. Audacy streams it only to listeners in the US."
  }
];
