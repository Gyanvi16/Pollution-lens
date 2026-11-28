/**
 * @fileoverview PollutionLens Client Application
 * Pure modern ES module: Zero external dependencies, mobile-first, 10-year-old child friendly.
 * Features live Open-Meteo air resolution, camera/photo visual clue detection,
 * deterministic 3-step action plans, and bilingual BreatheBuddy voice AI.
 */

import { category, buildPlan, basicAnswer, scanTips, monthlySaving, searchAndFetchAir } from './engine.js';

/**
 * Shorthand helper for document.getElementById.
 * @param {string} id - Element ID.
 * @returns {HTMLElement|null}
 */
const $ = (id) => document.getElementById(id);

/**
 * Shorthand helper to construct a DOM element with optional class and text content.
 * @param {string} tag - HTML tag name.
 * @param {string} [className] - CSS class name.
 * @param {string} [text] - Text content.
 * @returns {HTMLElement}
 */
const h = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
};

/**
 * Bilingual localization catalog (English & Hindi).
 * @type {Readonly<Record<'en'|'hi', Record<string, string>>>}
 */
const I18N = Object.freeze({
  en: {
    step1: 'Take a photo',
    step2: 'See the air',
    step3: 'Get easy steps',
    tagline: 'Know your air. Protect your family.',
    locPromptTitle: 'Allow location to see your air',
    locPromptSub: 'We check measured air quality around your home to suggest simple, healthy steps today.',
    allowLoc: 'Allow location',
    orSearch: 'Or search city',
    whoTitle: 'Who is at home?',
    whoChild: 'Baby',
    whoSenior: 'Elder',
    whoLungs: 'Lungs',
    commuteBus: 'Bus/walk',
    commuteCar: 'Car',
    tabScan: 'Scan',
    tabAsk: 'Ask',
    takePhoto: 'Take photo',
    uploadPhoto: 'Upload photo',
    measuredBadge: 'Measured',
    iCanSee: 'I can see:',
    looksLike: 'Looks like, not a measurement',
    whatDoYouSee: 'Or tap what you see:',
    doThisNow: 'Do this now:',
    photoNoAqi: 'Photos never give an AQI',
    listen: 'Listen',
    smoke: 'Smoke',
    dust: 'Dust',
    burning: 'Burning',
    traffic: 'Traffic',
    construction: 'Dusty site',
    clear: 'Clear sky',
    haze: 'Haze',
    buddySub: 'Your winter smog helper',
    startExercise: 'Exercise outside?',
    startKids: 'Protect my kids',
    startCooking: 'Cooking smoke',
    startWaste: 'Safe disposal (no burn)',
    welcomeMsg: 'Hi! I am BreatheBuddy. Ask me anything about winter air, masks, windows, or safe habits!',
    autoVoice: 'Speak replies aloud',
    footerNote: 'Air data from Open-Meteo. Practical winter guidance for families. Not medical advice.',
    waitingRealData: 'Choose your location to load live Open-Meteo data',
    airUnavailable: 'Data unavailable',
    airUnavailableMsg: 'Real-time PM2.5 or PM10 data is not available on Open-Meteo for this location. Please try a nearby major city.',
    cityTap: 'Choose city',
    searchCity: 'Search city',
    whyHelp: 'Why it helps:',
    estimate: 'estimate',
    noAirYet: 'Pick a location to see your air',
    camDenied: 'Camera blocked. Allow camera permission or upload a photo.',
    smartAi: 'Smart AI',
    offlineTips: 'Offline tips',
    thinking: 'Thinking…',
    analyzing: 'Analyzing photo…',
    wastePrompt: 'How do I safely dispose of or recycle this item without burning?',
  },
  hi: {
    step1: 'फ़ोटो लें',
    step2: 'हवा देखें',
    step3: 'आसान उपाय',
    tagline: 'अपनी हवा जानें। परिवार को बचाएँ।',
    locPromptTitle: 'हवा देखने के लिए लोकेशन दें',
    locPromptSub: 'हम आपके घर के आसपास की मापी गई हवा देखकर आसान और सुरक्षित उपाय बताते हैं।',
    allowLoc: 'लोकेशन चालू करें',
    orSearch: 'या शहर खोजें',
    whoTitle: 'घर में कौन है?',
    whoChild: 'बच्चा',
    whoSenior: 'बुजुर्ग',
    whoLungs: 'दमा/साँस',
    commuteBus: 'बस/पैदल',
    commuteCar: 'गाड़ी',
    tabScan: 'स्कैन',
    tabAsk: 'पूछें',
    takePhoto: 'फ़ोटो लें',
    uploadPhoto: 'फ़ोटो अपलोड करें',
    measuredBadge: 'मापा गया',
    iCanSee: 'दिख रहा है:',
    looksLike: 'अनुमान, मापा गया AQI नहीं',
    whatDoYouSee: 'या जो दिख रहा है उसे छुएँ:',
    doThisNow: 'अभी यह करें:',
    photoNoAqi: 'फ़ोटो से कभी AQI नहीं बनता',
    listen: 'सुनें',
    smoke: 'धुआँ',
    dust: 'धूल',
    burning: 'कचरा जलना',
    traffic: 'ट्रैफ़िक',
    construction: 'धूल भरी साइट',
    clear: 'साफ़ आसमान',
    haze: 'धुंध/स्मॉग',
    buddySub: 'सर्दी के स्मॉग में आपका साथी',
    startExercise: 'बाहर दौड़ें या नहीं?',
    startKids: 'बच्चों को कैसे बचाएँ?',
    startCooking: 'रसोई का धुआँ',
    startWaste: 'कचरा कैसे निपटाएँ?',
    welcomeMsg: 'नमस्ते! मैं ब्रीदबडी हूँ। हवा, मास्क, खिड़की या सुरक्षित आदतों के बारे में कुछ भी पूछें!',
    autoVoice: 'जवाब बोलकर सुनाएँ',
    footerNote: 'ओपन-मेटियो से हवा का डेटा। परिवारों के लिए व्यावहारिक सुझाव। चिकित्सीय सलाह नहीं।',
    waitingRealData: 'लाइव ओपन-मेटियो डेटा देखने के लिए स्थान चुनें',
    airUnavailable: 'डेटा उपलब्ध नहीं है',
    airUnavailableMsg: 'ओपन-मेटियो पर इस स्थान के लिए PM2.5 या PM10 का ताज़ा डेटा नहीं मिला। कृपया पास का कोई बड़ा शहर चुनें।',
    cityTap: 'स्थान चुनें',
    searchCity: 'शहर खोजें',
    whyHelp: 'यह क्यों ज़रूरी है:',
    estimate: 'अनुमान',
    noAirYet: 'हवा देखने के लिए स्थान चुनें',
    camDenied: 'कैमरा नहीं खुला। अनुमति दें या फ़ोटो अपलोड करें।',
    smartAi: 'स्मार्ट AI',
    offlineTips: 'ऑफ़लाइन टिप्स',
    thinking: 'सोच रहा हूँ…',
    analyzing: 'फ़ोटो देख रहा हूँ…',
    wastePrompt: 'इस सामान या कचरे को बिना जलाए सुरक्षित तरीके से कैसे निपटाएँ?',
  }
});

/**
 * 10-year-old child friendly air quality faces.
 * @type {ReadonlyArray<string>}
 */
const FACES = Object.freeze(['😀', '🙂', '😐', '😷', '🤒', '🚨']);

/**
 * Safe local storage wrapper with memory fallback for incognito and restricted iframe contexts.
 */
const storage = {
  get(key, fallback = null) {
    try {
      const v = localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch {
      return fallback;
    }
  },
  getJSON(key, fallback = null) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, val) {
    try {
      localStorage.setItem(key, typeof val === 'object' ? JSON.stringify(val) : String(val));
    } catch {
      // Graceful degradation when in incognito mode or quota exceeded
    }
  }
};

// Application State Variables
let lang = storage.get('pollutionlens_lang', 'en');
let place = storage.get('pollutionlens_place', '');
let coords = storage.getJSON('pollutionlens_coords', null);
let air = null;
let currentPlan = null;
let profile = storage.getJSON('pollutionlens_profile', { who: [], commute: 'bus', km: 8 });
let introDismissed = storage.get('pollutionlens_intro_dismissed') === 'true';
let speakVoice = storage.get('pollutionlens_speak') === 'true';
let cameraStream = null;
let currentFacingMode = 'environment';
let chatHistory = [];

// Initialize file:// protocol banner
if (window.location.protocol === 'file:') {
  const fb = $('fileBanner');
  if (fb) fb.hidden = false;
}

/**
 * Translates an i18n key into current active language.
 * @param {string} key
 * @returns {string}
 */
function t(key) {
  return I18N[lang]?.[key] || I18N.en[key] || key;
}

/**
 * Applies current language to all tagged DOM elements and updates dynamic state.
 */
function applyLanguage() {
  document.documentElement.lang = lang;
  $('langToggle').textContent = lang === 'en' ? 'हिं' : 'EN';
  document.querySelectorAll('[data-t]').forEach((el) => {
    const k = el.dataset.t;
    if (I18N[lang] && I18N[lang][k]) {
      el.textContent = I18N[lang][k];
    }
  });

  updateCommuteLabel();
  if (air) {
    updateAirViews();
  } else {
    $('topAirLabel').textContent = t('noAirYet');
  }
}

$('langToggle').onclick = () => {
  lang = lang === 'en' ? 'hi' : 'en';
  storage.set('pollutionlens_lang', lang);
  applyLanguage();
};

// Top Bar & Navigation Tabs
const tabScan = $('tabScan');
const tabAsk = $('tabAsk');
const scanSection = $('scanSection');
const askSection = $('askSection');

/**
 * Switches between Scan and Ask tabs with accessible ARIA management.
 * @param {'scan'|'ask'} activeTab
 */
function switchTab(activeTab) {
  if (activeTab === 'scan') {
    tabScan.classList.add('active');
    tabScan.setAttribute('aria-selected', 'true');
    tabAsk.classList.remove('active');
    tabAsk.setAttribute('aria-selected', 'false');
    scanSection.hidden = false;
    askSection.hidden = true;
  } else {
    tabAsk.classList.add('active');
    tabAsk.setAttribute('aria-selected', 'true');
    tabScan.classList.remove('active');
    tabScan.setAttribute('aria-selected', 'false');
    askSection.hidden = false;
    scanSection.hidden = true;
  }
}

tabScan.onclick = () => switchTab('scan');
tabAsk.onclick = () => switchTab('ask');

// Intro Strip
const introStrip = $('introStrip');
const closeIntroStrip = $('closeIntroStrip');
if (introDismissed && introStrip) {
  introStrip.hidden = true;
}
if (closeIntroStrip) {
  closeIntroStrip.onclick = () => {
    introStrip.hidden = true;
    storage.set('pollutionlens_intro_dismissed', 'true');
  };
}

// Location Popover Management
const locPopover = $('locationPopover');
const topLocationChip = $('topLocationChip');
const popCloseBtn = $('popCloseBtn');
const popSearchBtn = $('popSearchBtn');
const popCityInput = $('popCityInput');
const popLocBtn = $('popLocBtn');
const popStatus = $('popStatus');
const firstLocPrompt = $('firstLocPrompt');
const allowLocBtn = $('allowLocBtn');
const openCitySearchBtn = $('openCitySearchBtn');

/** Opens location popover and focuses search input. */
function openLocationPopover() {
  locPopover.hidden = false;
  popStatus.textContent = '';
  popCityInput.focus();
}

/** Closes location popover. */
function closeLocationPopover() {
  locPopover.hidden = true;
}

const liveAirBadge = $('liveAirBadge');
topLocationChip.onclick = openLocationPopover;
if (liveAirBadge) {
  liveAirBadge.onclick = openLocationPopover;
  liveAirBadge.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLocationPopover();
    }
  };
}
popCloseBtn.onclick = closeLocationPopover;
if (openCitySearchBtn) openCitySearchBtn.onclick = openLocationPopover;

// Household Row (Who is at home?)
const whoBaby = $('whoBaby');
const whoElder = $('whoElder');
const whoAsthma = $('whoAsthma');
const whoCommute = $('whoCommute');
const commuteEmoji = $('commuteEmoji');
const commuteLabel = $('commuteLabel');

/** Updates visual and accessible state of commute toggle. */
function updateCommuteLabel() {
  if (profile.commute === 'car') {
    commuteEmoji.textContent = '🚗';
    commuteLabel.textContent = t('commuteCar');
    whoCommute.classList.add('active');
  } else {
    commuteEmoji.textContent = '🚌';
    commuteLabel.textContent = t('commuteBus');
    whoCommute.classList.remove('active');
  }
}

/** Synchronizes household profile with UI toggle chips and ARIA states. */
function syncHouseholdUI() {
  const hasBaby = profile.who.includes('child');
  const hasElder = profile.who.includes('elder');
  const hasAsthma = profile.who.includes('asthma');
  const isCar = profile.commute === 'car';

  whoBaby.classList.toggle('active', hasBaby);
  whoBaby.setAttribute('aria-pressed', String(hasBaby));

  whoElder.classList.toggle('active', hasElder);
  whoElder.setAttribute('aria-pressed', String(hasElder));

  whoAsthma.classList.toggle('active', hasAsthma);
  whoAsthma.setAttribute('aria-pressed', String(hasAsthma));

  whoCommute.classList.toggle('active', isCar);
  whoCommute.setAttribute('aria-pressed', String(isCar));

  updateCommuteLabel();
}

/**
 * Toggles a member in household profile and recalculates plan.
 * @param {HTMLElement} btn
 * @param {string} val
 */
function toggleWho(btn, val) {
  const i = profile.who.indexOf(val);
  if (i >= 0) profile.who.splice(i, 1);
  else profile.who.push(val);
  storage.set('pollutionlens_profile', profile);
  syncHouseholdUI();
  if (air) recomputePlan();
}

whoBaby.onclick = () => toggleWho(whoBaby, 'child');
whoElder.onclick = () => toggleWho(whoElder, 'elder');
whoAsthma.onclick = () => toggleWho(whoAsthma, 'asthma');
whoCommute.onclick = () => {
  profile.commute = profile.commute === 'car' ? 'bus' : 'car';
  storage.set('pollutionlens_profile', profile);
  updateCommuteLabel();
  if (air) recomputePlan();
};

/**
 * Loads real Open-Meteo air data by coordinates.
 * @param {number} lat - Latitude.
 * @param {number} lon - Longitude.
 * @param {string} cityName - Formatted city name.
 */
async function loadAirData(lat, lon, cityName) {
  popStatus.textContent = lang === 'hi' ? 'हवा की ताज़ा जानकारी ला रहे हैं…' : 'Fetching real-time air quality…';
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 10000) : null;
  try {
    const res = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm2_5,pm10`, { signal: controller?.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const cur = data.current || {};
    if (cur.pm2_5 == null && cur.pm10 == null) {
      throw new Error('No particle data available on Open-Meteo');
    }
    air = {
      pm25: cur.pm2_5 != null ? Math.round(cur.pm2_5) : null,
      pm10: cur.pm10 != null ? Math.round(cur.pm10) : null,
    };
    place = cityName;
    coords = { lat, lon };
    storage.set('pollutionlens_place', place);
    storage.set('pollutionlens_coords', coords);

    $('topCityName').textContent = place;
    if (firstLocPrompt) firstLocPrompt.hidden = true;
    popStatus.textContent = '';
    closeLocationPopover();
    updateAirViews();
  } catch (err) {
    showUnavailableAirView(cityName);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Displays graceful message when real air data is missing for location.
 * @param {string} [cityName]
 */
function showUnavailableAirView(cityName) {
  air = null;
  currentPlan = null;
  $('topCityName').textContent = cityName || t('cityTap');
  const topFace = $('topAirFace');
  const topLabel = $('topAirLabel');
  const topBadge = $('liveAirBadge');
  if (topFace) topFace.textContent = '⚠️';
  if (topLabel) topLabel.textContent = t('airUnavailable');
  if (topBadge) {
    topBadge.style.borderColor = '#C9B79C';
    topBadge.style.background = '#FFF8EE';
  }

  const resultAirRing = $('resultAirRing');
  const resultAirFace = $('resultAirFace');
  const resultAirLabel = $('resultAirLabel');
  const resultAirValues = $('resultAirValues');
  if (resultAirRing) resultAirRing.style.borderColor = '#C9B79C';
  if (resultAirFace) resultAirFace.textContent = '⚠️';
  if (resultAirLabel) resultAirLabel.textContent = t('airUnavailable');
  if (resultAirValues) {
    resultAirValues.textContent = t('airUnavailableMsg');
  }

  const container = $('stepsList');
  if (container) {
    container.innerHTML = `
      <div class="action-step-card" style="border-left-color:#C9B79C;background:#FFFBF2;">
        <div class="step-main-row">
          <span class="step-icon">⚠️</span>
          <span class="step-title">${t('airUnavailable')}</span>
        </div>
        <p style="font-size:0.85rem;color:#556358;margin-top:6px;">${t('airUnavailableMsg')}</p>
      </div>
    `;
  }
}

/** Displays initial prompt asking user to select location. */
function showPromptToPickLocation() {
  air = null;
  currentPlan = null;
  $('topCityName').textContent = t('cityTap');
  const topFace = $('topAirFace');
  const topLabel = $('topAirLabel');
  const topBadge = $('liveAirBadge');
  if (topFace) topFace.textContent = '📍';
  if (topLabel) topLabel.textContent = t('noAirYet');
  if (topBadge) {
    topBadge.style.borderColor = 'var(--sand)';
    topBadge.style.background = '#fff';
  }

  const resultAirRing = $('resultAirRing');
  const resultAirFace = $('resultAirFace');
  const resultAirLabel = $('resultAirLabel');
  const resultAirValues = $('resultAirValues');
  if (resultAirRing) resultAirRing.style.borderColor = 'var(--sand)';
  if (resultAirFace) resultAirFace.textContent = '📍';
  if (resultAirLabel) resultAirLabel.textContent = t('noAirYet');
  if (resultAirValues) {
    resultAirValues.textContent = t('waitingRealData');
  }

  const container = $('stepsList');
  if (container) {
    container.innerHTML = `
      <div class="action-step-card" style="border-left-color:var(--sage);background:#FFFBF2;">
        <div class="step-main-row">
          <span class="step-icon">📍</span>
          <span class="step-title">${t('noAirYet')}</span>
        </div>
        <p style="font-size:0.85rem;color:#556358;margin-top:6px;">${t('waitingRealData')}</p>
      </div>
    `;
  }
}

let currentSearchSeq = 0;

/**
 * Searches city using geocoding and fetches live air metrics.
 * @param {string} query - City query.
 */
async function searchCity(query) {
  const q = (query || '').trim();
  if (!q) {
    popStatus.textContent = lang === 'hi' ? 'कृपया शहर का नाम लिखें।' : 'Please enter a city name.';
    popCityInput.focus();
    return;
  }

  const reqId = ++currentSearchSeq;
  popStatus.textContent = lang === 'hi' ? 'हवा की ताज़ा जानकारी ला रहे हैं…' : 'Fetching real-time air quality…';
  popSearchBtn.disabled = true;

  try {
    const result = await searchAndFetchAir(q, { timeoutMs: 10000 });
    if (reqId !== currentSearchSeq) return;

    air = result.air;
    place = result.place;
    coords = result.coords;
    storage.set('pollutionlens_place', place);
    storage.set('pollutionlens_coords', coords);

    $('topCityName').textContent = place;
    if (firstLocPrompt) firstLocPrompt.hidden = true;
    popStatus.textContent = '';
    closeLocationPopover();
    updateAirViews();
  } catch (err) {
    if (reqId !== currentSearchSeq) return;
    popStatus.textContent = err.message || (lang === 'hi' ? 'खोज विफल रही। कृपया पुनः प्रयास करें।' : 'Search failed. Please try again.');
  } finally {
    if (reqId === currentSearchSeq) {
      popSearchBtn.disabled = false;
    }
  }
}

const popCityForm = $('popCityForm');
if (popCityForm) {
  popCityForm.onsubmit = (e) => {
    e.preventDefault();
    searchCity(popCityInput.value);
  };
}
popSearchBtn.onclick = () => searchCity(popCityInput.value);
popCityInput.onkeydown = (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    searchCity(popCityInput.value);
  }
};

/** Requests device geolocation via HTML5 Geolocation API. */
function requestGeolocation() {
  if (!navigator.geolocation) {
    popStatus.textContent = 'Location not supported. Please search your city.';
    return;
  }
  popStatus.textContent = 'Detecting location…';
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      await loadAirData(pos.coords.latitude, pos.coords.longitude, 'Your location');
    },
    () => {
      popStatus.textContent = 'Location permission denied. Please search your city.';
      if (firstLocPrompt) firstLocPrompt.hidden = false;
    },
    { timeout: 10000 }
  );
}

popLocBtn.onclick = requestGeolocation;
if (allowLocBtn) allowLocBtn.onclick = requestGeolocation;

/** Updates UI widgets when air data is available. */
function updateAirViews() {
  if (!air) return;
  const cat = category(air.pm25, air.pm10);
  if (!cat) return;

  const face = FACES[cat.index] || '😷';

  // 1. Top Bar Badge
  const topFace = $('topAirFace');
  const topLabel = $('topAirLabel');
  const topBadge = $('liveAirBadge');
  if (topFace) topFace.textContent = face;
  if (topLabel) topLabel.textContent = cat.label;
  if (topBadge) {
    topBadge.style.borderColor = cat.color;
    topBadge.style.background = '#fff';
  }
  $('topCityName').textContent = place || t('cityTap');

  // 2. Scan Result Card
  const resultAirRing = $('resultAirRing');
  const resultAirFace = $('resultAirFace');
  const resultAirLabel = $('resultAirLabel');
  const resultAirValues = $('resultAirValues');
  if (resultAirRing) resultAirRing.style.borderColor = cat.color;
  if (resultAirFace) resultAirFace.textContent = face;
  if (resultAirLabel) resultAirLabel.textContent = cat.label;
  if (resultAirValues) {
    resultAirValues.textContent = `PM2.5: ${air.pm25 ?? '–'} µg/m³ · PM10: ${air.pm10 ?? '–'} µg/m³`;
  }

  // 3. Recompute Deterministic 3-Step Plan
  recomputePlan();
}

/** Generates exactly 3 tailored steps using the deterministic rule engine. */
function recomputePlan() {
  if (!air) return;
  currentPlan = buildPlan(profile, air);

  const steps = [];

  // Step 1: Routine / Outdoor activity
  if (currentPlan.level <= 1) {
    steps.push({
      icon: '🏃',
      title: lang === 'hi' ? 'सामान्य दिनचर्या रखें, पैदल चलें' : 'Keep normal outdoor routine, walk outside',
      why: currentPlan.routine[0]?.why || 'Air is healthy today.',
    });
  } else if (currentPlan.level >= 4) {
    steps.push({
      icon: '🏠',
      title: lang === 'hi' ? 'घर के अंदर रहें, बाहर न दौड़ें' : 'Stay inside and avoid outdoor exercise',
      why: currentPlan.routine[0]?.why || 'Heavy smog peak adds high particles to lungs.',
    });
  } else {
    steps.push({
      icon: '😷',
      title: lang === 'hi' ? 'बाहर N95 मास्क पहनें, दोपहर चुनें' : 'Wear N95 mask and pick midday',
      why: currentPlan.routine[0]?.why || 'Smog is lowest during warm midday hours.',
    });
  }

  // Step 2: Indoor Air Hack
  if (currentPlan.level <= 1) {
    steps.push({
      icon: '🪟',
      title: lang === 'hi' ? 'कमरों को 15 मिनट हवादार करें' : 'Open windows 15 minutes to ventilate',
      why: currentPlan.indoor[0]?.why || 'Clean outside air dilutes indoor pollutants.',
    });
  } else {
    steps.push({
      icon: '🪟',
      title: lang === 'hi' ? 'सुबह-शाम खिड़कियाँ बंद रखें' : 'Keep windows closed during smog peaks',
      why: currentPlan.indoor[0]?.why || 'Keeps outdoor smog particles from entering rooms.',
    });
  }

  // Step 3: Sustainable Choice / Commute Impact
  if (profile.commute === 'car') {
    const s = monthlySaving('car', 'bus', profile.km || 8);
    const rangeText = s ? `save ${s.lo}–${s.hi} kg CO2e (${t('estimate')})` : '';
    steps.push({
      icon: '🚌',
      title: lang === 'hi' ? `बस या मेट्रो लें: ${s ? s.lo + '–' + s.hi + ' किलो CO2e बचत' : 'कम प्रदूषण'}` : `Switch to bus or metro: ${rangeText}`,
      why: lang === 'hi' ? `अनुमानित बचत: ${s?.lo} से ${s?.hi} किग्रा CO2e प्रति माह।` : `Estimated saving: ${s?.lo} to ${s?.hi} kg CO2e per month.`,
    });
  } else {
    steps.push({
      icon: '🚫',
      title: lang === 'hi' ? 'कचरा या पत्ते कभी न जलाएँ' : 'Never burn waste, compost leaves safely',
      why: lang === 'hi' ? 'खुले में जलाने से पूरे मोहल्ले में गंभीर धुआँ फैलता है।' : 'Open burning creates toxic street-level smoke for everyone.',
    });
  }

  renderSteps(steps);
}

/**
 * Renders action steps to DOM with interactive accessible "Why" toggles.
 * @param {Array<{ icon: string, title: string, why: string }>} steps
 */
function renderSteps(steps) {
  const container = $('stepsList');
  if (!container) return;
  container.innerHTML = '';

  steps.slice(0, 3).forEach((st) => {
    const card = h('div', 'action-step-card');
    const mainRow = h('div', 'step-main-row');
    const icon = h('span', 'step-icon', st.icon);
    const title = h('span', 'step-title', st.title);
    mainRow.append(icon, title);

    const whyBtn = h('button', 'why-toggle');
    whyBtn.type = 'button';
    whyBtn.setAttribute('aria-expanded', 'false');
    whyBtn.setAttribute('aria-label', `${t('whyHelp')} ${st.title}`);
    whyBtn.innerHTML = `💡 ${t('whyHelp')} <span style="font-size:0.75rem;">▼</span>`;

    const whyBody = h('div', 'why-body', st.why);
    whyBody.hidden = true;

    whyBtn.onclick = () => {
      whyBody.hidden = !whyBody.hidden;
      whyBtn.setAttribute('aria-expanded', String(!whyBody.hidden));
      whyBtn.querySelector('span').textContent = whyBody.hidden ? '▼' : '▲';
    };

    card.append(mainRow, whyBtn, whyBody);
    container.append(card);
  });
}

// "Listen" Button: SpeechSynthesis for Scan Results
const listenScanBtn = $('listenScanBtn');
if (listenScanBtn) {
  listenScanBtn.onclick = () => {
    if (!('speechSynthesis' in window)) return;
    const cat = air ? category(air.pm25, air.pm10) : null;
    const catLabel = cat ? cat.label : 'moderate';
    let text = lang === 'hi'
      ? `हवा ${catLabel} है। यहाँ आज के तीन मुख्य कदम हैं। `
      : `Air is ${catLabel}. Here are your three steps for today. `;

    const stepCards = document.querySelectorAll('.step-title');
    stepCards.forEach((sc, i) => {
      text += `${i + 1}. ${sc.textContent}. `;
    });

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  };
}

// Camera & Photo Scanner
const openCamBtn = $('openCamBtn');
const uploadInput = $('uploadInput');
const camBox = $('camBox');
const videoPreview = $('videoPreview');
const snapBtn = $('snapBtn');
const flipCamBtn = $('flipCamBtn');
const closeCamBtn = $('closeCamBtn');
const camError = $('camError');
const aiCluesRow = $('aiCluesRow');

/**
 * Resizes image and strips EXIF/GPS metadata via HTML5 Canvas.
 * @param {CanvasImageSource} src - Image source.
 * @param {number} origW - Original width.
 * @param {number} origH - Original height.
 * @returns {string} Clean Base64 JPEG data URL.
 */
function shrinkImage(src, origW, origH) {
  if (!src || !origW || !origH) return '';
  const maxDim = 800;
  const ratio = Math.min(1, maxDim / Math.max(origW, origH));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(origW * ratio));
  canvas.height = Math.max(1, Math.round(origH * ratio));
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.7);
}

/** Starts live video stream preview. */
async function startCamera() {
  camError.hidden = true;
  camError.textContent = '';
  try {
    if (cameraStream) stopCamera();
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: currentFacingMode } },
      audio: false,
    });
    videoPreview.srcObject = cameraStream;
    camBox.hidden = false;
    await videoPreview.play();
  } catch (err) {
    stopCamera();
    camError.textContent = t('camDenied');
    camError.hidden = false;
  }
}

/** Stops video preview and releases media tracks. */
function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((trk) => trk.stop());
    cameraStream = null;
  }
  camBox.hidden = true;
}

if (openCamBtn) openCamBtn.onclick = startCamera;
if (closeCamBtn) closeCamBtn.onclick = stopCamera;
if (flipCamBtn) {
  flipCamBtn.onclick = () => {
    currentFacingMode = currentFacingMode === 'environment' ? 'user' : 'environment';
    startCamera();
  };
}

if (snapBtn) {
  snapBtn.onclick = () => {
    if (!videoPreview.videoWidth) return;
    const base64 = shrinkImage(videoPreview, videoPreview.videoWidth, videoPreview.videoHeight);
    stopCamera();
    analyzePhoto(base64);
  };
}

if (uploadInput) {
  uploadInput.onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      const base64 = shrinkImage(bmp, bmp.width, bmp.height);
      analyzePhoto(base64);
    } catch {
      camError.textContent = 'Could not load image file.';
      camError.hidden = false;
    }
    e.target.value = '';
  };
}

/**
 * Analyzes photo using AI vision proxy to identify visual pollution clues.
 * @param {string} base64Url
 */
async function analyzePhoto(base64Url) {
  aiCluesRow.innerHTML = `<span class="clue-chip">⏳ ${t('analyzing')}</span>`;
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        image: base64Url,
        lang,
        context: {
          aqi: air ? category(air.pm25, air.pm10)?.label : null,
          pm25: air?.pm25,
          pm10: air?.pm10,
        },
        messages: [{
          role: 'user',
          content: 'List 1 to 4 visible pollution clues in this photo (smoke, haze, dust, burning, traffic, construction, clear) as short bullet chips. Keep under 30 words. Never claim this photo measures AQI.'
        }],
      }),
    });

    if (!res.ok) throw new Error('AI Unavailable');
    const data = await res.json();
    displayAiClues(data.reply);
  } catch {
    aiCluesRow.innerHTML = `<span class="clue-chip">🌫️ ${t('haze')}</span>`;
  }
}

/**
 * Parses and displays visual clue chips from AI response text.
 * @param {string} text
 */
function displayAiClues(text) {
  aiCluesRow.innerHTML = '';
  const lines = text.split('\n').filter((l) => l.trim().length > 0).slice(0, 4);
  if (!lines.length) {
    aiCluesRow.innerHTML = `<span class="clue-chip">🌫️ ${t('haze')}</span>`;
    return;
  }
  lines.forEach((l) => {
    const cleaned = l.replace(/^[-*•0-9.)\s]+/, '').trim().slice(0, 30);
    if (cleaned) {
      const chip = h('span', 'clue-chip', '🔍 ' + cleaned);
      aiCluesRow.append(chip);
    }
  });
}

// Fallback: Manual "What do you see?" Buttons
document.querySelectorAll('.fallback-tap-chip').forEach((btn) => {
  btn.onclick = () => {
    aiCluesRow.innerHTML = `<span class="clue-chip">👉 ${btn.textContent.trim()}</span>`;
    document.querySelectorAll('.fallback-tap-chip').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
  };
});

// SECTION 2: ASK (BreatheBuddy Chatbot)
const chatLog = $('chatLog');
const chatInput = $('chatInput');
const chatSendBtn = $('chatSendBtn');
const micBtn = $('micBtn');
const chatPhotoInput = $('chatPhotoInput');
const voiceReplyToggle = $('voiceReplyToggle');
const aiBadge = $('aiBadge');
const chatModeNote = $('chatModeNote');

voiceReplyToggle.checked = speakVoice;
voiceReplyToggle.onchange = (e) => {
  speakVoice = e.target.checked;
  storage.set('pollutionlens_speak', String(speakVoice));
  if (!speakVoice && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};

/**
 * Appends a chat bubble to the conversation log.
 * @param {'user'|'bot'} role
 * @param {string} text
 * @returns {HTMLElement}
 */
function addMessage(role, text) {
  const bubble = h('div', `bubble ${role}`);
  const span = h('span', '', text);
  bubble.append(span);

  if (role === 'bot') {
    const spkBtn = h('button', 'bubble-speaker-btn', '🔊');
    spkBtn.type = 'button';
    spkBtn.setAttribute('aria-label', lang === 'hi' ? 'जवाब बोलकर सुनें' : 'Listen to reply aloud');
    spkBtn.onclick = () => speakText(text);
    bubble.append(spkBtn);
  }

  chatLog.append(bubble);
  chatLog.scrollTop = chatLog.scrollHeight;
  return bubble;
}

/**
 * Reads text aloud using speech synthesis.
 * @param {string} text
 */
function speakText(text) {
  if (!('speechSynthesis' in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

/**
 * Sends a query to BreatheBuddy assistant with measured air context.
 * @param {string} query
 * @param {string|null} [attachedImage=null]
 */
async function askBuddy(query, attachedImage = null) {
  const cleanQ = query.trim();
  if (!cleanQ) return;

  addMessage('user', cleanQ);
  chatHistory.push({ role: 'user', content: cleanQ });

  const botBubble = addMessage('bot', t('thinking'));

  const contextData = {
    aqi: air ? category(air.pm25, air.pm10)?.label : null,
    pm25: air?.pm25,
    pm10: air?.pm10,
    level: currentPlan?.level,
    who: profile.who,
    commute: profile.commute,
  };

  try {
    const payload = {
      messages: chatHistory.slice(-8),
      context: contextData,
      lang,
    };
    if (attachedImage) payload.image = attachedImage;

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error('API returned ' + res.status);
    const data = await res.json();
    const reply = data.reply;

    botBubble.querySelector('span').textContent = reply;
    chatHistory.push({ role: 'assistant', content: reply });
    aiBadge.className = 'ai-badge badge-smart';
    aiBadge.textContent = t('smartAi');
    chatModeNote.textContent = '';

    if (speakVoice) speakText(reply);
  } catch {
    const offlineReply = basicAnswer(cleanQ, lang);
    botBubble.querySelector('span').textContent = offlineReply;
    chatHistory.push({ role: 'assistant', content: offlineReply });
    aiBadge.className = 'ai-badge badge-offline';
    aiBadge.textContent = t('offlineTips');
    chatModeNote.textContent = t('offlineTips');

    if (speakVoice) speakText(offlineReply);
  }
}

// Chat Form Submission
$('chatForm').onsubmit = (e) => {
  e.preventDefault();
  const q = chatInput.value.trim();
  if (q) {
    chatInput.value = '';
    askBuddy(q);
  }
};

// 4 Starter Cards
$('starterExercise').onclick = () => askBuddy(lang === 'hi' ? 'क्या आज बाहर व्यायाम या दौड़ लगाना सुरक्षित है?' : 'Is it safe to exercise or run outside today?');
$('starterKids').onclick = () => askBuddy(lang === 'hi' ? 'प्रदूषण से बच्चों को कैसे बचाएँ?' : 'How should I protect my kids from winter smog?');
$('starterCooking').onclick = () => askBuddy(lang === 'hi' ? 'रसोई का धुआँ कम करने के उपाय क्या हैं?' : 'How can I reduce smoke while cooking indoors?');

// Starter 4: Dispose waste without burning (triggers photo picker or text)
const starterWaste = $('starterWaste');
const wasteFileInput = $('wasteFileInput');
starterWaste.onclick = () => {
  wasteFileInput.click();
};
wasteFileInput.onchange = async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const bmp = await createImageBitmap(file);
    const base64 = shrinkImage(bmp, bmp.width, bmp.height);
    switchTab('ask');
    askBuddy(t('wastePrompt'), base64);
  } catch {
    askBuddy(t('wastePrompt'));
  }
  e.target.value = '';
};

// Chat Photo Attachment
chatPhotoInput.onchange = async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const bmp = await createImageBitmap(file);
    const base64 = shrinkImage(bmp, bmp.width, bmp.height);
    const q = chatInput.value.trim() || (lang === 'hi' ? 'इस तस्वीर में क्या दिख रहा है और कैसे सुरक्षित रहें?' : 'What do you see in this photo and how can I stay safe?');
    chatInput.value = '';
    askBuddy(q, base64);
  } catch {
    chatModeNote.textContent = 'Could not load photo.';
  }
  e.target.value = '';
};

// Microphone Input (SpeechRecognition)
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRec) {
  let recInstance = null;
  let isListening = false;

  micBtn.onclick = () => {
    if (isListening && recInstance) {
      recInstance.stop();
      return;
    }
    recInstance = new SpeechRec();
    recInstance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    recInstance.continuous = false;
    recInstance.interimResults = false;

    recInstance.onstart = () => {
      isListening = true;
      micBtn.classList.add('listening');
    };

    recInstance.onresult = (ev) => {
      const speechText = ev.results?.[0]?.[0]?.transcript;
      if (speechText) {
        chatInput.value = speechText;
        chatInput.focus();
      }
    };

    recInstance.onerror = () => {
      isListening = false;
      micBtn.classList.remove('listening');
    };

    recInstance.onend = () => {
      isListening = false;
      micBtn.classList.remove('listening');
    };

    recInstance.start();
  };
} else {
  micBtn.style.opacity = '0.4';
  micBtn.title = 'Voice input not supported in this browser';
}

// Initial Boot
syncHouseholdUI();
applyLanguage();

if (coords && coords.lat && coords.lon && place) {
  loadAirData(coords.lat, coords.lon, place);
} else {
  if (firstLocPrompt) firstLocPrompt.hidden = false;
  showPromptToPickLocation();
}
