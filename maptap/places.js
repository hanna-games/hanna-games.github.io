// ============================================================
//  EDIT THIS FILE to set up the MapTap rounds.
//
//  name    – shown at the top of the screen ("Where is ...?")
//  lat/lng – the correct answer (right-click a spot in Google Maps
//            and click the numbers to copy them)
//  image   – optional; put photos in maptap/images/ and write
//            "images/vermont.jpg". Leave as "" for no picture.
//  message – your little note, shown after they guess
// ============================================================

const PLACES = [
  {
    name: "Vermont",
    lat: 44.4759,
    lng: -73.2121,
    image: "",
    message: "Placeholder message about Vermont!",
  },
  {
    name: "Utah",
    lat: 37.2982,
    lng: -113.0263,
    image: "",
    message: "Placeholder message about Utah!",
  },
  {
    name: "Italy",
    lat: 41.9028,
    lng: 12.4964,
    image: "",
    message: "Placeholder message about Italy!",
  },
  {
    name: "The Berlin Wall",
    lat: 52.505,
    lng: 13.4397,
    image: "",
    message: "Placeholder message about Berlin!",
  },
  {
    name: "Place #5 (TBD)",
    lat: 48.8584,
    lng: 2.2945,
    image: "",
    message: "Placeholder — pick a fifth place!",
  },
];

// How forgiving scoring is. A guess this many km away scores ~37/100.
// Smaller = harder, bigger = easier.
const SCORE_DISTANCE_KM = 1000;
