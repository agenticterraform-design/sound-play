// Offline support. Everything the app needs is saved on the phone the first time it opens.
// After you change any file, run:  python tools/update_sw.py   (it refreshes ASSETS and VERSION below).
const VERSION = '4cc2bd80de';
const CACHE = 'sound-play-' + VERSION;
const ASSETS = [
"./",
"css/app.css",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/icon-maskable-512.png",
"icons/icon.svg",
"index.html",
"js/app.js",
"js/art.js",
"js/audio.js",
"js/data.js",
"js/fx.js",
"js/look.js",
"js/parents.js",
"js/recorder.js",
"js/sfx.js",
"js/storage.js",
"js/world.js",
"manifest.webmanifest",
"sounds/P_hooray.mp3",
"sounds/P_like.mp3",
"sounds/P_oops.mp3",
"sounds/P_read.mp3",
"sounds/P_sticker.mp3",
"sounds/P_try.mp3",
"sounds/P_yes.mp3",
"sounds/S_a.mp3",
"sounds/S_b.mp3",
"sounds/S_d.mp3",
"sounds/S_e.mp3",
"sounds/S_f.mp3",
"sounds/S_g.mp3",
"sounds/S_h.mp3",
"sounds/S_i.mp3",
"sounds/S_k.mp3",
"sounds/S_l.mp3",
"sounds/S_m.mp3",
"sounds/S_n.mp3",
"sounds/S_o.mp3",
"sounds/S_p.mp3",
"sounds/S_r.mp3",
"sounds/S_s.mp3",
"sounds/S_t.mp3",
"sounds/S_u.mp3",
"sounds/silent.mp3",
"sounds/W_ant.mp3",
"sounds/W_apple.mp3",
"sounds/W_ball.mp3",
"sounds/W_bat.mp3",
"sounds/W_bed.mp3",
"sounds/W_bug.mp3",
"sounds/W_bus.mp3",
"sounds/W_cap.mp3",
"sounds/W_cat.mp3",
"sounds/W_crab.mp3",
"sounds/W_cup.mp3",
"sounds/W_dig.mp3",
"sounds/W_dog.mp3",
"sounds/W_dot.mp3",
"sounds/W_drum.mp3",
"sounds/W_duck.mp3",
"sounds/W_egg.mp3",
"sounds/W_fish.mp3",
"sounds/W_frog.mp3",
"sounds/W_goat.mp3",
"sounds/W_hat.mp3",
"sounds/W_hen.mp3",
"sounds/W_horse.mp3",
"sounds/W_hot.mp3",
"sounds/W_insect.mp3",
"sounds/W_kid.mp3",
"sounds/W_kite.mp3",
"sounds/W_leg.mp3",
"sounds/W_lion.mp3",
"sounds/W_log.mp3",
"sounds/W_man.mp3",
"sounds/W_mango.mp3",
"sounds/W_map.mp3",
"sounds/W_nap.mp3",
"sounds/W_net.mp3",
"sounds/W_nose.mp3",
"sounds/W_nut.mp3",
"sounds/W_octopus.mp3",
"sounds/W_pan.mp3",
"sounds/W_parrot.mp3",
"sounds/W_pen.mp3",
"sounds/W_pig.mp3",
"sounds/W_pin.mp3",
"sounds/W_pot.mp3",
"sounds/W_rat.mp3",
"sounds/W_red.mp3",
"sounds/W_rocket.mp3",
"sounds/W_sip.mp3",
"sounds/W_sit.mp3",
"sounds/W_snake.mp3",
"sounds/W_sock.mp3",
"sounds/W_sun.mp3",
"sounds/W_tag.mp3",
"sounds/W_tap.mp3",
"sounds/W_ten.mp3",
"sounds/W_tiger.mp3",
"sounds/W_tin.mp3",
"sounds/W_umbrella.mp3"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('sound-play-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Serve from the phone first (works offline), and refresh the saved copy in the background.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: sameOrigin });
    const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('Offline', { status: 503 });
  }));
});
