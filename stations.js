/*
  Dial — station list.

  Edit this file to change or add stations. Each station needs a unique `id`
  and a spot on the dial between 88 and 108 (`dial`). Two kinds are supported:

    kind: "stream"   any direct HTTPS radio stream (MP3 or AAC), via `streams`
    kind: "youtube"  a YouTube playlist ID, played on shuffle, via `playlist`
                     (optional `fallbackPlaylist` is tried if the first won't play)

  `backdrop` is the pair of colors the page fades to while the station plays and
  no album art is available. For YouTube stations the page takes its colors from
  each song's artwork instead.

  Stations appear on the presets in the order they're listed here, and the
  number keys 1–9 follow the same order.
*/
window.DIAL_STATIONS = [
  {
    id: "gta6",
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
    linkLabel: "Open on YouTube",
    errorText:
      "The GTA VI playlist didn\u2019t load from YouTube. Check your connection, then try again."
  },
  {
    id: "magic",
    name: "Magic 106.7",
    short: "Magic",
    numeral: "106.7",
    dial: 106.7,
    tagline: "Relax and unwind",
    // Shown instead of the tagline between these dates (month-day, station's time zone)
    seasonal: { from: "11-14", to: "12-26", text: "Boston\u2019s Christmas Station" },
    kind: "stream",
    // WMJX Boston, AAC stream from Audacy. Add backup URLs to this list if you find any.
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
      "Boston\u2019s soft favorites, live on 106.7 FM, with Christmas music all through the holidays.",
    source: "Live stream from Audacy.",
    link: "https://www.audacy.com/magic1067",
    linkLabel: "Open on Audacy",
    errorText:
      "Magic 106.7 isn\u2019t reaching this browser. Audacy streams some stations only to listeners in the US."
  },
  {
    id: "mirrorpark",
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
    linkLabel: "Open on YouTube",
    errorText:
      "The Radio Mirror Park playlist didn\u2019t load from YouTube. Check your connection, then try again."
  }
];
