/**
 * ============================================================================
 * MODULE MỞ RỘNG V12 — TRÒ CHƠI THỨ 5: TINH MẮT TÌM HÌNH (seek-game.js)
 * - 2 dạng chơi: 👆 Bé tự chạm & 📺 Chỉ xem (Tivi đếm ngược 10 -> 1 tự khoanh tròn chúc mừng)
 * - Tráo lại bảng hoàn toàn mới sau mỗi câu hỏi (12 / 16 / 20 hình)
 * - 100% Client-Side trên GitHub Pages, dùng chung kho SVG/Audio/Favorites, 0 tải thêm Sheets
 * ============================================================================
 */
window.HLSeekGame = (function() {
  var $ = function(id) { return document.getElementById(id); };
  var getApp = function() { return window.HLApp; };
  var getS = function() { return window.HLApp.state; };

  var LS_SEEK_PREFS_KEY = 'hl_gas_seek_prefs_v1';

  var K = {
    style: 'touch',      // 'touch' | 'watch'
    gridCount: 20,       // 12 | 16 | 20
    countdownSec: 10,    // 5 | 10 | 15 (dùng cho chế độ Chỉ xem Tivi)
    lang: 'vi',          // 'vi' | 'en'
    noWrongMode: false,
    audioOnly: false,
    autoHint: true,

    pool: [],
    bag: [],
    boardItems: [],
    target: null,
    targetIndex: -1,
    roundKey: '',
    isRevealed: false,
    isPaused: false,
    remainingSec: 10,
    startedOnce: false,
    launchedFromTv: false,
    acceptAt: 0,
    loadToken: 0,

    countdownInterval: null,
    hintTimer: null,
    nextTimer: null,
    repeatTimer: null
  };

  function clearSeekTimers() {
    clearInterval(K.countdownInterval); K.countdownInterval = null;
    clearTimeout(K.hintTimer); K.hintTimer = null;
    clearTimeout(K.nextTimer); K.nextTimer = null;
    clearTimeout(K.repeatTimer); K.repeatTimer = null;
  }

  function saveSeekPrefs() {
    var S = getS();
    if (!S.user || !S.user.userId) return;
    try {
      localStorage.setItem(LS_SEEK_PREFS_KEY + '_' + S.user.userId, JSON.stringify({
        style: K.style,
        gridCount: K.gridCount,
        countdownSec: K.countdownSec,
        lang: K.lang,
        noWrongMode: !!K.noWrongMode,
        audioOnly: !!K.audioOnly,
        autoHint: !!K.autoHint
      }));
    } catch (e) {}
  }

  function loadSeekPrefs() {
    var S = getS();
    K.style = 'touch';
    K.gridCount = 20;
    K.countdownSec = 10;
    K.lang = (S.quizLang === 'en') ? 'en' : 'vi';
    K.noWrongMode = false;
    K.audioOnly = false;
    K.autoHint = true;
    if (!S.user || !S.user.userId) return;
    try {
      var raw = localStorage.getItem(LS_SEEK_PREFS_KEY + '_' + S.user.userId);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj.style === 'touch' || obj.style === 'watch') K.style = obj.style;
        if ([12, 16, 20].indexOf(Number(obj.gridCount)) !== -1) K.gridCount = Number(obj.gridCount);
        if ([5, 10, 15].indexOf(Number(obj.countdownSec)) !== -1) K.countdownSec = Number(obj.countdownSec);
        if (obj.lang === 'vi' || obj.lang === 'en') K.lang = obj.lang;
        K.noWrongMode = !!obj.noWrongMode;
        K.audioOnly = !!obj.audioOnly;
        K.autoHint = obj.autoHint !== false;
      }
    } catch (e) {}
  }

  // Tiếng tích-tắc tổng hợp nhẹ bằng Web Audio riêng cho 3 giây cuối (không bao giờ đụng giọng đọc TTS)
  function playTickSfx(isUrgent) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var S = getS();
      if (!S.audioCtx) S.audioCtx = new AC();
      var ctx = S.audioCtx;
      if (ctx.state === 'suspended') ctx.resume();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      var now = ctx.currentTime;
      osc.frequency.setValueAtTime(isUrgent ? 880 : 620, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(isUrgent ? 0.14 : 0.08, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch (e) {}
  }

  function ensureDefaultSeekGroupsSelected() {
    var app = getApp(), S = getS();
    if (!S.seekSelectedGroupIds) S.seekSelectedGroupIds = new Set();
    if (!S.seekExpandedTopics) S.seekExpandedTopics = new Set();
    if (S.seekSelectedGroupIds.size > 0) return;
    var vis = app.getActiveVisibleTopics().filter(function(t) { return !t.isLocked; });
    vis.slice(0, 3).forEach(function(t) {
      app.getPlayableGroupsForTopic(t.id).forEach(function(g) {
        S.seekSelectedGroupIds.add(g.id);
      });
    });
  }

  function getSeekTargetPool() {
    var app = getApp(), S = getS();
    ensureDefaultSeekGroupsSelected();
    var list = app.getItemsForSelectedGroups(S.seekSelectedGroupIds);
    if (K.lang === 'en') {
      var enList = list.filter(function(x) { return x.nameEN && x.nameEN.trim(); });
      if (enList.length >= 1) list = enList;
    }
    return list;
  }

  function syncSetupModalControls() {
    if ($('skStyleSeg')) {
      $('skStyleSeg').querySelectorAll('.qs-seg-btn').forEach(function(b) {
        b.classList.toggle('active', b.dataset.val === K.style);
      });
    }
    if ($('skLangSeg')) {
      $('skLangSeg').querySelectorAll('.qs-seg-btn').forEach(function(b) {
        b.classList.toggle('active', b.dataset.val === K.lang);
      });
    }
    if ($('skGridSeg')) {
      $('skGridSeg').querySelectorAll('.qs-seg-btn').forEach(function(b) {
        b.classList.toggle('active', Number(b.dataset.val) === K.gridCount);
      });
    }
    if ($('skCountdownSeg')) {
      $('skCountdownSeg').querySelectorAll('.qs-seg-btn').forEach(function(b) {
        b.classList.toggle('active', Number(b.dataset.val) === K.countdownSec);
      });
    }
    if ($('skWatchRow')) $('skWatchRow').style.display = K.style === 'watch' ? 'flex' : 'none';
    if ($('skTouchOptionsWrap')) $('skTouchOptionsWrap').style.display = K.style === 'touch' ? 'flex' : 'none';
    if ($('skNoWrongCheck')) $('skNoWrongCheck').checked = !!K.noWrongMode;
    if ($('skAudioOnlyCheck')) $('skAudioOnlyCheck').checked = !!K.audioOnly;
    if ($('skAutoHintCheck')) $('skAutoHintCheck').checked = !!K.autoHint;
  }

  function renderSeekSetupTree() {
    var app = getApp(), S = getS();
    var kw = $('skSearchInput') ? $('skSearchInput').value : '';
    app.renderAccordionTopicTree($('skTreeBody'), S.seekSelectedGroupIds, S.seekExpandedTopics, kw, renderSeekSetupTree);
    var pool = getSeekTargetPool();
    var btn = $('btnStartSeekFromSetup');
    btn.disabled = pool.length < 2;
    var modeTxt = K.style === 'watch' ? ('Chỉ xem ' + K.countdownSec + 's') : 'Tự chạm';
    btn.textContent = pool.length >= 2
      ? ('▶ BẮT ĐẦU TÌM HÌNH (' + K.gridCount + ' hình · ' + modeTxt + ')')
      : '⚠️ Cần chọn ít nhất 2 hình trở lên';
  }

  function openSeekSetupModal(opts) {
    opts = opts || {};
    var app = getApp(), S = getS();
    app.clearQuizTimers();
    app.stopAllSpeech();
    clearSeekTimers();
    if (opts.forceStyle === 'watch' || opts.forceStyle === 'touch') {
      K.style = opts.forceStyle;
    }
    if (typeof opts.fromTv === 'boolean') {
      K.launchedFromTv = opts.fromTv;
    }
    ensureDefaultSeekGroupsSelected();
    S.seekExpandedTopics.clear();
    syncSetupModalControls();
    if ($('skSearchInput')) $('skSearchInput').value = '';
    renderSeekSetupTree();
    $('seekSetupModal').classList.add('open');
  }

  function syncSeekChromeUI() {
    var S = getS();
    var isWatch = K.style === 'watch';
    if ($('seekWatchActions')) $('seekWatchActions').style.display = isWatch ? 'inline-flex' : 'none';
    if ($('seekCountdownBadge')) $('seekCountdownBadge').style.display = isWatch ? 'inline-flex' : 'none';
    if ($('btnSeekHint')) $('btnSeekHint').style.display = isWatch ? 'none' : 'inline-flex';
    if ($('btnSeekBackTv')) $('btnSeekBackTv').style.display = (S.mode === 'seek' && K.launchedFromTv) ? 'inline-flex' : 'none';

    var pauseBtn = $('btnSeekPause');
    if (pauseBtn) {
      pauseBtn.textContent = K.isPaused ? '▶️' : '⏸️';
      pauseBtn.classList.toggle('is-paused', K.isPaused);
    }

    var flags = [];
    flags.push(K.gridCount + ' hình');
    flags.push(isWatch ? ('📺 Chỉ xem ' + K.countdownSec + 's') : '👆 Tự chạm');
    if (!isWatch && K.noWrongMode) flags.push('🛡️ Không nhầm');
    if (!isWatch && K.audioOnly) flags.push('👂 Ẩn chữ');
    if ($('seekSummaryText')) {
      $('seekSummaryText').textContent = '🔍 ' + flags.join(' · ') + ' (Bấm để đổi)';
    }
    syncStarDisplay();
  }

  function syncStarDisplay() {
    var S = getS();
    if ($('seekScoreVal')) $('seekScoreVal').textContent = String((S.progress && S.progress.totalStars) || 0);
  }

  // Xây dựng bảng mới hoàn toàn (N ô) cho MỖI CÂU HỎI:
  // - Đáp án target chỉ xuất hiện DUY NHẤT 1 LẦN (tuyệt đối không lặp đáp án!)
  // - Ưu tiên lấp N-1 ô nhiễu bằng các hình khác nhau trong bộ đã chọn, sau đó cùng chủ đề, sau đó chủ đề mở khác
  function buildFreshSeekBoard(target, gridSize) {
    var app = getApp(), S = getS();
    var targetNameVN = String(target.nameVN || '').trim().toLowerCase();
    var targetNameEN = String(target.nameEN || '').trim().toLowerCase();

    var isNotTarget = function(x) {
      if (!x || x.id === target.id) return false;
      if (targetNameVN && String(x.nameVN || '').trim().toLowerCase() === targetNameVN) return false;
      if (K.lang === 'en' && targetNameEN && String(x.nameEN || '').trim().toLowerCase() === targetNameEN) return false;
      return true;
    };

    var seen = {};
    var uniquePool = [];
    var addCandidates = function(arr) {
      app.shuffleArr(arr).forEach(function(it) {
        if (!isNotTarget(it)) return;
        var k = String(it.nameVN || it.id).trim().toLowerCase();
        if (!seen[k]) {
          seen[k] = true;
          uniquePool.push(it);
        }
      });
    };

    // Tầng 1: Các hình trong chính bộ nhóm phụ huynh đã chọn
    addCandidates(K.pool);
    // Tầng 2: Cùng chủ đề với đáp án (nếu bộ chọn ít hơn 20 hình)
    if (uniquePool.length < gridSize - 1) {
      addCandidates(S.items.filter(function(x) { return x.topicId === target.topicId; }));
    }
    // Tầng 3: Chủ đề mở khóa khác (chỉ khi chủ đề hiện tại có ít hơn 20 hình)
    if (uniquePool.length < gridSize - 1) {
      var unlockedTopicIds = new Set(app.getActiveVisibleTopics().filter(function(t) { return !t.isLocked; }).map(function(t) { return t.id; }));
      addCandidates(S.items.filter(function(x) { return unlockedTopicIds.has(x.topicId); }));
    }

    var distractors = uniquePool.slice(0, gridSize - 1);
    // Nếu tổng kho dữ liệu thật sự ít hơn gridSize - 1 -> lặp lại các hình nhiễu (KHÔNG BAO GIỜ lặp target!)
    var safetyPool = distractors.length ? distractors.slice() : S.items.filter(isNotTarget);
    while (distractors.length < gridSize - 1 && safetyPool.length > 0) {
      var extra = app.shuffleArr(safetyPool);
      for (var i = 0; i < extra.length && distractors.length < gridSize - 1; i++) {
        distractors.push(extra[i]);
      }
    }

    var board = app.shuffleArr([target].concat(distractors));
    return board;
  }

  function getSeekPromptData(item) {
    var app = getApp();
    var c = app.getChildCallInfo();
    var isEN = K.lang === 'en';
    var nameVN = (item.speakVN && item.speakVN.trim()) || item.nameVN || item.nameEN || '';
    var nameEN = (item.speakEN && item.speakEN.trim()) || item.nameEN || item.nameVN || '';

    if (isEN) {
      var prefix = c.en ? (c.en + ', find ') : 'Find ';
      var speak = K.style === 'watch'
        ? (c.en ? (c.en + ', can you find ' + nameEN + '? You have ' + K.countdownSec + ' seconds!') : ('Can you find ' + nameEN + '? You have ' + K.countdownSec + ' seconds!'))
        : (c.en ? (c.en + ', where is ' + nameEN + '?') : ('Where is ' + nameEN + '?'));
      return {
        lang: 'en',
        htmlLabel: item.nameEN || item.nameVN,
        prefix: prefix,
        suffix: '!',
        speak: speak,
        sub: K.style === 'watch'
          ? ('Point to the right picture before time runs out!')
          : ('Look closely and tap the right picture!')
      };
    }

    var vnLow = nameVN.toLowerCase();
    var speakVN = K.style === 'watch'
      ? (c.vnCap + ' ơi, tìm xem ' + vnLow + ' ở đâu nào? Bắt đầu đếm ngược nhé!')
      : (c.vnCap + ' ơi, tìm hình ' + vnLow + ' ở đâu nào?');
    return {
      lang: 'vi',
      htmlLabel: item.nameVN,
      prefix: c.vnCap + ' ơi, tìm hình ',
      suffix: ' ở đâu nào?',
      speak: speakVN,
      sub: K.style === 'watch'
        ? (c.vnCap + ' hãy chỉ tay vào đúng hình trước khi hết giờ nhé!')
        : (c.vnCap + ' hãy tinh mắt tìm và chạm vào đúng hình nhé!')
    };
  }

  function triggerHintGlow() {
    if (K.isRevealed || K.targetIndex < 0) return;
    var cell = $('seekGrid') ? $('seekGrid').querySelector('[data-sidx="' + K.targetIndex + '"]') : null;
    if (cell) {
      cell.classList.add('is-hinting');
    }
  }

  function scheduleTouchHintAndRepeat(myKey) {
    clearTimeout(K.hintTimer);
    clearTimeout(K.repeatTimer);
    if (K.style !== 'touch' || K.isRevealed) return;
    if (K.autoHint) {
      K.hintTimer = setTimeout(function() {
        if (getS().mode === 'seek' && K.roundKey === myKey && !K.isRevealed) {
          triggerHintGlow();
        }
      }, 12000);
    }
    K.repeatTimer = setTimeout(function() {
      if (getS().mode === 'seek' && K.roundKey === myKey && !K.isRevealed && K.target) {
        var p = getSeekPromptData(K.target);
        getApp().speakQueue([{ text: p.speak, lang: p.lang }]);
      }
    }, 9500);
  }

  function updateCountdownDisplay() {
    var badge = $('seekCountdownBadge');
    var numEl = $('seekCountdownNum');
    if (!badge || !numEl) return;
    numEl.textContent = String(Math.max(0, K.remainingSec));
    badge.classList.remove('is-urgent', 'is-done');
    if (K.isRevealed) {
      badge.classList.add('is-done');
      numEl.textContent = '✓';
    } else if (K.remainingSec <= 3 && K.remainingSec > 0) {
      void badge.offsetWidth;
      badge.classList.add('is-urgent');
    }
  }

  function startWatchCountdown(myKey) {
    clearInterval(K.countdownInterval);
    K.countdownInterval = null;
    if (K.style !== 'watch' || K.isRevealed) return;

    updateCountdownDisplay();
    K.countdownInterval = setInterval(function() {
      if (getS().mode !== 'seek' || K.roundKey !== myKey || K.isRevealed) {
        clearInterval(K.countdownInterval);
        K.countdownInterval = null;
        return;
      }
      if (K.isPaused) return;
      K.remainingSec--;
      updateCountdownDisplay();
      if (K.remainingSec > 0 && K.remainingSec <= 3) {
        playTickSfx(K.remainingSec === 1);
      }
      if (K.remainingSec <= 0) {
        clearInterval(K.countdownInterval);
        K.countdownInterval = null;
        revealSeekAnswer('timeout');
      }
    }, 1000);
  }

  function revealSeekAnswer(reason) {
    // reason: 'touch' | 'timeout' | 'early'
    if (K.isRevealed || !K.target) return;
    K.isRevealed = true;
    clearSeekTimers();
    updateCountdownDisplay();

    var app = getApp(), S = getS();
    var c = app.getChildCallInfo();
    var isEN = K.lang === 'en';
    var targetDisplay = isEN ? (K.target.nameEN || K.target.nameVN) : K.target.nameVN;
    var targetSpeak = isEN
      ? ((K.target.speakEN && K.target.speakEN.trim()) || K.target.nameEN || K.target.nameVN)
      : (((K.target.speakVN && K.target.speakVN.trim()) || K.target.nameVN || '').toLowerCase());

    var grid = $('seekGrid');
    var targetCell = null;
    if (grid) {
      grid.querySelectorAll('.seek-cell').forEach(function(cell) {
        cell.classList.remove('is-hinting', 'is-wrong');
        if (Number(cell.getAttribute('data-sidx')) === K.targetIndex) {
          cell.classList.add('is-found');
          targetCell = cell;
        } else {
          cell.classList.add('is-dimmed');
        }
      });
    }

    app.playWinChime();
    app.recordProgressEvent(K.target.id, true);
    syncStarDisplay();

    var starBadge = $('seekStarBadge');
    if (starBadge) { starBadge.classList.remove('pop'); void starBadge.offsetWidth; starBadge.classList.add('pop'); }

    if (targetCell) {
      var rect = targetCell.getBoundingClientRect();
      app.launchFireworks(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }

    $('btnSeekPrompt').classList.remove('remind', 'audio-only-mode');
    $('btnSeekPrompt').classList.add('praise');
    var titlePrefix = isEN
      ? (c.en ? ('Awesome, ' + c.en + '! ') : 'Awesome! ')
      : (reason === 'timeout' ? ('Hết giờ rồi! Đây là ') : ('Tinh mắt quá, ' + c.vnLower + '! Đây là '));
    $('seekPromptQuestion').innerHTML = titlePrefix + '<span class="prompt-target"></span>!';
    $('seekPromptQuestion').querySelector('.prompt-target').textContent = targetDisplay;
    $('seekPromptSub').textContent = isEN
      ? 'Great job! Preparing a brand-new board...'
      : ('Hoan hô ' + c.vnLower + ' trả lời đúng rồi! Đang chuẩn bị bảng mới...');

    var speechText = '';
    if (isEN) {
      speechText = reason === 'timeout'
        ? (c.en ? ('Time is up! Here is ' + targetSpeak + '! Great job, ' + c.en + ', you got it right!') : ('Time is up! Here is ' + targetSpeak + '! Great job, you got it right!'))
        : (c.en ? ('Awesome, ' + c.en + '! You found ' + targetSpeak + '!') : ('Awesome! You found ' + targetSpeak + '!'));
    } else {
      speechText = reason === 'timeout'
        ? ('Hết giờ rồi! Đây chính là ' + targetSpeak + '! Hoan hô ' + c.vnLower + ' giỏi quá, trả lời đúng rồi!')
        : (reason === 'early'
            ? ('Chính xác! Đây là ' + targetSpeak + '! Hoan hô ' + c.vnLower + ' tinh mắt quá!')
            : ('Đúng rồi, ' + c.vnLower + ' tinh mắt quá! Đây chính là ' + targetSpeak + '!'));
    }

    var myKey = K.roundKey;
    var pauseAfterMs = K.style === 'watch' ? 1700 : 750;
    app.speakQueue([{ text: speechText, lang: isEN ? 'en' : 'vi' }], function() {
      if (S.mode !== 'seek' || K.roundKey !== myKey) return;
      K.nextTimer = setTimeout(function() {
        if (S.mode === 'seek' && K.roundKey === myKey && !K.isPaused) {
          startNextSeekQuestion(true);
        }
      }, pauseAfterMs);
    });
  }

  function handleSeekCellTap(cellIdx, cellEl) {
    if (getS().mode !== 'seek' || K.isRevealed) return;
    if (K.style === 'watch') return; // Chế độ Chỉ xem không ăn chạm ngẫu nhiên trên lưới
    if (Date.now() < K.acceptAt) return;

    var item = K.boardItems[cellIdx];
    if (!item) return;

    if (cellIdx === K.targetIndex || item.id === (K.target && K.target.id)) {
      getApp().unlockAudio();
      revealSeekAnswer('touch');
      return;
    }

    // Chạm sai trong chế độ Tự chạm
    if (K.noWrongMode) return; // Không cho chọn nhầm -> phớt lờ hoàn toàn!
    getApp().unlockAudio();
    getApp().playGentleOops();
    cellEl.classList.remove('is-wrong');
    void cellEl.offsetWidth;
    cellEl.classList.add('is-wrong');
  }

  function startNextSeekQuestion(speakNow) {
    clearSeekTimers();
    var app = getApp(), S = getS();
    app.stopAllSpeech();
    K.isRevealed = false;
    K.isPaused = false;
    K.remainingSec = K.countdownSec;

    if (!K.pool.length) {
      $('seekPromptQuestion').textContent = 'Hãy bấm Chọn đề tìm để bắt đầu nhé!';
      $('seekGrid').innerHTML = '';
      return;
    }

    if (!K.bag.length) K.bag = app.shuffleArr(K.pool);
    var target = K.bag.pop();
    var board = buildFreshSeekBoard(target, K.gridCount);
    K.target = target;
    K.boardItems = board;
    K.targetIndex = board.findIndex(function(x) { return x.id === target.id; });
    K.roundKey = target.id + '_' + Date.now();
    var myKey = K.roundKey;

    // Nạp trước toàn bộ SVG cho các chủ đề xuất hiện trên bảng 20 hình mới tráo
    var neededTopics = Array.from(new Set(board.map(function(x) { return x.topicId; })));
    var myLoadTok = ++K.loadToken;

    app.ensureTopicsSvgsLoaded(neededTopics, 'Đang chuẩn bị bảng ' + K.gridCount + ' hình... Chờ trong giây lát nhé!').then(function() {
      if (myLoadTok !== K.loadToken || S.mode !== 'seek') return;

      var firstTopic = app.getTopicById(target.topicId);
      if (firstTopic) app.applyTopicTheme(firstTopic);
      syncSeekChromeUI();
      updateCountdownDisplay();

      var prompt = getSeekPromptData(target);
      var promptBtn = $('btnSeekPrompt');
      promptBtn.classList.remove('praise', 'remind', 'audio-only-mode');
      if (K.style === 'touch' && K.audioOnly) {
        promptBtn.classList.add('audio-only-mode');
        var c = app.getChildCallInfo();
        $('seekPromptQuestion').textContent = prompt.lang === 'en'
          ? '👂 Listen & spot the picture!'
          : ('👂 ' + c.vnCap + ' lắng nghe và tìm hình đúng nhé!');
        $('seekPromptSub').textContent = prompt.lang === 'en' ? 'Tap speaker to hear again' : 'Bấm vào loa để nghe lại câu hỏi';
      } else {
        $('seekPromptQuestion').innerHTML = prompt.prefix + '<span class="prompt-target"></span>' + prompt.suffix;
        $('seekPromptQuestion').querySelector('.prompt-target').textContent = prompt.htmlLabel;
        $('seekPromptSub').textContent = prompt.sub;
      }

      var grid = $('seekGrid');
      grid.setAttribute('data-count', String(K.gridCount));
      grid.innerHTML = '';

      board.forEach(function(item, idx) {
        var cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'seek-cell' + (K.style === 'watch' ? ' watch-only-cell' : '');
        cell.setAttribute('data-sidx', String(idx));
        cell.setAttribute('aria-label', 'Hình số ' + (idx + 1));

        var vis = document.createElement('div');
        vis.className = 'seek-visual';
        app.renderVisualInto(vis, item, false, idx % app.FONT_STYLES.length);
        cell.appendChild(vis);

        // Vòng tròn khoanh đỏ/vàng SVG + nhãn tên (chỉ hiện khi tìm thấy / hết giờ khoanh đáp án)
        var ringWrap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        ringWrap.setAttribute('class', 'seek-circle-svg');
        ringWrap.setAttribute('viewBox', '0 0 100 100');
        ringWrap.setAttribute('preserveAspectRatio', 'none');
        ringWrap.innerHTML =
          '<ellipse class="seek-circle-ring-bg" cx="50" cy="50" rx="46" ry="46"/>' +
          '<ellipse class="seek-circle-ring-fg" cx="50" cy="50" rx="46" ry="46"/>';
        cell.appendChild(ringWrap);

        var tag = document.createElement('span');
        tag.className = 'seek-found-tag';
        tag.textContent = (K.lang === 'en' && item.nameEN) ? item.nameEN : item.nameVN;
        cell.appendChild(tag);

        if (K.style === 'touch') {
          cell.addEventListener('pointerdown', function(e) {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            e.preventDefault();
            cell._lastSeekTap = Date.now();
            handleSeekCellTap(idx, cell);
          });
          cell.onclick = function() {
            if (cell._lastSeekTap && (Date.now() - cell._lastSeekTap) < 500) return;
            handleSeekCellTap(idx, cell);
          };
        }
        grid.appendChild(cell);
      });

      K.acceptAt = Date.now() + 220;

      if (speakNow) {
        app.speakQueue([{ text: prompt.speak, lang: prompt.lang }], function() {
          if (S.mode !== 'seek' || K.roundKey !== myKey || K.isRevealed) return;
          if (K.style === 'watch') {
            startWatchCountdown(myKey);
          } else {
            scheduleTouchHintAndRepeat(myKey);
          }
        });
      } else if (K.style === 'watch') {
        startWatchCountdown(myKey);
      }
    });
  }

  function prepareAndStartSeek() {
    clearSeekTimers();
    K.pool = getSeekTargetPool();
    K.bag = getApp().shuffleArr(K.pool);
    K.startedOnce = true;
    startNextSeekQuestion(true);
  }

  function launchSeekFromTvLauncher() {
    var app = getApp();
    if (window.HLFeatures) window.HLFeatures.closeTvLauncher();
    $('appRoot').style.display = 'flex';
    K.launchedFromTv = true;
    K.style = 'watch';
    saveSeekPrefs();
    app.switchMode('seek', false);
    openSeekSetupModal({ forceStyle: 'watch', fromTv: true });
  }

  function exitSeekBackToTv() {
    clearSeekTimers();
    getApp().stopAllSpeech();
    K.launchedFromTv = false;
    $('seekSetupModal').classList.remove('open');
    $('appRoot').style.display = 'none';
    if (window.HLFeatures) window.HLFeatures.openTvLauncher();
  }

  function handleKeydown(e) {
    var S = getS();
    if (S.mode !== 'seek' || $('seekSetupModal').classList.contains('open')) return false;
    if (K.style === 'watch') {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (!K.isRevealed) revealSeekAnswer('early');
        else startNextSeekQuestion(true);
        return true;
      }
      if (e.key === 'ArrowRight' || e.key === 'MediaTrackNext') {
        e.preventDefault();
        startNextSeekQuestion(true);
        return true;
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (K.target) {
          var p = getSeekPromptData(K.target);
          getApp().speakQueue([{ text: p.speak, lang: p.lang }]);
        }
        return true;
      }
      if ((e.key === 'Escape' || e.key === 'Backspace') && K.launchedFromTv) {
        e.preventDefault();
        exitSeekBackToTv();
        return true;
      }
    }
    return false;
  }

  function bindEvents() {
    if ($('btnModeSeek')) {
      $('btnModeSeek').onclick = function() {
        var app = getApp(), S = getS();
        if (app.closeModeDropdown) app.closeModeDropdown();
        app.unlockAudio();
        K.launchedFromTv = false;
        if (S.mode !== 'seek') app.switchMode('seek', true);
        else openSeekSetupModal({});
      };
    }
    if ($('btnTvOpenSeek')) {
      $('btnTvOpenSeek').onclick = function() {
        getApp().unlockAudio();
        launchSeekFromTvLauncher();
      };
    }
    if ($('btnSeekBackTv')) {
      $('btnSeekBackTv').onclick = exitSeekBackToTv;
    }
    if ($('btnOpenSeekSetup')) $('btnOpenSeekSetup').onclick = function() { openSeekSetupModal({}); };
    if ($('btnSeekSummaryStrip')) $('btnSeekSummaryStrip').onclick = function() { openSeekSetupModal({}); };
    if ($('btnSeekNextBoard')) {
      $('btnSeekNextBoard').onclick = function() {
        getApp().unlockAudio();
        startNextSeekQuestion(true);
      };
    }
    if ($('btnSeekPrompt')) {
      $('btnSeekPrompt').onclick = function() {
        getApp().unlockAudio();
        if (K.isRevealed) {
          startNextSeekQuestion(true);
          return;
        }
        if (K.target) {
          var p = getSeekPromptData(K.target);
          getApp().speakQueue([{ text: p.speak, lang: p.lang }]);
        }
      };
    }
    if ($('btnSeekHint')) {
      $('btnSeekHint').onclick = function() {
        getApp().unlockAudio();
        triggerHintGlow();
        getApp().showToast('💡 Hãy nhìn ô đang sáng viền vàng nhé!');
      };
    }
    if ($('btnSeekRevealNow')) {
      $('btnSeekRevealNow').onclick = function() {
        getApp().unlockAudio();
        if (!K.isRevealed) revealSeekAnswer('early');
        else startNextSeekQuestion(true);
      };
    }
    if ($('btnSeekPause')) {
      $('btnSeekPause').onclick = function() {
        if (K.style !== 'watch') return;
        K.isPaused = !K.isPaused;
        syncSeekChromeUI();
        getApp().showToast(K.isPaused ? '⏸️ Đã tạm dừng đếm ngược' : '▶️ Tiếp tục đếm ngược');
        if (!K.isPaused && K.isRevealed) startNextSeekQuestion(true);
      };
    }

    // Setup Modal controls
    if ($('btnCloseSeekSetup')) $('btnCloseSeekSetup').onclick = function() { $('seekSetupModal').classList.remove('open'); };
    if ($('seekSetupModal')) $('seekSetupModal').onclick = function(e) { if (e.target === $('seekSetupModal')) $('seekSetupModal').classList.remove('open'); };

    if ($('skStyleSeg')) {
      $('skStyleSeg').addEventListener('click', function(e) {
        var b = e.target.closest('.qs-seg-btn'); if (!b) return;
        K.style = b.dataset.val === 'watch' ? 'watch' : 'touch';
        saveSeekPrefs();
        syncSetupModalControls();
        renderSeekSetupTree();
      });
    }
    if ($('skLangSeg')) {
      $('skLangSeg').addEventListener('click', function(e) {
        var b = e.target.closest('.qs-seg-btn'); if (!b) return;
        K.lang = b.dataset.val === 'en' ? 'en' : 'vi';
        saveSeekPrefs();
        syncSetupModalControls();
        renderSeekSetupTree();
      });
    }
    if ($('skGridSeg')) {
      $('skGridSeg').addEventListener('click', function(e) {
        var b = e.target.closest('.qs-seg-btn'); if (!b) return;
        K.gridCount = Number(b.dataset.val) || 20;
        saveSeekPrefs();
        syncSetupModalControls();
        renderSeekSetupTree();
      });
    }
    if ($('skCountdownSeg')) {
      $('skCountdownSeg').addEventListener('click', function(e) {
        var b = e.target.closest('.qs-seg-btn'); if (!b) return;
        K.countdownSec = Number(b.dataset.val) || 10;
        saveSeekPrefs();
        syncSetupModalControls();
        renderSeekSetupTree();
      });
    }
    if ($('skNoWrongCheck')) {
      $('skNoWrongCheck').onchange = function() {
        K.noWrongMode = !!$('skNoWrongCheck').checked;
        saveSeekPrefs();
      };
    }
    if ($('skAudioOnlyCheck')) {
      $('skAudioOnlyCheck').onchange = function() {
        K.audioOnly = !!$('skAudioOnlyCheck').checked;
        saveSeekPrefs();
      };
    }
    if ($('skAutoHintCheck')) {
      $('skAutoHintCheck').onchange = function() {
        K.autoHint = !!$('skAutoHintCheck').checked;
        saveSeekPrefs();
      };
    }
    if ($('skSearchInput')) $('skSearchInput').oninput = renderSeekSetupTree;

    if ($('btnSkSelectAll')) {
      $('btnSkSelectAll').onclick = function() {
        var app = getApp(), S = getS();
        app.getActiveVisibleTopics().filter(function(t) { return !t.isLocked; }).forEach(function(t) {
          app.getPlayableGroupsForTopic(t.id).forEach(function(g) { S.seekSelectedGroupIds.add(g.id); });
        });
        renderSeekSetupTree();
      };
    }
    if ($('btnSkClearAll')) {
      $('btnSkClearAll').onclick = function() {
        getS().seekSelectedGroupIds.clear();
        renderSeekSetupTree();
      };
    }
    if ($('btnStartSeekFromSetup')) {
      $('btnStartSeekFromSetup').onclick = function() {
        getApp().unlockAudio();
        $('seekSetupModal').classList.remove('open');
        prepareAndStartSeek();
      };
    }
  }

  document.addEventListener('DOMContentLoaded', bindEvents);

  return {
    onUserHydrated: function() {
      loadSeekPrefs();
      K.startedOnce = false;
      K.launchedFromTv = false;
      clearSeekTimers();
      var S = getS();
      S.seekSelectedGroupIds = new Set();
      S.seekExpandedTopics = new Set();
      ensureDefaultSeekGroupsSelected();
    },
    onEnterSeekMode: function(triggeredByUser) {
      syncSeekChromeUI();
      if (!K.startedOnce) {
        if (triggeredByUser) openSeekSetupModal({});
        else prepareAndStartSeek();
      } else {
        startNextSeekQuestion(true);
      }
    },
    onLeaveSeekMode: function() {
      clearSeekTimers();
      $('seekSetupModal').classList.remove('open');
    },
    getSeekLang: function() { return K.lang; },
    toggleSeekLang: function() {
      K.lang = (K.lang === 'vi') ? 'en' : 'vi';
      saveSeekPrefs();
      getApp().showToast(K.lang === 'en' ? '🔍 Tìm hình bằng Tiếng Anh' : '🔍 Tìm hình bằng Tiếng Việt');
      if (K.startedOnce) prepareAndStartSeek();
    },
    syncStarDisplay: syncStarDisplay,
    handleKeydown: handleKeydown,
    openSeekSetupModal: openSeekSetupModal
  };
})();
