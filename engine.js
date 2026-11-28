/**
 * @fileoverview PollutionLens Deterministic Decision Engine
 * Pure business and decision logic: no DOM dependencies, no network dependencies (except geocoding helper).
 * Implements CPCB-style air quality categorization, vulnerable group adjustments,
 * household guidance generation, and transport emission reduction ranges.
 */

/**
 * Air Quality Category definition.
 * @typedef {Object} AirCategory
 * @property {string} id - Category identifier (e.g., 'good', 'severe').
 * @property {string} label - Human-readable label.
 * @property {string} color - Hex color code for UI rendering.
 * @property {number} [index] - Zero-based severity index (0 to 5).
 */

/**
 * Standard CPCB-style Air Quality Categories.
 * @type {ReadonlyArray<AirCategory>}
 */
export const CATS = Object.freeze([
  { id: 'good', label: 'Good', color: '#6BAF6B' },
  { id: 'satisfactory', label: 'Satisfactory', color: '#A8C66C' },
  { id: 'moderate', label: 'Moderate', color: '#E3C04D' },
  { id: 'poor', label: 'Poor', color: '#E8944A' },
  { id: 'verypoor', label: 'Very Poor', color: '#D9534F' },
  { id: 'severe', label: 'Severe', color: '#7E2A33' },
]);

/**
 * CPCB-style breakpoints for PM2.5 in ug/m3.
 * Thresholds: <=30 (Good), <=60 (Satisfactory), <=90 (Moderate), <=120 (Poor), <=250 (Very Poor), >250 (Severe).
 * @type {ReadonlyArray<number>}
 */
const PM25 = Object.freeze([30, 60, 90, 120, 250]);

/**
 * CPCB-style breakpoints for PM10 in ug/m3.
 * Thresholds: <=50 (Good), <=100 (Satisfactory), <=250 (Moderate), <=350 (Poor), <=430 (Very Poor), >430 (Severe).
 * @type {ReadonlyArray<number>}
 */
const PM10 = Object.freeze([50, 100, 250, 350, 430]);

/**
 * Estimated g CO2e emissions per passenger-km ranges [low, high].
 * Conservative estimates derived from published urban transport life-cycle assessments.
 * @type {Readonly<Record<string, [number, number]>>}
 */
export const FACTORS = Object.freeze({
  car: [120, 190],
  bike: [30, 70],
  bus: [20, 70],
  metro: [20, 45],
  walk: [0, 0]
});

/**
 * Find the breakpoint index for a pollutant value.
 * @param {number|null|undefined} v - Measured pollutant concentration in ug/m3.
 * @param {ReadonlyArray<number>} b - Breakpoint array.
 * @returns {number} Index of matching bracket, or -1 if invalid.
 */
const idx = (v, b) => {
  if (v == null || Number.isNaN(v)) return -1;
  const i = b.findIndex((m) => v <= m);
  return i < 0 ? b.length : i;
};

/**
 * Computes the worst-case category of PM2.5 and PM10 concentrations according to CPCB guidelines.
 * @param {number|null|undefined} pm25 - PM2.5 concentration in ug/m3.
 * @param {number|null|undefined} pm10 - PM10 concentration in ug/m3.
 * @returns {AirCategory|null} Category object including index, or null if no valid data.
 */
export function category(pm25, pm10) {
  const i = Math.max(idx(pm25, PM25), idx(pm10, PM10));
  return i < 0 ? null : { ...CATS[i], index: i };
}

/**
 * Computes estimated kg CO2e emissions saved per month by switching commute modes.
 * Based on round-trip daily commute over typical 22 working days.
 * @param {string} from - Origin transport mode ('car', 'bike').
 * @param {string} to - Destination transit mode ('bus', 'metro', 'walk').
 * @param {number} km - One-way trip distance in kilometers.
 * @param {number} [days=22] - Working days per month.
 * @returns {{ lo: number, hi: number }|null} Low and high emission savings range in kg CO2e, or null.
 */
export function monthlySaving(from, to, km, days = 22) {
  if (!FACTORS[from] || !FACTORS[to] || !(km > 0)) return null;
  const k = (km * 2 * days) / 1000;
  const r = (x) => Math.round(Math.max(0, x) * 10) / 10;
  return {
    lo: r((FACTORS[from][0] - FACTORS[to][1]) * k),
    hi: r((FACTORS[from][1] - FACTORS[to][0]) * k)
  };
}

/**
 * Household member or situation profile.
 * @typedef {Object} Profile
 * @property {string[]} [who] - Array of vulnerable members ('child', 'elder', 'asthma').
 * @property {string} [commute] - Commute mode ('car', 'bike', 'bus', 'walk').
 * @property {number} [km] - Daily commute distance in km.
 * @property {boolean} [purifier] - Whether the household owns an air purifier.
 * @property {boolean} [mask] - Whether the household owns N95 masks.
 * @property {string} [fuel] - Cooking fuel type ('lpg', 'wood', 'coal').
 */

/**
 * Generated decision plan item.
 * @typedef {Object} PlanStep
 * @property {string} t - Short action title.
 * @property {string} why - Clear impact explanation.
 */

/**
 * Complete personalized winter smog action plan.
 * @typedef {Object} Plan
 * @property {AirCategory|null} cat - Measured air category.
 * @property {number|null} level - Adjusted severity level (0 to 5) considering vulnerable groups.
 * @property {'high'|'medium'|'low'} confidence - Data confidence based on sensor availability.
 * @property {string[]} rules - Fired rule identifiers.
 * @property {PlanStep[]} routine - Outdoor activity and timing guidelines.
 * @property {PlanStep[]} indoor - Indoor air quality interventions.
 * @property {PlanStep[]} sustainable - Low-emission transport and sustainable habits.
 */

/**
 * Constructs a deterministic, personalized action plan based on household profile and measured air.
 * Operates purely offline without AI dependencies.
 * @param {Profile} [p={}] - Household profile.
 * @param {{ pm25?: number|null, pm10?: number|null }} [air] - Measured air quality concentrations.
 * @returns {Plan} Structured action plan.
 */
export function buildPlan(p = {}, air = {}) {
  const cat = category(air?.pm25, air?.pm10);
  if (!cat) {
    return {
      cat: null,
      level: null,
      confidence: 'low',
      rules: ['no-data'],
      routine: [],
      indoor: [],
      sustainable: []
    };
  }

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
    if (level >= 4) {
      add(routine, 'r-avoid', 'Skip outdoor exercise and keep children and elders indoors where possible.', 'At this level even short outdoor exposure adds a lot of fine particles to the lungs.');
    } else {
      add(routine, 'r-timing', 'Keep outdoor exercise short and prefer midday over early morning and evening.', 'Winter smog usually peaks in the cold, still hours of morning and evening.');
    }

    if (level >= 3) {
      add(routine, 'r-mask', p.mask ? 'Wear your N95 or FFP2 mask outdoors, sealed around nose and chin.' : 'Get an N95 or FFP2 mask for outdoor trips and fit it snugly to your face.', 'Fit matters: a loose mask lets fine particles leak in.');
    }

    add(indoor, 'i-close', 'Keep windows closed during the morning and evening peaks.', 'This usually lowers indoor fine particles; the size of the effect depends on how leaky your home is.');

    if (p.purifier) {
      add(indoor, 'i-purifier', 'Run your purifier in the room where you spend most time, with doors closed.', 'Filters work best in a closed room.');
    } else {
      add(indoor, 'i-diy', 'Make a box-fan filter: tape a clean HVAC filter to a box fan and run it in one room.', 'A low-cost way to clean room air when you have no purifier; results depend on room size and filter.');
    }

    add(indoor, 'i-clean', 'Wet-mop instead of dry sweeping, and skip incense, mosquito coils and indoor fires.', 'Dry sweeping lifts dust and burning adds fine particles indoors.');
  }

  if (p.fuel === 'wood') {
    add(indoor, 'i-fuel', 'Use a chimney or exhaust fan while cooking, and switch to LPG or induction when you can.', 'Wood and coal smoke is a major source of indoor fine particles.');
  }

  if (['car', 'bike'].includes(p.commute) && p.km > 0) {
    const s = monthlySaving(p.commute, 'bus', p.km);
    add(sustainable, 's-commute', `Try the bus, metro or a shared ride for your ${p.km} km commute.`, `Estimated saving: ${s.lo} to ${s.hi} kg CO2e per month. This is an estimate from rough emission factors, not a measurement.`);
  } else {
    add(sustainable, 's-keep', 'Your commute is already low-emission. Keep it, and mask up when the air is Poor or worse.', 'Walking, buses and metro emit far less per person than a private car.');
  }

  add(sustainable, 's-burn', 'Never burn waste or leaves. Report open burning to your local authority or resident group.', 'Open burning pollutes the whole neighbourhood.');
  add(sustainable, 's-community', 'Start a shared carpool or school-bus plan with your neighbours.', 'Fewer vehicles per person lowers street-level emissions for everyone.');

  return {
    cat,
    level,
    confidence: air.pm25 != null && air.pm10 != null ? 'high' : 'medium',
    rules,
    routine,
    indoor,
    sustainable
  };
}

/**
 * Offline bilingual knowledge base entries.
 * @type {ReadonlyArray<{ k: string[], en: string, hi: string }>}
 */
const KB = Object.freeze([
  { k: ['mask', 'n95', 'मास्क'], en: 'Use a well-fitted N95 or FFP2 mask outdoors when air is Poor or worse. Fit matters more than price: no gaps at the nose and chin.', hi: 'हवा खराब हो तो बाहर अच्छी फिटिंग वाला N95 या FFP2 मास्क पहनें। नाक और ठुड्डी के पास गैप नहीं होना चाहिए।' },
  { k: ['window', 'ventilat', 'खिड़की'], en: 'Keep windows closed in the morning and evening smog peaks. Air out rooms briefly when outdoor air is cleaner.', hi: 'सुबह और शाम के स्मॉग में खिड़कियाँ बंद रखें। बाहर की हवा बेहतर होने पर थोड़ी देर कमरे हवादार करें।' },
  { k: ['burn', 'waste', 'जला', 'कचरा', 'dispose', 'item', 'plastic'], en: 'Never burn waste or leaves. Give dry waste for recycling, compost wet waste, and report open burning to your local authority.', hi: 'कचरा या पत्ते कभी न जलाएँ। सूखा कचरा रीसाइक्लिंग को दें और खुले में जलाने की शिकायत स्थानीय प्रशासन को करें।' },
  { k: ['cook', 'stove', 'चूल्हा', 'खाना'], en: 'Cook with LPG or induction if you can, and always use a chimney or exhaust fan to move smoke out.', hi: 'हो सके तो LPG या इंडक्शन पर पकाएँ और धुआँ बाहर निकालने के लिए चिमनी या एक्ज़ॉस्ट फ़ैन चलाएँ।' },
  { k: ['exercise', 'run', 'walk', 'व्यायाम', 'दौड़'], en: 'When air is Poor or worse, exercise indoors. When it is better, pick midday and quieter streets.', hi: 'हवा खराब हो तो घर के अंदर व्यायाम करें। बेहतर हो तो दोपहर और कम ट्रैफ़िक वाली सड़कें चुनें।' },
  { k: ['purifier', 'filter', 'प्योरिफायर'], en: 'Run a purifier in one closed room. No purifier? A box fan with a clean HVAC filter taped on helps.', hi: 'एक बंद कमरे में प्योरिफ़ायर चलाएँ। न हो तो बॉक्स फ़ैन पर साफ़ HVAC फ़िल्टर बाँधकर चलाएँ।' },
  { k: ['kid', 'child', 'baby', 'बच्च'], en: 'Keep children indoors during morning smog peaks. Limit heavy outdoor running and fit a child-sized N95 mask if heading out.', hi: 'सुबह के स्मॉग में बच्चों को घर के अंदर रखें। बाहर भारी दौड़-भाग से बचें और ज़रूरत पर बच्चों का N95 मास्क पहनाएँ।' },
]);

/**
 * Delivers instant bilingual advice from local knowledge base when AI service is unavailable.
 * @param {string} q - User query.
 * @param {'en'|'hi'} [lang='en'] - Preferred language.
 * @returns {string} Practical guidance in under 60 words.
 */
export function basicAnswer(q, lang = 'en') {
  const s = String(q || '').toLowerCase();
  const m = KB.find((e) => e.k.some((w) => s.includes(w)));
  if (m) return m[lang] || m.en;
  return lang === 'hi'
    ? 'मैं अभी बेसिक मोड में हूँ। मास्क, खिड़कियाँ, खाना पकाने, कचरा जलाने, व्यायाम या प्योरिफ़ायर के बारे में पूछें।'
    : 'I am in basic mode right now. Ask about masks, windows, cooking, burning waste, exercise or purifiers.';
}

/**
 * Explanatory guidance for visual photo tags.
 * @type {Readonly<Record<string, { label: string, tip: string }>>}
 */
export const scanTips = Object.freeze({
  smoke: { label: 'Smoke', tip: 'Visible smoke means heavy local particles. Stay indoors, close windows and avoid the area.' },
  haze: { label: 'Haze', tip: 'Haze suggests fine particles. Check the measured category above and limit outdoor exercise.' },
  dust: { label: 'Dust', tip: 'Dust is coarse particles (PM10). Wet-mop, cover your nose and mouth, and avoid dry sweeping.' },
  burning: { label: 'Burning waste', tip: 'Do not breathe this smoke. Move away and report open burning to the local authority.' },
  traffic: { label: 'Heavy traffic', tip: 'Walk on the side street away from the main road and avoid idling near exhaust.' },
  construction: { label: 'Construction', tip: 'Keep windows facing the site closed and ask the site to damp down dust.' },
});

/**
 * Geocoding and real-time air quality resolution result.
 * @typedef {Object} SearchResult
 * @property {string} place - Formatted city and country name.
 * @property {{ lat: number, lon: number }} coords - Geographic coordinates.
 * @property {{ pm25: number|null, pm10: number|null }} air - Real-time particle concentrations.
 */

/**
 * Safe geocoding and air fetching with timeout and friendly error messages.
 * Uses real Open-Meteo APIs exclusively.
 * @param {string} query - City or location name.
 * @param {{ fetchFn?: Function, timeoutMs?: number }} [options] - Optional custom fetcher or timeout.
 * @returns {Promise<SearchResult>} Resolved location and air metrics.
 * @throws {Error} Human-friendly error on not found, network failure, or timeout.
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
