// ============================================================
//  EDIT THIS FILE to set up the MapTap rounds.
//
//  name       – shown as the title at the top of the screen
//  lat/lng    – the correct answer (right-click a spot in Google Maps
//               and click the numbers to copy them)
//  multiplier – round score is (0–100) × this
//  images     – photos in maptap/images/, shown after they guess.
//               One or more; use [] for none.
//  message    – your little note, shown under the photos
// ============================================================

const PLACES = [
  {
    name: "Arches National Park, Utah",
    lat: 38.6225, // Park Avenue / Courthouse Towers area
    lng: -109.6014,
    multiplier: 1,
    images: ["images/utah.jpg"],
    message: "Don your hiking shoes!",
  },
  {
    name: "The Indianapolis 500 track",
    lat: 39.795, // Indianapolis Motor Speedway
    lng: -86.2347,
    multiplier: 1,
    images: ["images/indy_1.jpg", "images/indy_2.jpg"],
    message: "Just keep 'er movin'!",
  },
  {
    name: "Putney Mountain, Vermont",
    lat: 42.99, // Putney Mountain, southeastern Vermont (approximate)
    lng: -72.57,
    multiplier: 2,
    images: ["images/vermont.jpg"],
    message: "Fun fact! The scenery is so pretty here that they banned roadside commercial billboards!",
  },
  {
    name: "Abbey Road, London",
    lat: 51.532, // the Beatles' zebra crossing outside Abbey Road Studios
    lng: -0.1774,
    multiplier: 3,
    images: ["images/abbey_road3.png", "images/abbey_road4.png"],
    message: "I wanna hold your hand!",
  },
  {
    name: "Venice, Italy",
    lat: 45.4371,
    lng: 12.3326,
    multiplier: 3,
    images: ["images/venice.jpg"],
    message: "Guarda che carino!",
  },
];

// How forgiving scoring is. Smaller = harder, bigger = easier.
// With 1200: 40 km = 99, 100 km = 98, 300 km = 88, 500 km = 76,
// 1000 km = 47, 2000 km = 12, 3000 km = 2.
const SCORE_DISTANCE_KM = 1200;
