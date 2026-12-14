window.HLApp = (function() {
  // =========================================================================
  // 1. CONSTANTS, PALETTES, 8 NUMBER FONTS & INDEXEDDB CACHE
  // =========================================================================
  var LS_DEVICE_KEY = 'hl_gas_device_token_v1';
  var LS_SESSION_KEY = 'hl_gas_session_v1';
  var LS_CREDS_KEY = 'hl_gas_saved_creds_v1';
  var LS_MANUAL_LOGOUT_KEY = 'hl_gas_manual_logout_v1';
  var LS_WAIT_SPEECH_KEY = 'hl_gas_wait_speech_v1';
  var LS_PROGRESS_KEY = 'hl_gas_progress_v2';
  var LS_LANG_PREFS_KEY = 'hl_gas_lang_prefs_v1';
  var LS_CHILD_PREFS_KEY = 'hl_gas_child_prefs_v1';
  var LS_QUIZ_PREFS_KEY = 'hl_gas_quiz_prefs_v1';
  var LS_FAVS_KEY = 'hl_gas_favs_v1';
  var LS_BRIDGE_PREFS_KEY = 'hl_gas_bridge_prefs_v1';
  var FAV_TOPIC_ID = '__FAV__';
  var FAV_GROUP_ID = '__FAV_GRP__';
  var FLAG_VN = '<svg class="flag-svg" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#DA251D"/><polygon points="15,4 16.6,8.8 21.6,8.8 17.5,11.8 19.1,16.6 15,13.6 10.9,16.6 12.5,11.8 8.4,8.8 13.4,8.8" fill="#FFFF00"/></svg>';
  var FLAG_GB = '<svg class="flag-svg" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#012169"/><path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFF" stroke-width="4.2"/><path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" stroke-width="2"/><path d="M15,0 V20 M0,10 H30" stroke="#FFF" stroke-width="6"/><path d="M15,0 V20 M0,10 H30" stroke="#C8102E" stroke-width="3.6"/></svg>';
  var IDB_NAME = 'HocLieuGasCache_v1';
  var IDB_STORE_KV = 'kv';
  var IDB_STORE_SVG = 'svgs';

  var COLOR_THEMES = {
    forest: { face: '#16A34A', side: '#15803D', dark: '#14532D', soft: '#DCFCE7', text: '#166534', border: '#86EFAC' },
    green:  { face: '#16A34A', side: '#15803D', dark: '#14532D', soft: '#DCFCE7', text: '#15803D', border: '#86EFAC' },
    amber:  { face: '#F59E0B', side: '#B45309', dark: '#78350F', soft: '#FEF3C7', text: '#B45309', border: '#FCD34D' },
    orange: { face: '#F97316', side: '#C2410C', dark: '#7C2D12', soft: '#FFEDD5', text: '#C2410C', border: '#FDBA74' },
    brown:  { face: '#A16207', side: '#78350F', dark: '#451A03', soft: '#FEF3C7', text: '#78350F', border: '#FCD34D' },
    olive:  { face: '#4D7C0F', side: '#3F6212', dark: '#1A2E05', soft: '#ECFCCB', text: '#3F6212', border: '#BEF264' },
    teal:   { face: '#0D9488', side: '#0F766E', dark: '#134E4A', soft: '#CCFBF1', text: '#0F766E', border: '#5EEAD4' },
    blue:   { face: '#2563EB', side: '#1D4ED8', dark: '#1E3A8A', soft: '#DBEAFE', text: '#1D4ED8', border: '#93C5FD' },
    purple: { face: '#9333EA', side: '#6B21A8', dark: '#4C1D95', soft: '#F3E8FF', text: '#6B21A8', border: '#D8B4FE' },
    red:    { face: '#EF4444', side: '#B91C1C', dark: '#7F1D1D', soft: '#FEE2E2', text: '#B91C1C', border: '#FCA5A5' },
    pink:   { face: '#EC4899', side: '#BE185D', dark: '#831843', soft: '#FCE7F3', text: '#BE185D', border: '#F9A8D4' }
  };

  var FONT_STYLES = [
    { name: 'Đồ chơi tròn',    family: "'Fredoka', 'Baloo 2', sans-serif",       weight: 700, scale: 1.02 },
    { name: 'Bầu bĩnh',        family: "'Baloo 2', sans-serif",                  weight: 800, scale: 1.05 },
    { name: 'Cổ điển có chân', family: "'Merriweather', Georgia, serif",         weight: 900, scale: 0.92 },
    { name: 'Viết tay tập tô', family: "'Patrick Hand', cursive, sans-serif",    weight: 700, scale: 1.12 },
    { name: 'Khối vuông đậm',  family: "'Bungee', Impact, sans-serif",           weight: 400, scale: 0.84 },
    { name: 'Đồng hồ điện tử', family: "'Chakra Petch', monospace",              weight: 700, scale: 0.98 },
    { name: 'Hình học tròn',   family: "'Comfortaa', Verdana, sans-serif",       weight: 700, scale: 0.94 },
    { name: 'Báo in sắc nét',  family: "'Playfair Display', Georgia, serif",     weight: 900, scale: 0.95 }
  ];

  var CARD_TINTS = [
    { border: '#93C5FD', shadow: '#60A5FA', tint: '#EFF6FF' },
    { border: '#FCD34D', shadow: '#F59E0B', tint: '#FFFBEB' },
    { border: '#A7F3D0', shadow: '#34D399', tint: '#ECFDF5' },
    { border: '#DDD6FE', shadow: '#A78BFA', tint: '#F5F3FF' },
    { border: '#FBCFE8', shadow: '#F472B6', tint: '#FDF2F8' },
    { border: '#BAE6FD', shadow: '#38BDF8', tint: '#F0F9FF' }
  ];

  var SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

  // =========================================================================
  // 2. SHARED APPLICATION STATE
  // =========================================================================
  var S = {
    auth: null, // { username, passHash, deviceToken }
    user: null,
    config: { APP_TITLE: 'Thế Giới Quanh Bé', BILINGUAL_BRIDGE: 'hay còn gọi là', DATA_VERSION: '1' },
    topics: [],
    groups: [],
    items: [],
    badges: [],
    svgCache: {},        // itemId/badgeId -> svgCode
    loadedSvgTopics: {}, // topicId -> true
    progress: { totalStars: 0, totalCorrect: 0, totalWrong: 0, itemStats: {}, playDate: '', playedSecondsToday: 0 },

    mode: 'learn',     // 'learn' | 'quiz'
    learnLang: 'both', // 'vi' | 'en' | 'both'
    quizLang: 'vi',    // 'vi' | 'en' (strictly 2 modes, NO bilingual)
    numChoices: 3,

    // Learn state (strict no-repeat within 1 turn)
    activeTopicId: '',
    activeGroupId: 'ALL',
    catalogGroupId: 'ALL',
    learnPool: [],
    turnSeenIds: new Set(),
    turnRemaining: [],
    currentItem: null,
    currentFontIdx: 0,
    autoSpeak: true,
    waitSpeechLock: true,
    isSpeaking: false,
    isRolling: false,
    diceRotX: -18,
    diceRotY: 22,

    // Quiz state (free mixing of Topics AND individual Groups across Topics; distractors strictly same Topic!)
    quizSelectedGroupIds: new Set(),
    quizExpandedTopics: new Set(),
    quizMistakeOnly: false,
    isGuest: false,
    isOfflineMode: false,
    favoriteIds: new Set(),
    quizNoWrongMode: false,
    quizRoundGoal: 0,
    quizRoundProgress: 0,
    quizAudioOnly: false,
    memorySelectedGroupIds: new Set(),
    memoryExpandedTopics: new Set(),
    seekSelectedGroupIds: new Set(),
    seekExpandedTopics: new Set(),
    bridgePreset: 'en_is',
    bridgeCustomText: '',
    callByName: false,
    childCallName: '',
    speechAttemptSeq: 0,
    activeVoiceChannel: '',
    activeAudioId: '',
    audioGuardsBound: false,
    quizStartedOnce: false,

    // Slide / TV Cinema Mode state
    slideSelectedGroupIds: new Set(),
    slideExpandedTopics: new Set(),
    slideLang: 'both',
    slideRepeat: 2,
    slideDelayMs: 3000,
    slideTimerMin: 15,
    slideShuffle: false,
    slideSfx: true,
    slideLoop: true,
    slidePlaylist: [],
    slideIndex: 0,
    slideActive: false,
    slidePaused: false,
    slideRunToken: 0,
    slideStepTimer: null,
    slideHudTimer: null,
    slideClockInterval: null,
    slideEndAt: 0,
    quizPool: [],
    quizBag: [],
    quizTarget: null,
    lastRoundKey: '',
    isQuizPaused: false,
    isRoundSolved: false,
    repeatTimer: null,
    nextRoundTimer: null,
    progressSyncTimer: null,
    progressDirty: false,
    progressSyncInFlight: false,
    lastProgressSyncAt: 0,
    syncCycleInterval: null,
    langSyncTimer: null,

    // Audio & UI
    speechToken: 0,
    speechLoadTimer: null,
    speechPlayTimer: null,
    speechTailTimer: null,
    speechWakeTimer: null,
    audioCtx: null,
    keepAliveOsc: null,
    keepAliveGain: null,
    keepAliveStopTimer: null,
    keepAliveRunning: false,
    ttsAudioUnlocked: false,
    activeUtterance: null,
    cachedVoices: [],
    roundAcceptAt: 0,
    roundSolvedAt: 0,
    isCssLandscape: false,
    isOrientationLocked: false,
    softFullscreenShield: false,
    kidLocked: false,
    kidUnlockHoldTimer: null,
    kidUnlockHintTimer: null,
    kidUnlockHolding: false,
    learnLoadToken: 0,
    quizLoadToken: 0,
    svgNetLoadingCount: 0,
    fsGuardPushed: false,
    wakeLockSentinel: null,
    activeQuizPointerId: null,
    quizTapLockUntil: 0
  };

  // DOM helpers
  var $ = function(id) { return document.getElementById(id); };
  var rootStyle = document.documentElement.style;

  function showLoader(msg) {
    $('loaderText').textContent = msg || 'Đang tải dữ liệu...';
    $('globalLoader').classList.add('show');
  }
  function hideLoader() { $('globalLoader').classList.remove('show'); }

  var toastTimer = null;
  function showToast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function() { el.classList.remove('show'); }, 2400);
  }

  // =========================================================================
  // 3. INDEXEDDB + DEVICE TOKEN (1 ACCOUNT = 1 BROWSER LOCK)
  // =========================================================================
  function openIdb() {
    return new Promise(function(resolve, reject) {
      if (!window.indexedDB) { reject(new Error('No IDB')); return; }
      var req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = function(e) {
        var idb = e.target.result;
        if (!idb.objectStoreNames.contains(IDB_STORE_KV)) idb.createObjectStore(IDB_STORE_KV);
        if (!idb.objectStoreNames.contains(IDB_STORE_SVG)) idb.createObjectStore(IDB_STORE_SVG);
      };
      req.onsuccess = function(e) { resolve(e.target.result); };
      req.onerror = function(e) { reject(e.target.error); };
    });
  }

  function idbGet(store, key) {
    return new Promise(function(resolve) {
      var settled = false;
      var done = function(v) {
        if (settled) return;
        settled = true;
        clearTimeout(tId);
        resolve(v);
      };
      var tId = setTimeout(function() { done(null); }, 1500);
      openIdb().then(function(idb) {
        try {
          var tx = idb.transaction(store, 'readonly');
          var req = tx.objectStore(store).get(key);
          req.onsuccess = function() { done(req.result); };
          req.onerror = function() { done(null); };
        } catch (e) { done(null); }
      }).catch(function() { done(null); });
    });
  }

  function idbPut(store, key, val) {
    return openIdb().then(function(idb) {
      return new Promise(function(resolve) {
        var tx = idb.transaction(store, 'readwrite');
        tx.objectStore(store).put(val, key);
        tx.oncomplete = function() { resolve(true); };
        tx.onerror = function() { resolve(false); };
      });
    }).catch(function() { return false; });
  }

  function generateUuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function setLongCookie(name, val) {
    try {
      var exp = new Date(Date.now() + 3650 * 86400000).toUTCString();
      var isTopLevel = (window.top === window.self); var extra = location.protocol === 'https:' ? (isTopLevel ? '; SameSite=Lax; Secure' : '; SameSite=None; Secure') : '; SameSite=Lax';
      document.cookie = name + '=' + encodeURIComponent(val) + '; expires=' + exp + '; path=/' + extra;
    } catch (e) {}
  }

  function getCookieVal(name) {
    try {
      var prefix = name + '=';
      var parts = document.cookie.split(';');
      for (var i = 0; i < parts.length; i++) {
        var c = parts[i].trim();
        if (c.indexOf(prefix) === 0) return decodeURIComponent(c.slice(prefix.length));
      }
    } catch (e) {}
    return '';
  }

  function delCookie(name) {
    try {
      var isTopLevel = (window.top === window.self); var extra = location.protocol === 'https:' ? (isTopLevel ? '; SameSite=Lax; Secure' : '; SameSite=None; Secure') : '; SameSite=Lax';
      document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + extra;
    } catch (e) {}
  }

  function getOrCreateDeviceToken() {
    var lsTok = '';
    try { lsTok = localStorage.getItem(LS_DEVICE_KEY) || ''; } catch (e) {}
    var ckTok = getCookieVal(LS_DEVICE_KEY);
    return idbGet(IDB_STORE_KV, 'deviceToken').then(function(idbTok) {
      var tok = lsTok || idbTok || ckTok || generateUuid();
      try { localStorage.setItem(LS_DEVICE_KEY, tok); } catch (e) {}
      setLongCookie(LS_DEVICE_KEY, tok);
      idbPut(IDB_STORE_KV, 'deviceToken', tok);
      return tok;
    });
  }

  function detectDeviceOS() {
    var ua = navigator.userAgent || '';
    if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1)) return 'iPad';
    if (/iPhone|iPod/i.test(ua)) return 'iPhone';
    if (/Android/i.test(ua)) return 'Android';
    if (/Windows/i.test(ua)) return 'Windows';
    if (/Mac/i.test(ua)) return 'Mac';
    if (/Linux/i.test(ua)) return 'Linux';
    return 'Khác';
  }

  function detectDeviceBrowser() {
    var ua = navigator.userAgent || '';
    if (/Zalo/i.test(ua)) return 'Zalo';
    if (/Messenger/i.test(ua)) return 'Messenger';
    if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'Facebook';
    if (/CriOS/i.test(ua)) return 'Chrome';
    if (/EdgiOS|EdgA|Edg/i.test(ua)) return 'Edge';
    if (/FxiOS|Firefox/i.test(ua)) return 'Firefox';
    if (/CocCoc|coc_coc_browser/i.test(ua)) return 'Cốc Cốc';
    if (/SamsungBrowser/i.test(ua)) return 'Samsung';
    if (/OPiOS|OPR|Opera/i.test(ua)) return 'Opera';
    if (/Chrome/i.test(ua)) return 'Chrome';
    if (/Safari/i.test(ua)) return 'Safari';
    return 'Browser';
  }

  function detectInAppBrowserName() {
    var ua = navigator.userAgent || '';
    if (/Zalo/i.test(ua)) return 'Zalo';
    if (/Messenger/i.test(ua)) return 'Messenger';
    if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'Facebook';
    if (/Instagram/i.test(ua)) return 'Instagram';
    if (/Line\//i.test(ua)) return 'LINE';
    return '';
  }

  var CACHED_DEVICE_FP = '';
  function hashString64Hex(str) {
    var h1 = 0xdeadbeef ^ str.length, h2 = 0x41c6ce57 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return ('00000000' + (h2 >>> 0).toString(16)).slice(-8) + ('00000000' + (h1 >>> 0).toString(16)).slice(-8);
  }

  function getWebGLRendererSig() {
    try {
      var canvas = document.createElement('canvas');
      var gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) return 'nogl';
      var dbg = gl.getExtension('WEBGL_debug_renderer_info');
      var ren = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      return String(ren || 'gl').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 60);
    } catch (e) {
      return 'nogl';
    }
  }

  function getDeviceFingerprint() {
    if (CACHED_DEVICE_FP) return CACHED_DEVICE_FP;
    var os = detectDeviceOS();
    var w = Math.min(screen.width || 0, screen.height || 0);
    var h = Math.max(screen.width || 0, screen.height || 0);
    var dpr = Math.round((window.devicePixelRatio || 1) * 100);
    var cores = Number(navigator.hardwareConcurrency) || 0;
    var touch = Math.min(Number(navigator.maxTouchPoints) || 0, 10);
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var gpu = getWebGLRendererSig();
    var raw = [os, w + 'x' + h, dpr, cores, touch, tz, gpu].join('|');
    CACHED_DEVICE_FP = hashString64Hex(raw);
    return CACHED_DEVICE_FP;
  }

  function getDeviceSummaryString() {
    var os = detectDeviceOS();
    var br = detectDeviceBrowser();
    var w = Math.min(screen.width || 0, screen.height || 0);
    var h = Math.max(screen.width || 0, screen.height || 0);
    return os + ' · ' + br + ' (' + w + 'x' + h + ')';
  }

  function saveLocalSession(authObj, rememberPermanent) {
    var jsonStr = JSON.stringify(authObj);
    if (rememberPermanent !== false) {
      try { localStorage.setItem(LS_SESSION_KEY, jsonStr); } catch (e) {}
      setLongCookie(LS_SESSION_KEY, jsonStr);
      idbPut(IDB_STORE_KV, 'session', authObj);
    } else {
      try { sessionStorage.setItem(LS_SESSION_KEY, jsonStr); } catch (e) {}
    }
  }

  function clearLocalSession() {
    try { localStorage.removeItem(LS_SESSION_KEY); } catch (e) {}
    try { sessionStorage.removeItem(LS_SESSION_KEY); } catch (e) {}
    delCookie(LS_SESSION_KEY);
    idbPut(IDB_STORE_KV, 'session', null);
  }

  function loadLocalSession() {
    var s = null;
    try {
      var raw = localStorage.getItem(LS_SESSION_KEY) || sessionStorage.getItem(LS_SESSION_KEY) || getCookieVal(LS_SESSION_KEY);
      if (raw) s = JSON.parse(raw);
    } catch (e) {}
    if (s && s.username && s.passHash) {
      // Đồng bộ lại cả 3 kho lưu trữ để bền vững tuyệt đối
      saveLocalSession(s, true);
      return Promise.resolve(s);
    }
    return idbGet(IDB_STORE_KV, 'session').then(function(idbSess) {
      if (idbSess && idbSess.username && idbSess.passHash) {
        saveLocalSession(idbSess, true);
        return idbSess;
      }
      return null;
    });
  }

  function saveRememberedCredentials(username, password, remember) {
    if (remember) {
      var obj = { u: username, p: password };
      var str = JSON.stringify(obj);
      try { localStorage.setItem(LS_CREDS_KEY, str); } catch (e) {}
      setLongCookie(LS_CREDS_KEY, str);
      idbPut(IDB_STORE_KV, 'creds', obj);
    } else {
      try { localStorage.removeItem(LS_CREDS_KEY); } catch (e) {}
      delCookie(LS_CREDS_KEY);
      idbPut(IDB_STORE_KV, 'creds', null);
    }
  }

  function setManualLogoutFlag(isManual) {
    try {
      if (isManual) localStorage.setItem(LS_MANUAL_LOGOUT_KEY, '1');
      else localStorage.removeItem(LS_MANUAL_LOGOUT_KEY);
    } catch (e) {}
  }

  function isManualLogoutSet() {
    try { return localStorage.getItem(LS_MANUAL_LOGOUT_KEY) === '1'; } catch (e) { return false; }
  }

  function loadRememberedCredentialsAsync() {
    var c = null;
    try {
      var raw = localStorage.getItem(LS_CREDS_KEY) || getCookieVal(LS_CREDS_KEY);
      if (raw) c = JSON.parse(raw);
    } catch (e) {}
    if (c && c.u && c.p) return Promise.resolve(c);
    return idbGet(IDB_STORE_KV, 'creds').then(function(idbC) {
      return (idbC && idbC.u && idbC.p) ? idbC : null;
    });
  }

  function restoreRememberedCredentials() {
    loadRememberedCredentialsAsync().then(function(obj) {
      if (obj && obj.u) {
        $('loginUser').value = obj.u;
        $('loginPass').value = obj.p || '';
        $('loginRemember').checked = true;
      }
    });
  }

  function updateOfflineBadge(isOffline) {
    S.isOfflineMode = !!isOffline;
    var el = $('offlineBadge');
    if (el) el.style.display = S.isOfflineMode ? 'inline-flex' : 'none';
  }

  function saveBootSnapshot(username, res) {
    if (!username || !res || res.isGuest || S.isGuest) return;
    var uname = String(username).trim().toLowerCase();
    idbPut(IDB_STORE_KV, 'bundle_' + uname, {
      savedAt: Date.now(),
      user: res.user,
      config: res.config || {},
      topics: res.topics || [],
      groups: res.groups || [],
      items: res.items || [],
      badges: res.badges || [],
      progress: res.progress || null
    });
  }

  function clearBootSnapshot(username) {
    if (!username) return;
    idbPut(IDB_STORE_KV, 'bundle_' + String(username).trim().toLowerCase(), null);
  }

  // Favorites ❤️ Bé thích nhất (lưu trên máy, 0 tốn tải Google Sheets)
  function getFavVirtualTopic() {
    var favs = getFavoriteItems();
    return {
      id: FAV_TOPIC_ID,
      nameVN: 'Bé thích nhất',
      nameEN: 'Favorites',
      icon: '❤️',
      catalogName: '❤️ Bé thích nhất',
      primaryColor: '#E11D48',
      diceBtnColor: '#F43F5E',
      bgColorTop: '#FFF1F2',
      bgColorBottom: '#FFE4E6',
      bgPreset: '',
      bgImageUrl: '',
      order: -1,
      status: 'ACTIVE',
      accessType: 'FREE',
      isLocked: false,
      totalItemsCount: favs.length,
      totalGroupsCount: 1
    };
  }

  function loadFavorites() {
    S.favoriteIds = new Set();
    if (!S.user || !S.user.userId) return;
    try {
      var raw = localStorage.getItem(LS_FAVS_KEY + '_' + S.user.userId);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) arr.forEach(function(id) { if (id) S.favoriteIds.add(String(id)); });
      }
    } catch (e) {}
  }

  function saveFavorites() {
    if (!S.user || !S.user.userId) return;
    try {
      localStorage.setItem(LS_FAVS_KEY + '_' + S.user.userId, JSON.stringify(Array.from(S.favoriteIds)));
    } catch (e) {}
  }

  function getFavoriteItems() {
    if (!S.favoriteIds || !S.favoriteIds.size) return [];
    return S.items.filter(function(it) { return S.favoriteIds.has(String(it.id)); });
  }

  function getItemsForSelectedGroups(groupSet) {
    if (!groupSet || !groupSet.size) return [];
    var includeFav = groupSet.has(FAV_GROUP_ID);
    var seen = {};
    var out = [];
    S.items.forEach(function(it) {
      var hit = groupSet.has(it.groupId) || (includeFav && S.favoriteIds && S.favoriteIds.has(String(it.id)));
      if (hit && !seen[it.id]) {
        seen[it.id] = true;
        out.push(it);
      }
    });
    return out;
  }

  function syncFavButtonUI(item) {
    var btn = $('btnFavToggle');
    if (!btn) return;
    if (!item) { btn.style.display = 'none'; return; }
    btn.style.display = 'inline-flex';
    var isFav = !!(S.favoriteIds && S.favoriteIds.has(String(item.id)));
    btn.textContent = isFav ? '❤️' : '🤍';
    btn.classList.toggle('is-fav', isFav);
    btn.title = isFav ? 'Bỏ khỏi mục Bé thích nhất' : 'Thả tim thêm vào Bé thích nhất';
  }

  function toggleCurrentItemFavorite() {
    var item = S.currentItem;
    if (!item) return;
    var id = String(item.id);
    if (S.favoriteIds.has(id)) {
      S.favoriteIds.delete(id);
      saveFavorites();
      syncFavButtonUI(item);
      showToast('🤍 Đã bỏ "' + item.nameVN + '" khỏi Bé thích nhất');
      if (S.activeTopicId === FAV_TOPIC_ID) {
        if (getFavoriteItems().length === 0) {
          var firstReal = getActiveVisibleTopics().filter(function(t) { return !t.isLocked; })[0] || getActiveVisibleTopics()[0];
          if (firstReal) selectLearnTopic(firstReal.id);
        } else {
          renderGroupBar();
          resetLearnTurn(false);
        }
      }
    } else {
      S.favoriteIds.add(id);
      saveFavorites();
      syncFavButtonUI(item);
      showToast('❤️ Đã thêm "' + item.nameVN + '" vào Bé thích nhất!');
    }
  }

  // Lazy-load SVGs for a topic with IndexedDB cache keyed by DATA_VERSION
  function ensureTopicSvgsLoaded(topicId, loaderMsg) {
    if (!topicId || S.loadedSvgTopics[topicId]) return Promise.resolve();
    var hasAnySvg = (topicId === '__BADGES__')
      ? S.badges.some(function(b) { return b.hasSvg; })
      : S.items.some(function(it) { return it.topicId === topicId && it.hasSvg; });
    if (!hasAnySvg) { S.loadedSvgTopics[topicId] = true; return Promise.resolve(); }

    var cacheKey = 'svg_' + topicId + '_v' + (S.config.DATA_VERSION || '1');
    return idbGet(IDB_STORE_SVG, cacheKey).then(function(cached) {
      if (cached && typeof cached === 'object') {
        Object.keys(cached).forEach(function(k) { S.svgCache[k] = cached[k]; });
        S.loadedSvgTopics[topicId] = true;
        return;
      }
      var shouldShowSpinner = (loaderMsg !== false);
      if (shouldShowSpinner) {
        S.svgNetLoadingCount++;
        var defaultMsg = 'Đang tải hình ảnh... Vui lòng chờ trong giây lát!';
        if (topicId === '__BADGES__') {
          defaultMsg = 'Đang tải hình ảnh Huy hiệu... Vui lòng chờ trong giây lát!';
        } else {
          var tObj = getTopicById(topicId);
          if (tObj && tObj.nameVN) {
            defaultMsg = 'Đang tải hình ảnh "' + tObj.nameVN + '"... Chờ trong giây lát nhé!';
          }
        }
        showLoader(typeof loaderMsg === 'string' && loaderMsg ? loaderMsg : defaultMsg);
      }

      return new Promise(function(resolve) {
        var finishNet = function() {
          if (shouldShowSpinner) {
            S.svgNetLoadingCount = Math.max(0, S.svgNetLoadingCount - 1);
            if (S.svgNetLoadingCount === 0) hideLoader();
          }
          resolve();
        };
        google.script.run
          .withSuccessHandler(function(res) {
            if (res && res.kicked) {
              if (shouldShowSpinner) { S.svgNetLoadingCount = 0; hideLoader(); }
              handleSessionKicked(res.error);
              resolve();
              return;
            }
            if (res && res.ok && res.svgs) {
              Object.keys(res.svgs).forEach(function(k) { S.svgCache[k] = res.svgs[k]; });
              S.loadedSvgTopics[topicId] = true;
              idbPut(IDB_STORE_SVG, cacheKey, res.svgs);
            }
            finishNet();
          })
          .withFailureHandler(function() {
            finishNet();
            showToast('⚠️ Tải hình hơi chậm, hãy thử bấm lại chủ đề nhé!');
          })
          .apiGetTopicSvgs(S.auth, topicId);
      });
    });
  }

  function ensureTopicsSvgsLoaded(topicIds, loaderMsg) {
    return Promise.all(topicIds.map(function(tid) { return ensureTopicSvgsLoaded(tid, loaderMsg); }));
  }

  // =========================================================================
  // 4. AUDIO ENGINE: ZERO-CLIPPING 2-STAGE TTS (DAC KEEP-ALIVE + DUAL AUDIO)
  // =========================================================================
  function loadSystemVoices() {
    if ('speechSynthesis' in window) S.cachedVoices = window.speechSynthesis.getVoices() || [];
  }
  if ('speechSynthesis' in window) {
    loadSystemVoices();
    window.speechSynthesis.onvoiceschanged = loadSystemVoices;
  }

  function findVoiceForLang(langCode) {
    if (!('speechSynthesis' in window)) return null;
    var voices = window.speechSynthesis.getVoices().length ? window.speechSynthesis.getVoices() : S.cachedVoices;
    var prefix = langCode === 'en' ? 'en' : 'vi';
    var matched = voices.filter(function(v) {
      var l = (v.lang || '').toLowerCase().replace('_', '-');
      var n = (v.name || '').toLowerCase();
      if (prefix === 'vi') return l === 'vi' || l.indexOf('vi-') === 0 || /vietnam|tiếng việt|linh|hoaimy|namminh/.test(n);
      return l === 'en-us' || l === 'en-gb' || l.indexOf('en-') === 0;
    });
    if (!matched.length) return null;
    return matched.find(function(v) { return /google/i.test(v.name); }) || matched[0];
  }

  function getAudioCtx() {
    try {
      if (!S.audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        S.audioCtx = new AC();
      }
      if (S.audioCtx.state === 'suspended') S.audioCtx.resume();
      return S.audioCtx;
    } catch (e) { return null; }
  }

  // Giữ mạch âm thanh (DAC / loa Samsung Tab / Bluetooth) luôn thức trong lúc đọc
  // để tuyệt đối không bị mất chữ đầu câu hay mất âm cuối!
  function startAudioKeepAlive() {
    clearTimeout(S.keepAliveStopTimer);
    S.keepAliveStopTimer = null;
    var ctx = getAudioCtx();
    if (!ctx) return false;
    if (S.keepAliveRunning) return true; // Đã thức sẵn -> không cần đợi thêm
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(22, ctx.currentTime); // Tần số siêu trầm, tai người & loa tablet không nghe thấy
      gain.gain.setValueAtTime(0.00015, ctx.currentTime); // -76dB, hoàn toàn im lặng nhưng giữ DAC không ngủ
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      S.keepAliveOsc = osc;
      S.keepAliveGain = gain;
      S.keepAliveRunning = true;
      return false; // Vừa mới đánh thức -> nên đợi ~170ms cho mạch loa mở hẳn
    } catch (e) {
      return true;
    }
  }

  function scheduleAudioKeepAliveStop(delayMs) {
    clearTimeout(S.keepAliveStopTimer);
    S.keepAliveStopTimer = setTimeout(function() {
      try {
        if (S.keepAliveOsc) { S.keepAliveOsc.stop(); S.keepAliveOsc.disconnect(); }
        if (S.keepAliveGain) { S.keepAliveGain.disconnect(); }
      } catch (e) {}
      S.keepAliveOsc = null;
      S.keepAliveGain = null;
      S.keepAliveRunning = false;
    }, delayMs || 2200);
  }

  function bindAudioExclusivityGuards() {
    if (S.audioGuardsBound) return;
    S.audioGuardsBound = true;
    ['ttsAudio', 'ttsAudio2'].forEach(function(id) {
      var el = $(id);
      if (!el) return;
      var enforceGuard = function() {
        if (el._isSilentUnlock) return;
        var valid = (
          S.activeVoiceChannel === 'audio' &&
          S.activeAudioId === id &&
          el._activeToken === S.speechToken &&
          el._activeAttempt === S.speechAttemptSeq
        );
        if (!valid) {
          hardStopAudioEl(el);
        }
      };
      el.addEventListener('play', enforceGuard);
      el.addEventListener('playing', enforceGuard);
    });
  }

  function unlockAudio() {
    bindAudioExclusivityGuards();
    getAudioCtx();
    if (S.ttsAudioUnlocked) return;
    S.ttsAudioUnlocked = true;
    // Chỉ mồi im lặng khi hiện tại chưa có kênh giọng đọc nào đang chạy
    if (S.isSpeaking || S.activeVoiceChannel) return;
    ['ttsAudio', 'ttsAudio2'].forEach(function(id) {
      try {
        var a = $(id);
        if (a && a.paused && !a.getAttribute('src')) {
          a._isSilentUnlock = true;
          a.src = SILENT_WAV;
          var doneSilent = function() {
            if (a._isSilentUnlock) {
              a._isSilentUnlock = false;
              try { a.pause(); a.removeAttribute('src'); } catch (e) {}
            }
          };
          a.onended = doneSilent;
          var p = a.play();
          if (p && typeof p.then === 'function') {
            p.then(function() { setTimeout(doneSilent, 40); }).catch(doneSilent);
          } else {
            setTimeout(doneSilent, 60);
          }
        }
      } catch (e) {}
    });
  }

  function updateLearnLockUI() {
    var locked = !!(S.isSpeaking && S.mode === 'learn' && S.waitSpeechLock && S.autoSpeak);
    ['btnDice', 'btnPrev', 'btnNext', 'btnOpenTopicPicker', 'btnOpenGroupPicker', 'btnCatalog'].forEach(function(id) {
      var el = $(id);
      if (el) el.classList.toggle('speech-locked', locked);
    });
    if (S.mode === 'learn') {
      if (locked) {
        $('diceTurnHint').textContent = '⏳ ' + getChildCallInfo().vnCap + ' nghe hết câu thoại rồi bấm tiếp nhé!';
      } else if (S.learnPool.length) {
        $('diceTurnHint').textContent = S.turnRemaining.length > 0
          ? ('Còn ' + S.turnRemaining.length + ' thẻ chưa xem trong lượt')
          : 'Đã xem hết lượt — tung để sang lượt mới!';
      }
    }
  }

  function setSpeakingState(active) {
    S.isSpeaking = !!active;
    $('btnSpeak').classList.toggle('speaking', S.isSpeaking);
    $('btnPrompt').classList.toggle('speaking', S.isSpeaking);
    if (!S.isSpeaking && S.mode === 'learn') {
      $('speakSub').textContent = 'Bấm loa để nghe đọc lại';
    }
    updateLearnLockUI();
  }

  function isLearnNavBlocked() {
    if (S.mode === 'learn' && S.waitSpeechLock && S.autoSpeak && S.isSpeaking) {
      showToast('🔊 ' + getChildCallInfo().vnCap + ' nghe hết câu thoại rồi hãy chuyển nhé!');
      var sb = $('btnSpeak');
      sb.classList.remove('remind-pulse');
      void sb.offsetWidth;
      sb.classList.add('remind-pulse');
      return true;
    }
    return false;
  }

  function clearSpeechTimers() {
    clearTimeout(S.speechLoadTimer); S.speechLoadTimer = null;
    clearTimeout(S.speechPlayTimer); S.speechPlayTimer = null;
    clearTimeout(S.speechTailTimer); S.speechTailTimer = null;
    clearTimeout(S.speechWakeTimer); S.speechWakeTimer = null;
  }

  function hardStopAudioEl(el) {
    if (!el) return;
    try {
      el._activeToken = 0;
      el._activeAttempt = 0;
      el._isSilentUnlock = false;
      el.onplaying = null;
      el.onended = null;
      el.onerror = null;
      el.pause();
      if (el.getAttribute('src')) {
        el.removeAttribute('src');
        el.load(); // Hủy triệt để luồng tải mạng đang treo trên Android/iOS để không bao giờ phát muộn!
      }
    } catch (e) {}
  }

  function cancelLocalSpeech() {
    if (S.activeUtterance) {
      try {
        S.activeUtterance.onstart = null;
        S.activeUtterance.onend = null;
        S.activeUtterance.onerror = null;
      } catch (e) {}
      S.activeUtterance = null;
    }
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  function stopAllSpeech() {
    S.speechToken++;
    S.speechAttemptSeq++;
    S.activeVoiceChannel = '';
    S.activeAudioId = '';
    clearSpeechTimers();
    hardStopAudioEl($('ttsAudio'));
    hardStopAudioEl($('ttsAudio2'));
    cancelLocalSpeech();
    setSpeakingState(false);
    scheduleAudioKeepAliveStop(1800);
  }

  function padTextForTts(text) {
    var t = String(text || '').trim();
    if (!t) return '';
    // Thêm dấu chấm cuối câu (nếu chưa có dấu kết) để Google TTS / SpeechSynthesis nhả âm cuối tự nhiên, không bị cắt cụt
    if (!/[.!?…]$/.test(t)) t += '.';
    return t;
  }

  function buildTtsUrls(text, lang) {
    var tl = lang === 'en' ? 'en' : 'vi';
    var enc = encodeURIComponent(padTextForTts(text));
    return [
      'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=' + tl + '&ttsspeed=1&q=' + enc,
      'https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=' + tl + '&q=' + enc
    ];
  }

  // Play a queue of speech segments: [{ text: '...', lang: 'vi'|'en' }, ...]
  // Kênh âm thanh ĐỘC QUYỀN (Single-Channel Mutex): Tại mọi thời điểm chỉ TỐI ĐA 1 giọng nói được phép phát!
  function speakQueue(segments, onAllDone) {
    bindAudioExclusivityGuards();
    stopAllSpeech();
    var myToken = S.speechToken;
    var queue = (segments || []).filter(function(seg) { return seg && seg.text && seg.text.trim(); });
    if (!queue.length) {
      if (typeof onAllDone === 'function') onAllDone();
      return;
    }

    setSpeakingState(true);
    var alreadyAwake = startAudioKeepAlive();

    var idx = 0;
    var audioEls = [$('ttsAudio'), $('ttsAudio2')];

    function nextSegment() {
      if (myToken !== S.speechToken) return;
      if (idx >= queue.length) {
        S.activeVoiceChannel = '';
        S.activeAudioId = '';
        setSpeakingState(false);
        scheduleAudioKeepAliveStop(2500);
        if (typeof onAllDone === 'function') onAllDone();
        return;
      }
      var curIdx = idx++;
      var seg = queue[curIdx];
      var curAudio = audioEls[curIdx % 2] || audioEls[0];
      var nextAudio = audioEls[(curIdx + 1) % 2];
      var nextSeg = queue[curIdx + 1] || null;

      // Đảm bảo thẻ audio còn lại luôn im lặng tuyệt đối trước khi nạp sẵn (preload) chặng sau
      if (nextAudio) {
        hardStopAudioEl(nextAudio);
        if (nextSeg && navigator.onLine !== false) {
          try {
            nextAudio._activeToken = 0;
            nextAudio._activeAttempt = 0;
            nextAudio.src = buildTtsUrls(nextSeg.text, nextSeg.lang)[0];
            nextAudio.load();
          } catch (e) {}
        }
      }

      playSingleSegment(seg.text.trim(), seg.lang === 'en' ? 'en' : 'vi', curAudio, nextAudio, myToken, nextSegment);
    }

    // Nếu loa/DAC vừa ngủ -> đợi 170ms cho mạch âm thanh Samsung Tab / điện thoại mở hoàn toàn trước khi phát âm đầu tiên!
    if (!alreadyAwake) {
      S.speechWakeTimer = setTimeout(nextSegment, 170);
    } else {
      nextSegment();
    }
  }

  function playSingleSegment(text, lang, audioEl, otherAudioEl, myToken, onDone) {
    var doneFired = false;
    var fallbackStarted = false;
    var audio = audioEl || $('ttsAudio');

    var finishWithTailBuffer = function(tailMs, forceStopNow) {
      if (doneFired || myToken !== S.speechToken) return;
      doneFired = true;
      clearSpeechTimers();
      if (audio) {
        audio.onplaying = null;
        audio.onended = null;
        audio.onerror = null;
      }
      if (forceStopNow) {
        S.activeVoiceChannel = '';
        S.activeAudioId = '';
        hardStopAudioEl(audio);
        cancelLocalSpeech();
      }
      if (tailMs > 0) {
        S.speechTailTimer = setTimeout(function() {
          if (myToken === S.speechToken) {
            if (audio && !audio.paused) hardStopAudioEl(audio);
            onDone();
          }
        }, tailMs);
      } else {
        onDone();
      }
    };

    var fallbackLocal = function() {
      // Đảm bảo fallbackLocal chỉ được phép chạy ĐÚNG 1 LẦN DUY NHẤT cho mỗi chặng
      if (myToken !== S.speechToken || doneFired || fallbackStarted) return;
      fallbackStarted = true;
      var fbAttempt = ++S.speechAttemptSeq;
      clearSpeechTimers();

      // KHÓA ĐỘC QUYỀN: Dừng và xả sạch CẢ 2 thẻ <audio> trước khi chuyển sang giọng hệ thống!
      S.activeVoiceChannel = 'synth';
      S.activeAudioId = '';
      hardStopAudioEl($('ttsAudio'));
      hardStopAudioEl($('ttsAudio2'));
      cancelLocalSpeech();

      var voice = findVoiceForLang(lang);
      if (!voice) {
        finishWithTailBuffer(450, true);
        return;
      }

      // Đợi 110ms sau cancel() để Android/iOS TTS engine xả sạch hàng đợi cũ, không nuốt âm và không đọc chồng!
      S.speechWakeTimer = setTimeout(function() {
        if (myToken !== S.speechToken || doneFired || fbAttempt !== S.speechAttemptSeq || S.activeVoiceChannel !== 'synth') return;
        try {
          var u = new SpeechSynthesisUtterance(padTextForTts(text));
          u.voice = voice;
          u.lang = voice.lang || (lang === 'en' ? 'en-US' : 'vi-VN');
          u.rate = lang === 'en' ? 0.90 : 0.92;
          u.pitch = 1.0;
          var synthStarted = false;
          u.onstart = function() {
            if (myToken !== S.speechToken || fbAttempt !== S.speechAttemptSeq || S.activeVoiceChannel !== 'synth') {
              cancelLocalSpeech();
              return;
            }
            synthStarted = true;
            setSpeakingState(true);
            clearTimeout(S.speechLoadTimer); S.speechLoadTimer = null;
            clearTimeout(S.speechPlayTimer);
            S.speechPlayTimer = setTimeout(function() {
              if (myToken === S.speechToken && fbAttempt === S.speechAttemptSeq) finishWithTailBuffer(0, true);
            }, Math.max(6500, text.length * 170 + 3500));
          };
          u.onend = function() {
            if (myToken === S.speechToken && fbAttempt === S.speechAttemptSeq) finishWithTailBuffer(240, false);
          };
          u.onerror = function() {
            if (myToken === S.speechToken && fbAttempt === S.speechAttemptSeq) finishWithTailBuffer(120, true);
          };
          S.activeUtterance = u;
          S.speechLoadTimer = setTimeout(function() {
            if (myToken !== S.speechToken || doneFired || fbAttempt !== S.speechAttemptSeq) return;
            // Một số máy Android đọc mà không bắn sự kiện onstart -> kiểm tra speaking trước khi cắt
            if (!synthStarted && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
              clearTimeout(S.speechPlayTimer);
              S.speechPlayTimer = setTimeout(function() {
                if (myToken === S.speechToken && fbAttempt === S.speechAttemptSeq) finishWithTailBuffer(0, true);
              }, Math.max(4500, text.length * 150 + 2000));
              return;
            }
            finishWithTailBuffer(0, true);
          }, 5500);
          window.speechSynthesis.speak(u);
        } catch (e) { finishWithTailBuffer(0, true); }
      }, 110);
    };

    if (navigator.onLine === false) { fallbackLocal(); return; }

    var urls = buildTtsUrls(text, lang);
    var uIdx = 0;

    var tryUrl = function() {
      if (myToken !== S.speechToken || doneFired || fallbackStarted) return;
      clearSpeechTimers();
      if (uIdx >= urls.length) { fallbackLocal(); return; }

      var myAttempt = ++S.speechAttemptSeq;
      var targetUrl = urls[uIdx++];

      // KHÓA ĐỘC QUYỀN KÊNH AUDIO: Luôn hủy giọng hệ thống & đảm bảo thẻ audio còn lại đang dừng hẳn
      cancelLocalSpeech();
      if (otherAudioEl) {
        otherAudioEl._activeToken = 0;
        otherAudioEl._activeAttempt = 0;
        try { if (!otherAudioEl.paused) otherAudioEl.pause(); } catch (e) {}
      }

      var alreadyPreloaded = (audio.getAttribute('src') === targetUrl || audio.src === targetUrl);
      audio.onplaying = null;
      audio.onended = null;
      audio.onerror = null;
      try { audio.pause(); } catch (e) {}

      S.activeVoiceChannel = 'audio';
      S.activeAudioId = audio.id;
      audio._isSilentUnlock = false;
      audio._activeToken = myToken;
      audio._activeAttempt = myAttempt;

      if (!alreadyPreloaded) {
        audio.src = targetUrl;
      }
      audio.playbackRate = 1.0; // QUAN TRỌNG: Giữ đúng 1.0 để MediaCodec Android không bao giờ cắt cụt âm cuối MP3!
      setSpeakingState(true);
      if (S.mode === 'learn') {
        $('speakSub').textContent = lang === 'en' ? 'Đang đọc Tiếng Anh...' : 'Đang đọc Tiếng Việt...';
      }

      var isStillCurrent = function() {
        return (
          myToken === S.speechToken &&
          myAttempt === S.speechAttemptSeq &&
          !doneFired &&
          !fallbackStarted &&
          S.activeVoiceChannel === 'audio' &&
          S.activeAudioId === audio.id
        );
      };

      var advanceOnFailure = function() {
        if (!isStillCurrent()) return;
        hardStopAudioEl(audio);
        tryUrl();
      };

      // Giai đoạn 1: Hẹn giờ tải mạng (chỉ kích hoạt nếu 4.5s không bắt đầu phát được)
      S.speechLoadTimer = setTimeout(function() {
        advanceOnFailure();
      }, 4500);

      audio.onplaying = function() {
        if (!isStillCurrent()) { hardStopAudioEl(audio); return; }
        clearTimeout(S.speechLoadTimer);
        S.speechLoadTimer = null;
        // Giai đoạn 2: Hẹn giờ an toàn CHỈ bắt đầu đếm từ lúc âm thanh thực sự phát!
        var durMs = (isFinite(audio.duration) && audio.duration > 0)
          ? Math.round(audio.duration * 1000 + 2200)
          : Math.max(5800, text.length * 160 + 3400);
        clearTimeout(S.speechPlayTimer);
        S.speechPlayTimer = setTimeout(function() {
          if (isStillCurrent()) finishWithTailBuffer(0, true);
        }, durMs);
      };

      audio.onended = function() {
        if (!isStillCurrent()) return;
        finishWithTailBuffer(280, false);
      };

      audio.onerror = function() {
        advanceOnFailure();
      };

      try { audio.currentTime = 0; } catch (e) {}
      var p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function() {
          advanceOnFailure();
        });
      }
    };

    tryUrl();
  }

  function getItemTextVN(item) { return (item.speakVN && item.speakVN.trim()) || item.nameVN || item.nameEN || ''; }
  function getItemTextEN(item) { return (item.speakEN && item.speakEN.trim()) || item.nameEN || ''; }

  var BRIDGE_PRESET_MAP = {
    en_is: 'Tiếng Anh là',
    read_en: 'đọc tiếng Anh là',
    aka: 'hay còn gọi là',
    none: ''
  };

  function getBridgePhraseByVal(preset, customTxt) {
    var p = String(preset || 'en_is');
    if (p === 'none') return '';
    if (p === 'custom') {
      var ct = String(customTxt || '').trim();
      return ct || 'Tiếng Anh là';
    }
    return (p in BRIDGE_PRESET_MAP) ? BRIDGE_PRESET_MAP[p] : 'Tiếng Anh là';
  }

  function getEffectiveBilingualBridge() {
    return getBridgePhraseByVal(S.bridgePreset, S.bridgeCustomText);
  }

  function saveBridgePrefs() {
    if (!S.user || !S.user.userId) return;
    try {
      localStorage.setItem(LS_BRIDGE_PREFS_KEY + '_' + S.user.userId, JSON.stringify({
        preset: S.bridgePreset || 'en_is',
        customText: String(S.bridgeCustomText || '').trim()
      }));
    } catch (e) {}
  }

  function loadBridgePrefs() {
    S.bridgePreset = 'en_is';
    S.bridgeCustomText = '';
    if (!S.user || !S.user.userId) return;
    try {
      var raw = localStorage.getItem(LS_BRIDGE_PREFS_KEY + '_' + S.user.userId);
      if (raw) {
        var obj = JSON.parse(raw);
        if (['en_is', 'read_en', 'aka', 'none', 'custom'].indexOf(obj.preset) !== -1) {
          S.bridgePreset = obj.preset;
        }
        S.bridgeCustomText = String(obj.customText || '').trim();
      }
    } catch (e) {}
  }

  function updateSettingsBridgePreview() {
    var preset = getSegRowVal('setBridgePresetRow') || 'en_is';
    var wrap = $('setBridgeCustomWrap');
    var inp = $('setBridgeCustomInput');
    var prev = $('setBridgePreview');
    if (wrap) wrap.style.display = preset === 'custom' ? 'flex' : 'none';
    if (prev) {
      var phrase = getBridgePhraseByVal(preset, inp ? inp.value : '');
      prev.textContent = phrase
        ? ('🔊 Mẫu đọc: "Con sư tử, ' + phrase + '... Lion"')
        : '🔊 Mẫu đọc: "Con sư tử... Lion" (đọc thẳng không câu nối)';
    }
  }

  function speakItemByLangMode(item, langMode, onDone) {
    if (!item) return;
    var mode = String(langMode || 'both').trim().toLowerCase();
    var vn = getItemTextVN(item);
    var en = getItemTextEN(item);
    var bridge = getEffectiveBilingualBridge();

    if (mode === 'vi') {
      speakQueue([{ text: vn, lang: 'vi' }], onDone);
    } else if (mode === 'en') {
      if (en) speakQueue([{ text: en, lang: 'en' }], onDone);
      else speakQueue([{ text: vn, lang: 'vi' }], onDone);
    } else {
      if (en && vn) {
        var firstPart = bridge ? (vn + ', ' + bridge) : vn;
        speakQueue([
          { text: firstPart, lang: 'vi' },
          { text: en, lang: 'en' }
        ], onDone);
      } else if (vn) {
        speakQueue([{ text: vn, lang: 'vi' }], onDone);
      } else {
        speakQueue([{ text: en, lang: 'en' }], onDone);
      }
    }
  }

  function playSynthSfx(type) {
    var ctx = getAudioCtx();
    if (!ctx) return;
    var now = ctx.currentTime;
    var tone = function(wave, f1, f2, start, dur, vol) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = wave; o.frequency.setValueAtTime(f1, now + start);
      if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, now + start + dur);
      g.gain.setValueAtTime(vol || 0.14, now + start);
      g.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(now + start); o.stop(now + start + dur + 0.02);
    };
    if (type === 'siren') { tone('sine', 660, 880, 0, 0.22, 0.14); tone('sine', 880, 660, 0.22, 0.22, 0.14); tone('sine', 660, 880, 0.44, 0.22, 0.12); }
    else if (type === 'police') { tone('square', 780, 1080, 0, 0.16, 0.06); tone('square', 1080, 780, 0.16, 0.16, 0.06); tone('square', 780, 1080, 0.32, 0.18, 0.06); }
    else if (type === 'tank') { tone('sine', 140, 38, 0, 0.34, 0.20); tone('sawtooth', 95, 65, 0.18, 0.30, 0.08); }
    else if (type === 'jet') { tone('sawtooth', 220, 860, 0, 0.25, 0.07); tone('triangle', 860, 190, 0.24, 0.30, 0.11); }
    else if (type === 'heli') { [0, 0.09, 0.18, 0.27, 0.36].forEach(function(d){ tone('triangle', 150, 80, d, 0.065, 0.15); }); }
    else if (type === 'sub') { tone('sine', 1240, 1220, 0, 0.26, 0.12); tone('sine', 1240, 1220, 0.30, 0.28, 0.11); }
    else if (type === 'icecream') { [523, 659, 784, 1046].forEach(function(f, i){ tone('sine', f, f, i * 0.12, 0.13, 0.13); }); }
    else if (type === 'heavy') { tone('sawtooth', 165, 155, 0, 0.36, 0.10); tone('triangle', 220, 210, 0, 0.36, 0.12); }
    else if (type === 'beep') { [0, 0.16, 0.32].forEach(function(d){ tone('sine', 920, 920, d, 0.1, 0.12); }); }
    else if (type === 'train') { tone('triangle', 392, 392, 0, 0.22, 0.14); tone('triangle', 392, 375, 0.28, 0.34, 0.14); }
    else if (type === 'air') { tone('triangle', 240, 720, 0, 0.42, 0.13); }
    else if (type === 'ufo') { tone('sine', 520, 1100, 0, 0.18, 0.11); tone('sine', 1100, 420, 0.18, 0.22, 0.11); }
    else if (type === 'ship') { tone('sawtooth', 115, 110, 0, 0.48, 0.10); tone('sine', 172, 165, 0, 0.48, 0.12); }
    else if (type === 'race') { tone('sawtooth', 140, 440, 0, 0.24, 0.09); tone('sawtooth', 260, 560, 0.22, 0.22, 0.09); }
    else if (type === 'bell') { tone('sine', 1320, 1300, 0, 0.14, 0.12); tone('sine', 1580, 1550, 0.12, 0.22, 0.12); }
    else if (type === 'horn') { tone('triangle', 460, 460, 0, 0.13, 0.15); tone('triangle', 580, 580, 0, 0.13, 0.11); tone('triangle', 460, 460, 0.18, 0.16, 0.15); }
    else if (type === 'roar') { tone('sawtooth', 150, 62, 0, 0.40, 0.11); tone('triangle', 110, 52, 0.06, 0.38, 0.15); }
    else if (type === 'elephant') { tone('sawtooth', 260, 740, 0, 0.24, 0.10); tone('triangle', 740, 480, 0.22, 0.24, 0.13); }
    else if (type === 'bark') { tone('triangle', 340, 170, 0, 0.12, 0.16); tone('triangle', 380, 190, 0.17, 0.14, 0.16); }
    else if (type === 'meow') { tone('sine', 540, 820, 0, 0.16, 0.14); tone('sine', 820, 480, 0.15, 0.25, 0.14); }
    else if (type === 'moo') { tone('sawtooth', 140, 118, 0, 0.46, 0.09); tone('triangle', 210, 178, 0, 0.46, 0.12); }
    else if (type === 'oink') { tone('sawtooth', 210, 310, 0, 0.10, 0.09); tone('sawtooth', 230, 340, 0.14, 0.11, 0.09); }
    else if (type === 'baa') { [0, 0.09, 0.18, 0.27].forEach(function(d){ tone('triangle', 430, 360, d, 0.08, 0.13); }); }
    else if (type === 'neigh') { tone('triangle', 520, 880, 0, 0.14, 0.13); tone('triangle', 780, 390, 0.14, 0.26, 0.12); }
    else if (type === 'cluck') { tone('triangle', 420, 560, 0, 0.09, 0.14); tone('triangle', 480, 340, 0.12, 0.11, 0.14); tone('triangle', 540, 420, 0.26, 0.14, 0.13); }
    else if (type === 'owl') { tone('sine', 420, 360, 0, 0.18, 0.14); tone('sine', 390, 310, 0.24, 0.28, 0.14); }
    else if (type === 'monkey') { tone('sine', 620, 920, 0, 0.11, 0.14); tone('sine', 680, 1020, 0.14, 0.12, 0.14); tone('sine', 880, 520, 0.29, 0.15, 0.13); }
    else if (type === 'ribbit') { tone('triangle', 190, 440, 0, 0.10, 0.16); tone('triangle', 210, 470, 0.16, 0.12, 0.16); }
    else if (type === 'splash') { tone('sine', 320, 760, 0, 0.12, 0.13); tone('sine', 460, 980, 0.11, 0.13, 0.12); tone('sine', 620, 1180, 0.22, 0.14, 0.11); }
    else if (type === 'buzz') { tone('sawtooth', 240, 275, 0, 0.20, 0.07); tone('sawtooth', 275, 225, 0.20, 0.22, 0.07); }
    else if (type === 'hiss') { tone('triangle', 980, 420, 0, 0.26, 0.10); }
    else if (type === 'squeak') { tone('sine', 1120, 1520, 0, 0.08, 0.12); tone('sine', 1220, 1640, 0.12, 0.09, 0.12); }
    else if (type === 'chirp') { tone('sine', 1100, 1650, 0, 0.10, 0.12); tone('sine', 1450, 1950, 0.12, 0.10, 0.12); }
    else { tone('triangle', 523, 660, 0, 0.12, 0.12); }
  }

  function playItemSound(item) {
    if (!item) return;
    if (item.audioUrl && item.audioUrl.trim() && navigator.onLine !== false) {
      try {
        var a = $('sfxAudio');
        a.pause(); a.src = item.audioUrl.trim();
        a.onerror = function() { playSynthSfx(item.sfx || 'pop'); };
        var p = a.play();
        if (p && typeof p.catch === 'function') p.catch(function() { playSynthSfx(item.sfx || 'pop'); });
        return;
      } catch (e) {}
    }
    playSynthSfx(item.sfx || 'pop');
  }

  function playDiceRollSound() {
    var ctx = getAudioCtx();
    if (!ctx) return;
    [0, 0.07, 0.14, 0.22, 0.31, 0.42].forEach(function(d, i) {
      var t = ctx.currentTime + d, o = ctx.createOscillator(), g = ctx.createGain();
      var f = 280 + i * 52;
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.045);
      g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.055);
    });
  }

  function playWinChime() {
    var ctx = getAudioCtx();
    if (!ctx) return;
    var now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach(function(freq, i) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(freq, now + i * 0.085);
      g.gain.setValueAtTime(0.15, now + i * 0.085); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.24);
      o.connect(g); g.connect(ctx.destination); o.start(now + i * 0.085); o.stop(now + i * 0.085 + 0.25);
    });
  }

  function playGentleOops() {
    var ctx = getAudioCtx();
    if (!ctx) return;
    var now = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(340, now); o.frequency.exponentialRampToValueAtTime(240, now + 0.16);
    g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.2);
  }

  // =========================================================================
  // 5. FIREWORKS & SPARKLES
  // =========================================================================
  var particles = [], fxAnimId = null;
  var fxCanvas = $('fxCanvas'), fxCtx = fxCanvas.getContext('2d');
  function resizeFx() { fxCanvas.width = window.innerWidth; fxCanvas.height = window.innerHeight; }
  window.addEventListener('resize', resizeFx); resizeFx();

  function launchFireworks(ox, oy) {
    var cols = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7', '#EC4899', '#FACC15'];
    [{ x: ox, y: oy, n: 38 }, { x: window.innerWidth * 0.28, y: window.innerHeight * 0.28, n: 22 }, { x: window.innerWidth * 0.72, y: window.innerHeight * 0.26, n: 22 }]
      .forEach(function(b, bi) {
        setTimeout(function() {
          for (var i = 0; i < b.n; i++) {
            var ang = (Math.PI * 2 * i) / b.n + (Math.random() - 0.5) * 0.4;
            var sp = 2.6 + Math.random() * 6;
            particles.push({
              x: b.x, y: b.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1.8,
              size: 4 + Math.random() * 5, color: cols[Math.floor(Math.random() * cols.length)],
              alpha: 1, decay: 0.015 + Math.random() * 0.012, rot: Math.random() * 6, vrot: (Math.random() - 0.5) * 0.22
            });
          }
          if (!fxAnimId) tickFx();
        }, bi * 150);
      });
  }

  function tickFx() {
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.14; p.vx *= 0.985; p.alpha -= p.decay; p.rot += p.vrot;
      if (p.alpha <= 0) { particles.splice(i, 1); continue; }
      fxCtx.save(); fxCtx.globalAlpha = p.alpha; fxCtx.translate(p.x, p.y); fxCtx.rotate(p.rot);
      fxCtx.fillStyle = p.color; fxCtx.fillRect(-p.size, -p.size * 0.55, p.size * 2, p.size * 1.1);
      fxCtx.restore();
    }
    if (particles.length) fxAnimId = requestAnimationFrame(tickFx);
    else { fxAnimId = null; fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height); }
  }

  function spawnSparkles(x, y) {
    var icons = ['⭐', '✨', '🌟', '💫', '🍃'];
    for (var i = 0; i < 7; i++) {
      var el = document.createElement('div');
      el.className = 'sparkle'; el.textContent = icons[i % icons.length];
      var ang = (Math.PI * 2 * i) / 7 + Math.random() * 0.35, dist = 40 + Math.random() * 44;
      el.style.left = x + 'px'; el.style.top = y + 'px';
      el.style.setProperty('--tx', (Math.cos(ang) * dist) + 'px');
      el.style.setProperty('--ty', (Math.sin(ang) * dist) + 'px');
      document.body.appendChild(el);
      (function(node) { setTimeout(function() { node.remove(); }, 660); })(el);
    }
  }

  // =========================================================================
  // 6. HELPERS: THEME, VISUAL FALLBACK & 3D NUMBER RENDERER
  // =========================================================================
  function getTopicById(id) { if (id === FAV_TOPIC_ID) return getFavVirtualTopic(); return S.topics.find(function(t) { return t.id === id; }) || S.topics[0] || null; }
  function getGroupById(id) { return S.groups.find(function(g) { return g.id === id; }) || null; }

  function darkenHex(hex, amount) {
    if (!hex || hex.charAt(0) !== '#' || hex.length < 7) return '#0F172A';
    var r = Math.max(0, parseInt(hex.slice(1, 3), 16) - amount);
    var g = Math.max(0, parseInt(hex.slice(3, 5), 16) - amount);
    var b = Math.max(0, parseInt(hex.slice(5, 7), 16) - amount);
    return '#' + [r, g, b].map(function(c) { return c.toString(16).padStart(2, '0'); }).join('');
  }

  function applyTopicTheme(topic) {
    if (!topic) {
      rootStyle.setProperty('--bg-top', '#FFFDF5');
      rootStyle.setProperty('--bg-bottom', '#E0F2FE');
      rootStyle.setProperty('--topic-primary', '#2563EB');
      rootStyle.setProperty('--topic-primary-dark', '#1E3A8A');
      rootStyle.setProperty('--dice-color', '#EA580C');
      rootStyle.setProperty('--dice-dark', '#9A3412');
      $('bgStage').setAttribute('data-preset', 'polka');
      $('bgImageLayer').classList.remove('has-img');
      $('bgImageLayer').style.backgroundImage = '';
      $('catalogBtnLabel').textContent = 'Danh sách';
      return;
    }
    var pri = topic.primaryColor || '#16A34A';
    var dice = topic.diceBtnColor || '#EA580C';
    rootStyle.setProperty('--bg-top', topic.bgColorTop || '#F1FCEE');
    rootStyle.setProperty('--bg-bottom', topic.bgColorBottom || '#B7E4C7');
    rootStyle.setProperty('--topic-primary', pri);
    rootStyle.setProperty('--topic-primary-dark', darkenHex(pri, 45));
    rootStyle.setProperty('--dice-color', dice);
    rootStyle.setProperty('--dice-dark', darkenHex(dice, 55));

    if (topic.bgImageUrl && topic.bgImageUrl.trim()) {
      $('bgImageLayer').style.backgroundImage = "url('" + topic.bgImageUrl.trim().replace(/'/g, '%27') + "')";
      $('bgImageLayer').classList.add('has-img');
      $('bgStage').setAttribute('data-preset', 'none');
    } else {
      $('bgImageLayer').classList.remove('has-img');
      $('bgImageLayer').style.backgroundImage = '';
      $('bgStage').setAttribute('data-preset', topic.bgPreset || 'polka');
    }
    $('catalogBtnLabel').textContent = topic.catalogName || 'Danh sách';
  }

  function getItemColorObj(item) {
    var key = item.color;
    if (!key || !COLOR_THEMES[key]) {
      var g = getGroupById(item.groupId);
      key = (g && g.defaultColor && COLOR_THEMES[g.defaultColor]) ? g.defaultColor : 'forest';
    }
    return COLOR_THEMES[key] || COLOR_THEMES.forest;
  }

  function applyCardColor(item) {
    var t = getItemColorObj(item);
    rootStyle.setProperty('--theme-face', t.face);
    rootStyle.setProperty('--theme-side', t.side);
    rootStyle.setProperty('--theme-dark', t.dark);
    rootStyle.setProperty('--theme-soft', t.soft);
    rootStyle.setProperty('--theme-text', t.text);
    rootStyle.setProperty('--theme-border', t.border);
  }

  function getItemHabitat(item) {
    if (item.habitat) return item.habitat;
    var g = getGroupById(item.groupId);
    return (g && g.habitat) ? g.habitat : 'none';
  }

  function isNumberItem(item) {
    return !item.imageUrl && !item.hasSvg && /^\d{1,3}$/.test(String(item.emoji || '').trim());
  }

  // Fallback chain: Image_URL -> SVG (from KHO_SVG cache) -> 3D Number -> Emoji -> ❓
  var SVG_SCOPE_SEQ = 0;
  function scopeSvgIds(svgStr) {
    if (!svgStr || svgStr.indexOf('id=') === -1) return svgStr;
    var prefix = 'hls' + (++SVG_SCOPE_SEQ) + '_';
    var idMap = {};
    var hasAny = false;
    var out = svgStr.replace(/\bid=(["'])([^"']+)\1/g, function(m, q, idVal) {
      hasAny = true;
      idMap[idVal] = prefix + idVal;
      return 'id=' + q + idMap[idVal] + q;
    });
    if (!hasAny) return svgStr;
    out = out.replace(/url\((["']?)#([^)"']+)\1\)/g, function(m, q, idVal) {
      return idMap[idVal] ? ('url(' + q + '#' + idMap[idVal] + q + ')') : m;
    });
    out = out.replace(/\b((?:xlink:)?href)=(["'])#([^"']+)\2/g, function(m, attr, q, idVal) {
      return idMap[idVal] ? (attr + '=' + q + '#' + idMap[idVal] + q) : m;
    });
    return out;
  }

  function renderVisualInto(container, item, lazy, fontOverrideIdx) {
    container.innerHTML = '';

    function renderSvgOrText() {
      container.innerHTML = '';
      var svgStr = S.svgCache[item.id] || '';
      if (svgStr) {
        var wrap = document.createElement('div');
        wrap.className = 'visual-svg-wrap';
        wrap.innerHTML = scopeSvgIds(svgStr);
        container.appendChild(wrap);
        return;
      }
      if (isNumberItem(item)) {
        var numStr = String(item.emoji).trim();
        var col = getItemColorObj(item);
        var fIdx = typeof fontOverrideIdx === 'number' ? fontOverrideIdx : (parseInt(numStr, 10) % FONT_STYLES.length);
        var f = FONT_STYLES[fIdx % FONT_STYLES.length];
        var span = document.createElement('span');
        span.className = 'visual-number-3d';
        span.setAttribute('data-len', String(numStr.length));
        span.textContent = numStr;
        span.style.fontFamily = f.family;
        span.style.fontWeight = f.weight;
        span.style.setProperty('--num-face', col.face);
        span.style.setProperty('--num-side', col.side);
        span.style.setProperty('--num-dark', col.dark);
        container.appendChild(span);
        return;
      }
      var sp = document.createElement('span');
      sp.className = 'visual-emoji';
      sp.textContent = (item.emoji && item.emoji.trim()) ? item.emoji.trim() : '❓';
      container.appendChild(sp);
    }

    if (item.imageUrl && item.imageUrl.trim()) {
      var img = document.createElement('img');
      img.className = 'visual-img';
      img.alt = item.nameVN || item.nameEN || '';
      if (lazy) img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.src = item.imageUrl.trim();
      img.onerror = renderSvgOrText;
      container.appendChild(img);
    } else {
      renderSvgOrText();
    }
  }

  function randInt(max) {
    if (window.crypto && crypto.getRandomValues) {
      var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % max;
    }
    return Math.floor(Math.random() * max);
  }
  function shuffleArr(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = randInt(i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pickOne(arr) { return arr[randInt(arr.length)]; }

  // =========================================================================
  // 7. CHỌN CHỦ ĐỀ & NHÓM GỌN 1 DÒNG (MODAL LƯỚI + TÌM KIẾM)
  // =========================================================================
  function getActiveVisibleTopics() {
    return S.topics.filter(function(t) { return t.status === 'ACTIVE'; });
  }

  function renderTopicBar() {
    var stack = $('learnFilterStack');
    if (S.mode !== 'learn') {
      stack.style.display = 'none';
      return;
    }
    stack.style.display = 'grid';
    var topic = getTopicById(S.activeTopicId);
    if (topic) {
      $('topicPickIcon').textContent = topic.icon || '📚';
      $('topicPickLabel').textContent = topic.nameVN;
    } else {
      $('topicPickIcon').textContent = '📚';
      $('topicPickLabel').textContent = 'Chọn chủ đề';
    }
  }

  function renderGroupBar() {
    if (S.mode !== 'learn') return;
    if (S.activeTopicId === FAV_TOPIC_ID) {
      var favList = getFavoriteItems();
      $('groupPickIcon').textContent = '❤️';
      $('groupPickLabel').textContent = 'Yêu thích (' + favList.length + ')';
      return;
    }
    var topicItems = S.items.filter(function(x) { return x.topicId === S.activeTopicId; });
    if (S.activeGroupId === 'ALL') {
      $('groupPickIcon').textContent = '✨';
      $('groupPickLabel').textContent = 'Tất cả (' + topicItems.length + ')';
    } else {
      var grp = getGroupById(S.activeGroupId);
      var cnt = topicItems.filter(function(x) { return x.groupId === S.activeGroupId; }).length;
      $('groupPickIcon').textContent = (grp && grp.icon) ? grp.icon : '🏷️';
      $('groupPickLabel').textContent = (grp ? grp.nameVN : 'Nhóm') + ' (' + cnt + ')';
    }
  }

  function openTopicPickerModal() {
    $('tpSearchInput').value = '';
    renderTopicPickerGrid();
    $('topicPickerModal').classList.add('open');
  }

  function renderTopicPickerGrid() {
    var kw = ($('tpSearchInput').value || '').toLowerCase().trim();
    var visTopics = getActiveVisibleTopics();
    $('topicPickerTitle').textContent = '📚 Kho Chủ Đề Học Tập (' + visTopics.length + ' chủ đề)';
    var grid = $('tpGrid');
    grid.innerHTML = '';

    var favItems = getFavoriteItems();
    var matched = visTopics.filter(function(t) {
      if (!kw) return true;
      return (t.nameVN + ' ' + (t.nameEN || '')).toLowerCase().indexOf(kw) !== -1;
    });

    if (favItems.length > 0 && (!kw || 'bé thích nhất yêu thích favorites tim'.indexOf(kw) !== -1)) {
      var fCard = document.createElement('button');
      fCard.type = 'button';
      fCard.className = 'tp-card is-fav-topic' + (S.activeTopicId === FAV_TOPIC_ID ? ' active' : '');
      fCard.innerHTML =
        (S.activeTopicId === FAV_TOPIC_ID ? '<span class="tp-card-active-tag">✓ Đang học</span>' : '') +
        '<span class="tp-card-icon">❤️</span>' +
        '<span class="tp-card-name">Bé thích nhất</span>' +
        '<span class="tp-card-sub">Bộ sưu tập thả tim</span>' +
        '<span class="tp-card-meta">' + favItems.length + ' hình yêu thích</span>';
      fCard.onclick = function() {
        unlockAudio();
        $('topicPickerModal').classList.remove('open');
        selectLearnTopic(FAV_TOPIC_ID);
      };
      grid.appendChild(fCard);
    }

    if (!matched.length) {
      grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:28px; color:#64748b; font-weight:700;">Không tìm thấy chủ đề nào khớp từ khóa!</div>';
      return;
    }

    matched.forEach(function(t) {
      var itemsCnt = (typeof t.totalItemsCount === 'number' && t.totalItemsCount > 0)
        ? t.totalItemsCount
        : S.items.filter(function(x) { return x.topicId === t.id; }).length;
      var grpCnt = (typeof t.totalGroupsCount === 'number' && t.totalGroupsCount > 0)
        ? t.totalGroupsCount
        : S.groups.filter(function(g) { return g.topicId === t.id; }).length;
      var isAct = S.activeTopicId === t.id;
      var isLocked = !!t.isLocked;

      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'tp-card' + (isAct ? ' active' : '') + (isLocked ? ' is-vip-locked' : '') + (t.bgImageUrl ? ' has-bg' : '');
      card.style.setProperty('--tp-color', t.primaryColor || '#2563EB');
      card.style.setProperty('--tp-top', t.bgColorTop || '#FFFFFF');
      card.style.setProperty('--tp-bot', t.bgColorBottom || '#E0F2FE');
      if (t.bgImageUrl) card.style.backgroundImage = "url('" + t.bgImageUrl.replace(/'/g, '%27') + "')";

      card.innerHTML =
        (isLocked ? '<span class="vip-lock-ribbon">🔒 VIP</span>' : '') +
        (isAct ? '<span class="tp-card-active-tag">✓ Đang học</span>' : '') +
        '<span class="tp-card-icon">' + (t.icon || '📁') + '</span>' +
        '<span class="tp-card-name"></span>' +
        (t.nameEN ? '<span class="tp-card-en"></span>' : '') +
        '<span class="tp-card-meta">' + grpCnt + ' nhóm · ' + itemsCnt + ' hình' + (isLocked ? ' (Thử 3)' : '') + '</span>';
      card.querySelector('.tp-card-name').textContent = t.nameVN;
      if (t.nameEN) card.querySelector('.tp-card-en').textContent = t.nameEN;

      card.onclick = function() {
        unlockAudio();
        $('topicPickerModal').classList.remove('open');
        if (isLocked && window.HLFeatures) window.HLFeatures.openVipModal(t);
        else selectLearnTopic(t.id);
      };
      grid.appendChild(card);
    });
  }

  function openGroupPickerModal() {
    var topic = getTopicById(S.activeTopicId);
    var tGroups = S.groups.filter(function(g) { return g.topicId === S.activeTopicId; });
    $('groupPickerTitle').textContent = '🏷️ Chọn Nhóm — ' + (topic ? topic.nameVN : '');
    $('gpSearchInput').value = '';
    $('gpSearchWrap').style.display = tGroups.length > 6 ? 'block' : 'none';
    renderGroupPickerGrid();
    $('groupPickerModal').classList.add('open');
  }

  function renderGroupPickerGrid() {
    var kw = ($('gpSearchInput').value || '').toLowerCase().trim();
    var grid = $('gpGrid');
    grid.innerHTML = '';

    var topicItems = S.items.filter(function(x) { return x.topicId === S.activeTopicId; });
    if (!kw) {
      var allCard = document.createElement('button');
      allCard.type = 'button';
      allCard.className = 'gp-card' + (S.activeGroupId === 'ALL' ? ' active' : '');
      allCard.innerHTML =
        (S.activeGroupId === 'ALL' ? '<span class="tp-card-active-tag">✓ Đang học</span>' : '') +
        '<span class="gp-card-icon">✨</span>' +
        '<span class="gp-card-name">Tất cả nhóm</span>' +
        '<span class="gp-card-count">' + topicItems.length + ' hình</span>';
      allCard.onclick = function() {
        unlockAudio();
        $('groupPickerModal').classList.remove('open');
        selectLearnGroup('ALL');
      };
      grid.appendChild(allCard);
    }

    var tGroups = S.groups.filter(function(g) { return g.topicId === S.activeTopicId; });
    var shown = 0;
    tGroups.forEach(function(g) {
      var cnt = topicItems.filter(function(x) { return x.groupId === g.id; }).length;
      if (!cnt) return;
      if (kw && (g.nameVN + ' ' + (g.nameEN || '')).toLowerCase().indexOf(kw) === -1) return;
      shown++;
      var isAct = S.activeGroupId === g.id;
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'gp-card' + (isAct ? ' active' : '');
      card.innerHTML =
        (isAct ? '<span class="tp-card-active-tag">✓ Đang học</span>' : '') +
        '<span class="gp-card-icon">' + (g.icon || '🏷️') + '</span>' +
        '<span class="gp-card-name"></span>' +
        '<span class="gp-card-count">' + cnt + ' hình</span>';
      card.querySelector('.gp-card-name').textContent = g.nameVN;
      card.onclick = function() {
        unlockAudio();
        $('groupPickerModal').classList.remove('open');
        selectLearnGroup(g.id);
      };
      grid.appendChild(card);
    });

    if (kw && shown === 0) {
      grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:24px; color:#64748b; font-weight:700;">Không tìm thấy nhóm nào khớp từ khóa!</div>';
    }
  }

  // =========================================================================
  // 8. LEARN MODE — STRICT NO-REPEAT TURN ENGINE + 3D DICE
  // =========================================================================
  function selectLearnTopic(topicId) {
    S.activeTopicId = topicId;
    S.activeGroupId = 'ALL';
    var topic = getTopicById(topicId);
    applyTopicTheme(topic);
    renderTopicBar();
    renderGroupBar();
    var banner = $('vipDemoBanner');
    if (topic && topic.isLocked) {
      banner.style.display = 'flex';
      $('vipDemoBannerText').textContent = '🔒 Xem thử 3 / ' + (topic.totalItemsCount || 3) + ' thẻ của "' + topic.nameVN + '"';
    } else {
      banner.style.display = 'none';
    }
    var myLearnToken = ++S.learnLoadToken;
    var loadMsg = topic
      ? ('Đang tải hình ảnh "' + topic.nameVN + '"... Chờ trong giây lát nhé!')
      : 'Đang tải hình ảnh... Chờ trong giây lát nhé!';
    var loadProm = (topicId === FAV_TOPIC_ID)
      ? ensureTopicsSvgsLoaded(Array.from(new Set(getFavoriteItems().map(function(x) { return x.topicId; }))), loadMsg)
      : ensureTopicSvgsLoaded(topicId, loadMsg);
    loadProm.then(function() {
      if (myLearnToken !== S.learnLoadToken) return;
      resetLearnTurn(true);
    });
  }

  function selectLearnGroup(groupId) {
    S.activeGroupId = groupId;
    renderGroupBar();
    resetLearnTurn(true);
  }

  function resetLearnTurn(speakFirst) {
    if (S.activeTopicId === FAV_TOPIC_ID) {
      S.learnPool = getFavoriteItems();
    } else {
      S.learnPool = S.items.filter(function(x) {
        if (x.topicId !== S.activeTopicId) return false;
        if (S.activeGroupId !== 'ALL' && x.groupId !== S.activeGroupId) return false;
        return true;
      });
    }
    S.turnSeenIds = new Set();
    S.turnRemaining = shuffleArr(S.learnPool);

    if (S.learnPool.length) {
      var firstItem = S.learnPool[0];
      showLearnItem(firstItem, { speak: speakFirst && S.autoSpeak, animate: true });
    } else {
      $('itemNameVN').textContent = 'Chưa có vật thể';
      $('itemNameEN').style.display = 'none';
      $('itemVisual').innerHTML = '<span class="visual-emoji">📭</span>';
      $('counterText').textContent = 'Lượt này: 0 / 0';
    }
  }

  function markItemSeenInTurn(item) {
    if (!item) return;
    S.turnSeenIds.add(item.id);
    S.turnRemaining = S.turnRemaining.filter(function(x) { return x.id !== item.id; });
  }

  function drawNextUnseenInTurn() {
    if (!S.learnPool.length) return null;
    var curTopic = getTopicById(S.activeTopicId);
    if (S.turnRemaining.length === 0) {
      if (curTopic && curTopic.isLocked && window.HLFeatures) {
        window.HLFeatures.openVipModal(curTopic, true);
        return null;
      }
      S.turnSeenIds = new Set();
      S.turnRemaining = shuffleArr(S.learnPool);
      if (S.currentItem && S.turnRemaining.length > 1 && S.turnRemaining[S.turnRemaining.length - 1].id === S.currentItem.id) {
        var tail = S.turnRemaining.pop();
        S.turnRemaining.unshift(tail);
      }
      showToast('🎉 ' + getChildCallInfo().vnCap + ' đã học hết lượt! Bắt đầu lượt mới nhé!');
    }
    return S.turnRemaining.pop();
  }

  function updateLearnTextLabels(item) {
    var vn = item.nameVN || '';
    var en = item.nameEN || '';
    if (S.learnLang === 'vi') {
      $('itemNameVN').textContent = vn || en;
      $('itemNameEN').style.display = 'none';
    } else if (S.learnLang === 'en') {
      $('itemNameVN').textContent = en || vn;
      $('itemNameEN').style.display = 'none';
    } else {
      $('itemNameVN').textContent = vn;
      if (en) {
        $('itemNameEN').textContent = en;
        $('itemNameEN').style.display = 'block';
      } else {
        $('itemNameEN').style.display = 'none';
      }
    }
  }

  function showLearnItem(item, opts) {
    opts = opts || {};
    S.currentItem = item;
    markItemSeenInTurn(item);

    applyCardColor(item);
    var grp = getGroupById(item.groupId);
    $('cardBadge').textContent = grp ? grp.nameVN : (getTopicById(item.topicId)?.nameVN || 'Khám phá');
    $('soundHint').textContent = (item.sfx || item.audioUrl) ? '🔊 Nghe tiếng' : '✨ Chạm chơi';
    syncFavButtonUI(item);
    updateLearnTextLabels(item);

    // Show quick number jump & font switcher when viewing a 3D Number item
    var isNum = isNumberItem(item);
    $('numExtraBar').classList.toggle('show', isNum);
    if (isNum) S.currentFontIdx = (S.currentFontIdx + 1) % FONT_STYLES.length;

    $('stageCard').className = 'stage-card habitat-' + getItemHabitat(item);
    var vis = $('itemVisual');
    renderVisualInto(vis, item, false, S.currentFontIdx);
    vis.classList.remove('shuffling', 'hop-in', 'play-bounce');
    if (opts.animate !== false) {
      void vis.offsetWidth;
      vis.classList.add('hop-in');
    }

    var seenCount = S.learnPool.filter(function(x) { return S.turnSeenIds.has(x.id); }).length;
    $('counterText').textContent = 'Lượt này: ' + seenCount + ' / ' + S.learnPool.length;
    $('diceTurnHint').textContent = S.turnRemaining.length > 0
      ? ('Còn ' + S.turnRemaining.length + ' thẻ chưa xem trong lượt')
      : 'Đã xem hết lượt — tung để sang lượt mới!';

    if (opts.speak) speakItemByLangMode(item, S.learnLang);
  }

  function rollDice() {
    if (S.isRolling || !S.learnPool.length || isLearnNavBlocked()) return;
    S.isRolling = true;
    unlockAudio();
    stopAllSpeech();

    $('btnDice').classList.add('rolling');
    playDiceRollSound();

    var angles = [[0, 0], [0, -90], [0, 180], [0, 90], [-90, 0], [90, 0]];
    var pair = angles[randInt(angles.length)];
    S.diceRotX = Math.floor(S.diceRotX / 360) * 360 + (randInt(2) + 2) * 360 + pair[0] - 14;
    S.diceRotY = Math.floor(S.diceRotY / 360) * 360 + (randInt(2) + 2) * 360 + pair[1] + 18;
    $('diceCube').style.transform = 'rotateX(' + S.diceRotX + 'deg) rotateY(' + S.diceRotY + 'deg)';

    var vis = $('itemVisual');
    vis.classList.add('shuffling');
    $('itemNameVN').textContent = 'Đang chọn...';
    $('itemNameEN').style.display = 'none';
    $('speakSub').textContent = 'Xúc xắc đang lăn...';

    var flashCount = 0;
    var flashTimer = setInterval(function() {
      var temp = S.learnPool[randInt(S.learnPool.length)];
      renderVisualInto(vis, temp, false, randInt(FONT_STYLES.length));
      flashCount++;
      if (flashCount >= 5) clearInterval(flashTimer);
    }, 88);

    setTimeout(function() {
      clearInterval(flashTimer);
      var picked = drawNextUnseenInTurn();
      if (picked) showLearnItem(picked, { speak: S.autoSpeak, animate: true });
      var rect = $('stageCard').getBoundingClientRect();
      spawnSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2);
      $('btnDice').classList.remove('rolling');
      S.isRolling = false;
    }, 530);
  }

  // Catalog Modal
  function openCatalogModal() {
    S.catalogGroupId = S.activeGroupId;
    var topic = getTopicById(S.activeTopicId);
    buildCatalogTabs(topic);
    buildCatalogGrid(topic);
    $('catalogModal').classList.add('open');
  }

  function buildCatalogTabs(topic) {
    var tabs = $('catalogTabs');
    tabs.innerHTML = '';
    var tGroups = topic ? S.groups.filter(function(g) { return g.topicId === topic.id; }) : [];
    var allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'cat-chip' + (S.catalogGroupId === 'ALL' ? ' active' : '');
    allBtn.textContent = '✨ Tất cả';
    allBtn.onclick = function() { S.catalogGroupId = 'ALL'; buildCatalogTabs(topic); buildCatalogGrid(topic); };
    tabs.appendChild(allBtn);

    tGroups.forEach(function(g) {
      var cnt = S.items.filter(function(x) { return x.groupId === g.id; }).length;
      if (!cnt) return;
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'cat-chip' + (S.catalogGroupId === g.id ? ' active' : '');
      chip.textContent = (g.icon ? g.icon + ' ' : '') + g.nameVN;
      chip.onclick = function() { S.catalogGroupId = g.id; buildCatalogTabs(topic); buildCatalogGrid(topic); };
      tabs.appendChild(chip);
    });
  }

  function buildCatalogGrid(topic) {
    var list = (topic && topic.id === FAV_TOPIC_ID)
      ? getFavoriteItems()
      : S.items.filter(function(x) {
          if (topic && x.topicId !== topic.id) return false;
          if (S.catalogGroupId !== 'ALL' && x.groupId !== S.catalogGroupId) return false;
          return true;
        });
    $('catalogTitle').textContent = ((topic && topic.catalogName) || 'Danh sách') + ' (' + list.length + ')';
    var grid = $('catalogGrid');
    grid.innerHTML = '';
    list.forEach(function(item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      var cls = 'catalog-item';
      if (S.currentItem && item.id === S.currentItem.id) cls += ' current';
      if (S.turnSeenIds.has(item.id)) cls += ' seen';
      btn.className = cls;
      var th = document.createElement('div');
      th.className = 'catalog-thumb';
      renderVisualInto(th, item, true);
      var nm = document.createElement('span');
      nm.className = 'catalog-name';
      nm.textContent = S.learnLang === 'en' ? (item.nameEN || item.nameVN) : item.nameVN;
      btn.appendChild(th); btn.appendChild(nm);
      btn.onclick = function() {
        unlockAudio();
        $('catalogModal').classList.remove('open');
        showLearnItem(item, { speak: S.autoSpeak, animate: true });
      };
      grid.appendChild(btn);
    });
  }

  // =========================================================================
  // 9. QUIZ MODE — BẢNG CHỌN ĐỀ (CHỦ ĐỀ & NHÓM CON TỰ DO) + ĐÁP ÁN CÙNG CHỦ ĐỀ
  // =========================================================================
  function clearQuizTimers() {
    clearTimeout(S.repeatTimer);
    clearTimeout(S.nextRoundTimer);
    S.repeatTimer = null;
    S.nextRoundTimer = null;
  }

  function getMistakeItemIds() {
    var stats = S.progress.itemStats || {};
    return Object.keys(stats).filter(function(id) { return (stats[id].w || 0) > 0; });
  }

  function getPlayableGroupsForTopic(topicId) {
    return S.groups.filter(function(g) {
      if (g.topicId !== topicId) return false;
      return S.items.some(function(it) { return it.groupId === g.id; });
    });
  }

  function ensureDefaultQuizGroupsSelected() {
    if (S.quizSelectedGroupIds.size > 0) return;
    var vis = getActiveVisibleTopics().filter(function(t) { return !t.isLocked; });
    vis.slice(0, 2).forEach(function(t) {
      getPlayableGroupsForTopic(t.id).forEach(function(g) {
        S.quizSelectedGroupIds.add(g.id);
      });
    });
  }

  // Dùng chung cho cả Chọn Đề Đố Bé & Chọn Danh Sách Trình Chiếu:
  // Mặc định THU GỌN 100% (1 dòng/chủ đề), bấm vào tên/mũi tên mới xổ nhóm con; tìm kiếm tự động mở rộng!
  function renderAccordionTopicTree(bodyEl, selectedGroupSet, expandedTopicSet, searchText, onChanged) {
    bodyEl.innerHTML = '';
    var kw = (searchText || '').toLowerCase().trim();
    var visTopics = getActiveVisibleTopics();
    var renderedCount = 0;

    var favItems = getFavoriteItems();
    if (favItems.length > 0 && (!kw || 'bé thích nhất yêu thích favorites tim'.indexOf(kw) !== -1)) {
      renderedCount++;
      var fChecked = selectedGroupSet.has(FAV_GROUP_ID);
      var fCard = document.createElement('div');
      fCard.className = 'qs-acc-card is-fav-acc';
      var fHead = document.createElement('div');
      fHead.className = 'qs-acc-header';
      var fCb = document.createElement('input');
      fCb.type = 'checkbox';
      fCb.className = 'qs-topic-cb';
      fCb.checked = fChecked;
      fCb.onchange = function(e) {
        e.stopPropagation();
        if (fCb.checked) selectedGroupSet.add(FAV_GROUP_ID);
        else selectedGroupSet.delete(FAV_GROUP_ID);
        if (typeof onChanged === 'function') onChanged();
      };
      var fMain = document.createElement('div');
      fMain.className = 'qs-acc-main';
      fMain.innerHTML = '<span class="qs-acc-icon">❤️</span><span class="qs-acc-name">Bé thích nhất (Thả tim)</span>';
      fMain.onclick = function() { fCb.checked = !fCb.checked; fCb.onchange({ stopPropagation: function() {} }); };
      var fBadge = document.createElement('span');
      fBadge.className = 'qs-acc-count';
      fBadge.textContent = favItems.length + ' hình';
      fHead.appendChild(fCb);
      fHead.appendChild(fMain);
      fHead.appendChild(fBadge);
      fCard.appendChild(fHead);
      bodyEl.appendChild(fCard);
    }

    visTopics.forEach(function(topic) {
      if (topic.isLocked) {
        if (kw && (topic.nameVN + ' ' + (topic.nameEN || '')).toLowerCase().indexOf(kw) === -1) return;
        renderedCount++;
        var lCard = document.createElement('div');
        lCard.className = 'qs-acc-card is-vip-locked';
        var lHead = document.createElement('div');
        lHead.className = 'qs-acc-header';
        lHead.innerHTML =
          '<span style="font-size:17px;">🔒</span>' +
          '<div class="qs-acc-main"><span class="qs-acc-icon">' + (topic.icon || '📁') + '</span><span class="qs-acc-name"></span></div>' +
          '<span class="qs-vip-pill">VIP · ' + (topic.totalItemsCount || 0) + ' hình</span>';
        lHead.querySelector('.qs-acc-name').textContent = topic.nameVN;
        lHead.onclick = function() {
          if (window.HLFeatures) window.HLFeatures.openVipModal(topic);
        };
        lCard.appendChild(lHead);
        bodyEl.appendChild(lCard);
        return;
      }

      var allGroups = getPlayableGroupsForTopic(topic.id);
      if (!allGroups.length) return;

      var displayGroups = allGroups;
      var forceExpand = false;
      if (kw) {
        var topicMatch = (topic.nameVN + ' ' + (topic.nameEN || '')).toLowerCase().indexOf(kw) !== -1;
        var matchedGroups = allGroups.filter(function(g) {
          return (g.nameVN + ' ' + (g.nameEN || '')).toLowerCase().indexOf(kw) !== -1;
        });
        if (!topicMatch && !matchedGroups.length) return;
        if (!topicMatch && matchedGroups.length) {
          displayGroups = matchedGroups;
          forceExpand = true;
        }
      }

      renderedCount++;
      var checkedGroups = allGroups.filter(function(g) { return selectedGroupSet.has(g.id); });
      var allChecked = checkedGroups.length === allGroups.length;
      var someChecked = checkedGroups.length > 0;
      var isExpanded = forceExpand || expandedTopicSet.has(topic.id);

      var card = document.createElement('div');
      card.className = 'qs-acc-card' + (someChecked ? ' has-selected' : '') + (isExpanded ? ' expanded' : '');

      var header = document.createElement('div');
      header.className = 'qs-acc-header';

      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'qs-acc-cb';
      cb.checked = allChecked;
      cb.indeterminate = someChecked && !allChecked;
      cb.onclick = function(e) { e.stopPropagation(); };
      cb.onchange = function() {
        if (cb.checked) allGroups.forEach(function(g) { selectedGroupSet.add(g.id); });
        else allGroups.forEach(function(g) { selectedGroupSet.delete(g.id); });
        onChanged();
      };

      var main = document.createElement('div');
      main.className = 'qs-acc-main';
      var ic = document.createElement('span'); ic.className = 'qs-acc-icon'; ic.textContent = topic.icon || '📁';
      var nm = document.createElement('span'); nm.className = 'qs-acc-name'; nm.textContent = topic.nameVN;
      main.appendChild(ic); main.appendChild(nm);

      var topicItemCount = S.items.filter(function(it) {
        return it.topicId === topic.id && selectedGroupSet.has(it.groupId);
      }).length;
      var badge = document.createElement('span');
      badge.className = 'qs-acc-badge';
      badge.textContent = checkedGroups.length + '/' + allGroups.length + ' · ' + topicItemCount;

      var caret = document.createElement('span');
      caret.className = 'qs-acc-caret';
      caret.textContent = '▸';

      header.onclick = function() {
        if (expandedTopicSet.has(topic.id)) expandedTopicSet.delete(topic.id);
        else expandedTopicSet.add(topic.id);
        card.classList.toggle('expanded', expandedTopicSet.has(topic.id));
      };

      header.appendChild(cb);
      header.appendChild(main);
      header.appendChild(badge);
      header.appendChild(caret);
      card.appendChild(header);

      var gWrap = document.createElement('div');
      gWrap.className = 'qs-acc-body';

      displayGroups.forEach(function(g) {
        var gCnt = S.items.filter(function(it) { return it.groupId === g.id; }).length;
        var isOn = selectedGroupSet.has(g.id);
        var pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'qs-group-pill' + (isOn ? ' checked' : '');
        pill.textContent = (isOn ? '✓ ' : '+ ') + (g.icon ? g.icon + ' ' : '') + g.nameVN + ' (' + gCnt + ')';
        pill.onclick = function() {
          if (selectedGroupSet.has(g.id)) selectedGroupSet.delete(g.id);
          else selectedGroupSet.add(g.id);
          onChanged();
        };
        gWrap.appendChild(pill);
      });

      card.appendChild(gWrap);
      bodyEl.appendChild(card);
    });

    if (!renderedCount) {
      bodyEl.innerHTML = '<div style="text-align:center; padding:24px; color:#64748b; font-weight:700;">Không tìm thấy chủ đề hoặc nhóm nào khớp từ khóa!</div>';
    }
  }

  function openQuizSetupModal() {
    clearQuizTimers();
    stopAllSpeech();
    ensureDefaultQuizGroupsSelected();
    // Mặc định thu gọn toàn bộ các chủ đề mỗi lần mở lại cho gọn mắt
    S.quizExpandedTopics.clear();

    $('qsLangSeg').querySelectorAll('.qs-seg-btn').forEach(function(b) {
      b.classList.toggle('active', b.dataset.val === S.quizLang);
    });
    $('qsChoicesSeg').querySelectorAll('.qs-seg-btn').forEach(function(b) {
      b.classList.toggle('active', Number(b.dataset.val) === S.numChoices);
    });
    if ($('qsNoWrongCheck')) $('qsNoWrongCheck').checked = !!S.quizNoWrongMode;
    if ($('qsAudioOnlyCheck')) $('qsAudioOnlyCheck').checked = !!S.quizAudioOnly;
    if ($('qsGoalSeg')) {
      $('qsGoalSeg').querySelectorAll('.qs-seg-btn').forEach(function(b) {
        b.classList.toggle('active', Number(b.dataset.val) === Number(S.quizRoundGoal || 0));
      });
    }

    var mistakeCnt = getMistakeItemIds().length;
    var btnMis = $('btnQsMistakesOnly');
    btnMis.style.display = mistakeCnt > 0 ? 'inline-block' : 'none';
    btnMis.textContent = '🔁 Ôn ' + mistakeCnt + ' sai';

    if ($('qsSearchInput')) $('qsSearchInput').value = '';
    renderQuizSetupTree();
    $('quizSetupModal').classList.add('open');
  }

  function renderQuizSetupTree() {
    var kw = $('qsSearchInput') ? $('qsSearchInput').value : '';
    renderAccordionTopicTree($('qsTreeBody'), S.quizSelectedGroupIds, S.quizExpandedTopics, kw, renderQuizSetupTree);
    updateQuizSetupFooterStat();
  }

  function updateQuizSetupFooterStat() {
    var selectedItems = getItemsForSelectedGroups(S.quizSelectedGroupIds);
    if (S.quizLang === 'en') {
      selectedItems = selectedItems.filter(function(it) { return it.nameEN && it.nameEN.trim(); });
    }
    var nGroups = S.quizSelectedGroupIds.size;
    var nItems = selectedItems.length;
    var btn = $('btnStartQuizFromSetup');
    btn.disabled = nItems < 1;
    btn.textContent = nItems > 0
      ? ('▶ BẮT ĐẦU ĐỐ (' + nGroups + ' nhóm · ' + nItems + ' câu)')
      : '⚠️ Hãy tích chọn ít nhất 1 chủ đề hoặc nhóm';
  }

  function buildQuizSummaryLabel() {
    if (S.quizMistakeOnly) {
      return (S.quizNoWrongMode ? '🛡️ Không chọn nhầm · ' : '') + '🔁 Đang ôn ' + S.quizPool.length + ' hình ' + getChildCallInfo().vnLower + ' hay nhầm (Bấm để đổi đề)';
    }
    var visTopics = getActiveVisibleTopics();
    var parts = [];
    visTopics.forEach(function(t) {
      var groups = getPlayableGroupsForTopic(t.id);
      var picked = groups.filter(function(g) { return S.quizSelectedGroupIds.has(g.id); });
      if (!picked.length) return;
      if (picked.length === groups.length) {
        parts.push((t.icon || '') + ' ' + t.nameVN);
      } else {
        picked.forEach(function(g) { parts.push((g.icon || '') + ' ' + g.nameVN); });
      }
    });
    if (S.quizSelectedGroupIds.has(FAV_GROUP_ID)) parts.unshift('❤️ Bé thích nhất');
    var flags = [];
    if (S.quizNoWrongMode) flags.push('🛡️ Không nhầm');
    if (S.quizAudioOnly) flags.push('👂 Ẩn chữ');
    if (S.quizRoundGoal > 0) flags.push('🏆 ' + S.quizRoundGoal + ' câu');
    var flagPrefix = flags.length ? (flags.join(' · ') + ' · ') : '';
    return flagPrefix + '📝 ' + (parts.length ? parts.join(' + ') : 'Chọn đề') + ' (' + S.quizPool.length + ' hình)';
  }

  function prepareAndStartQuiz(speakNow) {
    clearQuizTimers();
    stopAllSpeech();
    ensureDefaultQuizGroupsSelected();

    var mistakeIds = getMistakeItemIds();
    var btnMis = $('btnMistakeMode');
    btnMis.style.display = mistakeIds.length >= 1 ? 'inline-block' : 'none';
    btnMis.classList.toggle('active', S.quizMistakeOnly);
    btnMis.textContent = S.quizMistakeOnly ? '✅ Đang ôn câu sai' : ('🔁 Ôn ' + mistakeIds.length + ' câu sai');

    S.quizRoundProgress = 0;
    updateQuizRoundUI();

    // Tìm toàn bộ topicId cần nạp SVG (gồm cả mục ❤️ Bé thích nhất)
    var neededTopicsSet = new Set();
    if (S.quizMistakeOnly) {
      var mSet = new Set(mistakeIds);
      S.items.forEach(function(it) { if (mSet.has(it.id)) neededTopicsSet.add(it.topicId); });
    } else {
      getItemsForSelectedGroups(S.quizSelectedGroupIds).forEach(function(it) {
        neededTopicsSet.add(it.topicId);
      });
    }

    var myQuizToken = ++S.quizLoadToken;
    ensureTopicsSvgsLoaded(Array.from(neededTopicsSet), 'Đang tải hình ảnh chủ đề Đố bé... Chờ trong giây lát nhé!').then(function() {
      if (myQuizToken !== S.quizLoadToken) return;
      if (S.quizMistakeOnly) {
        var mSet2 = new Set(mistakeIds);
        S.quizPool = S.items.filter(function(x) { return mSet2.has(x.id); });
      } else {
        S.quizPool = getItemsForSelectedGroups(S.quizSelectedGroupIds);
      }
      if (S.quizLang === 'en') {
        var enOnly = S.quizPool.filter(function(x) { return x.nameEN && x.nameEN.trim(); });
        if (enOnly.length >= 1) S.quizPool = enOnly;
      }

      $('quizTopicsSummary').textContent = buildQuizSummaryLabel();
      S.quizBag = shuffleArr(S.quizPool);
      S.quizStartedOnce = true;
      startNextQuestion(speakNow);
    });
  }

  /**
   * QUY TẮC ĐÁP ÁN:
   * - 100% đáp án nhiễu PHẢI thuộc CÙNG CHỦ ĐỀ (topicId) với câu hỏi.
   * - Ưu tiên lấy trong các nhóm con (groupId) mà người dùng đã chọn thuộc chủ đề đó trước;
   *   chỉ khi nhóm đã chọn có ít hơn số thẻ (VD nhóm chỉ có 1-2 hình) mới lấy thêm từ các nhóm khác CÙNG CHỦ ĐỀ.
   */
  function buildSameTopicChoices(target, desiredCount) {
    var sameTopicSelectedGroups = S.items.filter(function(x) {
      return x.topicId === target.topicId &&
             S.quizSelectedGroupIds.has(x.groupId) &&
             x.id !== target.id &&
             x.nameVN !== target.nameVN;
    });
    var sameTopicOtherGroups = S.items.filter(function(x) {
      return x.topicId === target.topicId &&
             !S.quizSelectedGroupIds.has(x.groupId) &&
             x.id !== target.id &&
             x.nameVN !== target.nameVN;
    });

    if (S.quizLang === 'en') {
      var fEn = function(list) { return list.filter(function(x) { return x.nameEN && x.nameEN.trim() && x.nameEN !== target.nameEN; }); };
      var a = fEn(sameTopicSelectedGroups), b = fEn(sameTopicOtherGroups);
      if (a.length + b.length >= 1) { sameTopicSelectedGroups = a; sameTopicOtherGroups = b; }
    }

    var orderedCandidates = shuffleArr(sameTopicSelectedGroups).concat(shuffleArr(sameTopicOtherGroups));
    var actualCount = Math.min(desiredCount, orderedCandidates.length + 1);
    var picked = [target];
    var usedVisuals = new Set([target.imageUrl || S.svgCache[target.id] || target.emoji || target.id]);
    var usedTags = new Set(target.similarTag ? [target.similarTag.trim().toLowerCase()] : []);

    for (var i = 0; i < orderedCandidates.length && picked.length < actualCount; i++) {
      var cand = orderedCandidates[i];
      var vKey = cand.imageUrl || S.svgCache[cand.id] || cand.emoji || cand.id;
      if (usedVisuals.has(vKey)) continue;
      var tag = cand.similarTag ? cand.similarTag.trim().toLowerCase() : '';
      if (tag && usedTags.has(tag)) continue;
      usedVisuals.add(vKey);
      if (tag) usedTags.add(tag);
      picked.push(cand);
    }

    return shuffleArr(picked);
  }

  // =========================================================================
  // 9A. CALL BY CHILD NAME & QUIZ NO-WRONG MODE PREFERENCES
  // =========================================================================
  function getDefaultAccountChildName() {
    var raw = (S.user && S.user.fullName) ? String(S.user.fullName).trim() : '';
    return raw;
  }

  function formatChildCallInfo(enabled, customName) {
    var raw = String(customName || '').trim() || getDefaultAccountChildName();
    if (!enabled || !raw) {
      return { enabled: false, vnLower: 'bé', vnCap: 'Bé', en: '' };
    }
    var hasPrefix = /^(bé|em|con)\s+/i.test(raw);
    var vnLower, vnCap, enName;
    if (hasPrefix) {
      vnLower = raw.charAt(0).toLowerCase() + raw.slice(1);
      vnCap = raw.charAt(0).toUpperCase() + raw.slice(1);
      enName = raw.replace(/^(bé|em|con)\s+/i, '').trim() || raw;
    } else {
      vnLower = 'bé ' + raw;
      vnCap = 'Bé ' + raw;
      enName = raw;
    }
    return { enabled: true, vnLower: vnLower, vnCap: vnCap, en: enName };
  }

  function getChildCallInfo() {
    return formatChildCallInfo(S.callByName, S.childCallName);
  }

  function saveChildCallPrefs() {
    if (!S.user || !S.user.userId) return;
    try {
      localStorage.setItem(LS_CHILD_PREFS_KEY + '_' + S.user.userId, JSON.stringify({
        callByName: !!S.callByName,
        childCallName: String(S.childCallName || '').trim()
      }));
    } catch (e) {}
  }

  function loadChildCallPrefs() {
    S.callByName = false;
    S.childCallName = '';
    if (!S.user || !S.user.userId) return;
    try {
      var raw = localStorage.getItem(LS_CHILD_PREFS_KEY + '_' + S.user.userId);
      if (raw) {
        var obj = JSON.parse(raw);
        S.callByName = !!obj.callByName;
        S.childCallName = String(obj.childCallName || '').trim();
      }
    } catch (e) {}
  }

  function saveQuizPrefs() {
    if (!S.user || !S.user.userId) return;
    try {
      localStorage.setItem(LS_QUIZ_PREFS_KEY + '_' + S.user.userId, JSON.stringify({
        noWrongMode: !!S.quizNoWrongMode,
        roundGoal: Number(S.quizRoundGoal) || 0,
        audioOnly: !!S.quizAudioOnly
      }));
    } catch (e) {}
  }

  function loadQuizPrefs() {
    S.quizNoWrongMode = false;
    S.quizRoundGoal = 0;
    S.quizRoundProgress = 0;
    S.quizAudioOnly = false;
    if (!S.user || !S.user.userId) return;
    try {
      var raw = localStorage.getItem(LS_QUIZ_PREFS_KEY + '_' + S.user.userId);
      if (raw) {
        var obj = JSON.parse(raw);
        S.quizNoWrongMode = !!obj.noWrongMode;
        if ([0, 5, 10].indexOf(Number(obj.roundGoal)) !== -1) S.quizRoundGoal = Number(obj.roundGoal);
        S.quizAudioOnly = !!obj.audioOnly;
      }
    } catch (e) {}
  }

  function updateQuizRoundUI() {
    var bar = $('quizRoundBar');
    if (!bar) return;
    if (!S.quizRoundGoal || S.quizRoundGoal <= 0) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'flex';
    var done = Math.min(S.quizRoundProgress, S.quizRoundGoal);
    var pct = Math.round((done / S.quizRoundGoal) * 100);
    $('quizRoundText').textContent = '🏆 Vòng thưởng: ' + done + ' / ' + S.quizRoundGoal;
    $('quizRoundFill').style.width = pct + '%';
  }

  function updateSettingsCallNamePreview() {
    var enabled = getSegRowVal('setCallByNameRow') === '1';
    var inp = $('setChildCallName');
    var wrap = $('setChildNameWrap');
    var prev = $('setCallNamePreview');
    var accName = getDefaultAccountChildName();
    if (inp) {
      inp.placeholder = accName
        ? ('Tên gọi bé (để trống = dùng "' + accName + '")')
        : 'Nhập tên bé (VD: Vừng, Bông, Minh Anh)...';
    }
    if (wrap) wrap.style.display = enabled ? 'flex' : 'none';
    if (prev) {
      var info = formatChildCallInfo(enabled, inp ? inp.value : '');
      if (enabled && !info.enabled) {
        prev.textContent = '⚠️ Hãy nhập tên gọi bé vào ô trên để bắt đầu gọi tên nhé!';
      } else {
        prev.textContent = '🔊 Mẫu đọc: "' + info.vnCap + ' ơi, đâu là xe tăng nào?"' +
          (info.en ? (' · EN: "' + info.en + ', where is tank?"') : '');
      }
    }
  }

  function getQuizPromptText(item) {
    var c = getChildCallInfo();
    if (S.quizLang === 'en') {
      var en = getItemTextEN(item) || getItemTextVN(item);
      var enPrefix = c.en ? (c.en + ', where is ') : 'Where is ';
      return { htmlLabel: en, speak: enPrefix + en + '?', lang: 'en', prefix: enPrefix, sub: 'Tap the right picture!' };
    }
    var vn = getItemTextVN(item);
    var vnSpeak = c.enabled
      ? pickOne([c.vnCap + ' ơi, đâu là ' + vn.toLowerCase() + '?', 'Đố ' + c.vnLower + ' đâu là ' + vn.toLowerCase() + '?'])
      : ('Đố bé đâu là ' + vn.toLowerCase() + '?');
    return {
      htmlLabel: item.nameVN,
      speak: vnSpeak,
      lang: 'vi',
      prefix: 'Đố ' + c.vnLower + ' đâu là ',
      sub: c.vnCap + ' hãy chạm vào đúng hình nhé!'
    };
  }

  function scheduleQuestionRepeat(delayMs) {
    clearTimeout(S.repeatTimer);
    if (S.mode !== 'quiz' || S.isQuizPaused || S.isRoundSolved || !S.quizTarget) return;
    S.repeatTimer = setTimeout(function() {
      if (S.mode !== 'quiz' || S.isQuizPaused || S.isRoundSolved || !S.quizTarget) return;
      var q = getQuizPromptText(S.quizTarget);
      var c = getChildCallInfo();
      var vnTarget = getItemTextVN(S.quizTarget).toLowerCase();
      var msg = q.lang === 'en'
        ? (c.en
            ? pickOne([c.en + ', where is ' + q.htmlLabel + '?', 'Can you find ' + q.htmlLabel + ', ' + c.en + '?'])
            : pickOne(['Where is ' + q.htmlLabel + '?', 'Can you find ' + q.htmlLabel + '?']))
        : pickOne(['Đố ' + c.vnLower + ' đâu là ' + vnTarget + '?', c.vnCap + ' ơi, đâu là ' + vnTarget + ' nào?']);
      $('btnPrompt').classList.remove('praise', 'remind');
      speakQueue([{ text: msg, lang: q.lang }], function() {
        if (S.mode === 'quiz' && !S.isRoundSolved && !S.isQuizPaused) scheduleQuestionRepeat(6200);
      });
    }, delayMs || 5800);
  }

  function startNextQuestion(speakNow) {
    clearQuizTimers();
    stopAllSpeech();
    S.isRoundSolved = false;

    if (!S.quizPool.length) {
      $('promptQuestion').textContent = 'Hãy bấm Chọn đề để bắt đầu nhé!';
      $('choicesGrid').innerHTML = '';
      return;
    }

    var target, choices, key, attempts = 0;
    do {
      if (!S.quizBag.length) S.quizBag = shuffleArr(S.quizPool);
      target = S.quizBag.pop();
      choices = buildSameTopicChoices(target, S.numChoices);
      key = target.id + '|' + choices.map(function(c) { return c.id; }).sort().join(',');
      attempts++;
    } while (key === S.lastRoundKey && attempts < 4 && S.quizPool.length > 1);

    S.lastRoundKey = key;
    S.quizTarget = target;

    // Đổi nền động theo đúng chủ đề của câu hỏi hiện tại
    applyTopicTheme(getTopicById(target.topicId));

    var q = getQuizPromptText(target);
    updateQuizRoundUI();
    $('btnPrompt').classList.remove('praise', 'remind');
    if (S.quizAudioOnly) {
      $('btnPrompt').classList.add('audio-only-mode');
      var cInfo = getChildCallInfo();
      $('promptQuestion').textContent = q.lang === 'en'
        ? '👂 Listen & tap the picture!'
        : ('👂 ' + cInfo.vnCap + ' lắng nghe và chọn hình đúng nhé!');
      $('promptSub').textContent = q.lang === 'en' ? 'Tap speaker to hear again' : 'Bấm vào loa để nghe lại câu hỏi';
    } else {
      $('btnPrompt').classList.remove('audio-only-mode');
      $('promptQuestion').innerHTML = q.prefix + '<span class="prompt-target"></span>?';
      $('promptQuestion').querySelector('.prompt-target').textContent = q.htmlLabel;
      $('promptSub').textContent = q.sub;
    }

    var grid = $('choicesGrid');
    var tints = shuffleArr(CARD_TINTS);
    grid.setAttribute('data-count', String(choices.length));
    grid.innerHTML = '';

    choices.forEach(function(item, idx) {
      var tint = tints[idx % tints.length];
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'choice-card';
      card.style.setProperty('--card-border', tint.border);
      card.style.setProperty('--card-shadow', tint.shadow);
      card.style.setProperty('--card-tint', tint.tint);

      var vis = document.createElement('div');
      vis.className = 'choice-visual';
      renderVisualInto(vis, item, false, idx % FONT_STYLES.length);

      var cap = document.createElement('span');
      cap.className = 'choice-caption';
      card.appendChild(vis); card.appendChild(cap);

      // Xử lý chạm tức thì bằng pointerdown + chống tì lòng bàn tay & chống chạm 2 đáp án cùng lúc khi Toàn màn hình
      card.addEventListener('pointerdown', function(e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (card.disabled || S.isRoundSolved) return;
        // Chế độ Không cho chọn nhầm: chạm vào thẻ sai bị bỏ qua hoàn toàn (không rung, không nháy, không tiếng)
        if (S.quizNoWrongMode && S.quizTarget && item.id !== S.quizTarget.id) {
          e.preventDefault();
          return;
        }
        if (isShieldActive() && e.pointerType === 'touch') {
          var vw = window.innerWidth || 0, vh = window.innerHeight || 0;
          if (e.clientX <= 12 || e.clientX >= vw - 12 || e.clientY <= 12 || e.clientY >= vh - 12) return;
          if ((e.width && e.width > 65) || (e.height && e.height > 65)) return;
          if (Date.now() < S.quizTapLockUntil) return;
          if (S.activeQuizPointerId !== null && S.activeQuizPointerId !== e.pointerId) return;
          S.activeQuizPointerId = e.pointerId;
          S.quizTapLockUntil = Date.now() + 260;
        }
        e.preventDefault();
        card._lastPointerTap = Date.now();
        card.classList.add('touch-flash');
        setTimeout(function() { card.classList.remove('touch-flash'); }, 90);
        handleQuizChoiceTap(item, card);
      });
      card.addEventListener('contextmenu', function(e) { e.preventDefault(); });
      card.onclick = function(e) {
        // Bỏ qua synthetic click ngay sau pointerdown; vẫn hỗ trợ click từ bàn phím (Enter/Space/phím 1-4)
        if (card._lastPointerTap && (Date.now() - card._lastPointerTap) < 600) return;
        if (S.quizNoWrongMode && S.quizTarget && item.id !== S.quizTarget.id) return;
        handleQuizChoiceTap(item, card);
      };
      grid.appendChild(card);
    });
    S.roundAcceptAt = Date.now() + 160;

    if (speakNow && !S.isQuizPaused) {
      speakQueue([{ text: q.speak, lang: q.lang }], function() {
        if (S.mode === 'quiz' && !S.isRoundSolved && !S.isQuizPaused) scheduleQuestionRepeat(5800);
      });
    }
  }

  function getLocalTodayYmd() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function saveLocalProgressCache() {
    if (!S.user || !S.user.userId) return;
    try {
      localStorage.setItem(LS_PROGRESS_KEY + '_' + S.user.userId, JSON.stringify({
        totalStars: Number(S.progress.totalStars) || 0,
        totalCorrect: Number(S.progress.totalCorrect) || 0,
        totalWrong: Number(S.progress.totalWrong) || 0,
        itemStats: S.progress.itemStats || {},
        playDate: S.progress.playDate || getLocalTodayYmd(),
        playedSecondsToday: Number(S.progress.playedSecondsToday) || 0
      }));
    } catch (e) {}
  }

  function mergeLocalProgressWithServer(serverProg) {
    var today = getLocalTodayYmd();
    var p = serverProg ? {
      totalStars: Number(serverProg.totalStars) || 0,
      totalCorrect: Number(serverProg.totalCorrect) || 0,
      totalWrong: Number(serverProg.totalWrong) || 0,
      itemStats: serverProg.itemStats ? Object.assign({}, serverProg.itemStats) : {},
      updatedAt: serverProg.updatedAt || '',
      playDate: serverProg.playDate || today,
      playedSecondsToday: (serverProg.playDate === today) ? (Number(serverProg.playedSecondsToday) || 0) : 0
    } : {
      totalStars: 0, totalCorrect: 0, totalWrong: 0, itemStats: {},
      updatedAt: '', playDate: today, playedSecondsToday: 0
    };

    var aheadOfServer = false;
    if (S.user && S.user.userId) {
      try {
        var raw = localStorage.getItem(LS_PROGRESS_KEY + '_' + S.user.userId);
        if (raw) {
          var loc = JSON.parse(raw);
          if (loc) {
            if ((Number(loc.totalStars) || 0) > p.totalStars) { p.totalStars = Number(loc.totalStars) || 0; aheadOfServer = true; }
            if ((Number(loc.totalCorrect) || 0) > p.totalCorrect) { p.totalCorrect = Number(loc.totalCorrect) || 0; aheadOfServer = true; }
            if ((Number(loc.totalWrong) || 0) > p.totalWrong) { p.totalWrong = Number(loc.totalWrong) || 0; aheadOfServer = true; }
            if (loc.playDate === today && (Number(loc.playedSecondsToday) || 0) > p.playedSecondsToday) {
              p.playedSecondsToday = Number(loc.playedSecondsToday) || 0;
              aheadOfServer = true;
            }
            if (loc.itemStats && typeof loc.itemStats === 'object') {
              Object.keys(loc.itemStats).forEach(function(k) {
                var ls = loc.itemStats[k], ss = p.itemStats[k];
                if (!ss || (Number(ls.r) || 0) > (Number(ss.r) || 0) || (Number(ls.w) || 0) > (Number(ss.w) || 0)) {
                  p.itemStats[k] = {
                    r: Math.max(Number(ls.r) || 0, Number(ss && ss.r) || 0),
                    w: Math.max(Number(ls.w) || 0, Number(ss && ss.w) || 0)
                  };
                  aheadOfServer = true;
                }
              });
            }
          }
        }
      } catch (e) {}
    }

    S.progress = p;
    S.progressDirty = aheadOfServer;
    saveLocalProgressCache();
  }

  function markProgressDirty(saveLocalNow) {
    S.progressDirty = true;
    if (saveLocalNow !== false) saveLocalProgressCache();
  }

  // Gộp chung toàn bộ đồng bộ Đố bé + Giờ chơi về 1 kênh duy nhất (3 phút/lần + sự kiện quan trọng)
  function flushProgressSync(forceNow) {
    if (!S.auth || !S.user || S.isGuest || S.auth.isGuest) return;
    if (!forceNow && !S.progressDirty) return;
    if (S.progressSyncInFlight) return;
    if (navigator.onLine === false) return;

    var now = Date.now();
    // Chống gửi dồn liên tiếp: nếu không phải force thì cách tối thiểu 20s; force cũng cách tối thiểu 8s
    var minGap = forceNow ? 8000 : 20000;
    if (S.lastProgressSyncAt && (now - S.lastProgressSyncAt) < minGap) return;

    saveLocalProgressCache();
    S.progressSyncInFlight = true;
    S.lastProgressSyncAt = now;
    var snapshot = {
      totalStars: Number(S.progress.totalStars) || 0,
      totalCorrect: Number(S.progress.totalCorrect) || 0,
      totalWrong: Number(S.progress.totalWrong) || 0,
      itemStats: S.progress.itemStats || {},
      playDate: S.progress.playDate || getLocalTodayYmd(),
      playedSecondsToday: Number(S.progress.playedSecondsToday) || 0
    };

    // Đánh dấu tạm sạch trước khi gửi; nếu trong lúc gửi có phát sinh sao/giây mới thì dirty sẽ bật lại
    var prevStarsSent = snapshot.totalStars;
    var prevSecSent = snapshot.playedSecondsToday;

    google.script.run
      .withSuccessHandler(function(res) {
        S.progressSyncInFlight = false;
        if (res && res.kicked) { handleSessionKicked(res.error); return; }
        if (res && res.ok) {
          if ((Number(S.progress.totalStars) || 0) <= prevStarsSent &&
              (Number(S.progress.playedSecondsToday) || 0) <= prevSecSent) {
            S.progressDirty = false;
          }
        }
      })
      .withFailureHandler(function() {
        S.progressSyncInFlight = false;
        S.progressDirty = true; // Tự động gửi lại ở chu kỳ 3 phút kế tiếp
      })
      .apiSyncProgress(S.auth, snapshot);
  }

  function startUnifiedProgressSyncLoop() {
    clearInterval(S.syncCycleInterval);
    clearTimeout(S.progressSyncTimer);
    // Thêm độ lệch ngẫu nhiên 0-25 giây để 300 máy mở cùng lúc 20:00 không đồng bộ trùng cùng 1 giây!
    var jitterMs = Math.floor(Math.random() * 25000);
    S.progressSyncTimer = setTimeout(function() {
      flushProgressSync(false);
      S.syncCycleInterval = setInterval(function() {
        flushProgressSync(false);
      }, 180000); // Đúng 3 phút (180 giây) mới đồng bộ 1 lần!
    }, 180000 + jitterMs);
  }

  function stopUnifiedProgressSyncLoop() {
    clearInterval(S.syncCycleInterval); S.syncCycleInterval = null;
    clearTimeout(S.progressSyncTimer); S.progressSyncTimer = null;
  }

  function recordProgressEvent(itemId, isCorrect) {
    if (!S.progress.itemStats) S.progress.itemStats = {};
    var st = S.progress.itemStats[itemId] || { r: 0, w: 0 };
    var prevStars = Number(S.progress.totalStars) || 0;
    if (isCorrect) {
      S.progress.totalStars = prevStars + 1;
      S.progress.totalCorrect++;
      st.r = (st.r || 0) + 1;
      if (st.w > 0 && st.r >= 2) st.w = Math.max(0, st.w - 1);
    } else {
      S.progress.totalWrong++;
      st.w = (st.w || 0) + 1;
    }
    S.progress.itemStats[itemId] = st;
    $('scoreVal').textContent = String(S.progress.totalStars);
    if (window.HLMemoryAward) window.HLMemoryAward.syncStarDisplay();
    if (window.HLSeekGame) window.HLSeekGame.syncStarDisplay();

    // Lưu tức thì vào localStorage (F5 không bao giờ mất sao), đồng bộ Sheets theo chu kỳ gộp 3 phút!
    markProgressDirty(true);

    if (isCorrect && window.HLFeatures) {
      window.HLFeatures.checkBadgeUnlock(prevStars, S.progress.totalStars);
    }
  }

  function addBonusStars(bonusCount) {
    var add = Math.max(0, Number(bonusCount) || 0);
    if (!add) return;
    var prevStars = Number(S.progress.totalStars) || 0;
    S.progress.totalStars = prevStars + add;
    $('scoreVal').textContent = String(S.progress.totalStars);
    if (window.HLMemoryAward) window.HLMemoryAward.syncStarDisplay();
    if (window.HLSeekGame) window.HLSeekGame.syncStarDisplay();
    markProgressDirty(true);
    if (window.HLFeatures) window.HLFeatures.checkBadgeUnlock(prevStars, S.progress.totalStars);
  }

  function handleQuizChoiceTap(item, cardEl) {
    if (S.mode !== 'quiz' || S.isRoundSolved || cardEl.disabled) return;
    if (Date.now() < S.roundAcceptAt) return;
    // Chế độ Không cho chọn nhầm: phớt lờ hoàn toàn đáp án sai (không rung, không tiếng, không đọc, không ghi sai)
    if (S.quizNoWrongMode && S.quizTarget && item.id !== S.quizTarget.id) return;

    unlockAudio();
    clearTimeout(S.repeatTimer);

    var c = getChildCallInfo();
    var isEN = S.quizLang === 'en';
    var targetSpeak = isEN ? (getItemTextEN(S.quizTarget) || getItemTextVN(S.quizTarget)) : getItemTextVN(S.quizTarget).toLowerCase();
    var pickedSpeak = isEN ? (getItemTextEN(item) || getItemTextVN(item)) : getItemTextVN(item).toLowerCase();
    var targetDisplay = isEN ? (item.nameEN || item.nameVN) : item.nameVN;

    if (item.id === S.quizTarget.id) {
      S.isRoundSolved = true;
      S.roundSolvedAt = Date.now();
      clearQuizTimers();
      recordProgressEvent(S.quizTarget.id, true);

      $('choicesGrid').querySelectorAll('.choice-card').forEach(function(card) {
        card.disabled = true;
        if (card !== cardEl) card.classList.add('other-dim');
      });
      cardEl.classList.add('correct-win');
      cardEl.querySelector('.choice-caption').textContent = (isEN ? '🎉 Great! ' : '🎉 Đúng rồi! ') + targetDisplay;

      var badge = $('starBadge');
      badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop');
      var rect = cardEl.getBoundingClientRect();
      launchFireworks(rect.left + rect.width / 2, rect.top + rect.height / 2);
      playWinChime();

      $('btnPrompt').classList.remove('remind', 'audio-only-mode');
      $('btnPrompt').classList.add('praise');
      var winTitle = isEN
        ? (c.en ? ('Awesome, ' + c.en + '! ') : 'Awesome! ')
        : ('Đúng rồi, ' + c.vnLower + ' giỏi quá! ');
      $('promptQuestion').innerHTML = winTitle + '<span class="prompt-target"></span>!';
      $('promptQuestion').querySelector('.prompt-target').textContent = targetDisplay;
      $('promptSub').textContent = isEN ? 'Tap here to skip to next question!' : 'Bấm vào đây để sang câu tiếp ngay!';

      var hitRoundGoal = false;
      if (S.quizRoundGoal > 0) {
        S.quizRoundProgress++;
        updateQuizRoundUI();
        if (S.quizRoundProgress >= S.quizRoundGoal) hitRoundGoal = true;
      }

      if (hitRoundGoal && window.HLMemoryAward) {
        var bonusStars = S.quizRoundGoal >= 10 ? 5 : 2;
        addBonusStars(bonusStars);
        var winSpeech = isEN
          ? (c.en ? ('Congratulations, ' + c.en + '! You completed all ' + S.quizRoundGoal + ' questions!') : ('Congratulations! You completed all ' + S.quizRoundGoal + ' questions!'))
          : ('Hoan hô ' + c.vnLower + ' hoàn thành xuất sắc vòng ' + S.quizRoundGoal + ' câu hỏi! Thưởng thêm ' + bonusStars + ' ngôi sao nhé!');
        speakQueue([{ text: winSpeech, lang: isEN ? 'en' : 'vi' }]);
        window.HLMemoryAward.openRoundVictoryModal({
          emoji: '🏆🎉',
          title: 'Hoan hô ' + c.vnLower + ' hoàn thành vòng chơi!',
          desc: c.vnCap + ' đã trả lời đúng trọn vẹn ' + S.quizRoundGoal + ' câu hỏi siêu đỉnh!',
          bonusText: '⭐ Thưởng thêm +' + bonusStars + ' ngôi sao',
          replayLabel: '▶ Chơi vòng mới (' + S.quizRoundGoal + ' câu)',
          onReplay: function() {
            S.quizRoundProgress = 0;
            updateQuizRoundUI();
            startNextQuestion(true);
          }
        });
        return;
      }

      var praises = isEN
        ? (c.en
            ? ['Awesome, ' + c.en + '! That is ' + targetSpeak + '!', 'Great job, ' + c.en + '! You found ' + targetSpeak + '!', 'Well done, ' + c.en + '! It is ' + targetSpeak + '!']
            : ['Awesome! That is ' + targetSpeak + '!', 'Great job! You found ' + targetSpeak + '!', 'Well done! It is ' + targetSpeak + '!'])
        : ['Đúng rồi, ' + c.vnLower + ' giỏi quá! Đây là ' + targetSpeak + '!', 'Hoan hô ' + c.vnLower + '! Đúng là ' + targetSpeak + ' rồi!', 'Tuyệt vời quá! ' + c.vnCap + ' tìm đúng ' + targetSpeak + ' rồi!'];
      var myKey = S.lastRoundKey;
      speakQueue([{ text: pickOne(praises), lang: isEN ? 'en' : 'vi' }], function() {
        if (S.mode !== 'quiz' || myKey !== S.lastRoundKey || S.isQuizPaused) return;
        S.nextRoundTimer = setTimeout(function() {
          if (S.mode === 'quiz' && !S.isQuizPaused) startNextQuestion(true);
        }, 420);
      });
    } else {
      recordProgressEvent(S.quizTarget.id, false);
      cardEl.disabled = true;
      cardEl.classList.add('wrong-shake');
      setTimeout(function() { cardEl.classList.remove('wrong-shake'); cardEl.classList.add('wrong-disabled'); }, 380);
      cardEl.querySelector('.choice-caption').textContent = (isEN ? 'This is ' : 'Đây là ') + (isEN ? (item.nameEN || item.nameVN) : item.nameVN);
      playGentleOops();

      $('btnPrompt').classList.remove('praise');
      $('btnPrompt').classList.add('remind');
      $('promptSub').textContent = isEN
        ? ('Oops! That is ' + pickedSpeak + ', try again!')
        : ('Đó là ' + item.nameVN + ' cơ mà, không phải ' + S.quizTarget.nameVN + '. ' + c.vnCap + ' chọn lại nhé!');

      var wrongs = isEN
        ? (c.en
            ? ['Oops, ' + c.en + '! That is ' + pickedSpeak + ', not ' + targetSpeak + '. Try again!']
            : ['Oops! That is ' + pickedSpeak + ', not ' + targetSpeak + '. Try again!'])
        : [c.vnCap + ' chọn sai rồi! Đó là ' + pickedSpeak + ' cơ mà, không phải ' + targetSpeak + '. ' + c.vnCap + ' chọn lại đi nhé!'];
      var myKey = S.lastRoundKey;
      speakQueue([{ text: pickOne(wrongs), lang: isEN ? 'en' : 'vi' }], function() {
        if (S.mode === 'quiz' && myKey === S.lastRoundKey && !S.isRoundSolved && !S.isQuizPaused) {
          $('btnPrompt').classList.remove('remind');
          scheduleQuestionRepeat(5800);
        }
      });
    }
  }

  // =========================================================================
  // 10. MODE SWITCHING, DEVICE DETECTION (ADMIN ONLY ON PC/IPAD), FULLSCREEN
  // =========================================================================
  function isPhoneHardware() {
    var ua = navigator.userAgent || '';
    var minDim = Math.min(window.screen.width || 0, window.screen.height || 0);
    // iPadOS đôi khi báo Macintosh có cảm ứng -> không phải phone
    var isIpad = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    if (isIpad) return false;
    // Điện thoại thật (iPhone / Android Mobile) có cạnh ngắn < 650px
    var isMobilePhoneUA = /iPhone|iPod|Windows Phone/i.test(ua) || (/Android/i.test(ua) && /Mobile/i.test(ua));
    return isMobilePhoneUA && minDim < 650;
  }

  function updateAdminButtonVisibility() {
    var canManage = !!(S.user && S.user.role === 'admin' && !isPhoneHardware());
    $('btnOpenAdmin').style.display = canManage ? 'inline-flex' : 'none';
  }

  function syncWaitSpeechUI() {
    var btn = $('btnWaitSpeech');
    if (btn) {
      btn.classList.toggle('active', S.waitSpeechLock);
      $('waitSpeechIcon').textContent = S.waitSpeechLock ? '☑️' : '⬜';
      $('waitSpeechLabel').textContent = S.waitSpeechLock ? 'Nghe hết' : 'Tự do';
    }
    updateLearnLockUI();
  }

  function setWaitSpeechLock(val, showNotice) {
    S.waitSpeechLock = !!val;
    try { localStorage.setItem(LS_WAIT_SPEECH_KEY, S.waitSpeechLock ? '1' : '0'); } catch (e) {}
    syncWaitSpeechUI();
    if (showNotice) {
      showToast(S.waitSpeechLock
        ? '☑️ Đã bật: Bé phải nghe hết câu thoại mới được chuyển thẻ'
        : '🔓 Đã tắt: Bé có thể bấm chuyển thẻ liên tục');
    }
  }

  function normalizeLearnLang(v) {
    var s = String(v || '').trim().toLowerCase();
    return (s === 'vi' || s === 'en' || s === 'both') ? s : 'both';
  }

  function normalizeQuizLang(v) {
    var s = String(v || '').trim().toLowerCase();
    return (s === 'vi' || s === 'en') ? s : 'vi';
  }

  function saveLocalLangPrefs(syncToServer) {
    S.learnLang = normalizeLearnLang(S.learnLang);
    S.quizLang = normalizeQuizLang(S.quizLang);
    S.slideLang = normalizeLearnLang(S.slideLang);
    if (S.user && S.user.userId) {
      try {
        localStorage.setItem(LS_LANG_PREFS_KEY + '_' + S.user.userId, JSON.stringify({
          learnLang: S.learnLang,
          quizLang: S.quizLang,
          slideLang: S.slideLang
        }));
      } catch (e) {}
    }
    if (syncToServer && S.auth && S.user && !S.isGuest && !S.auth.isGuest) {
      clearTimeout(S.langSyncTimer);
      S.langSyncTimer = setTimeout(function() {
        if (!S.auth || !S.user) return;
        google.script.run
          .withSuccessHandler(function(res) {
            if (res && res.ok && res.user) S.user = res.user;
          })
          .apiSaveUserSettings(S.auth, {
            deviceType: S.user.deviceType || 'phone',
            learnLang: S.learnLang,
            quizLang: S.quizLang,
            quizChoices: S.numChoices
          });
      }, 3000);
    }
  }

  function loadEffectiveLangPrefs() {
    var srvLearn = normalizeLearnLang(S.user && S.user.learnLang);
    var srvQuiz = normalizeQuizLang(S.user && S.user.quizLang);
    var loc = null;
    if (S.user && S.user.userId) {
      try {
        var raw = localStorage.getItem(LS_LANG_PREFS_KEY + '_' + S.user.userId);
        if (raw) loc = JSON.parse(raw);
      } catch (e) { loc = null; }
    }
    S.learnLang = (loc && (loc.learnLang === 'vi' || loc.learnLang === 'en' || loc.learnLang === 'both'))
      ? loc.learnLang : srvLearn;
    S.quizLang = (loc && (loc.quizLang === 'vi' || loc.quizLang === 'en'))
      ? loc.quizLang : srvQuiz;
    S.slideLang = (loc && (loc.slideLang === 'vi' || loc.slideLang === 'en' || loc.slideLang === 'both'))
      ? loc.slideLang : S.learnLang;
  }

  function syncLangButtonUI() {
    var lbl = $('langCycleLabel');
    if (S.mode === 'learn' || S.mode === 'memory') {
      lbl.innerHTML = S.learnLang === 'vi'
        ? (FLAG_VN + '<span>Việt</span>')
        : (S.learnLang === 'en'
          ? (FLAG_GB + '<span>Anh</span>')
          : (FLAG_VN + '<span>+</span>' + FLAG_GB + '<span class="hide-xs">Song ngữ</span>'));
    } else if (S.mode === 'seek' && window.HLSeekGame) {
      lbl.innerHTML = window.HLSeekGame.getSeekLang() === 'en'
        ? (FLAG_GB + '<span>Anh</span>')
        : (FLAG_VN + '<span>Việt</span>');
    } else {
      lbl.innerHTML = S.quizLang === 'en'
        ? (FLAG_GB + '<span>Anh</span>')
        : (FLAG_VN + '<span>Việt</span>');
    }
  }

  function applyDeviceLayout(deviceType) {
    var isIpad = deviceType === 'ipad';
    var isTv = deviceType === 'tv';
    document.body.classList.toggle('device-ipad', isIpad);
    document.body.classList.toggle('device-tv', isTv);
    document.body.classList.toggle('device-phone', !isIpad && !isTv);
  }

  function closeModeDropdown() {
    var wrap = $('modeSwitchWrap');
    var btn = $('btnModeDropdown');
    if (wrap) wrap.classList.remove('open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function syncModeDropdownUI(mode) {
    var meta = {
      learn: { ic: '🎲', lbl: 'Học' },
      quiz: { ic: '🎯', lbl: 'Đố bé' },
      memory: { ic: '🃏', lbl: 'Lật thẻ' },
      seek: { ic: '🔍', lbl: 'Tìm hình' },
      slide: { ic: '📺', lbl: 'Chiếu' }
    }[mode] || { ic: '🎲', lbl: 'Học' };
    if ($('modeDropIcon')) $('modeDropIcon').textContent = meta.ic;
    if ($('modeDropLabel')) $('modeDropLabel').textContent = meta.lbl;
  }

  function switchMode(mode, triggeredByUser) {
    closeModeDropdown();
    syncModeDropdownUI(mode);
    clearQuizTimers();
    stopAllSpeech();
    if (S.mode === 'memory' && mode !== 'memory' && window.HLMemoryAward) {
      window.HLMemoryAward.onLeaveMemoryMode();
    }
    if (S.mode === 'seek' && mode !== 'seek' && window.HLSeekGame) {
      window.HLSeekGame.onLeaveSeekMode();
    }
    if (window.HLMemoryAward && window.HLMemoryAward.closeRoundVictoryModal) {
      window.HLMemoryAward.closeRoundVictoryModal();
    }
    S.mode = mode;

    $('btnModeLearn').classList.toggle('active', mode === 'learn');
    $('btnModeQuiz').classList.toggle('active', mode === 'quiz');
    if ($('btnModeMemory')) $('btnModeMemory').classList.toggle('active', mode === 'memory');
    if ($('btnModeSeek')) $('btnModeSeek').classList.toggle('active', mode === 'seek');
    $('btnModeSlide').classList.remove('active');

    $('learnView').classList.toggle('active', mode === 'learn');
    $('quizView').classList.toggle('active', mode === 'quiz');
    if ($('memoryView')) $('memoryView').classList.toggle('active', mode === 'memory');
    if ($('seekView')) $('seekView').classList.toggle('active', mode === 'seek');

    $('btnCatalog').style.display = mode === 'learn' ? 'inline-flex' : 'none';
    $('btnWaitSpeech').style.display = mode === 'learn' ? 'inline-flex' : 'none';
    $('btnAutoSpeak').style.display = mode === 'learn' ? 'inline-flex' : 'none';
    $('btnOpenQuizSetup').style.display = mode === 'quiz' ? 'inline-flex' : 'none';
    $('btnChoices').style.display = mode === 'quiz' ? 'inline-flex' : 'none';
    $('btnPause').style.display = mode === 'quiz' ? 'inline-flex' : 'none';
    if ($('btnOpenMemorySetup')) $('btnOpenMemorySetup').style.display = mode === 'memory' ? 'inline-flex' : 'none';
    if ($('btnMemoryRestart')) $('btnMemoryRestart').style.display = mode === 'memory' ? 'inline-flex' : 'none';
    if ($('btnOpenSeekSetup')) $('btnOpenSeekSetup').style.display = mode === 'seek' ? 'inline-flex' : 'none';
    if ($('btnSeekNextBoard')) $('btnSeekNextBoard').style.display = mode === 'seek' ? 'inline-flex' : 'none';
    if ($('btnSeekBackTv') && mode !== 'seek') $('btnSeekBackTv').style.display = 'none';

    syncLangButtonUI();
    renderTopicBar();
    renderGroupBar();

    if (mode === 'learn') {
      $('quizSetupModal').classList.remove('open');
      var vis = getActiveVisibleTopics();
      var isFavActive = (S.activeTopicId === FAV_TOPIC_ID && getFavoriteItems().length > 0);
      if (!isFavActive && (!S.activeTopicId || !vis.some(function(t) { return t.id === S.activeTopicId; }))) {
        S.activeTopicId = vis[0] ? vis[0].id : '';
      }
      selectLearnTopic(S.activeTopicId);
    } else if (mode === 'memory') {
      if (triggeredByUser) unlockAudio();
      $('quizSetupModal').classList.remove('open');
      $('vipDemoBanner').style.display = 'none';
      if (window.HLMemoryAward) window.HLMemoryAward.onEnterMemoryMode(triggeredByUser);
    } else if (mode === 'seek') {
      if (triggeredByUser) unlockAudio();
      $('quizSetupModal').classList.remove('open');
      $('vipDemoBanner').style.display = 'none';
      if (window.HLSeekGame) window.HLSeekGame.onEnterSeekMode(triggeredByUser);
    } else {
      if (triggeredByUser) unlockAudio();
      $('vipDemoBanner').style.display = 'none';
      S.isQuizPaused = false;
      $('pauseBtnIcon').textContent = '⏸️';
      $('btnPause').classList.remove('paused-state');
      // Mở bảng Chọn đề trước khi bắt đầu đố bé!
      openQuizSetupModal();
    }
  }

  // Fullscreen, Rotate & 7-Layer Anti-Interruption Shield (chỉ bật khi Toàn màn hình)
  function isFullscreenNow() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }
  function isFullscreenOnlyActive() {
    return isFullscreenNow() || !!S.softFullscreenShield;
  }
  function isShieldActive() {
    return isFullscreenOnlyActive() || !!S.kidLocked;
  }
  function isEditableEl(el) {
    return !!(el && el.closest && el.closest('input, textarea, select, [contenteditable="true"]'));
  }

  async function requestScreenWakeLock() {
    try {
      if ('wakeLock' in navigator && navigator.wakeLock && !S.wakeLockSentinel) {
        S.wakeLockSentinel = await navigator.wakeLock.request('screen');
        S.wakeLockSentinel.addEventListener('release', function() {
          S.wakeLockSentinel = null;
        });
      }
    } catch (e) {}
  }

  async function releaseScreenWakeLock() {
    try {
      if (S.wakeLockSentinel) {
        await S.wakeLockSentinel.release();
        S.wakeLockSentinel = null;
      }
    } catch (e) { S.wakeLockSentinel = null; }
  }

  function enableFsHistoryGuard() {
    if (S.fsGuardPushed) return;
    try {
      history.pushState({ hlFsGuard: true }, '', location.href);
      S.fsGuardPushed = true;
    } catch (e) {}
  }

  function updateFullscreenUI() {
    var fs = isFullscreenOnlyActive();
    $('btnFullscreen').classList.toggle('active', fs);
    $('fsLabel').textContent = fs ? 'Thu nhỏ' : 'Toàn màn';
    $('fsEnterIcon').style.display = fs ? 'none' : 'block';
    $('fsExitIcon').style.display = fs ? 'block' : 'none';
  }

  function syncFullscreenShield() {
    var active = isShieldActive();
    document.body.classList.toggle('fs-shield-active', active);
    updateFullscreenUI();
    if (active) {
      enableFsHistoryGuard();
      requestScreenWakeLock();
    } else {
      S.fsGuardPushed = false;
      S.activeQuizPointerId = null;
      releaseScreenWakeLock();
    }
  }

  function clearKidLockTimers() {
    clearTimeout(S.kidUnlockHoldTimer); S.kidUnlockHoldTimer = null;
    clearTimeout(S.kidUnlockHintTimer); S.kidUnlockHintTimer = null;
    S.kidUnlockHolding = false;
  }

  function flashKidLockHint(msg) {
    if (!S.kidLocked) return;
    var anc = $('kidUnlockAnchor');
    var hint = $('kidUnlockHint');
    if (anc) anc.classList.add('hint-active');
    if (hint && msg) {
      hint.textContent = msg;
      hint.classList.add('show');
    }
    clearTimeout(S.kidUnlockHintTimer);
    S.kidUnlockHintTimer = setTimeout(function() {
      if (!S.kidUnlockHolding) {
        if (hint) hint.classList.remove('show');
        if (anc) anc.classList.remove('hint-active');
      }
    }, 2200);
  }

  function setKidLock(locked, silent) {
    clearKidLockTimers();
    S.kidLocked = !!locked;
    var btn = $('btnKidUnlock');
    var anc = $('kidUnlockAnchor');
    var hint = $('kidUnlockHint');
    if (btn) btn.classList.remove('holding', 'shake');
    if (anc) anc.classList.remove('holding', 'hint-active');
    if (hint) hint.classList.remove('show');

    document.body.classList.toggle('kid-lock-active', S.kidLocked);
    syncFullscreenShield();

    if (S.kidLocked) {
      closeModeDropdown();
      // Đóng mọi bảng nổi nếu đang mở để giao diện sạch hoàn toàn cho bé
      ['topicPickerModal', 'groupPickerModal', 'catalogModal', 'quizSetupModal', 'memorySetupModal', 'seekSetupModal', 'settingsModal'].forEach(function(id) {
        var el = $(id);
        if (el) el.classList.remove('open');
      });
      flashKidLockHint('Đã khóa · Giữ 1,5s để mở');
    } else if (!silent) {
      showToast('🔓 Đã mở khóa giao diện!');
    }
  }

  function startKidUnlockHold() {
    if (!S.kidLocked || S.kidUnlockHolding) return;
    S.kidUnlockHolding = true;
    clearTimeout(S.kidUnlockHintTimer);
    var btn = $('btnKidUnlock');
    var anc = $('kidUnlockAnchor');
    var hint = $('kidUnlockHint');
    if (anc) anc.classList.add('holding', 'hint-active');
    if (btn) {
      btn.classList.remove('holding', 'shake');
      void btn.offsetWidth;
      btn.classList.add('holding');
    }
    if (hint) {
      hint.textContent = 'Đang mở khóa...';
      hint.classList.add('show');
    }
    clearTimeout(S.kidUnlockHoldTimer);
    S.kidUnlockHoldTimer = setTimeout(function() {
      if (S.kidLocked && S.kidUnlockHolding) {
        setKidLock(false, false);
      }
    }, 1500);
  }

  function cancelKidUnlockHold(wasQuickTap) {
    if (!S.kidUnlockHolding) return;
    S.kidUnlockHolding = false;
    clearTimeout(S.kidUnlockHoldTimer); S.kidUnlockHoldTimer = null;
    var btn = $('btnKidUnlock');
    var anc = $('kidUnlockAnchor');
    if (btn) btn.classList.remove('holding');
    if (anc) anc.classList.remove('holding');
    if (S.kidLocked) {
      if (wasQuickTap && btn) {
        btn.classList.remove('shake');
        void btn.offsetWidth;
        btn.classList.add('shake');
      }
      flashKidLockHint('Giữ 1,5s để mở khóa');
    }
  }

  function bindFullscreenShieldEvents() {
    var touchOrigin = null;
    var lastTouchEndTs = 0;

    function findScrollableAncestor(el) {
      if (!el || !el.closest) return null;
      return el.closest('.chip-bar, .catalog-tabs, .catalog-grid, .tp-grid, .gp-grid, .qs-tree-body, .sheet-body, .adm-body, .adm-table-wrap');
    }

    // 1. Chặn vuốt mép trái/phải + 2. Chặn kéo xuống tải lại (pull-to-refresh) + 3. Chặn pinch-zoom & double-tap zoom
    document.addEventListener('touchstart', function(e) {
      if (!isShieldActive()) return;
      if (e.touches && e.touches.length === 1) {
        var t = e.touches[0];
        var vw = window.innerWidth || 0;
        var fromEdge = t.clientX <= 32 || t.clientX >= vw - 32;
        var scrollEl = findScrollableAncestor(e.target);
        touchOrigin = { x: t.clientX, y: t.clientY, fromEdge: fromEdge, scrollEl: scrollEl };
        if (fromEdge && !e.target.closest('button, a, input, select, textarea, label, .chip-bar, .catalog-tabs')) {
          e.preventDefault();
        }
      } else {
        touchOrigin = null;
      }
    }, { passive: false });

    document.addEventListener('touchmove', function(e) {
      if (!isShieldActive()) return;
      // Chặn phóng to 2 ngón (pinch-zoom)
      if (e.touches && e.touches.length > 1) {
        e.preventDefault();
        return;
      }
      if (!e.touches || !e.touches.length) return;
      var t = e.touches[0];
      var dx = touchOrigin ? (t.clientX - touchOrigin.x) : 0;
      var dy = touchOrigin ? (t.clientY - touchOrigin.y) : 0;

      // Chặn vuốt ngang từ sát mép trái/phải (trừ thanh chip cuộn ngang)
      if (touchOrigin && touchOrigin.fromEdge && !e.target.closest('.chip-bar, .catalog-tabs')) {
        if (Math.abs(dx) > 8) { e.preventDefault(); return; }
      }

      var scrollEl = touchOrigin ? touchOrigin.scrollEl : findScrollableAncestor(e.target);
      if (!scrollEl) {
        // Không nằm trong vùng cuộn hợp lệ -> chặn hoàn toàn kéo xuống tải lại trang & trượt nền
        e.preventDefault();
        return;
      }

      // Nếu nằm trong thanh chip ngang: chặn kéo dọc xuống (tránh pull-to-refresh)
      if (scrollEl.classList.contains('chip-bar') || scrollEl.classList.contains('catalog-tabs')) {
        if (Math.abs(dy) > Math.abs(dx) && dy > 6) {
          e.preventDefault();
        }
        return;
      }

      // Nếu nằm trong danh sách cuộn dọc: đang ở đỉnh mà kéo xuống -> chặn pull-to-refresh
      if (scrollEl.scrollTop <= 0 && dy > 0) {
        e.preventDefault();
      }
    }, { passive: false });

    document.addEventListener('touchend', function(e) {
      touchOrigin = null;
      if (!isShieldActive()) return;
      var now = Date.now();
      if (now - lastTouchEndTs < 320 && !e.target.closest('button, a, input, select, textarea, label')) {
        e.preventDefault();
      }
      lastTouchEndTs = now;
    }, { passive: false });

    document.addEventListener('touchcancel', function() { touchOrigin = null; });

    // Chặn cử chỉ phóng to trên iPad/iOS Safari
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function(evName) {
      document.addEventListener(evName, function(e) {
        if (isShieldActive()) e.preventDefault();
      }, { passive: false });
    });

    // Giải phóng single-pointer lock khi nhấc tay
    var clearQuizPtr = function(e) {
      if (S.activeQuizPointerId !== null && e.pointerId === S.activeQuizPointerId) {
        S.activeQuizPointerId = null;
      }
    };
    window.addEventListener('pointerup', clearQuizPtr);
    window.addEventListener('pointercancel', clearQuizPtr);

    // 4. Chặn menu chuột phải / nhấn giữ, kéo ảnh, bôi đen chữ
    document.addEventListener('contextmenu', function(e) {
      if (isShieldActive() && !isEditableEl(e.target)) e.preventDefault();
    });
    document.addEventListener('dragstart', function(e) {
      if (isShieldActive()) e.preventDefault();
    });
    document.addEventListener('selectstart', function(e) {
      if (isShieldActive() && !isEditableEl(e.target)) e.preventDefault();
    });

    // 7. Chặn Ctrl+Scroll phóng to & phím tắt thoát/tải lại trang (PC / bàn phím rời iPad)
    window.addEventListener('wheel', function(e) {
      if (isShieldActive() && (e.ctrlKey || e.metaKey)) e.preventDefault();
    }, { passive: false });

    document.addEventListener('keydown', function(e) {
      if (window.HLFeatures && window.HLFeatures.handleKeydown(e)) return;
      if (window.HLSeekGame && window.HLSeekGame.handleKeydown(e)) return;
      if (!isShieldActive()) return;
      var key = (e.key || '').toLowerCase();
      var inInput = isEditableEl(document.activeElement);

      // Luôn chặn F5, F12, Ctrl+R, Ctrl + / - / 0 kể cả đang đứng gần ô nhập
      if (e.key === 'F5' || e.key === 'F12') { e.preventDefault(); return; }
      if ((e.ctrlKey || e.metaKey) && (key === 'r' || key === '=' || key === '+' || key === '-' || key === '0' || key === 'u' || key === 's' || key === 'p')) {
        e.preventDefault(); return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) {
        e.preventDefault(); return;
      }
      if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault(); return;
      }
      if (!inInput && e.key === 'Backspace') {
        e.preventDefault(); return;
      }
    });

    // Bẫy nút Back (trình duyệt / nút Back cứng Android) giữ nguyên trong trang
    window.addEventListener('popstate', function() {
      if (window.HLFeatures && window.HLFeatures.handleBackPopstate()) {
        try { history.pushState({ hlFsGuard: true }, '', location.href); } catch (e) {}
        return;
      }
      if (S.kidLocked) {
        try { history.pushState({ hlFsGuard: true }, '', location.href); } catch (e) {}
        flashKidLockHint('Đang khóa · Giữ 1,5s để mở');
        return;
      }
      if (isShieldActive()) {
        try { history.pushState({ hlFsGuard: true }, '', location.href); } catch (e) {}
        showToast('🔒 Đang ở Toàn màn hình — bấm "Thu nhỏ" nếu muốn thoát!');
      }
    });

    // Cảnh báo nếu lỡ bấm Ctrl+W đóng tab trên PC khi đang Toàn màn hình
    window.addEventListener('beforeunload', function(e) {
      if (isShieldActive()) {
        e.preventDefault();
        e.returnValue = '';
      }
    });

    // Tự bật lại Wake Lock khi quay lại tab & tranh thủ lưu tiến độ lên Sheets khi ẩn tab/tắt màn hình
    document.addEventListener('visibilitychange', function() {
      if (document.hidden) {
        flushProgressSync(false);
      } else if (isShieldActive()) {
        requestScreenWakeLock();
      }
    });
    window.addEventListener('pagehide', function() {
      flushProgressSync(false);
    });
  }

  function updateRotateUI() {
    var active = S.isCssLandscape || S.isOrientationLocked;
    $('btnRotate').classList.toggle('active', active);
    $('rotateLabel').textContent = active ? 'Dọc' : 'Xoay';
  }
  async function enterFullscreenSafe() {
    var el = document.documentElement;
    try {
      if (el.requestFullscreen) { await el.requestFullscreen(); return true; }
      if (el.webkitRequestFullscreen) { el.webkitRequestFullscreen(); return true; }
    } catch (e) {}
    return false;
  }
  async function exitFullscreenSafe() {
    try {
      if (document.exitFullscreen && document.fullscreenElement) await document.exitFullscreen();
      else if (document.webkitExitFullscreen && document.webkitFullscreenElement) document.webkitExitFullscreen();
    } catch (e) {}
  }

  function formatExpiryStatusText(ymd, role) {
    if (role === 'admin' || !ymd) return { text: '📅 Thời hạn tài khoản: ♾️ Vĩnh viễn', color: '#16A34A' };
    var p = ymd.split('-');
    var dmy = p[2] + '/' + p[1] + '/' + p[0];
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var exp = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    var diffDays = Math.ceil((exp - now) / 86400000);
    if (diffDays < 0) return { text: '⛔ Đã hết hạn từ ngày ' + dmy, color: '#DC2626' };
    if (diffDays === 0) return { text: '⏳ Hết hạn vào cuối hôm nay (' + dmy + ')', color: '#D97706' };
    return {
      text: '📅 Hạn dùng đến hết ' + dmy + ' (còn ' + diffDays + ' ngày)',
      color: diffDays <= 15 ? '#D97706' : '#2563EB'
    };
  }

  function openSettingsModal() {
    if (S.isGuest || S.user.role === 'guest') {
      $('setUserInfo').innerHTML = '<strong>👀 Chế độ Dùng thử miễn phí</strong> — Trải nghiệm các chủ đề FREE &amp; xem thử 3 thẻ mỗi chủ đề VIP.';
      $('btnLogout').textContent = '🔑 Đăng nhập tài khoản';
    } else {
      $('setUserInfo').innerHTML = '<strong>' + (S.user.fullName || S.user.username) + '</strong> (' + S.user.username + ') — Quyền: <strong>' + S.user.role + '</strong>';
      $('btnLogout').textContent = '🚪 Đăng xuất';
    }
    var expInfo = formatExpiryStatusText(S.user.expiresAt, S.user.role);
    $('setUserExpiry').textContent = expInfo.text;
    $('setUserExpiry').style.color = expInfo.color;
    if (window.HLFeatures) window.HLFeatures.refreshTimeSettingsSummary();
    syncSegRow('setDeviceRow', S.user.deviceType || 'phone');
    syncSegRow('setLearnLangRow', S.learnLang);
    syncSegRow('setBridgePresetRow', S.bridgePreset || 'en_is');
    if ($('setBridgeCustomInput')) $('setBridgeCustomInput').value = S.bridgeCustomText || '';
    updateSettingsBridgePreview();
    syncSegRow('setWaitSpeechRow', S.waitSpeechLock ? '1' : '0');
    syncSegRow('setCallByNameRow', S.callByName ? '1' : '0');
    if ($('setChildCallName')) $('setChildCallName').value = S.childCallName || '';
    updateSettingsCallNamePreview();
    syncSegRow('setQuizLangRow', S.quizLang);
    syncSegRow('setQuizChoicesRow', String(S.numChoices));

    $('setProgressStats').textContent = '⭐ Tổng sao: ' + (S.progress.totalStars || 0) +
      '  |  Đúng: ' + (S.progress.totalCorrect || 0) +
      '  |  Sai: ' + (S.progress.totalWrong || 0);

    var mWrap = $('setMistakeList');
    mWrap.innerHTML = '';
    var itemMap = {};
    S.items.forEach(function(it) { itemMap[it.id] = it; });
    var stats = S.progress.itemStats || {};
    var wrongItems = Object.keys(stats)
      .filter(function(id) { return (stats[id].w || 0) > 0 && itemMap[id]; })
      .sort(function(a, b) { return (stats[b].w || 0) - (stats[a].w || 0); })
      .slice(0, 14);

    if (!wrongItems.length) {
      mWrap.innerHTML = '<span style="font-size:12px; color:#16A34A; font-weight:700;">🌟 Chưa có hình nào bị nhầm — bé giỏi lắm!</span>';
    } else {
      wrongItems.forEach(function(id) {
        var pill = document.createElement('span');
        pill.className = 'mistake-pill';
        pill.textContent = (itemMap[id].emoji || '🔹') + ' ' + itemMap[id].nameVN + ' (nhầm ' + stats[id].w + ')';
        mWrap.appendChild(pill);
      });
    }
    $('settingsModal').classList.add('open');
  }

  function syncSegRow(rowId, val) {
    $(rowId).querySelectorAll('.seg-opt').forEach(function(b) {
      b.classList.toggle('active', b.dataset.val === String(val));
    });
  }
  function getSegRowVal(rowId) {
    var active = $(rowId).querySelector('.seg-opt.active');
    return active ? active.dataset.val : '';
  }

  // =========================================================================
  // 11. BOOTSTRAP AFTER LOGIN
  // =========================================================================
  function enterWorkspaceByDevice(deviceType) {
    var effDevice = (S.user && S.user.role === 'admin' && isPhoneHardware()) ? 'phone' : (deviceType || 'phone');
    applyDeviceLayout(effDevice);
    updateAdminButtonVisibility();
    $('devicePickScreen').style.display = 'none';
    if (effDevice === 'tv' && window.HLFeatures) {
      if (S.kidLocked) setKidLock(false, true);
      $('appRoot').style.display = 'none';
      window.HLFeatures.openTvLauncher();
    } else {
      if (window.HLFeatures) window.HLFeatures.closeTvLauncher();
      $('appRoot').style.display = 'flex';
      switchMode('learn', false);
    }
  }

  function hydrateFromServerData(res) {
    S.user = res.user;
    S.config = res.config || S.config;
    if (S.config.APP_TITLE) { document.title = S.config.APP_TITLE; if ($('loginAppTitle')) $('loginAppTitle').textContent = S.config.APP_TITLE; }
    S.topics = res.topics || [];
    S.groups = res.groups || [];
    S.items = res.items || [];
    S.badges = res.badges || [];
    mergeLocalProgressWithServer(res.progress);
    startUnifiedProgressSyncLoop();

    S.isGuest = !!(res.isGuest || (S.user && S.user.role === 'guest'));
    if (!S.isGuest && !res._fromCache && S.user && S.user.username) {
      saveBootSnapshot(S.user.username, res);
    }
    loadEffectiveLangPrefs();
    loadBridgePrefs();
    loadChildCallPrefs();
    loadQuizPrefs();
    loadFavorites();
    S.numChoices = Number(S.user.quizChoices) || 3;
    $('choicesLabel').textContent = S.numChoices + ' thẻ';
    $('scoreVal').textContent = String(S.progress.totalStars || 0);
    $('loginContactBox').style.display = 'none';

    var visUnlocked = getActiveVisibleTopics().filter(function(t) { return !t.isLocked; });
    var visAll = getActiveVisibleTopics();
    S.activeTopicId = (visUnlocked[0] || visAll[0]) ? (visUnlocked[0] || visAll[0]).id : '';
    S.quizSelectedGroupIds = new Set();
    ensureDefaultQuizGroupsSelected();

    if (window.HLFeatures) window.HLFeatures.onUserHydrated();
    if (window.HLMemoryAward) window.HLMemoryAward.onUserHydrated();
    if (window.HLSeekGame) window.HLSeekGame.onUserHydrated();

    $('loginScreen').style.display = 'none';
    if (!S.user.deviceType) {
      $('appRoot').style.display = 'none';
      if (window.HLFeatures) window.HLFeatures.closeTvLauncher();
      $('devicePickScreen').style.display = 'flex';
    } else {
      enterWorkspaceByDevice(S.user.deviceType);
    }
  }

  function reloadBundleFromAdmin(bundle) {
    if (!bundle) return;
    if (bundle.user) S.user = bundle.user;
    S.config = bundle.config || S.config;
    S.topics = bundle.topics || [];
    S.groups = bundle.groups || [];
    S.items = bundle.items || [];
    if (bundle.badges) S.badges = bundle.badges;
    S.loadedSvgTopics = {};
    S.svgCache = {};
    if (window.HLFeatures) window.HLFeatures.updateBadgesCountUI();
  }

  function saveChosenDeviceFirstTime(deviceType) {
    if (S.isGuest || (S.auth && S.auth.isGuest)) {
      if (S.user) S.user.deviceType = deviceType;
      try { localStorage.setItem('hl_guest_device_v1', deviceType); } catch (e) {}
      enterWorkspaceByDevice(deviceType);
      showToast('👀 Đang dùng thử miễn phí! Đăng nhập tài khoản để mở khóa toàn bộ VIP.');
      return;
    }
    showLoader('Đang lưu cấu hình thiết bị...');
    google.script.run
      .withSuccessHandler(function(res) {
        hideLoader();
        if (res && res.ok) {
          S.user = res.user;
          enterWorkspaceByDevice(deviceType);
          showToast(deviceType === 'tv' ? '📺 Đã bật chế độ Tivi (Chỉ trình chiếu)!' : (deviceType === 'ipad' ? '📲 Đã chọn giao diện iPad / PC!' : '📱 Đã chọn giao diện Điện thoại!'));
        } else {
          showToast((res && res.error) || 'Lỗi lưu thiết bị!');
        }
      })
      .withFailureHandler(function(err) { hideLoader(); showToast('Lỗi kết nối: ' + err.message); })
      .apiSaveUserSettings(S.auth, {
        deviceType: deviceType,
        learnLang: S.learnLang,
        quizLang: S.quizLang,
        quizChoices: S.numChoices
      });
  }

  function handleSessionKicked(msg) {
    if (!S.auth && !S.user) return;
    if (S.kidLocked) setKidLock(false, true);
    clearTimeout(S.langSyncTimer); S.langSyncTimer = null;
    stopUnifiedProgressSyncLoop();
    stopAllSpeech();
    clearQuizTimers();
    if (S.auth && S.auth.username) clearBootSnapshot(S.auth.username);
    clearLocalSession();
    if (window.HLFeatures) window.HLFeatures.onLogoutCleanup();
    S.auth = null; S.user = null; S.quizStartedOnce = false; S.progressDirty = false;
    $('settingsModal').classList.remove('open');
    $('appRoot').style.display = 'none';
    $('devicePickScreen').style.display = 'none';
    $('loginScreen').style.display = 'flex';
    restoreRememberedCredentials();
    $('loginError').textContent = msg || '⚠️ Tài khoản vừa được đăng nhập ở một phiên khác. Vui lòng đăng nhập lại!';
    $('loginError').style.display = 'block';
  }

  function showLoginContactInfo(res) {
    var box = $('loginContactBox');
    var zBtn = $('loginZaloBtn');
    var qImg = $('loginQrImg');
    var hasZ = !!(res && res.zaloUrl && res.zaloUrl.trim());
    var hasQ = !!(res && res.contactQrUrl && res.contactQrUrl.trim());
    if (!hasZ && !hasQ) { box.style.display = 'none'; return; }
    box.style.display = 'flex';
    if (hasZ) { zBtn.href = res.zaloUrl.trim(); zBtn.style.display = 'inline-flex'; }
    else zBtn.style.display = 'none';
    if (hasQ) { qImg.src = res.contactQrUrl.trim(); qImg.style.display = 'block'; }
    else qImg.style.display = 'none';
  }

  // =========================================================================
  // 12. EVENT BINDINGS
  // =========================================================================
  function bindAllEvents() {
    // Soi mật khẩu (icon con mắt)
    $('btnTogglePass').onclick = function() {
      var inp = $('loginPass');
      var isHidden = inp.type === 'password';
      inp.type = isHidden ? 'text' : 'password';
      $('eyeOpenIcon').style.display = isHidden ? 'none' : 'block';
      $('eyeCloseIcon').style.display = isHidden ? 'block' : 'none';
    };

    // Login
    $('loginForm').addEventListener('submit', function(e) {
      e.preventDefault();
      var u = $('loginUser').value.trim();
      var p = $('loginPass').value;
      var remember = $('loginRemember').checked;
      $('loginError').style.display = 'none';
      showLoader('Đang xác thực & đăng nhập...');

      getOrCreateDeviceToken().then(function(token) {
        google.script.run
          .withSuccessHandler(function(res) {
            hideLoader();
            if (!res || !res.ok) {
              $('loginError').textContent = (res && res.error) || 'Đăng nhập thất bại!';
              $('loginError').style.display = 'block';
              showLoginContactInfo(res);
              return;
            }
            var myFp = getDeviceFingerprint();
            S.auth = { username: res.user.username, passHash: res.passHash, deviceToken: token, deviceFp: myFp };
            setManualLogoutFlag(false);
            // Luôn lưu phiên vĩnh viễn để lần sau vào không bao giờ phải đăng nhập lại
            saveLocalSession(S.auth, true);
            saveRememberedCredentials(u, p, remember);
            hydrateFromServerData(res);
          })
          .withFailureHandler(function(err) {
            hideLoader();
            $('loginError').textContent = 'Lỗi kết nối máy chủ: ' + err.message;
            $('loginError').style.display = 'block';
          })
          .apiLogin({
            username: u,
            password: p,
            deviceToken: token,
            deviceFp: getDeviceFingerprint(),
            deviceInfo: getDeviceSummaryString()
          });
      });
    });

    if ($('btnGuestDemo')) {
      $('btnGuestDemo').onclick = function() {
        unlockAudio();
        $('loginError').style.display = 'none';
        showLoader('Đang mở chế độ Dùng thử miễn phí...');
        google.script.run
          .withSuccessHandler(function(res) {
            hideLoader();
            if (!res || !res.ok) {
              $('loginError').textContent = (res && res.error) || 'Không mở được chế độ Dùng thử!';
              $('loginError').style.display = 'block';
              return;
            }
            S.isGuest = true;
            S.auth = { isGuest: true, username: 'guest' };
            try {
              var savedGuestDev = localStorage.getItem('hl_guest_device_v1') || '';
              if (savedGuestDev && res.user) res.user.deviceType = savedGuestDev;
            } catch (e) {}
            updateOfflineBadge(false);
            hydrateFromServerData(res);
          })
          .withFailureHandler(function(err) {
            hideLoader();
            $('loginError').textContent = 'Không kết nối được máy chủ để dùng thử: ' + err.message;
            $('loginError').style.display = 'block';
          })
          .apiGuestDemo();
      };
    }

    $('btnPickPhone').onclick = function() { saveChosenDeviceFirstTime('phone'); };
    $('btnPickIpad').onclick = function() { saveChosenDeviceFirstTime('ipad'); };
    $('btnPickTv').onclick = function() { saveChosenDeviceFirstTime('tv'); };

    // Topbar & Compact Mobile Mode Dropdown
    if ($('btnModeDropdown') && $('modeSwitchWrap')) {
      $('btnModeDropdown').onclick = function(e) {
        e.stopPropagation();
        unlockAudio();
        var wrap = $('modeSwitchWrap');
        var willOpen = !wrap.classList.contains('open');
        wrap.classList.toggle('open', willOpen);
        $('btnModeDropdown').setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      };
      document.addEventListener('pointerdown', function(e) {
        var wrap = $('modeSwitchWrap');
        if (wrap && wrap.classList.contains('open') && !wrap.contains(e.target)) {
          closeModeDropdown();
        }
      });
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') closeModeDropdown();
      });
    }

    $('btnModeLearn').onclick = function() {
      closeModeDropdown();
      if (S.mode !== 'learn') switchMode('learn', true);
    };
    $('btnModeQuiz').onclick = function() {
      closeModeDropdown();
      if (S.mode !== 'quiz') switchMode('quiz', true);
      else openQuizSetupModal();
    };
    $('btnModeSlide').onclick = function() {
      closeModeDropdown();
      unlockAudio();
      if (window.HLFeatures) window.HLFeatures.openSlideSetupModal();
    };

    $('btnLangCycle').onclick = function() {
      unlockAudio();
      if (S.mode === 'learn' || S.mode === 'memory') {
        S.learnLang = S.learnLang === 'both' ? 'vi' : (S.learnLang === 'vi' ? 'en' : 'both');
        saveLocalLangPrefs(true);
        syncLangButtonUI();
        if (S.mode === 'learn' && S.currentItem) {
          updateLearnTextLabels(S.currentItem);
          speakItemByLangMode(S.currentItem, S.learnLang);
        } else if (S.mode === 'memory' && window.HLMemoryAward && window.HLMemoryAward.refreshCardLabels) {
          window.HLMemoryAward.refreshCardLabels();
        }
        showToast(S.learnLang === 'both' ? '🌐 Chế độ Song ngữ (Việt → Anh)' : (S.learnLang === 'en' ? '🗣️ Chỉ đọc Tiếng Anh' : '🗣️ Chỉ đọc Tiếng Việt'));
      } else if (S.mode === 'seek' && window.HLSeekGame) {
        window.HLSeekGame.toggleSeekLang();
        syncLangButtonUI();
      } else {
        S.quizLang = S.quizLang === 'vi' ? 'en' : 'vi';
        saveLocalLangPrefs(true);
        syncLangButtonUI();
        showToast(S.quizLang === 'en' ? '🎯 Đố bé bằng Tiếng Anh' : '🎯 Đố bé bằng Tiếng Việt');
        if (S.quizStartedOnce) prepareAndStartQuiz(true);
      }
    };

    $('btnWaitSpeech').onclick = function() {
      setWaitSpeechLock(!S.waitSpeechLock, true);
    };

    $('btnAutoSpeak').onclick = function() {
      S.autoSpeak = !S.autoSpeak;
      if (!S.autoSpeak) stopAllSpeech();
      $('btnAutoSpeak').classList.toggle('active', S.autoSpeak);
      $('autoSpeakIcon').textContent = S.autoSpeak ? '🔊' : '🔇';
      $('autoSpeakText').textContent = S.autoSpeak ? 'Tự đọc' : 'Tắt đọc';
      updateLearnLockUI();
      showToast(S.autoSpeak ? 'Bật tự đọc khi tung xúc xắc' : 'Tắt tự đọc (bé đoán trước, bấm loa sau)');
    };

    // Chặn menu chuột phải / nhấn giữ trên các thẻ lớn (tránh cấn tay bé trên Samsung Tab)
    ['stageCard', 'btnDice', 'btnSpeak', 'btnPrompt'].forEach(function(id) {
      var el = $(id);
      if (el) el.addEventListener('contextmenu', function(e) { e.preventDefault(); });
    });

    $('btnOpenTopicPicker').onclick = function() { if (!isLearnNavBlocked()) openTopicPickerModal(); };
    $('btnCloseTopicPicker').onclick = function() { $('topicPickerModal').classList.remove('open'); };
    $('topicPickerModal').onclick = function(e) { if (e.target === $('topicPickerModal')) $('topicPickerModal').classList.remove('open'); };
    $('tpSearchInput').oninput = renderTopicPickerGrid;

    // Group Picker Modal
    $('btnOpenGroupPicker').onclick = function() {
      if (isLearnNavBlocked()) return;
      var t = getTopicById(S.activeTopicId);
      if (t && t.isLocked && window.HLFeatures) { window.HLFeatures.openVipModal(t); return; }
      openGroupPickerModal();
    };
    $('btnDemoUnlockNow').onclick = function() {
      var t = getTopicById(S.activeTopicId);
      if (t && window.HLFeatures) window.HLFeatures.openVipModal(t);
    };
    $('btnOpenBadges').onclick = function() { if (window.HLFeatures) window.HLFeatures.openBadgesModal(); };
    $('btnSetViewBadges').onclick = function() { $('settingsModal').classList.remove('open'); if (window.HLFeatures) window.HLFeatures.openBadgesModal(); };
    $('btnCloseGroupPicker').onclick = function() { $('groupPickerModal').classList.remove('open'); };
    $('groupPickerModal').onclick = function(e) { if (e.target === $('groupPickerModal')) $('groupPickerModal').classList.remove('open'); };
    $('gpSearchInput').oninput = renderGroupPickerGrid;

    $('qsSearchInput').oninput = renderQuizSetupTree;

    $('btnCatalog').onclick = function() {
      if (isLearnNavBlocked()) return;
      var t = getTopicById(S.activeTopicId);
      if (t && t.isLocked && window.HLFeatures) { window.HLFeatures.openVipModal(t); return; }
      openCatalogModal();
    };
    $('btnCloseCatalog').onclick = function() { $('catalogModal').classList.remove('open'); };
    $('catalogModal').onclick = function(e) { if (e.target === $('catalogModal')) $('catalogModal').classList.remove('open'); };

    // Fullscreen & Rotate
    $('btnKidLock').onclick = function() {
      unlockAudio();
      setKidLock(true, false);
    };
    var kidUnlockBtn = $('btnKidUnlock');
    kidUnlockBtn.addEventListener('pointerdown', function(e) {
      if (!S.kidLocked) return;
      e.preventDefault();
      e.stopPropagation();
      startKidUnlockHold();
    });
    kidUnlockBtn.addEventListener('pointerup', function(e) {
      if (!S.kidLocked) return;
      e.preventDefault();
      e.stopPropagation();
      cancelKidUnlockHold(true);
    });
    kidUnlockBtn.addEventListener('pointercancel', function() { cancelKidUnlockHold(false); });
    kidUnlockBtn.addEventListener('pointerleave', function() { cancelKidUnlockHold(false); });
    kidUnlockBtn.addEventListener('contextmenu', function(e) { e.preventDefault(); });

    $('btnFullscreen').onclick = async function() {
      if (isFullscreenOnlyActive()) {
        S.softFullscreenShield = false;
        if (isFullscreenNow()) await exitFullscreenSafe();
        if (S.isOrientationLocked && screen.orientation && screen.orientation.unlock) {
          try { screen.orientation.unlock(); } catch (e) {}
          S.isOrientationLocked = false; updateRotateUI();
        }
        syncFullscreenShield();
        showToast('Đã thoát Toàn màn hình & tắt khóa chống chạm nhầm');
      } else {
        var ok = await enterFullscreenSafe();
        if (!ok) {
          S.softFullscreenShield = true;
          syncFullscreenShield();
          showToast('🛡️ Đã bật Khóa chống chạm nhầm! (Trên iPhone: Thêm vào MH chính để ẩn thanh địa chỉ)');
        } else {
          syncFullscreenShield();
        }
      }
    };

    $('btnRotate').onclick = async function() {
      if (S.isCssLandscape || S.isOrientationLocked) {
        if (S.isOrientationLocked && screen.orientation && screen.orientation.unlock) {
          try { screen.orientation.unlock(); } catch (e) {}
          S.isOrientationLocked = false;
        }
        if (S.isCssLandscape) { S.isCssLandscape = false; document.body.classList.remove('css-landscape'); }
        updateRotateUI();
        showToast('Đã quay về màn hình dọc');
        return;
      }
      if (!isFullscreenNow()) await enterFullscreenSafe();
      if (screen.orientation && typeof screen.orientation.lock === 'function') {
        try {
          await screen.orientation.lock('landscape');
          S.isOrientationLocked = true; updateRotateUI();
          showToast('Đã xoay ngang toàn màn hình!');
          return;
        } catch (e) {}
      }
      S.isCssLandscape = true;
      document.body.classList.add('css-landscape');
      updateRotateUI();
      showToast('Đã xoay ngang màn hình!');
    };

    var onFsStateChange = function() {
      if (!isFullscreenNow()) {
        S.softFullscreenShield = false;
        if (S.isOrientationLocked) { S.isOrientationLocked = false; updateRotateUI(); }
      }
      syncFullscreenShield();
    };
    document.addEventListener('fullscreenchange', onFsStateChange);
    document.addEventListener('webkitfullscreenchange', onFsStateChange);
    bindFullscreenShieldEvents();

    // Learn actions
    $('btnDice').onclick = rollDice;
    if ($('btnFavToggle')) {
      $('btnFavToggle').addEventListener('pointerdown', function(e) { e.stopPropagation(); });
      $('btnFavToggle').onclick = function(e) {
        e.stopPropagation();
        unlockAudio();
        toggleCurrentItemFavorite();
      };
    }

    $('stageCard').addEventListener('pointerdown', function(e) {
      if (e.target && e.target.closest && e.target.closest('#btnFavToggle')) return;
      if (S.isRolling || !S.currentItem) return;
      unlockAudio();
      var vis = $('itemVisual');
      vis.classList.remove('hop-in', 'play-bounce'); void vis.offsetWidth; vis.classList.add('play-bounce');
      playItemSound(S.currentItem);
      spawnSparkles(e.clientX, e.clientY);
    });
    $('btnSpeak').onclick = function() {
      if (S.isRolling || !S.currentItem) return;
      unlockAudio();
      var vis = $('itemVisual');
      vis.classList.remove('hop-in', 'play-bounce'); void vis.offsetWidth; vis.classList.add('play-bounce');
      speakItemByLangMode(S.currentItem, S.learnLang);
    };
    $('btnPrev').onclick = function() {
      if (S.isRolling || !S.learnPool.length || isLearnNavBlocked()) return;
      unlockAudio();
      var idx = S.learnPool.findIndex(function(x) { return S.currentItem && x.id === S.currentItem.id; });
      showLearnItem(S.learnPool[idx <= 0 ? S.learnPool.length - 1 : idx - 1], { speak: S.autoSpeak, animate: true });
    };
    $('btnNext').onclick = function() {
      if (S.isRolling || !S.learnPool.length || isLearnNavBlocked()) return;
      unlockAudio();
      var idx = S.learnPool.findIndex(function(x) { return S.currentItem && x.id === S.currentItem.id; });
      var curTopic = getTopicById(S.activeTopicId);
      if (curTopic && curTopic.isLocked && idx >= S.learnPool.length - 1 && window.HLFeatures) {
        window.HLFeatures.openVipModal(curTopic, true);
        return;
      }
      showLearnItem(S.learnPool[(idx + 1) % S.learnPool.length], { speak: S.autoSpeak, animate: true });
    };

    // Quick Number Jump & Font switch
    $('btnQuickNumGo').onclick = function() {
      if (isLearnNavBlocked()) return;
      var val = parseInt($('quickNumJump').value, 10);
      if (isNaN(val) || val < 1 || val > 100) { showToast('Nhập số từ 1 đến 100 nhé!'); return; }
      var found = S.items.find(function(x) { return x.topicId === S.activeTopicId && String(x.emoji) === String(val); });
      if (found) { unlockAudio(); showLearnItem(found, { speak: S.autoSpeak, animate: true }); $('quickNumJump').value = ''; }
    };
    $('btnChangeNumFont').onclick = function() {
      if (!S.currentItem || !isNumberItem(S.currentItem)) return;
      S.currentFontIdx = (S.currentFontIdx + 1) % FONT_STYLES.length;
      renderVisualInto($('itemVisual'), S.currentItem, false, S.currentFontIdx);
      showToast('Kiểu chữ: ' + FONT_STYLES[S.currentFontIdx].name);
    };

    // Quiz Setup Modal events
    $('btnOpenQuizSetup').onclick = openQuizSetupModal;
    $('btnQuizSummaryStrip').onclick = openQuizSetupModal;
    $('btnCloseQuizSetup').onclick = function() {
      $('quizSetupModal').classList.remove('open');
      if (!S.quizStartedOnce) switchMode('learn', false);
    };
    $('qsLangSeg').addEventListener('click', function(e) {
      var b = e.target.closest('.qs-seg-btn'); if (!b) return;
      S.quizLang = normalizeQuizLang(b.dataset.val);
      saveLocalLangPrefs(true);
      $('qsLangSeg').querySelectorAll('.qs-seg-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
      syncLangButtonUI();
      updateQuizSetupFooterStat();
    });
    $('qsChoicesSeg').addEventListener('click', function(e) {
      var b = e.target.closest('.qs-seg-btn'); if (!b) return;
      S.numChoices = Number(b.dataset.val);
      $('choicesLabel').textContent = S.numChoices + ' thẻ';
      $('qsChoicesSeg').querySelectorAll('.qs-seg-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
    });
    if ($('qsNoWrongCheck')) {
      $('qsNoWrongCheck').onchange = function() {
        S.quizNoWrongMode = !!$('qsNoWrongCheck').checked;
        saveQuizPrefs();
        showToast(S.quizNoWrongMode
          ? '🛡️ Đã bật: Không cho chọn nhầm (chỉ bấm đúng mới ăn)'
          : '🔓 Đã tắt: Cho phép thử bấm và nghe nhắc khi chọn sai');
      };
    }
    if ($('qsAudioOnlyCheck')) {
      $('qsAudioOnlyCheck').onchange = function() {
        S.quizAudioOnly = !!$('qsAudioOnlyCheck').checked;
        saveQuizPrefs();
        showToast(S.quizAudioOnly
          ? '👂 Đã bật: Ẩn chữ câu hỏi (chỉ nghe loa chọn hình)'
          : '👀 Đã tắt: Hiển thị đầy đủ chữ câu hỏi');
      };
    }
    if ($('qsGoalSeg')) {
      $('qsGoalSeg').addEventListener('click', function(e) {
        var b = e.target.closest('.qs-seg-btn'); if (!b) return;
        S.quizRoundGoal = Number(b.dataset.val) || 0;
        saveQuizPrefs();
        $('qsGoalSeg').querySelectorAll('.qs-seg-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
      });
    }
    $('btnQsSelectAll').onclick = function() {
      getActiveVisibleTopics().filter(function(t) { return !t.isLocked; }).forEach(function(t) {
        getPlayableGroupsForTopic(t.id).forEach(function(g) { S.quizSelectedGroupIds.add(g.id); });
      });
      renderQuizSetupTree();
    };
    $('btnQsClearAll').onclick = function() {
      S.quizSelectedGroupIds.clear();
      renderQuizSetupTree();
    };
    $('btnQsMistakesOnly').onclick = function() {
      unlockAudio();
      S.quizMistakeOnly = true;
      $('quizSetupModal').classList.remove('open');
      prepareAndStartQuiz(true);
    };
    $('btnStartQuizFromSetup').onclick = function() {
      unlockAudio();
      S.quizMistakeOnly = false;
      $('quizSetupModal').classList.remove('open');
      prepareAndStartQuiz(true);
    };

    // Quiz in-game actions
    $('btnPrompt').onclick = function() {
      if (S.mode !== 'quiz' || !S.quizTarget) return;
      if (S.isRoundSolved) {
        if (Date.now() - S.roundSolvedAt > 350) {
          unlockAudio();
          startNextQuestion(true);
        }
        return;
      }
      unlockAudio();
      clearTimeout(S.repeatTimer);
      S.isQuizPaused = false;
      $('pauseBtnIcon').textContent = '⏸️';
      $('btnPause').classList.remove('paused-state');
      var q = getQuizPromptText(S.quizTarget);
      speakQueue([{ text: q.speak, lang: q.lang }], function() {
        if (S.mode === 'quiz' && !S.isRoundSolved && !S.isQuizPaused) scheduleQuestionRepeat(5800);
      });
    };
    $('btnChoices').onclick = function() {
      unlockAudio();
      S.numChoices = S.numChoices === 2 ? 3 : (S.numChoices === 3 ? 4 : 2);
      $('choicesLabel').textContent = S.numChoices + ' thẻ';
      showToast('Chế độ ' + S.numChoices + ' thẻ đáp án');
      if (S.mode === 'quiz' && S.quizStartedOnce) startNextQuestion(!S.isQuizPaused);
    };
    $('btnPause').onclick = function() {
      S.isQuizPaused = !S.isQuizPaused;
      $('btnPause').classList.toggle('paused-state', S.isQuizPaused);
      $('pauseBtnIcon').textContent = S.isQuizPaused ? '▶️' : '⏸️';
      if (S.isQuizPaused) { clearQuizTimers(); stopAllSpeech(); showToast('Đã tạm dừng giọng đọc'); }
      else { showToast('Tiếp tục trò chơi!'); $('btnPrompt').click(); }
    };
    $('btnMistakeMode').onclick = function() {
      unlockAudio();
      S.quizMistakeOnly = !S.quizMistakeOnly;
      prepareAndStartQuiz(true);
    };

    // Settings Modal
    $('btnOpenSettings').onclick = openSettingsModal;
    $('btnCloseSettings').onclick = function() { $('settingsModal').classList.remove('open'); };
    $('settingsModal').onclick = function(e) { if (e.target === $('settingsModal')) $('settingsModal').classList.remove('open'); };
    ['setDeviceRow', 'setLearnLangRow', 'setBridgePresetRow', 'setWaitSpeechRow', 'setCallByNameRow', 'setQuizLangRow', 'setQuizChoicesRow'].forEach(function(rowId) {
      $(rowId).addEventListener('click', function(e) {
        var b = e.target.closest('.seg-opt');
        if (b) { syncSegRow(rowId, b.dataset.val); if (rowId === 'setCallByNameRow') updateSettingsCallNamePreview(); if (rowId === 'setBridgePresetRow') updateSettingsBridgePreview(); }
      });
    });

    if ($('setChildCallName')) {
      $('setChildCallName').oninput = updateSettingsCallNamePreview;
    }
    if ($('setBridgeCustomInput')) {
      $('setBridgeCustomInput').oninput = updateSettingsBridgePreview;
    }

    $('btnSaveSettings').onclick = function() {
      var newDev = getSegRowVal('setDeviceRow') || 'phone';
      var newLearnLang = getSegRowVal('setLearnLangRow') || 'both';
      var newWaitSpeech = getSegRowVal('setWaitSpeechRow') !== '0';
      setWaitSpeechLock(newWaitSpeech, false);
      S.callByName = getSegRowVal('setCallByNameRow') === '1';
      S.childCallName = $('setChildCallName') ? $('setChildCallName').value.trim() : '';
      saveChildCallPrefs();
      S.bridgePreset = getSegRowVal('setBridgePresetRow') || 'en_is';
      S.bridgeCustomText = $('setBridgeCustomInput') ? $('setBridgeCustomInput').value.trim() : '';
      saveBridgePrefs();
      var newQuizLang = getSegRowVal('setQuizLangRow') || 'vi';
      var newChoices = Number(getSegRowVal('setQuizChoicesRow')) || 3;

      if (S.isGuest || (S.auth && S.auth.isGuest)) {
        if (S.user) S.user.deviceType = newDev;
        try { localStorage.setItem('hl_guest_device_v1', newDev); } catch (e) {}
        S.learnLang = normalizeLearnLang(newLearnLang);
        S.quizLang = normalizeQuizLang(newQuizLang);
        S.numChoices = newChoices;
        saveLocalLangPrefs(false);
        $('choicesLabel').textContent = S.numChoices + ' thẻ';
        syncLangButtonUI();
        $('settingsModal').classList.remove('open');
        enterWorkspaceByDevice(newDev);
        if (newDev !== 'tv' && S.mode === 'learn' && S.currentItem) updateLearnTextLabels(S.currentItem);
        showToast('✅ Đã áp dụng cài đặt cho phiên Dùng thử!');
        return;
      }

      showLoader('Đang lưu cài đặt vào tài khoản...');
      google.script.run
        .withSuccessHandler(function(res) {
          hideLoader();
          if (res && res.ok) {
            clearTimeout(S.langSyncTimer); S.langSyncTimer = null;
            S.user = res.user;
            S.learnLang = normalizeLearnLang(newLearnLang);
            S.quizLang = normalizeQuizLang(newQuizLang);
            S.numChoices = newChoices;
            saveLocalLangPrefs(false);
            $('choicesLabel').textContent = S.numChoices + ' thẻ';
            syncLangButtonUI();
            $('settingsModal').classList.remove('open');
            enterWorkspaceByDevice(newDev);
            if (newDev !== 'tv' && S.mode === 'learn' && S.currentItem) updateLearnTextLabels(S.currentItem);
            showToast('✅ Đã lưu cài đặt vào tài khoản!');
          } else if (res && res.kicked) {
            handleSessionKicked(res.error);
          } else {
            showToast((res && res.error) || 'Lỗi lưu cài đặt!');
          }
        })
        .withFailureHandler(function(err) { hideLoader(); showToast('Lỗi: ' + err.message); })
        .apiSaveUserSettings(S.auth, {
          deviceType: newDev, learnLang: newLearnLang, quizLang: newQuizLang, quizChoices: newChoices
        });
    };

    $('btnReloadCloud').onclick = function() {
      if (S.isGuest || (S.auth && S.auth.isGuest)) {
        showLoader('Đang làm mới dữ liệu Dùng thử...');
        google.script.run
          .withSuccessHandler(function(res) {
            hideLoader();
            if (res && res.ok) {
              reloadBundleFromAdmin(res);
              $('settingsModal').classList.remove('open');
              switchMode(S.mode, false);
              showToast('🔄 Đã làm mới học liệu Dùng thử!');
            }
          })
          .withFailureHandler(function(err) { hideLoader(); showToast('Lỗi: ' + err.message); })
          .apiGuestDemo();
        return;
      }
      showLoader('Đang đồng bộ học liệu mới từ Google Sheets...');
      google.script.run
        .withSuccessHandler(function(res) {
          hideLoader();
          if (res && res.ok) {
            reloadBundleFromAdmin(res);
            $('settingsModal').classList.remove('open');
            switchMode(S.mode, false);
            showToast('🔄 Đã cập nhật ' + S.items.length + ' vật thể mới nhất!');
          }
        })
        .withFailureHandler(function(err) { hideLoader(); showToast('Lỗi: ' + err.message); })
        .apiRefreshCatalog(S.auth);
    };

    $('btnLogout').onclick = function() {
      var wasGuest = !!(S.isGuest || (S.auth && S.auth.isGuest));
      if (!wasGuest && !confirm('Đăng xuất khỏi tài khoản này?')) return;
      if (!wasGuest) {
        flushProgressSync(true);
        if (S.auth && S.auth.username) clearBootSnapshot(S.auth.username);
        setManualLogoutFlag(true);
        clearLocalSession();
      }
      if (S.kidLocked) setKidLock(false, true);
      clearTimeout(S.langSyncTimer); S.langSyncTimer = null;
      stopUnifiedProgressSyncLoop();
      stopAllSpeech();
      clearQuizTimers();
      if (window.HLFeatures) window.HLFeatures.onLogoutCleanup();
      if (window.HLMemoryAward) window.HLMemoryAward.onLeaveMemoryMode();
      if (window.HLSeekGame) window.HLSeekGame.onLeaveSeekMode();
      S.isGuest = false;
      S.auth = null; S.user = null; S.quizStartedOnce = false; S.progressDirty = false;
      $('settingsModal').classList.remove('open');
      $('appRoot').style.display = 'none';
      $('loginScreen').style.display = 'flex';
      restoreRememberedCredentials();
    };

    $('btnOpenAdmin').onclick = function() {
      stopAllSpeech();
      clearQuizTimers();
      if (window.HLAdmin) window.HLAdmin.open();
    };
  }

  function init() {
    try {
      var savedWait = localStorage.getItem(LS_WAIT_SPEECH_KEY);
      if (savedWait === '0') S.waitSpeechLock = false;
      else S.waitSpeechLock = true;
    } catch (e) { S.waitSpeechLock = true; }
    syncWaitSpeechUI();
    bindAllEvents();
    restoreRememberedCredentials();

    // Kiểm tra xem đã dán link Google Apps Script (/exec) vào config.js chưa (khi chạy trên GitHub Pages)
    if (window.HL_IS_EXTERNAL_HOST && !window.HL_API_CONFIGURED && $('loginForm') && !$('apiConfigWarn')) {
      var cfgWarn = document.createElement('div');
      cfgWarn.id = 'apiConfigWarn';
      cfgWarn.style.cssText = 'background:#FEE2E2;border:2px solid #EF4444;border-radius:14px;padding:10px 12px;margin-bottom:10px;font-size:12.5px;line-height:1.45;color:#991B1B;font-weight:700;text-align:left;';
      cfgWarn.innerHTML = '🔧 <strong>Chưa gắn link máy chủ Google Sheets:</strong> Hãy mở file <code>config.js</code> trên GitHub (bấm biểu tượng cây bút ✏️), dán link Web App kết thúc bằng <code>/exec</code> vào rồi bấm <strong>Commit changes</strong>!';
      $('loginForm').parentNode.insertBefore(cfgWarn, $('loginForm'));
    }

    // Hiện cảnh báo nhẹ nếu khách mở link trực tiếp trong trình duyệt nhúng của Zalo / Facebook
    var inAppName = detectInAppBrowserName();
    if (inAppName && $('loginForm') && !$('inAppBrowserWarn')) {
      var warnBox = document.createElement('div');
      warnBox.id = 'inAppBrowserWarn';
      warnBox.style.cssText = 'background:#FEF3C7;border:2px solid #F59E0B;border-radius:14px;padding:9px 12px;margin-bottom:10px;font-size:12.5px;line-height:1.45;color:#92400E;font-weight:700;text-align:left;';
      warnBox.innerHTML = '⚠️ <strong>Bạn đang mở trong trình duyệt của ' + inAppName + ':</strong> Hãy bấm dấu <strong>⋯</strong> ở góc màn hình → chọn <strong>Mở bằng Safari / Chrome</strong> để giữ đăng nhập ổn định và âm thanh mượt nhất!';
      $('loginForm').parentNode.insertBefore(warnBox, $('loginForm'));
    }
    var authNotice = document.querySelector('#loginScreen .auth-notice');
    if (authNotice) {
      authNotice.innerHTML = '🔒 <strong>Bảo mật thiết bị:</strong> Mỗi tài khoản người dùng chỉ được gắn cố định trên <strong>1 thiết bị duy nhất</strong> (tự nhận diện ổn định trên iPhone Safari &amp; Chrome).';
    }

    var showLoginFallback = function(errMsg, resObj) {
      hideLoader();
      restoreRememberedCredentials();
      $('loginScreen').style.display = 'flex';
      if (errMsg) {
        $('loginError').textContent = errMsg;
        $('loginError').style.display = 'block';
        if (resObj) showLoginContactInfo(resObj);
      }
    };

    // Đăng ký PWA Service Worker (chỉ trên GitHub Pages / tên miền ngoài) để mở tức thì 0,3s & chạy Offline thực thụ!
    if (window.HL_IS_EXTERNAL_HOST && 'serviceWorker' in navigator) {
      try { navigator.serviceWorker.register('./sw.js?v=12').catch(function() {}); } catch (e) {}
    }

    window.addEventListener('online', function() {
      updateOfflineBadge(false);
      if (S.auth && !S.isGuest) flushProgressSync(false);
    });
    window.addEventListener('offline', function() {
      updateOfflineBadge(true);
    });
    if (navigator.onLine === false) updateOfflineBadge(true);

    getOrCreateDeviceToken().then(function(token) {
      loadLocalSession().then(function(savedAuth) {
        if (savedAuth && savedAuth.username && savedAuth.passHash) {
          var effectiveTok = (savedAuth.deviceToken && String(savedAuth.deviceToken).trim()) || token;
          savedAuth.deviceToken = effectiveTok;
          savedAuth.deviceFp = getDeviceFingerprint();
          savedAuth.deviceInfo = getDeviceSummaryString();
          try { localStorage.setItem(LS_DEVICE_KEY, effectiveTok); } catch (e) {}

          var runBackgroundVerify = function(prevDataVer, prevUnlocked) {
            if (navigator.onLine === false) {
              updateOfflineBadge(true);
              return;
            }
            google.script.run
              .withSuccessHandler(function(res) {
                if (res && res.ok) {
                  updateOfflineBadge(false);
                  setManualLogoutFlag(false);
                  S.auth = savedAuth;
                  saveLocalSession(savedAuth, true);
                  saveBootSnapshot(savedAuth.username, res);
                  S.user = res.user;
                  S.config = res.config || S.config;
                  mergeLocalProgressWithServer(res.progress);
                  $('scoreVal').textContent = String(S.progress.totalStars || 0);
                  if (window.HLMemoryAward) window.HLMemoryAward.syncStarDisplay();
    if (window.HLSeekGame) window.HLSeekGame.syncStarDisplay();
                  var newVer = String((res.config && res.config.DATA_VERSION) || '');
                  var newUnl = String((res.user && res.user.unlockedTopics) || '');
                  if (newVer !== prevDataVer || newUnl !== prevUnlocked) {
                    S.topics = res.topics || S.topics;
                    S.groups = res.groups || S.groups;
                    S.items = res.items || S.items;
                    S.badges = res.badges || S.badges;
                    S.loadedSvgTopics = {};
                    showToast('✨ Đã đồng bộ học liệu mới nhất!');
                  }
                } else if (res && res.fatalAuth) {
                  clearBootSnapshot(savedAuth.username);
                  handleSessionKicked(res.error || 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại!');
                }
              })
              .withFailureHandler(function() {
                updateOfflineBadge(true);
              })
              .apiAutoLogin(savedAuth);
          };

          // TẢI TỨC THÌ 0,3 GIÂY: Kiểm tra bản chụp danh mục trong IndexedDB trước!
          idbGet(IDB_STORE_KV, 'bundle_' + String(savedAuth.username).trim().toLowerCase()).then(function(snap) {
            if (snap && snap.user && Array.isArray(snap.topics) && snap.topics.length > 0) {
              hideLoader();
              S.auth = savedAuth;
              S.isGuest = false;
              var prevVer = String((snap.config && snap.config.DATA_VERSION) || '');
              var prevUnl = String((snap.user && snap.user.unlockedTopics) || '');
              hydrateFromServerData({
                _fromCache: true,
                user: snap.user,
                config: snap.config,
                topics: snap.topics,
                groups: snap.groups,
                items: snap.items,
                badges: snap.badges,
                progress: snap.progress
              });
              runBackgroundVerify(prevVer, prevUnl);
              return;
            }

            // Lần đầu tiên trên máy (chưa có bản chụp IndexedDB) -> gọi mạng có thử lại 3 lần
            var maxAutoRetries = 3;
            var attemptAuto = function(attemptIdx) {
              showLoader(attemptIdx === 0 ? 'Đang vào thẳng lớp học của bé...' : ('Đang kết nối máy chủ (lần ' + (attemptIdx + 1) + ')...'));
              google.script.run
                .withSuccessHandler(function(res) {
                  if (res && res.ok) {
                    hideLoader();
                    updateOfflineBadge(false);
                    setManualLogoutFlag(false);
                    S.auth = savedAuth;
                    saveLocalSession(savedAuth, true);
                    hydrateFromServerData(res);
                  } else if (res && res.fatalAuth) {
                    clearBootSnapshot(savedAuth.username);
                    clearLocalSession();
                    showLoginFallback(res.error || 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại!', res);
                  } else if (attemptIdx < maxAutoRetries - 1) {
                    setTimeout(function() { attemptAuto(attemptIdx + 1); }, 1200 + attemptIdx * 1000);
                  } else {
                    showLoginFallback((res && res.error) ? (res.error + ' — hãy tải lại trang hoặc bấm Đăng nhập.') : 'Máy chủ đang bận — vui lòng tải lại trang hoặc bấm Đăng nhập!');
                  }
                })
                .withFailureHandler(function() {
                  if (attemptIdx < maxAutoRetries - 1) {
                    setTimeout(function() { attemptAuto(attemptIdx + 1); }, 1200 + attemptIdx * 1000);
                  } else {
                    showLoginFallback('Mạng đang chập chờn — vui lòng bấm Đăng nhập hoặc tải lại trang!');
                  }
                })
                .apiAutoLogin(savedAuth);
            };
            attemptAuto(0);
          });
          return;
        }

        // Dự phòng thông minh: nếu không có phiên nhưng người dùng đã tích "Nhớ mật khẩu & tự động đăng nhập"
        // và KHÔNG bấm Đăng xuất thủ công -> tự động đăng nhập thẳng luôn!
        if (!isManualLogoutSet()) {
          loadRememberedCredentialsAsync().then(function(creds) {
            if (creds && creds.u && creds.p) {
              var attemptCredLogin = function(attemptIdx) {
                showLoader(attemptIdx === 0 ? 'Đang tự động đăng nhập...' : ('Đang thử đăng nhập lại (lần ' + (attemptIdx + 1) + ')...'));
                google.script.run
                  .withSuccessHandler(function(res) {
                    if (res && res.ok) {
                      hideLoader();
                      var myFp = getDeviceFingerprint();
                      S.auth = { username: res.user.username, passHash: res.passHash, deviceToken: token, deviceFp: myFp };
                      setManualLogoutFlag(false);
                      saveLocalSession(S.auth, true);
                      hydrateFromServerData(res);
                    } else {
                      showLoginFallback((res && res.error) || '', res);
                    }
                  })
                  .withFailureHandler(function() {
                    if (attemptIdx < 1) {
                      setTimeout(function() { attemptCredLogin(attemptIdx + 1); }, 1400);
                    } else {
                      showLoginFallback('Mạng đang chập chờn — vui lòng bấm Đăng nhập hoặc tải lại trang!');
                    }
                  })
                  .apiLogin({
                    username: creds.u,
                    password: creds.p,
                    deviceToken: token,
                    deviceFp: getDeviceFingerprint(),
                    deviceInfo: getDeviceSummaryString()
                  });
              };
              attemptCredLogin(0);
            } else {
              hideLoader();
              $('loginScreen').style.display = 'flex';
            }
          });
        } else {
          hideLoader();
          $('loginScreen').style.display = 'flex';
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    state: S,
    $: $,
    showLoader: showLoader,
    hideLoader: hideLoader,
    showToast: showToast,
    unlockAudio: unlockAudio,
    stopAllSpeech: stopAllSpeech,
    clearQuizTimers: clearQuizTimers,
    speakItemByLangMode: speakItemByLangMode,
    playItemSound: playItemSound,
    playWinChime: playWinChime,
    launchFireworks: launchFireworks,
    renderVisualInto: renderVisualInto,
    applyTopicTheme: applyTopicTheme,
    applyCardColor: applyCardColor,
    getTopicById: getTopicById,
    getGroupById: getGroupById,
    getActiveVisibleTopics: getActiveVisibleTopics,
    getPlayableGroupsForTopic: getPlayableGroupsForTopic,
    renderAccordionTopicTree: renderAccordionTopicTree,
    selectLearnTopic: selectLearnTopic,
    shuffleArr: shuffleArr,
    FONT_STYLES: FONT_STYLES,
    isShieldActive: isShieldActive,
    isPhoneHardware: isPhoneHardware,
    requestScreenWakeLock: requestScreenWakeLock,
    releaseScreenWakeLock: releaseScreenWakeLock,
    enableFsHistoryGuard: enableFsHistoryGuard,
    enterWorkspaceByDevice: enterWorkspaceByDevice,
    saveChosenDeviceFirstTime: saveChosenDeviceFirstTime,
    markProgressDirty: markProgressDirty,
    flushProgressSync: flushProgressSync,
    saveLocalProgressCache: saveLocalProgressCache,
    saveLocalLangPrefs: saveLocalLangPrefs,
    handleSessionKicked: handleSessionKicked,
    setKidLock: setKidLock,
    reloadBundleFromAdmin: reloadBundleFromAdmin,
    ensureTopicSvgsLoaded: ensureTopicSvgsLoaded,
    ensureTopicsSvgsLoaded: ensureTopicsSvgsLoaded,
    switchMode: switchMode,
    closeModeDropdown: closeModeDropdown,
    speakQueue: speakQueue,
    playGentleOops: playGentleOops,
    recordProgressEvent: recordProgressEvent,
    addBonusStars: addBonusStars,
    getChildCallInfo: getChildCallInfo,
    getFavoriteItems: getFavoriteItems,
    getItemsForSelectedGroups: getItemsForSelectedGroups,
    FAV_GROUP_ID: FAV_GROUP_ID,
    FAV_TOPIC_ID: FAV_TOPIC_ID,
    COLOR_THEMES: COLOR_THEMES
  };
})();
