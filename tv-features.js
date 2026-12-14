window.HLFeatures = (function() {
  var $ = function(id) { return document.getElementById(id); };
  var LS_DAILY_TIME_KEY = 'hl_gas_daily_time_v1';
  var LS_BONUS_MIN_KEY = 'hl_gas_bonus_min_v1';

  var F = {
    tvLauncherOpen: false,
    tvSelectedTopicId: '',
    vipModalTopic: null,
    timeTickInterval: null,
    lastSyncPlayedSec: 0,
    warned2Min: false,
    bonusMinutesToday: 0,
    isTimeLocked: false,
    pendingUnlockAction: null,
    slideLocked: false,
    slideLockRevealTimer: null,
    slideLockHintTimer: null,
    slideUnlockHoldTimer: null,
    slideUnlockHolding: false,
    slideRemoteOkCount: 0,
    slideRemoteOkTimer: null
  };

  function getApp() { return window.HLApp; }
  function getS() { return window.HLApp.state; }

  function localTodayYmd() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  // =========================================================================
  // 1. MỞ KHÓA CHỦ ĐỀ VIP (ZALO 1 CHẠM + MÃ QR + XEM THỬ 3 THẺ ĐẦU)
  // =========================================================================
  function openVipModal(topic, reachedDemoEnd) {
    if (!topic) return;
    F.vipModalTopic = topic;
    var S = getS();
    var cfg = S.config || {};
    var demoItems = S.items.filter(function(x) { return x.topicId === topic.id; });

    $('vipModalIcon').textContent = topic.icon || '🌟';
    $('vipModalTitle').textContent = topic.nameVN + (topic.nameEN ? (' (' + topic.nameEN + ')') : '');
    $('vipModalMeta').textContent = (topic.totalGroupsCount || 1) + ' nhóm · ' + (topic.totalItemsCount || demoItems.length) + ' hình song ngữ';
    $('vipModalDesc').textContent = reachedDemoEnd
      ? 'Bé vừa xem hết 3 thẻ xem thử miễn phí của chủ đề "' + topic.nameVN + '"! Liên hệ chủ sở hữu để mở khóa toàn bộ ' + (topic.totalItemsCount || '') + ' thẻ và mở tính năng Đố bé!'
      : 'Chủ đề "' + topic.nameVN + '" thuộc gói mở rộng VIP. Bé có thể xem thử miễn phí 3 thẻ đầu tiên hoặc liên hệ chủ sở hữu để mở khóa toàn bộ!';

    $('vipOwnerContactText').textContent = cfg.OWNER_CONTACT || 'Vui lòng liên hệ chủ sở hữu để mở khóa chủ đề VIP!';

    var zBtn = $('vipZaloBtn');
    if (cfg.ZALO_URL && cfg.ZALO_URL.trim()) {
      zBtn.href = cfg.ZALO_URL.trim();
      zBtn.style.display = 'inline-flex';
    } else {
      zBtn.style.display = 'none';
    }

    var qImg = $('vipQrImg');
    if (cfg.CONTACT_QR_URL && cfg.CONTACT_QR_URL.trim()) {
      qImg.src = cfg.CONTACT_QR_URL.trim();
      qImg.style.display = 'block';
    } else {
      qImg.style.display = 'none';
    }

    var tryBtn = $('btnVipTryDemo');
    tryBtn.style.display = (!reachedDemoEnd && demoItems.length > 0) ? 'inline-flex' : 'none';
    tryBtn.textContent = F.tvLauncherOpen ? '📺 Chiếu thử 3 thẻ đầu' : '👀 Xem thử 3 thẻ đầu';

    $('vipLockModal').classList.add('open');
  }

  // =========================================================================
  // 2. KHO HUY HIỆU / STICKER THƯỞNG (IMAGE_URL -> SVG -> EMOJI)
  // =========================================================================
  function renderBadgeVisualInto(box, badge) {
    box.innerHTML = '';
    var S = getS();
    function renderSvgOrEmo() {
      box.innerHTML = '';
      if (badge.hasSvg && S.svgCache[badge.id]) {
        box.innerHTML = S.svgCache[badge.id];
      } else {
        var sp = document.createElement('span');
        sp.className = 'badge-emo';
        sp.textContent = badge.emoji || '🏅';
        box.appendChild(sp);
      }
    }
    if (badge.imageUrl && badge.imageUrl.trim()) {
      var img = document.createElement('img');
      img.referrerPolicy = 'no-referrer';
      img.alt = badge.nameVN || '';
      img.src = badge.imageUrl.trim();
      img.onerror = renderSvgOrEmo;
      box.appendChild(img);
    } else {
      renderSvgOrEmo();
    }
  }

  function updateBadgesCountUI() {
    var S = getS();
    var stars = Number((S.progress && S.progress.totalStars) || 0);
    var earned = (S.badges || []).filter(function(b) { return stars >= b.stars; }).length;
    var el = $('badgeEarnedCount');
    if (el) el.textContent = String(earned);
  }

  function openBadgesModal() {
    var app = getApp();
    var S = getS();
    $('badgesModal').classList.add('open');
    app.ensureTopicSvgsLoaded('__BADGES__', 'Đang tải hình ảnh Huy hiệu... Chờ trong giây lát nhé!').then(function() {
      renderBadgesGrid();
    });
    renderBadgesGrid();
  }

  function renderBadgesGrid() {
    var S = getS();
    var stars = Number((S.progress && S.progress.totalStars) || 0);
    var list = S.badges || [];
    var earned = list.filter(function(b) { return stars >= b.stars; }).length;

    $('badgesSummaryBar').textContent = '⭐ Bé đang có ' + stars + ' ngôi sao · Đã đạt ' + earned + ' / ' + list.length + ' huy hiệu';
    var grid = $('badgesGrid');
    grid.innerHTML = '';

    if (!list.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:24px;color:#64748b;font-weight:700;">Chưa có huy hiệu nào!</div>';
      return;
    }

    list.forEach(function(b) {
      var ok = stars >= b.stars;
      var card = document.createElement('div');
      card.className = 'badge-card' + (ok ? '' : ' locked');

      var vis = document.createElement('div');
      vis.className = 'badge-vis-box';
      renderBadgeVisualInto(vis, b);

      var nm = document.createElement('div');
      nm.className = 'badge-name';
      nm.textContent = b.nameVN;

      var en = document.createElement('div');
      en.className = 'badge-en';
      en.textContent = b.nameEN || '';

      var ms = document.createElement('div');
      ms.className = 'badge-milestone';
      ms.textContent = ok ? ('✅ Đã đạt (' + b.stars + '⭐)') : ('🔒 Cần thêm ' + (b.stars - stars) + '⭐');

      var ds = document.createElement('div');
      ds.className = 'badge-desc';
      ds.textContent = b.desc || '';

      card.appendChild(vis);
      card.appendChild(nm);
      if (b.nameEN) card.appendChild(en);
      card.appendChild(ms);
      if (b.desc) card.appendChild(ds);
      grid.appendChild(card);
    });
  }

  function checkBadgeUnlock(prevStars, newStars) {
    var app = getApp();
    var S = getS();
    updateBadgesCountUI();
    var newlyEarned = (S.badges || []).filter(function(b) {
      return prevStars < b.stars && newStars >= b.stars;
    });
    if (!newlyEarned.length) return;
    var badge = newlyEarned[newlyEarned.length - 1];
    app.ensureTopicSvgsLoaded('__BADGES__', false).then(function() {
      renderBadgeVisualInto($('badgePopVisual'), badge);
      $('badgePopName').textContent = badge.nameVN;
      $('badgePopEn').textContent = badge.nameEN || '';
      $('badgePopDesc').textContent = badge.desc || ('Bé đã xuất sắc chạm mốc ' + badge.stars + ' ngôi sao!');
      $('badgeUnlockPopup').classList.add('open');
      app.playWinChime();
      app.launchFireworks(window.innerWidth / 2, window.innerHeight * 0.35);
      app.flushProgressSync(true);
    });
  }

  // =========================================================================
  // 3. GIỚI HẠN THỜI GIAN CHƠI/NGÀY & GIỜ ĐI NGỦ (XÁC NHẬN MẬT KHẨU PHỤ HUYNH)
  // =========================================================================
  function loadLocalTimeStorage() {
    var S = getS();
    if (!S.user) return;
    var today = localTodayYmd();
    try {
      var raw = localStorage.getItem(LS_DAILY_TIME_KEY + '_' + S.user.userId);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && obj.date === today) {
          S.progress.playedSecondsToday = Math.max(Number(S.progress.playedSecondsToday) || 0, Number(obj.sec) || 0);
        }
      }
      var rawB = localStorage.getItem(LS_BONUS_MIN_KEY + '_' + S.user.userId);
      if (rawB) {
        var bObj = JSON.parse(rawB);
        F.bonusMinutesToday = (bObj && bObj.date === today) ? (Number(bObj.min) || 0) : 0;
      } else {
        F.bonusMinutesToday = 0;
      }
    } catch (e) {}
    S.progress.playDate = today;
    F.lastSyncPlayedSec = Number(S.progress.playedSecondsToday) || 0;
  }

  function saveLocalTimeStorage() {
    var S = getS();
    if (!S.user) return;
    var today = localTodayYmd();
    try {
      localStorage.setItem(LS_DAILY_TIME_KEY + '_' + S.user.userId, JSON.stringify({
        date: today, sec: Math.round(Number(S.progress.playedSecondsToday) || 0)
      }));
      localStorage.setItem(LS_BONUS_MIN_KEY + '_' + S.user.userId, JSON.stringify({
        date: today, min: F.bonusMinutesToday
      }));
    } catch (e) {}
  }

  function isInBedtimeWindow(bedtimeStr) {
    if (!bedtimeStr || !/^\d{2}:\d{2}-\d{2}:\d{2}$/.test(bedtimeStr)) return false;
    var parts = bedtimeStr.split('-');
    var p1 = parts[0].split(':'), p2 = parts[1].split(':');
    var startM = Number(p1[0]) * 60 + Number(p1[1]);
    var endM = Number(p2[0]) * 60 + Number(p2[1]);
    var now = new Date();
    var curM = now.getHours() * 60 + now.getMinutes();
    if (startM === endM) return false;
    if (startM < endM) return curM >= startM && curM < endM;
    return curM >= startM || curM < endM; // Qua nửa đêm (VD: 21:00 -> 06:00)
  }

  function getEffectiveLimitSeconds() {
    var S = getS();
    if (!S.user || S.user.role === 'admin') return 0;
    var baseMin = Number(S.user.dailyLimitMinutes) || 0;
    if (baseMin <= 0) return 0;
    return (baseMin + F.bonusMinutesToday) * 60;
  }

  function updateDailyTimeBadges() {
    var S = getS();
    var pill = $('dailyTimePill');
    var tvPill = $('tvTimeBadge');
    var limSec = getEffectiveLimitSeconds();
    if (!limSec) {
      if (pill) pill.style.display = 'none';
      if (tvPill) tvPill.style.display = 'none';
      return;
    }
    var played = Number(S.progress.playedSecondsToday) || 0;
    var remSec = Math.max(0, limSec - played);
    var remMin = Math.ceil(remSec / 60);
    var txt = remMin > 0 ? ('⏱️ ' + remMin + 'p') : '⏱️ 0p';
    if (pill) {
      pill.style.display = 'inline-flex';
      pill.textContent = txt;
      pill.classList.toggle('low', remSec <= 120);
    }
    if (tvPill) {
      tvPill.style.display = 'inline-block';
      tvPill.textContent = '⏱️ Còn ' + remMin + ' phút';
    }
  }

  function triggerTimeLockScreen(reason) {
    var app = getApp();
    var S = getS();
    F.isTimeLocked = true;
    app.stopAllSpeech();
    app.clearQuizTimers();
    if (S.slideActive) closeSlidePlayer();

    var playedMin = Math.floor((Number(S.progress.playedSecondsToday) || 0) / 60);
    var limMin = (Number(S.user.dailyLimitMinutes) || 0) + F.bonusMinutesToday;

    if (reason === 'bedtime') {
      $('timeLockEmoji').textContent = '🌙😴';
      $('timeLockTitle').textContent = 'Đến giờ đi ngủ rồi!';
      $('timeLockDesc').textContent = 'Khung giờ ngủ ngoan (' + S.user.bedtimeRange + ') đã bắt đầu. Chúc bé ngủ thật ngon và hẹn gặp lại vào sáng mai nhé!';
      $('timeLockStat').textContent = 'Hôm nay bé đã học ' + playedMin + ' phút';
      $('btnUnlockExtraTime').textContent = '🔓 Phụ huynh mở tạm 15 phút (Nhập mật khẩu)';
    } else {
      $('timeLockEmoji').textContent = '🌙⭐';
      $('timeLockTitle').textContent = 'Hết giờ chơi hôm nay rồi!';
      $('timeLockDesc').textContent = 'Bé đã hoàn thành đủ thời gian học hôm nay. Hãy cho mắt nghỉ ngơi và hẹn bé ngày mai nhé!';
      $('timeLockStat').textContent = 'Hôm nay bé đã học ' + playedMin + ' / ' + limMin + ' phút';
      $('btnUnlockExtraTime').textContent = '🔓 Phụ huynh mở thêm 15 phút (Nhập mật khẩu)';
    }
    $('timeLockOverlay').classList.add('open');
    app.flushProgressSync(true);
  }

  function checkTimeRestrictionsNow() {
    var S = getS();
    if (!S.user || S.user.role === 'admin') {
      F.isTimeLocked = false;
      $('timeLockOverlay').classList.remove('open');
      updateDailyTimeBadges();
      return;
    }

    // Tự reset khi bước sang ngày mới 00:00
    var today = localTodayYmd();
    if (S.progress.playDate && S.progress.playDate !== today) {
      S.progress.playDate = today;
      S.progress.playedSecondsToday = 0;
      F.bonusMinutesToday = 0;
      F.warned2Min = false;
      saveLocalTimeStorage();
    }

    updateDailyTimeBadges();

    var bedtimeBypassUntil = F.bedtimeBypassUntil || 0;
    if (S.user.bedtimeRange && isInBedtimeWindow(S.user.bedtimeRange) && Date.now() > bedtimeBypassUntil) {
      if (!F.isTimeLocked) triggerTimeLockScreen('bedtime');
      return;
    }

    var limSec = getEffectiveLimitSeconds();
    if (limSec > 0) {
      var played = Number(S.progress.playedSecondsToday) || 0;
      var rem = limSec - played;
      if (rem <= 120 && rem > 0 && !F.warned2Min) {
        F.warned2Min = true;
        getApp().showToast('⏳ Chỉ còn 2 phút chơi nữa thôi bé nhé!');
      }
      if (rem <= 0) {
        if (!F.isTimeLocked) triggerTimeLockScreen('limit');
        return;
      }
    }

    if (F.isTimeLocked) {
      F.isTimeLocked = false;
      $('timeLockOverlay').classList.remove('open');
    }
  }

  function startDailyTimeTracker() {
    clearInterval(F.timeTickInterval);
    loadLocalTimeStorage();
    checkTimeRestrictionsNow();

    F.timeTickInterval = setInterval(function() {
      var S = getS();
      if (!S.user || !S.auth) return;
      if (document.hidden || F.isTimeLocked) return;
      // Chỉ đếm khi đã qua màn hình đăng nhập & chọn thiết bị
      if ($('loginScreen').style.display !== 'none' || $('devicePickScreen').style.display !== 'none') return;

      S.progress.playedSecondsToday = (Number(S.progress.playedSecondsToday) || 0) + 5;
      var app = getApp();
      app.markProgressDirty(false);
      if (S.progress.playedSecondsToday % 10 === 0) {
        saveLocalTimeStorage();
        app.saveLocalProgressCache();
      }
      checkTimeRestrictionsNow();
      // Không gọi apiSyncProgress riêng mỗi 60s nữa — đã gộp chung vào kênh đồng bộ 3 phút của HLApp!
    }, 5000);
  }

  function refreshTimeSettingsSummary() {
    var S = getS();
    var el = $('setTimeLimitSummary');
    if (!el || !S.user) return;
    var playedMin = Math.floor((Number(S.progress.playedSecondsToday) || 0) / 60);
    var limText = S.user.dailyLimitMinutes > 0
      ? ('Giới hạn: ' + S.user.dailyLimitMinutes + ' phút/ngày (đã chơi ' + playedMin + ' phút hôm nay)')
      : ('Không giới hạn (đã chơi ' + playedMin + ' phút hôm nay)');
    var bedText = S.user.bedtimeRange ? (' · 🌙 Giờ ngủ: ' + S.user.bedtimeRange) : '';
    el.textContent = limText + bedText;
  }

  function openParentTimeModal() {
    var S = getS();
    if (!S.user) return;
    if (S.isGuest || S.user.role === 'guest') {
      getApp().showToast('👀 Chế độ Dùng thử không lưu giới hạn giờ. Hãy đăng nhập tài khoản chính thức!');
      return;
    }
    $('ptDailyMinutes').value = S.user.dailyLimitMinutes || 0;
    var hasBed = !!(S.user.bedtimeRange && /^\d{2}:\d{2}-\d{2}:\d{2}$/.test(S.user.bedtimeRange));
    $('ptBedtimeEnabled').checked = hasBed;
    if (hasBed) {
      var p = S.user.bedtimeRange.split('-');
      $('ptBedStart').value = p[0];
      $('ptBedEnd').value = p[1];
    } else {
      $('ptBedStart').value = '21:00';
      $('ptBedEnd').value = '06:00';
    }
    $('ptBedtimeInputs').style.display = hasBed ? 'grid' : 'none';
    $('ptConfirmPassword').value = '';
    $('ptErrorBox').style.display = 'none';
    $('parentTimeModal').classList.add('open');
  }

  // =========================================================================
  // 4. SẢNH TIVI RIÊNG (CHỈ CHIẾU + ĐIỀU KHIỂN REMOTE D-PAD DỄ DÀNG)
  // =========================================================================
  function openTvLauncher() {
    var S = getS();
    F.tvLauncherOpen = true;
    $('tvBrandTitle').textContent = (S.config && S.config.APP_TITLE) || 'Sảnh Trình Chiếu Tivi';
    $('btnTvOpenAdmin').style.display = (S.user && S.user.role === 'admin' && !getApp().isPhoneHardware()) ? 'inline-flex' : 'none';
    $('tvLauncherScreen').style.display = 'flex';
    $('tvTopicsView').style.display = 'flex';
    $('tvGroupsView').style.display = 'none';
    renderTvTopicsGrid();
    updateDailyTimeBadges();
    setTimeout(function() {
      var first = $('tvTopicsGrid').querySelector('.tv-focusable');
      if (first) first.focus();
    }, 60);
  }

  function closeTvLauncher() {
    F.tvLauncherOpen = false;
    $('tvLauncherScreen').style.display = 'none';
  }

  function renderTvTopicsGrid() {
    var app = getApp();
    var S = getS();
    var grid = $('tvTopicsGrid');
    grid.innerHTML = '';
    var visTopics = app.getActiveVisibleTopics();
    var favItems = app.getFavoriteItems ? app.getFavoriteItems() : [];
    if (favItems.length > 0) {
      var favCard = document.createElement('button');
      favCard.type = 'button';
      favCard.className = 'tv-card tv-focusable';
      favCard.style.setProperty('--tp-color', '#E11D48');
      favCard.style.setProperty('--tp-top', '#FFF1F2');
      favCard.style.setProperty('--tp-bot', '#FFE4E6');
      favCard.innerHTML =
        '<span class="tv-card-icon">❤️</span>' +
        '<span class="tv-card-title">Bé thích nhất</span>' +
        '<span class="tv-card-sub">Bộ sưu tập thả tim</span>' +
        '<span class="tv-card-pill" style="background:#E11D48;">' + favItems.length + ' thẻ</span>';
      favCard.onclick = function() { startSlideWithItems(favItems, null); };
      grid.appendChild(favCard);
    }

    visTopics.forEach(function(t) {
      var itemsCnt = t.totalItemsCount || S.items.filter(function(x) { return x.topicId === t.id; }).length;
      var grpCnt = t.totalGroupsCount || S.groups.filter(function(g) { return g.topicId === t.id; }).length;

      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'tv-card tv-focusable' + (t.isLocked ? ' is-vip-locked' : '');
      card.style.setProperty('--tp-color', t.primaryColor || '#38BDF8');
      card.style.setProperty('--tp-top', t.bgColorTop || '#FFFFFF');
      card.style.setProperty('--tp-bot', t.bgColorBottom || '#E0F2FE');

      card.innerHTML =
        (t.isLocked ? '<span class="vip-lock-ribbon" style="font-size:12px;padding:3px 10px;">🔒 VIP · Thử 3 thẻ</span>' : '') +
        '<span class="tv-card-icon">' + (t.icon || '📁') + '</span>' +
        '<span class="tv-card-title"></span>' +
        (t.nameEN ? '<span class="tv-card-sub"></span>' : '') +
        '<span class="tv-card-pill">' + grpCnt + ' nhóm · ' + itemsCnt + ' thẻ</span>';
      card.querySelector('.tv-card-title').textContent = t.nameVN;
      if (t.nameEN) card.querySelector('.tv-card-sub').textContent = t.nameEN;

      card.onclick = function() {
        app.unlockAudio();
        if (t.isLocked) openVipModal(t);
        else openTvGroupsForTopic(t);
      };
      grid.appendChild(card);
    });
  }

  function openTvGroupsForTopic(topic) {
    var app = getApp();
    var S = getS();
    F.tvSelectedTopicId = topic.id;
    $('tvTopicsView').style.display = 'none';
    $('tvGroupsView').style.display = 'flex';
    $('tvGroupsHeading').textContent = (topic.icon ? topic.icon + ' ' : '') + topic.nameVN + ' — Chọn nhóm để chiếu';

    var grid = $('tvGroupsGrid');
    grid.innerHTML = '';

    var topicItems = S.items.filter(function(x) { return x.topicId === topic.id; });
    // Thẻ đầu tiên: Chiếu toàn bộ chủ đề ngay!
    var playAll = document.createElement('button');
    playAll.type = 'button';
    playAll.className = 'tv-card tv-play-all-card tv-focusable';
    playAll.innerHTML =
      '<span class="tv-card-icon">▶️</span>' +
      '<span class="tv-card-title">Chiếu tất cả</span>' +
      '<span class="tv-card-sub">' + topic.nameVN + '</span>' +
      '<span class="tv-card-pill" style="background:#16A34A;">' + topicItems.length + ' thẻ</span>';
    playAll.onclick = function() {
      startSlideWithItems(topicItems, topic.isLocked ? topic : null);
    };
    grid.appendChild(playAll);

    var groups = app.getPlayableGroupsForTopic(topic.id);
    groups.forEach(function(g) {
      var gItems = topicItems.filter(function(x) { return x.groupId === g.id; });
      if (!gItems.length) return;
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'tv-card tv-focusable';
      card.style.setProperty('--tp-color', topic.primaryColor || '#2563EB');
      card.style.setProperty('--tp-top', '#FFFFFF');
      card.style.setProperty('--tp-bot', '#F1F5F9');
      card.innerHTML =
        '<span class="tv-card-icon">' + (g.icon || '🏷️') + '</span>' +
        '<span class="tv-card-title"></span>' +
        (g.nameEN ? '<span class="tv-card-sub"></span>' : '') +
        '<span class="tv-card-pill">' + gItems.length + ' thẻ</span>';
      card.querySelector('.tv-card-title').textContent = g.nameVN;
      if (g.nameEN) card.querySelector('.tv-card-sub').textContent = g.nameEN;
      card.onclick = function() { startSlideWithItems(gItems, null); };
      grid.appendChild(card);
    });

    setTimeout(function() { playAll.focus(); }, 60);
  }

  function openTvSettingsModal() {
    var S = getS();
    $('tvsLangRow').querySelectorAll('.tv-opt-btn').forEach(function(b) { b.classList.toggle('active', b.dataset.val === S.slideLang); });
    $('tvsRepeatRow').querySelectorAll('.tv-opt-btn').forEach(function(b) { b.classList.toggle('active', Number(b.dataset.val) === S.slideRepeat); });
    $('tvsDelayRow').querySelectorAll('.tv-opt-btn').forEach(function(b) { b.classList.toggle('active', Number(b.dataset.val) === S.slideDelayMs); });
    $('tvsTimerRow').querySelectorAll('.tv-opt-btn').forEach(function(b) { b.classList.toggle('active', Number(b.dataset.val) === S.slideTimerMin); });
    syncTvSettingsToggles();
    $('tvSettingsModal').classList.add('open');
    setTimeout(function() {
      var f = $('tvSettingsModal').querySelector('.tv-focusable');
      if (f) f.focus();
    }, 60);
  }

  function syncTvSettingsToggles() {
    var S = getS();
    $('btnTvsOrder').textContent = S.slideShuffle ? '🎲 Ngẫu nhiên' : '🔁 Lần lượt';
    $('btnTvsOrder').classList.toggle('active', S.slideShuffle);
    $('btnTvsSfx').textContent = S.slideSfx ? '🔊 Kèm tiếng kêu' : '🔇 Tắt tiếng kêu';
    $('btnTvsSfx').classList.toggle('active', S.slideSfx);
    $('btnTvsLoop').textContent = S.slideLoop ? '♾️ Tự lặp lại' : '⏹️ Dừng khi hết';
    $('btnTvsLoop').classList.toggle('active', S.slideLoop);
  }

  // Điều hướng Remote Tivi (D-Pad ↑ ↓ ← →) mượt trên các nút .tv-focusable
  function moveSpatialFocus(containerEl, dir) {
    var nodes = Array.from(containerEl.querySelectorAll('.tv-focusable')).filter(function(el) {
      return el.offsetParent !== null && !el.disabled;
    });
    if (!nodes.length) return;
    var cur = document.activeElement;
    if (!cur || nodes.indexOf(cur) === -1) { nodes[0].focus(); return; }
    var cr = cur.getBoundingClientRect();
    var cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;

    var best = null, bestScore = Infinity;
    nodes.forEach(function(n) {
      if (n === cur) return;
      var r = n.getBoundingClientRect();
      var nx = r.left + r.width / 2, ny = r.top + r.height / 2;
      var dx = nx - cx, dy = ny - cy;
      if (dir === 'right' && dx <= 10) return;
      if (dir === 'left' && dx >= -10) return;
      if (dir === 'down' && dy <= 10) return;
      if (dir === 'up' && dy >= -10) return;
      var primary = (dir === 'left' || dir === 'right') ? Math.abs(dx) : Math.abs(dy);
      var cross = (dir === 'left' || dir === 'right') ? Math.abs(dy) : Math.abs(dx);
      var score = primary + cross * 2.4;
      if (score < bestScore) { bestScore = score; best = n; }
    });
    if (best) {
      best.focus();
      try { best.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
    }
  }

  // =========================================================================
  // 5. TRÌNH CHIẾU ĐIỆN ẢNH 16:9 (NỀN KÍN SẠCH SẼ — KHÔNG XUYÊN PHÍA SAU!)
  // =========================================================================
  function ensureDefaultSlideGroupsSelected() {
    var app = getApp(), S = getS();
    if (S.slideSelectedGroupIds.size > 0) return;
    var curT = app.getTopicById(S.activeTopicId);
    if (curT && !curT.isLocked) {
      if (S.activeGroupId && S.activeGroupId !== 'ALL') S.slideSelectedGroupIds.add(S.activeGroupId);
      else app.getPlayableGroupsForTopic(curT.id).forEach(function(g) { S.slideSelectedGroupIds.add(g.id); });
    }
    if (S.slideSelectedGroupIds.size === 0) {
      var vis = app.getActiveVisibleTopics().filter(function(t) { return !t.isLocked; });
      if (vis[0]) app.getPlayableGroupsForTopic(vis[0].id).forEach(function(g) { S.slideSelectedGroupIds.add(g.id); });
    }
  }

  function openSlideSetupModal() {
    var app = getApp(), S = getS();
    app.clearQuizTimers();
    app.stopAllSpeech();
    if (window.HLSeekGame) window.HLSeekGame.onLeaveSeekMode();
    if (S.slideActive) stopSlideTimersOnly();
    ensureDefaultSlideGroupsSelected();
    S.slideExpandedTopics.clear();

    $('ssLangSeg').querySelectorAll('.qs-seg-btn').forEach(function(b) { b.classList.toggle('active', b.dataset.val === S.slideLang); });
    $('ssRepeatSeg').querySelectorAll('.qs-seg-btn').forEach(function(b) { b.classList.toggle('active', Number(b.dataset.val) === S.slideRepeat); });
    $('ssDelaySeg').querySelectorAll('.qs-seg-btn').forEach(function(b) { b.classList.toggle('active', Number(b.dataset.val) === S.slideDelayMs); });
    $('ssTimerSeg').querySelectorAll('.qs-seg-btn').forEach(function(b) { b.classList.toggle('active', Number(b.dataset.val) === S.slideTimerMin); });
    syncSlideTogglePills();
    $('ssSearchInput').value = '';
    renderSlideSetupTree();
    $('slideSetupModal').classList.add('open');
  }

  function syncSlideTogglePills() {
    var S = getS();
    $('btnSsOrder').textContent = S.slideShuffle ? '🎲 Ngẫu nhiên' : '🔁 Lần lượt';
    $('btnSsOrder').classList.toggle('on', S.slideShuffle);
    $('btnSsSfx').textContent = S.slideSfx ? '🔊 Kèm tiếng kêu' : '🔇 Tắt tiếng kêu';
    $('btnSsSfx').classList.toggle('on', S.slideSfx);
    $('btnSsLoop').textContent = S.slideLoop ? '♾️ Tự lặp lại' : '⏹️ Dừng khi hết';
    $('btnSsLoop').classList.toggle('on', S.slideLoop);
  }

  function renderSlideSetupTree() {
    var app = getApp(), S = getS();
    var kw = $('ssSearchInput') ? $('ssSearchInput').value : '';
    app.renderAccordionTopicTree($('ssTreeBody'), S.slideSelectedGroupIds, S.slideExpandedTopics, kw, renderSlideSetupTree);
    var items = app.getItemsForSelectedGroups(S.slideSelectedGroupIds);
    var btn = $('btnStartSlide');
    btn.disabled = items.length < 1;
    btn.textContent = items.length > 0
      ? ('▶ BẮT ĐẦU CHIẾU (' + S.slideSelectedGroupIds.size + ' nhóm · ' + items.length + ' thẻ)')
      : '⚠️ Hãy tích chọn ít nhất 1 chủ đề hoặc nhóm';
  }

  function stopSlideTimersOnly() {
    var S = getS();
    S.slideRunToken++;
    clearTimeout(S.slideStepTimer); S.slideStepTimer = null;
    clearTimeout(S.slideHudTimer); S.slideHudTimer = null;
    clearInterval(S.slideClockInterval); S.slideClockInterval = null;
  }

  function clearSlideLockTimers() {
    clearTimeout(F.slideLockRevealTimer); F.slideLockRevealTimer = null;
    clearTimeout(F.slideLockHintTimer); F.slideLockHintTimer = null;
    clearTimeout(F.slideUnlockHoldTimer); F.slideUnlockHoldTimer = null;
    clearTimeout(F.slideRemoteOkTimer); F.slideRemoteOkTimer = null;
    F.slideUnlockHolding = false;
    F.slideRemoteOkCount = 0;
  }

  function resetSlideUnlockRingVisual() {
    var btn = $('btnSlideUnlock');
    var anc = $('slideUnlockAnchor');
    if (btn) btn.classList.remove('holding');
    if (anc) anc.classList.remove('holding');
  }

  function flashSlideLockIcon(showHintMsg) {
    if (!F.slideLocked) return;
    var shield = $('slideLockShield');
    var hint = $('slideUnlockHint');
    if (!shield) return;
    shield.classList.add('show-lock');
    clearTimeout(F.slideLockRevealTimer);
    F.slideLockRevealTimer = setTimeout(function() {
      if (F.slideLocked && !F.slideUnlockHolding) {
        shield.classList.remove('show-lock');
        if (hint) hint.classList.remove('show');
      }
    }, 2800);

    if (showHintMsg && hint) {
      hint.textContent = showHintMsg;
      hint.classList.add('show');
      clearTimeout(F.slideLockHintTimer);
      F.slideLockHintTimer = setTimeout(function() {
        if (!F.slideUnlockHolding) hint.classList.remove('show');
      }, 2200);
    }
  }

  function setSlideScreenLock(locked, silent) {
    var S = getS();
    var ov = $('slideStageOverlay');
    var shield = $('slideLockShield');
    var hint = $('slideUnlockHint');
    clearSlideLockTimers();
    resetSlideUnlockRingVisual();
    F.slideLocked = !!locked;

    if (ov) ov.classList.toggle('slide-screen-locked', F.slideLocked);
    if (shield) shield.classList.remove('show-lock');
    if (hint) hint.classList.remove('show');

    if (F.slideLocked) {
      clearTimeout(S.slideHudTimer);
      if (ov) ov.classList.add('hud-hidden');
      flashSlideLockIcon(F.tvLauncherOpen ? 'Bấm OK 3 lần để mở khóa' : 'Đã khóa · Giữ 1,5s để mở');
    } else if (S.slideActive) {
      wakeSlideHud();
      if (!silent) getApp().showToast('🔓 Đã mở khóa màn hình chiếu!');
    }
  }

  function startSlideUnlockHold() {
    if (!F.slideLocked || F.slideUnlockHolding) return;
    F.slideUnlockHolding = true;
    clearTimeout(F.slideLockRevealTimer);
    var btn = $('btnSlideUnlock');
    var anc = $('slideUnlockAnchor');
    var hint = $('slideUnlockHint');
    if (anc) anc.classList.add('holding');
    if (btn) {
      btn.classList.remove('holding', 'shake');
      void btn.offsetWidth;
      btn.classList.add('holding');
    }
    if (hint) {
      hint.textContent = 'Đang mở khóa...';
      hint.classList.add('show');
    }
    clearTimeout(F.slideUnlockHoldTimer);
    F.slideUnlockHoldTimer = setTimeout(function() {
      if (F.slideLocked && F.slideUnlockHolding) {
        setSlideScreenLock(false, false);
      }
    }, 1500);
  }

  function cancelSlideUnlockHold(wasQuickTap) {
    if (!F.slideUnlockHolding) return;
    F.slideUnlockHolding = false;
    clearTimeout(F.slideUnlockHoldTimer);
    F.slideUnlockHoldTimer = null;
    resetSlideUnlockRingVisual();
    if (F.slideLocked) {
      var btn = $('btnSlideUnlock');
      if (wasQuickTap && btn) {
        btn.classList.remove('shake');
        void btn.offsetWidth;
        btn.classList.add('shake');
      }
      flashSlideLockIcon('Giữ 1,5s để mở khóa');
    }
  }

  function wakeSlideHud() {
    var S = getS(), ov = $('slideStageOverlay');
    if (!ov.classList.contains('open')) return;
    if (F.slideLocked) {
      flashSlideLockIcon('');
      return;
    }
    ov.classList.remove('hud-hidden');
    clearTimeout(S.slideHudTimer);
    if (!S.slidePaused) {
      S.slideHudTimer = setTimeout(function() {
        if (S.slideActive && !S.slidePaused) ov.classList.add('hud-hidden');
      }, 3200);
    }
  }

  function startSlideClock(minutes) {
    var S = getS();
    clearInterval(S.slideClockInterval); S.slideClockInterval = null;
    var pill = $('slideTimerPill');
    if (!minutes || minutes <= 0) { S.slideEndAt = 0; pill.style.display = 'none'; return; }
    S.slideEndAt = Date.now() + minutes * 60000;
    pill.style.display = 'inline-block';
    var tickClock = function() {
      if (!S.slideActive) return;
      var rem = Math.max(0, S.slideEndAt - Date.now());
      var secTotal = Math.ceil(rem / 1000);
      var mm = Math.floor(secTotal / 60), ss = secTotal % 60;
      pill.textContent = '⏱️ ' + mm + ':' + (ss < 10 ? '0' + ss : ss);
      if (rem <= 0) {
        S.slidePaused = true;
        stopSlideTimersOnly();
        getApp().stopAllSpeech();
        $('btnSlidePlayPause').textContent = '▶️';
        $('slideStageOverlay').classList.remove('hud-hidden');
        if (F.slideLocked) setSlideScreenLock(false, true);
        $('slideRestOverlay').classList.add('open');
      }
    };
    tickClock();
    S.slideClockInterval = setInterval(tickClock, 1000);
  }

  function startSlideWithItems(rawItems, demoLockedTopic) {
    var app = getApp(), S = getS();
    if (!rawItems || !rawItems.length) { app.showToast('Không có thẻ nào để chiếu!'); return; }
    app.unlockAudio();
    $('slideSetupModal').classList.remove('open');
    $('slideRestOverlay').classList.remove('open');
    $('tvSettingsModal').classList.remove('open');

    var neededTopics = Array.from(new Set(rawItems.map(function(x) { return x.topicId; })));
    app.showLoader('Đang chuẩn bị trình chiếu ' + rawItems.length + ' thẻ...');

    app.ensureTopicsSvgsLoaded(neededTopics, false).then(function() {
      app.hideLoader();
      S.slidePlaylist = (S.slideShuffle && !demoLockedTopic) ? app.shuffleArr(rawItems) : rawItems.slice();
      S.slideDemoLockedTopic = demoLockedTopic || null;
      S.slideIndex = 0;
      setSlideScreenLock(false, true);
      S.slideActive = true;
      S.slidePaused = false;
      $('btnSlidePlayPause').textContent = '⏸️';

      $('btnModeLearn').classList.remove('active');
      $('btnModeQuiz').classList.remove('active');
      $('btnModeSlide').classList.add('active');

      // ẨN HOÀN TOÀN GIAO DIỆN PHÍA SAU -> HẾT 100% LỖI NHÌN XUYÊN NỀN!
      document.body.classList.add('slide-playing');
      $('slideStageOverlay').classList.add('open');
      app.requestScreenWakeLock();
      app.enableFsHistoryGuard();
      startSlideClock(S.slideTimerMin);
      wakeSlideHud();
      playSlideAt(0);
    });
  }

  function playSlideAt(index) {
    var app = getApp(), S = getS();
    if (!S.slideActive || !S.slidePlaylist.length) return;
    if (index < 0) index = S.slidePlaylist.length - 1;
    if (index >= S.slidePlaylist.length) {
      if (S.slideDemoLockedTopic) {
        var lockedT = S.slideDemoLockedTopic;
        closeSlidePlayer();
        openVipModal(lockedT, true);
        return;
      }
      if (S.slideLoop) {
        if (S.slideShuffle) S.slidePlaylist = app.shuffleArr(S.slidePlaylist);
        index = 0;
      } else {
        S.slidePaused = true;
        $('btnSlidePlayPause').textContent = '▶️';
        $('slideStateLine').textContent = '🎉 Đã chiếu hết danh sách!';
        wakeSlideHud();
        return;
      }
    }

    S.slideIndex = index;
    S.slideRunToken++;
    var myRun = S.slideRunToken;
    clearTimeout(S.slideStepTimer);
    app.stopAllSpeech();

    var item = S.slidePlaylist[index];
    var topic = app.getTopicById(item.topicId);
    var grp = app.getGroupById(item.groupId);
    app.applyTopicTheme(topic);
    app.applyCardColor(item);

    $('slideCounterPill').textContent = (index + 1) + ' / ' + S.slidePlaylist.length + (S.slideDemoLockedTopic ? ' (Thử VIP)' : '');
    $('slideTopicPill').textContent = ((topic && topic.icon) ? topic.icon + ' ' : '') +
      (topic ? topic.nameVN : '') + (grp ? (' · ' + grp.nameVN) : '');
    $('slideProgressFill').style.width = Math.round(((index + 1) / S.slidePlaylist.length) * 100) + '%';

    var vn = item.nameVN || '', en = item.nameEN || '';
    if (S.slideLang === 'vi') {
      $('slideTitleVN').textContent = vn || en;
      $('slideTitleEN').style.display = 'none';
    } else if (S.slideLang === 'en') {
      $('slideTitleVN').textContent = en || vn;
      $('slideTitleEN').style.display = 'none';
    } else {
      $('slideTitleVN').textContent = vn;
      if (en) { $('slideTitleEN').textContent = en; $('slideTitleEN').style.display = 'block'; }
      else $('slideTitleEN').style.display = 'none';
    }

    var vis = $('slideVisual');
    app.renderVisualInto(vis, item, false, index % app.FONT_STYLES.length);
    vis.classList.remove('slide-enter'); void vis.offsetWidth; vis.classList.add('slide-enter');

    if (S.slidePaused) { $('slideStateLine').textContent = '⏸️ Đang tạm dừng — bấm ▶ để phát tiếp'; return; }

    var startSpeakCycle = function() {
      if (myRun !== S.slideRunToken || !S.slideActive || S.slidePaused) return;
      $('slideStateLine').textContent = S.slideRepeat === 2 ? '🔊 Đang đọc lần 1...' : '🔊 Đang đọc...';
      app.speakItemByLangMode(item, S.slideLang, function() {
        if (myRun !== S.slideRunToken || !S.slideActive || S.slidePaused) return;
        if (S.slideRepeat >= 2) {
          $('slideStateLine').textContent = '👂 Bé nhắc lại nào...';
          S.slideStepTimer = setTimeout(function() {
            if (myRun !== S.slideRunToken || !S.slideActive || S.slidePaused) return;
            $('slideStateLine').textContent = '🔁 Đọc nhắc lại lần 2...';
            app.speakItemByLangMode(item, S.slideLang, function() {
              if (myRun !== S.slideRunToken || !S.slideActive || S.slidePaused) return;
              $('slideStateLine').textContent = '✨ Sắp sang thẻ tiếp theo...';
              S.slideStepTimer = setTimeout(function() {
                if (myRun === S.slideRunToken && S.slideActive && !S.slidePaused) playSlideAt(S.slideIndex + 1);
              }, S.slideDelayMs);
            });
          }, 1200);
        } else {
          $('slideStateLine').textContent = '✨ Sắp sang thẻ tiếp theo...';
          S.slideStepTimer = setTimeout(function() {
            if (myRun === S.slideRunToken && S.slideActive && !S.slidePaused) playSlideAt(S.slideIndex + 1);
          }, S.slideDelayMs);
        }
      });
    };

    if (S.slideSfx && (item.sfx || item.audioUrl)) {
      $('slideStateLine').textContent = '🎵 Nghe tiếng đặc trưng...';
      app.playItemSound(item);
      S.slideStepTimer = setTimeout(startSpeakCycle, 550);
    } else {
      S.slideStepTimer = setTimeout(startSpeakCycle, 160);
    }
  }

  function toggleSlidePlayPause() {
    var app = getApp(), S = getS();
    if (!S.slideActive) return;
    app.unlockAudio();
    S.slidePaused = !S.slidePaused;
    $('btnSlidePlayPause').textContent = S.slidePaused ? '▶️' : '⏸️';
    if (S.slidePaused) {
      S.slideRunToken++; clearTimeout(S.slideStepTimer); app.stopAllSpeech();
      $('slideStateLine').textContent = '⏸️ Đang tạm dừng';
      wakeSlideHud();
    } else {
      wakeSlideHud();
      playSlideAt(S.slideIndex);
    }
  }

  function closeSlidePlayer() {
    var app = getApp(), S = getS();
    setSlideScreenLock(false, true);
    S.slideActive = false;
    S.slidePaused = false;
    S.slideDemoLockedTopic = null;
    stopSlideTimersOnly();
    app.stopAllSpeech();
    document.body.classList.remove('slide-playing');
    $('slideRestOverlay').classList.remove('open');
    $('slideStageOverlay').classList.remove('open', 'hud-hidden');
    if (!app.isShieldActive()) app.releaseScreenWakeLock();

    if (F.tvLauncherOpen) {
      var targetGrid = $('tvGroupsView').style.display !== 'none' ? $('tvGroupsGrid') : $('tvTopicsGrid');
      setTimeout(function() {
        var f = targetGrid.querySelector('.tv-focusable');
        if (f) f.focus();
      }, 60);
      return;
    }

    $('btnModeSlide').classList.remove('active');
    $('btnModeLearn').classList.toggle('active', S.mode === 'learn');
    $('btnModeQuiz').classList.toggle('active', S.mode === 'quiz');
    if (S.mode === 'learn') {
      app.applyTopicTheme(app.getTopicById(S.activeTopicId));
      if (S.currentItem) app.applyCardColor(S.currentItem);
    }
  }

  // =========================================================================
  // 6. KEYBOARD / REMOTE TV ROUTING & EVENT BINDINGS
  // =========================================================================
  function handleKeydown(e) {
    var app = getApp(), S = getS();
    if (S.slideActive) {
      if (F.slideLocked) {
        e.preventDefault();
        if (e.key === 'Enter' || e.code === 'Space') {
          F.slideRemoteOkCount++;
          clearTimeout(F.slideRemoteOkTimer);
          if (F.slideRemoteOkCount >= 3) {
            setSlideScreenLock(false, false);
            return true;
          }
          flashSlideLockIcon('Bấm OK thêm ' + (3 - F.slideRemoteOkCount) + ' lần để mở');
          F.slideRemoteOkTimer = setTimeout(function() { F.slideRemoteOkCount = 0; }, 1800);
        } else {
          flashSlideLockIcon(F.tvLauncherOpen ? 'Đang khóa · Bấm OK 3 lần để mở' : 'Đang khóa · Giữ ổ khóa góc phải 1,5s');
        }
        return true;
      }
      wakeSlideHud();
      if (e.key === 'ArrowRight' || e.key === 'MediaTrackNext') { e.preventDefault(); playSlideAt(S.slideIndex + 1); return true; }
      if (e.key === 'ArrowLeft' || e.key === 'MediaTrackPrevious') { e.preventDefault(); playSlideAt(S.slideIndex - 1); return true; }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        var cur = S.slidePlaylist[S.slideIndex];
        if (cur) app.speakItemByLangMode(cur, S.slideLang);
        return true;
      }
      if (e.code === 'Space' || e.key === 'MediaPlayPause' || (e.key === 'Enter' && !e.target.closest('button'))) {
        e.preventDefault(); toggleSlidePlayPause(); return true;
      }
      if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); closeSlidePlayer(); return true; }
      return true;
    }

    if ($('tvSettingsModal').classList.contains('open')) {
      if (e.key === 'ArrowRight') { e.preventDefault(); moveSpatialFocus($('tvSettingsModal'), 'right'); return true; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); moveSpatialFocus($('tvSettingsModal'), 'left'); return true; }
      if (e.key === 'ArrowDown') { e.preventDefault(); moveSpatialFocus($('tvSettingsModal'), 'down'); return true; }
      if (e.key === 'ArrowUp') { e.preventDefault(); moveSpatialFocus($('tvSettingsModal'), 'up'); return true; }
      if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); $('tvSettingsModal').classList.remove('open'); return true; }
      return false;
    }

    if (F.tvLauncherOpen && !$('adminScreen').classList.contains('open') && !$('parentTimeModal').classList.contains('open') && !$('parentPwdModal').classList.contains('open')) {
      if (e.key === 'ArrowRight') { e.preventDefault(); moveSpatialFocus($('tvLauncherScreen'), 'right'); return true; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); moveSpatialFocus($('tvLauncherScreen'), 'left'); return true; }
      if (e.key === 'ArrowDown') { e.preventDefault(); moveSpatialFocus($('tvLauncherScreen'), 'down'); return true; }
      if (e.key === 'ArrowUp') { e.preventDefault(); moveSpatialFocus($('tvLauncherScreen'), 'up'); return true; }
      if ((e.key === 'Escape' || e.key === 'Backspace') && $('tvGroupsView').style.display !== 'none') {
        e.preventDefault();
        $('btnTvBackTopics').click();
        return true;
      }
    }
    return false;
  }

  function handleBackPopstate() {
    var S = getS();
    if (S.slideActive) {
      if (F.slideLocked) {
        flashSlideLockIcon('Đang khóa · Giữ 1,5s để mở');
        return true;
      }
      closeSlidePlayer();
      return true;
    }
    if (F.tvLauncherOpen && $('tvGroupsView').style.display !== 'none') {
      $('btnTvBackTopics').click();
      return true;
    }
    return false;
  }

  function bindFeatureEvents() {
    // VIP Unlock Modal
    $('btnCloseVipModal').onclick = function() { $('vipLockModal').classList.remove('open'); };
    $('btnVipClose2').onclick = function() { $('vipLockModal').classList.remove('open'); };
    $('vipLockModal').onclick = function(e) { if (e.target === $('vipLockModal')) $('vipLockModal').classList.remove('open'); };
    $('btnVipTryDemo').onclick = function() {
      var topic = F.vipModalTopic;
      $('vipLockModal').classList.remove('open');
      if (!topic) return;
      var app = getApp(), S = getS();
      if (F.tvLauncherOpen) {
        var demoItems = S.items.filter(function(x) { return x.topicId === topic.id; });
        startSlideWithItems(demoItems, topic);
      } else {
        $('quizSetupModal').classList.remove('open');
        $('slideSetupModal').classList.remove('open');
        if (S.mode !== 'learn') app.switchMode('learn', false);
        app.selectLearnTopic(topic.id);
      }
    };

    // Badges Modal & Celebration Popup
    $('btnCloseBadges').onclick = function() { $('badgesModal').classList.remove('open'); };
    $('badgesModal').onclick = function(e) { if (e.target === $('badgesModal')) $('badgesModal').classList.remove('open'); };
    $('btnCloseBadgePopup').onclick = function() { $('badgeUnlockPopup').classList.remove('open'); };

    // TV Launcher buttons
    $('btnTvOpenSettings').onclick = openTvSettingsModal;
    $('btnTvOpenBadges').onclick = openBadgesModal;
    $('btnTvFullscreen').onclick = function() { $('btnFullscreen').click(); };
    $('btnTvOpenAdmin').onclick = function() { if (window.HLAdmin) window.HLAdmin.open(); };
    $('btnTvSwitchDevice').onclick = function() {
      closeTvLauncher();
      $('devicePickScreen').style.display = 'flex';
    };
    $('btnTvBackTopics').onclick = function() {
      $('tvGroupsView').style.display = 'none';
      $('tvTopicsView').style.display = 'flex';
      setTimeout(function() {
        var f = $('tvTopicsGrid').querySelector('.tv-focusable');
        if (f) f.focus();
      }, 40);
    };

    // TV Settings Modal
    $('btnCloseTvSettings').onclick = function() { $('tvSettingsModal').classList.remove('open'); };
    $('btnTvsDone').onclick = function() { $('tvSettingsModal').classList.remove('open'); };
    $('tvsLangRow').addEventListener('click', function(e) {
      var b = e.target.closest('.tv-opt-btn'); if (!b) return;
      getS().slideLang = b.dataset.val;
      getApp().saveLocalLangPrefs(false);
      $('tvsLangRow').querySelectorAll('.tv-opt-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
    });
    $('tvsRepeatRow').addEventListener('click', function(e) {
      var b = e.target.closest('.tv-opt-btn'); if (!b) return;
      getS().slideRepeat = Number(b.dataset.val) || 1;
      $('tvsRepeatRow').querySelectorAll('.tv-opt-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
    });
    $('tvsDelayRow').addEventListener('click', function(e) {
      var b = e.target.closest('.tv-opt-btn'); if (!b) return;
      getS().slideDelayMs = Number(b.dataset.val) || 3000;
      $('tvsDelayRow').querySelectorAll('.tv-opt-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
    });
    $('tvsTimerRow').addEventListener('click', function(e) {
      var b = e.target.closest('.tv-opt-btn'); if (!b) return;
      getS().slideTimerMin = Number(b.dataset.val) || 0;
      $('tvsTimerRow').querySelectorAll('.tv-opt-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
    });
    $('btnTvsOrder').onclick = function() { getS().slideShuffle = !getS().slideShuffle; syncTvSettingsToggles(); };
    $('btnTvsSfx').onclick = function() { getS().slideSfx = !getS().slideSfx; syncTvSettingsToggles(); };
    $('btnTvsLoop').onclick = function() { getS().slideLoop = !getS().slideLoop; syncTvSettingsToggles(); };
    $('btnTvsParentTime').onclick = function() { $('tvSettingsModal').classList.remove('open'); openParentTimeModal(); };
    $('btnTvsLogout').onclick = function() { $('tvSettingsModal').classList.remove('open'); $('btnLogout').click(); };

    // Phone/iPad Slide Setup Modal
    $('btnCloseSlideSetup').onclick = function() {
      $('slideSetupModal').classList.remove('open');
      if (getS().slideActive) wakeSlideHud();
    };
    $('slideSetupModal').onclick = function(e) { if (e.target === $('slideSetupModal')) $('slideSetupModal').classList.remove('open'); };
    $('ssLangSeg').addEventListener('click', function(e) {
      var b = e.target.closest('.qs-seg-btn'); if (!b) return;
      getS().slideLang = b.dataset.val;
      getApp().saveLocalLangPrefs(false);
      $('ssLangSeg').querySelectorAll('.qs-seg-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
    });
    $('ssRepeatSeg').addEventListener('click', function(e) {
      var b = e.target.closest('.qs-seg-btn'); if (!b) return;
      getS().slideRepeat = Number(b.dataset.val) || 1;
      $('ssRepeatSeg').querySelectorAll('.qs-seg-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
    });
    $('ssDelaySeg').addEventListener('click', function(e) {
      var b = e.target.closest('.qs-seg-btn'); if (!b) return;
      getS().slideDelayMs = Number(b.dataset.val) || 3000;
      $('ssDelaySeg').querySelectorAll('.qs-seg-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
    });
    $('ssTimerSeg').addEventListener('click', function(e) {
      var b = e.target.closest('.qs-seg-btn'); if (!b) return;
      getS().slideTimerMin = Number(b.dataset.val) || 0;
      $('ssTimerSeg').querySelectorAll('.qs-seg-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
    });
    $('btnSsOrder').onclick = function() { getS().slideShuffle = !getS().slideShuffle; syncSlideTogglePills(); };
    $('btnSsSfx').onclick = function() { getS().slideSfx = !getS().slideSfx; syncSlideTogglePills(); };
    $('btnSsLoop').onclick = function() { getS().slideLoop = !getS().slideLoop; syncSlideTogglePills(); };
    $('ssSearchInput').oninput = renderSlideSetupTree;
    $('btnSsSelectAll').onclick = function() {
      var app = getApp(), S = getS();
      app.getActiveVisibleTopics().filter(function(t) { return !t.isLocked; }).forEach(function(t) {
        app.getPlayableGroupsForTopic(t.id).forEach(function(g) { S.slideSelectedGroupIds.add(g.id); });
      });
      renderSlideSetupTree();
    };
    $('btnSsClearAll').onclick = function() { getS().slideSelectedGroupIds.clear(); renderSlideSetupTree(); };
    $('btnStartSlide').onclick = function() {
      var app = getApp(), S = getS();
      var raw = app.getItemsForSelectedGroups(S.slideSelectedGroupIds);
      startSlideWithItems(raw, null);
    };

    // Cinema Slide HUD controls & Kid-Proof Corner Screen Lock
    $('slideCinemaStage').addEventListener('pointerdown', function() { wakeSlideHud(); });
    $('btnSlideLock').onclick = function() {
      getApp().unlockAudio();
      setSlideScreenLock(true, false);
    };

    var lockShield = $('slideLockShield');
    lockShield.addEventListener('pointerdown', function(e) {
      if (!F.slideLocked) return;
      if (e.target.closest('#btnSlideUnlock')) return;
      e.preventDefault();
      e.stopPropagation();
      flashSlideLockIcon('');
    });
    lockShield.addEventListener('touchstart', function(e) {
      if (!F.slideLocked) return;
      if (!e.target.closest('#btnSlideUnlock')) e.preventDefault();
    }, { passive: false });
    lockShield.addEventListener('touchmove', function(e) {
      if (F.slideLocked) e.preventDefault();
    }, { passive: false });
    lockShield.addEventListener('contextmenu', function(e) {
      if (F.slideLocked) e.preventDefault();
    });

    var unlockBtn = $('btnSlideUnlock');
    unlockBtn.addEventListener('pointerdown', function(e) {
      if (!F.slideLocked) return;
      e.preventDefault();
      e.stopPropagation();
      startSlideUnlockHold();
    });
    unlockBtn.addEventListener('pointerup', function(e) {
      if (!F.slideLocked) return;
      e.preventDefault();
      e.stopPropagation();
      cancelSlideUnlockHold(true);
    });
    unlockBtn.addEventListener('pointercancel', function() { cancelSlideUnlockHold(false); });
    unlockBtn.addEventListener('pointerleave', function() { cancelSlideUnlockHold(false); });
    unlockBtn.addEventListener('contextmenu', function(e) { e.preventDefault(); });
    $('btnSlidePrev').onclick = function() { getApp().unlockAudio(); wakeSlideHud(); playSlideAt(getS().slideIndex - 1); };
    $('btnSlideNext').onclick = function() { getApp().unlockAudio(); wakeSlideHud(); playSlideAt(getS().slideIndex + 1); };
    $('btnSlideReplay').onclick = function() {
      var app = getApp(), S = getS();
      app.unlockAudio(); wakeSlideHud();
      var cur = S.slidePlaylist[S.slideIndex];
      if (cur) app.speakItemByLangMode(cur, S.slideLang);
    };
    $('btnSlidePlayPause').onclick = toggleSlidePlayPause;
    $('btnSlideChangeList').onclick = function() {
      if (F.tvLauncherOpen) openTvSettingsModal();
      else openSlideSetupModal();
    };
    $('btnSlideFullscreen').onclick = function() { $('btnFullscreen').click(); wakeSlideHud(); };
    $('btnSlideExit').onclick = closeSlidePlayer;
    $('btnSlideAdd10m').onclick = function() {
      getApp().unlockAudio();
      $('slideRestOverlay').classList.remove('open');
      getS().slidePaused = false;
      $('btnSlidePlayPause').textContent = '⏸️';
      startSlideClock(10);
      wakeSlideHud();
      playSlideAt(getS().slideIndex);
    };
    $('btnSlideRestExit').onclick = closeSlidePlayer;

    // Parental Time Limit & Bedtime Modals
    $('btnOpenParentTimeModal').onclick = function() {
      $('settingsModal').classList.remove('open');
      openParentTimeModal();
    };
    $('btnCloseParentTimeModal').onclick = function() { $('parentTimeModal').classList.remove('open'); };
    $('btnCancelParentTime').onclick = function() { $('parentTimeModal').classList.remove('open'); };
    $('ptLimitPresets').addEventListener('click', function(e) {
      var b = e.target.closest('button[data-min]');
      if (b) $('ptDailyMinutes').value = b.dataset.min;
    });
    $('ptBedtimeEnabled').onchange = function() {
      $('ptBedtimeInputs').style.display = $('ptBedtimeEnabled').checked ? 'grid' : 'none';
    };
    $('btnSaveParentTime').onclick = function() {
      var app = getApp(), S = getS();
      var pwd = $('ptConfirmPassword').value;
      if (!pwd) {
        $('ptErrorBox').textContent = 'Vui lòng nhập mật khẩu tài khoản để xác nhận!';
        $('ptErrorBox').style.display = 'block';
        return;
      }
      $('ptErrorBox').style.display = 'none';
      var mins = Math.max(0, Math.round(Number($('ptDailyMinutes').value) || 0));
      var bed = $('ptBedtimeEnabled').checked ? ($('ptBedStart').value + '-' + $('ptBedEnd').value) : '';

      app.showLoader('Đang xác thực mật khẩu & lưu...');
      google.script.run
        .withSuccessHandler(function(res) {
          app.hideLoader();
          if (res && res.ok) {
            S.user = res.user;
            F.warned2Min = false;
            $('parentTimeModal').classList.remove('open');
            refreshTimeSettingsSummary();
            checkTimeRestrictionsNow();
            app.showToast('✅ ' + res.message);
          } else {
            $('ptErrorBox').textContent = (res && res.error) || 'Lỗi xác thực!';
            $('ptErrorBox').style.display = 'block';
          }
        })
        .withFailureHandler(function(err) {
          app.hideLoader();
          $('ptErrorBox').textContent = 'Lỗi kết nối: ' + err.message;
          $('ptErrorBox').style.display = 'block';
        })
        .apiSaveParentalTimeSettings(S.auth, {
          password: pwd, dailyLimitMinutes: mins, bedtimeRange: bed
        });
    };

    // Parent Password Unlock (+15m bonus today)
    $('btnUnlockExtraTime').onclick = function() {
      $('ppInputPassword').value = '';
      $('ppErrorBox').style.display = 'none';
      $('parentPwdModal').classList.add('open');
      setTimeout(function() { $('ppInputPassword').focus(); }, 60);
    };
    $('btnCloseParentPwdModal').onclick = function() { $('parentPwdModal').classList.remove('open'); };
    $('btnCancelParentPwd').onclick = function() { $('parentPwdModal').classList.remove('open'); };
    $('btnConfirmParentPwd').onclick = function() {
      var app = getApp(), S = getS();
      var pwd = $('ppInputPassword').value;
      if (!pwd) {
        $('ppErrorBox').textContent = 'Vui lòng nhập mật khẩu tài khoản!';
        $('ppErrorBox').style.display = 'block';
        return;
      }
      $('ppErrorBox').style.display = 'none';
      app.showLoader('Đang xác thực mật khẩu phụ huynh...');
      google.script.run
        .withSuccessHandler(function(res) {
          app.hideLoader();
          if (res && res.ok) {
            F.bonusMinutesToday += 15;
            F.bedtimeBypassUntil = Date.now() + 15 * 60000;
            F.warned2Min = false;
            saveLocalTimeStorage();
            $('parentPwdModal').classList.remove('open');
            $('timeLockOverlay').classList.remove('open');
            F.isTimeLocked = false;
            updateDailyTimeBadges();
            app.showToast('🔓 Đã mở thêm 15 phút chơi cho bé!');
          } else {
            $('ppErrorBox').textContent = (res && res.error) || 'Mật khẩu không chính xác!';
            $('ppErrorBox').style.display = 'block';
          }
        })
        .withFailureHandler(function(err) {
          app.hideLoader();
          $('ppErrorBox').textContent = 'Lỗi kết nối: ' + err.message;
          $('ppErrorBox').style.display = 'block';
        })
        .apiVerifyParentPassword(S.auth, pwd);
    };
  }

  function onUserHydrated() {
    updateBadgesCountUI();
    startDailyTimeTracker();
  }

  function onLogoutCleanup() {
    clearInterval(F.timeTickInterval);
    F.timeTickInterval = null;
    if (getS().slideActive) closeSlidePlayer();
    closeTvLauncher();
    $('timeLockOverlay').classList.remove('open');
    F.isTimeLocked = false;
  }

  document.addEventListener('DOMContentLoaded', bindFeatureEvents);

  return {
    openVipModal: openVipModal,
    openBadgesModal: openBadgesModal,
    updateBadgesCountUI: updateBadgesCountUI,
    checkBadgeUnlock: checkBadgeUnlock,
    openTvLauncher: openTvLauncher,
    closeTvLauncher: closeTvLauncher,
    openSlideSetupModal: openSlideSetupModal,
    closeSlidePlayer: closeSlidePlayer,
    refreshTimeSettingsSummary: refreshTimeSettingsSummary,
    handleKeydown: handleKeydown,
    handleBackPopstate: handleBackPopstate,
    onUserHydrated: onUserHydrated,
    onLogoutCleanup: onLogoutCleanup
  };
})();
