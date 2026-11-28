// Pure decision logic: no DOM, no network. Fully unit-tested.
export const CATS = [
  { id: 'good', label: 'Good', color: '#6BAF6B' },
  { id: 'satisfactory', label: 'Satisfactory', color: '#A8C66C' },
  { id: 'moderate', label: 'Moderate', color: '#E3C04D' },
  { id: 'poor', label: 'Poor', color: '#E8944A' },
  { id: 'verypoor', label: 'Very Poor', color: '#D9534F' },
  { id: 'severe', label: 'Severe', color: '#7E2A33' },
];
// CPCB-style breakpoints (ug/m3). Edit here if the official table changes.
const PM25 = [30, 60, 90, 120, 250];
const PM10 = [50, 100, 250, 350, 430];
// Rough g CO2e per passenger-km ranges [low, high]. Estimates, not measurements.
export const FACTORS = { car: [120, 190], bike: [30, 70], bus: [20, 70], metro: [20, 45], walk: [0, 0] };

const idx = (v, b) => {
  if (v == null || Number.isNaN(v)) return -1;
  const i = b.findIndex((m) => v <= m);
  return i < 0 ? b.length : i;
};

/** Worst of the PM2.5 and PM10 categories, or null when there is no data. */
export function category(pm25, pm10) {
  const i = Math.max(idx(pm25, PM25), idx(pm10, PM10));
  return i < 0 ? null : { ...CATS[i], index: i };
}

/** Estimated kg CO2e saved per month as a [lo, hi] range (22 working days, round trip). */
export function monthlySaving(from, to, km, days = 22) {
  if (!FACTORS[from] || !FACTORS[to] || !(km > 0)) return null;
  const k = (km * 2 * days) / 1000;
  const r = (x) => Math.round(Math.max(0, x) * 10) / 10;
  return { lo: r((FACTORS[from][0] - FACTORS[to][1]) * k), hi: r((FACTORS[from][1] - FACTORS[to][0]) * k) };
}

/** Rule-based plan from household profile and measured air. Works with no AI. */
export function buildPlan(p = {}, air) {
  const cat = category(air?.pm25, air?.pm10);
  if (!cat) return { cat: null, level: null, confidence: 'low', rules: ['no-data'], routine: [], indoor: [], sustainable: [] };
  const sensitive = (p.who || []).some((w) => ['child', 'elder', 'asthma'].includes(w));
  const level = Math.min(5, cat.index + (sensitive && cat.index >= 1 ? 1 : 0));
  const rules = [`aqi-${cat.id}`];
  if (sensitive) rules.push('sensitive');
  const routine = [], indoor = [], sustainable = [];
  const add = (list, id, t, why) => { list.push({ t, why }); rules.push(id); };

  if (level <= 1) {
    add(routine, 'r-ok', 'Keep your normal outdoor routine and walk or cycle for short trips.', 'Air is in a healthy range, so the benefit of activity outweighs the exposure.');
    add(indoor, 'i-vent', 'Open windows for 10 to 15 minutes to air out your rooms.', 'Clean outdoor air dilutes indoor pollutants.');
  } else {
    if (level >= 4) add(routine, 'r-avoid', 'Skip outdoor exercise and keep children and elders indoors where possible.', 'At this level even short outdoor exposure adds a lot of fine particles to the lungs.');
    else add(routine, 'r-timing', 'Keep outdoor exercise short and prefer midday over early morning and evening.', 'Winter smog usually peaks in the cold, still hours of morning and evening.');
    if (level >= 3) add(routine, 'r-mask', p.mask ? 'Wear your N95 or FFP2 mask outdoors, sealed around nose and chin.' : 'Get an N95 or FFP2 mask for outdoor trips and fit it snugly to your face.', 'Fit matters: a loose mask lets fine particles leak in.');
    add(indoor, 'i-close', 'Keep windows closed during the morning and evening peaks.', 'This usually lowers indoor fine particles; the size of the effect depends on how leaky your home is.');
    if (p.purifier) add(indoor, 'i-purifier', 'Run your purifier in the room where you spend most time, with doors closed.', 'Filters work best in a closed room.');
    else add(indoor, 'i-diy', 'Make a box-fan filter: tape a clean HVAC filter to a box fan and run it in one room.', 'A low-cost way to clean room air when you have no purifier; results depend on room size and filter.');
    add(indoor, 'i-clean', 'Wet-mop instead of dry sweeping, and skip incense, mosquito coils and indoor fires.', 'Dry sweeping lifts dust and burning adds fine particles indoors.');
  }
  if (p.fuel === 'wood') add(indoor, 'i-fuel', 'Use a chimney or exhaust fan while cooking, and switch to LPG or induction when you can.', 'Wood and coal smoke is a major source of indoor fine particles.');

  if (['car', 'bike'].includes(p.commute) && p.km > 0) {
    const s = monthlySaving(p.commute, 'bus', p.km);
    add(sustainable, 's-commute', `Try the bus, metro or a shared ride for your ${p.km} km commute.`, `Estimated saving: ${s.lo} to ${s.hi} kg CO2e per month. This is an estimate from rough emission factors, not a measurement.`);
  } else {
    add(sustainable, 's-keep', 'Your commute is already low-emission. Keep it, and mask up when the air is Poor or worse.', 'Walking, buses and metro emit far less per person than a private car.');
  }
  add(sustainable, 's-burn', 'Never burn waste or leaves. Report open burning to your local authority or resident group.', 'Open burning pollutes the whole neighbourhood.');
  add(sustainable, 's-community', 'Start a shared carpool or school-bus plan with your neighbours.', 'Fewer vehicles per person lowers street-level emissions for everyone.');
  return { cat, level, confidence: air.pm25 != null && air.pm10 != null ? 'high' : 'medium', rules, routine, indoor, sustainable };
}

const KB = [
  { k: ['mask', 'n95', 'मास्क'], en: 'Use a well-fitted N95 or FFP2 mask outdoors when air is Poor or worse. Fit matters more than price: no gaps at the nose and chin.', hi: 'हवा खराब हो तो बाहर अच्छी फिटिंग वाला N95 या FFP2 मास्क पहनें। नाक और ठुड्डी के पास गैप नहीं होना चाहिए।' },
  { k: ['window', 'ventilat', 'खिड़की'], en: 'Keep windows closed in the morning and evening smog peaks. Air out rooms briefly when outdoor air is cleaner.', hi: 'सुबह और शाम के स्मॉग में खिड़कियाँ बंद रखें। बाहर की हवा बेहतर होने पर थोड़ी देर कमरे हवादार करें।' },
  { k: ['burn', 'waste', 'जला', 'कचरा', 'dispose', 'item', 'plastic'], en: 'Never burn waste or leaves. Give dry waste for recycling, compost wet waste, and report open burning to your local authority.', hi: 'कचरा या पत्ते कभी न जलाएँ। सूखा कचरा रीसाइक्लिंग को दें और खुले में जलाने की शिकायत स्थानीय प्रशासन को करें।' },
  { k: ['cook', 'stove', 'चूल्हा', 'खाना'], en: 'Cook with LPG or induction if you can, and always use a chimney or exhaust fan to move smoke out.', hi: 'हो सके तो LPG या इंडक्शन पर पकाएँ और धुआँ बाहर निकालने के लिए चिमनी या एक्ज़ॉस्ट फ़ैन चलाएँ।' },
  { k: ['exercise', 'run', 'walk', 'व्यायाम', 'दौड़'], en: 'When air is Poor or worse, exercise indoors. When it is better, pick midday and quieter streets.', hi: 'हवा खराब हो तो घर के अंदर व्यायाम करें। बेहतर हो तो दोपहर और कम ट्रैफ़िक वाली सड़कें चुनें।' },
  { k: ['purifier', 'filter', 'प्योरिफायर'], en: 'Run a purifier in one closed room. No purifier? A box fan with a clean HVAC filter taped on helps.', hi: 'एक बंद कमरे में प्योरिफ़ायर चलाएँ। न हो तो बॉक्स फ़ैन पर साफ़ HVAC फ़िल्टर बाँधकर चलाएँ।' },
  { k: ['kid', 'child', 'baby', 'बच्च'], en: 'Keep children indoors during morning smog peaks. Limit heavy outdoor running and fit a child-sized N95 mask if heading out.', hi: 'सुबह के स्मॉग में बच्चों को घर के अंदर रखें। बाहर भारी दौड़-भाग से बचें और ज़रूरत पर बच्चों का N95 मास्क पहनाएँ।' },
];
/** Offline answer used when the AI service is unavailable. */
export function basicAnswer(q, lang = 'en') {
  const s = String(q).toLowerCase();
  const m = KB.find((e) => e.k.some((w) => s.includes(w)));
  if (m) return m[lang] || m.en;
  return lang === 'hi'
    ? 'मैं अभी बेसिक मोड में हूँ। मास्क, खिड़कियाँ, खाना पकाने, कचरा जलाने, व्यायाम या प्योरिफ़ायर के बारे में पूछें।'
    : 'I am in basic mode right now. Ask about masks, windows, cooking, burning waste, exercise or purifiers.';
}

export const scanTips = {
  smoke: { label: 'Smoke', tip: 'Visible smoke means heavy local particles. Stay indoors, close windows and avoid the area.' },
  haze: { label: 'Haze', tip: 'Haze suggests fine particles. Check the measured category above and limit outdoor exercise.' },
  dust: { label: 'Dust', tip: 'Dust is coarse particles (PM10). Wet-mop, cover your nose and mouth, and avoid dry sweeping.' },
  burning: { label: 'Burning waste', tip: 'Do not breathe this smoke. Move away and report open burning to the local authority.' },
  traffic: { label: 'Heavy traffic', tip: 'Walk on the side street away from the main road and avoid idling near exhaust.' },
  construction: { label: 'Construction', tip: 'Keep windows facing the site closed and ask the site to damp down dust.' },
};

/**
 * Safe geocoding and air fetching with timeout and friendly error messages.
 * Uses real Open-Meteo APIs exclusively.
 */
export async function searchAndFetchAir(query, { fetchFn = fetch, timeoutMs = 10000 } = {}) {
  const q = String(query || '').trim();
  if (!q) throw new Error('Please enter a city name.');

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  const opts = controller ? { signal: controller.signal } : {};

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(q)}`;
    let geoRes;
    try {
      geoRes = await fetchFn(geoUrl, opts);
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('Request timed out (10s). Check your internet connection.');
      throw new Error('Connection failed. Check your network or CSP settings.');
    }
    if (!geoRes.ok) throw new Error(`Geocoding failed (${geoRes.status}). Try a nearby major city.`);
    const geoData = await geoRes.json();
    const g = geoData.results?.[0];
    if (!g) throw new Error('City not found. Try a bigger nearby city.');

    const name = [g.name, g.country].filter(Boolean).join(', ');
    const airUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${g.latitude}&longitude=${g.longitude}&current=pm2_5,pm10`;
    let airRes;
    try {
      airRes = await fetchFn(airUrl, opts);
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('Request timed out (10s). Check your internet connection.');
      throw new Error('Air data connection failed. Check your network.');
    }
    if (!airRes.ok) throw new Error(`Air quality service returned an error (${airRes.status}).`);
    const airData = await airRes.json();
    const cur = airData.current || {};
    if (cur.pm2_5 == null && cur.pm10 == null) {
      throw new Error('No particle data available for this location. Try a nearby city.');
    }

    return {
      place: name,
      coords: { lat: g.latitude, lon: g.longitude },
      air: {
        pm25: cur.pm2_5 != null ? Math.round(cur.pm2_5) : null,
        pm10: cur.pm10 != null ? Math.round(cur.pm10) : null,
      }
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
