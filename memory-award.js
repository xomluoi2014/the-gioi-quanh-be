/**
 * ============================================================================
 * MODULE MỞ RỘNG V11 — LẬT HÌNH TÌM CẶP, CÚP CHIẾN THẮNG & BẢNG VÀNG KHEN THƯỞNG
 * (memory-award.js · 100% Client-Side trên GitHub Pages, 0 tốn tải Google Sheets)
 * ============================================================================
 */
window.HLMemoryAward = (function() {
  var $ = function(id) { return document.getElementById(id); };
  var getApp = function() { return window.HLApp; };
  var getS = function() { return window.HLApp.state; };

  var M = {
    cards: [],
    flippedIdx: [],
    matchedCount: 0,
    totalPairs: 3,
    lockBoard: false,
    mismatchTimer: null,
    loadToken: 0,
    startedOnce: false,
    victoryOnReplay: null,
    victoryAutoTimer: null,
    victoryBaseLabel: '▶ Chơi vòng mới ngay'
  };

  var LS_MEM_PREFS_KEY = 'hl_gas_mem_prefs_v1';

  function saveMemPrefs() {
    var S = getS();
    if (!S.user || !S.user.userId) return;
    try {
      localStorage.setItem(LS_MEM_PREFS_KEY + '_' + S.user.userId, JSON.stringify({
        pairs: M.totalPairs
      }));
    } catch (e) {}
  }

  function loadMemPrefs() {
    var S = getS();
    M.totalPairs = 3;
    if (!S.user || !S.user.userId) return;
    try {
      var raw = localStorage.getItem(LS_MEM_PREFS_KEY + '_' + S.user.userId);
      if (raw) {
        var obj = JSON.parse(raw);
        if ([2, 3, 6].indexOf(Number(obj.pairs)) !== -1) M.totalPairs = Number(obj.pairs);
      }
    } catch (e) {}
  }

  function ensureDefaultMemoryGroupsSelected() {
    var app = getApp(), S = getS();
    if (!S.memorySelectedGroupIds) S.memorySelectedGroupIds = new Set();
    if (!S.memoryExpandedTopics) S.memoryExpandedTopics = new Set();
    if (S.memorySelectedGroupIds.size > 0) return;
    var vis = app.getActiveVisibleTopics().filter(function(t) { return !t.isLocked; });
    vis.slice(0, 2).forEach(function(t) {
      app.getPlayableGroupsForTopic(t.id).forEach(function(g) {
        S.memorySelectedGroupIds.add(g.id);
      });
    });
  }

  function clearMemoryTimers() {
    clearTimeout(M.mismatchTimer);
    M.mismatchTimer = null;
    M.lockBoard = false;
  }

  function getMemoryPool() {
    var app = getApp(), S = getS();
    ensureDefaultMemoryGroupsSelected();
    var raw = app.getItemsForSelectedGroups(S.memorySelectedGroupIds);
    // Loại trùng tên để tránh 2 hình khác ID nhưng giống hệt nhau gây nhầm cho bé
    var seenNames = {};
    var unique = [];
    raw.forEach(function(it) {
      var key = String(it.nameVN || it.id).trim().toLowerCase();
      if (!seenNames[key]) {
        seenNames[key] = true;
        unique.push(it);
      }
    });
    return unique;
  }

  function renderMemorySetupTree() {
    var app = getApp(), S = getS();
    var kw = $('msSearchInput') ? $('msSearchInput').value : '';
    app.renderAccordionTopicTree($('msTreeBody'), S.memorySelectedGroupIds, S.memoryExpandedTopics, kw, renderMemorySetupTree);
    var pool = getMemoryPool();
    var btn = $('btnStartMemoryFromSetup');
    btn.disabled = pool.length < 2;
    btn.textContent = pool.length >= 2
      ? ('▶ BẮT ĐẦU LẬT THẺ (' + M.totalPairs + ' cặp · ' + pool.length + ' hình)')
      : '⚠️ Cần chọn ít nhất 2 hình trở lên';
  }

  function openMemorySetupModal() {
    var app = getApp(), S = getS();
    app.clearQuizTimers();
    app.stopAllSpeech();
    clearMemoryTimers();
    ensureDefaultMemoryGroupsSelected();
    S.memoryExpandedTopics.clear();

    $('msPairsSeg').querySelectorAll('.qs-seg-btn').forEach(function(b) {
      b.classList.toggle('active', Number(b.dataset.val) === M.totalPairs);
    });
    if ($('msSearchInput')) $('msSearchInput').value = '';
    renderMemorySetupTree();
    $('memorySetupModal').classList.add('open');
  }

  function updateMemoryStatsUI() {
    var S = getS();
    var labelMap = { 2: '2×2 (2 cặp)', 3: '2×3 (3 cặp)', 6: '3×4 (6 cặp)' };
    var sumEl = $('memorySummaryText');
    if (sumEl) {
      sumEl.textContent = '🃏 Lật hình · ' + (labelMap[M.totalPairs] || (M.totalPairs + ' cặp')) + ' (Bấm để đổi)';
    }
    var pairEl = $('memoryPairsPill');
    if (pairEl) pairEl.textContent = '🧩 ' + M.matchedCount + ' / ' + M.actualPairs;
    var scEl = $('memoryScoreVal');
    if (scEl) scEl.textContent = String((S.progress && S.progress.totalStars) || 0);
  }

  function startMemoryGame() {
    var app = getApp(), S = getS();
    clearMemoryTimers();
    app.stopAllSpeech();
    ensureDefaultMemoryGroupsSelected();

    var pool = getMemoryPool();
    if (pool.length < 2) {
      $('memoryGrid').innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:26px;font-weight:800;color:#475569;">Hãy bấm Chọn bài và tích ít nhất 2 hình để bắt đầu nhé!</div>';
      return;
    }

    var actualPairs = Math.min(M.totalPairs, pool.length);
    var pickedItems = app.shuffleArr(pool).slice(0, actualPairs);
    var neededTopics = Array.from(new Set(pickedItems.map(function(x) { return x.topicId; })));
    var myToken = ++M.loadToken;

    app.ensureTopicsSvgsLoaded(neededTopics, 'Đang chuẩn bị bàn Lật thẻ... Chờ trong giây lát nhé!').then(function() {
      if (myToken !== M.loadToken) return;
      M.startedOnce = true;
      M.actualPairs = actualPairs;
      M.matchedCount = 0;
      M.flippedIdx = [];
      M.lockBoard = false;

      // Đổi màu nền dịu theo chủ đề đầu tiên của ván
      var firstTopic = app.getTopicById(pickedItems[0].topicId);
      if (firstTopic) app.applyTopicTheme(firstTopic);

      var deck = [];
      pickedItems.forEach(function(item) {
        deck.push({ item: item, flipped: false, matched: false });
        deck.push({ item: item, flipped: false, matched: false });
      });
      M.cards = app.shuffleArr(deck);

      var grid = $('memoryGrid');
      var gridMode = actualPairs <= 2 ? '2' : (actualPairs <= 3 ? '3' : '6');
      grid.setAttribute('data-pairs', gridMode);
      grid.innerHTML = '';

      var backIcons = ['⭐', '🌟', '🎈', '🎁', '🌈', '🍀'];
      M.cards.forEach(function(cardObj, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mem-card';
        btn.setAttribute('data-idx', String(idx));
        btn.setAttribute('aria-label', 'Lật thẻ số ' + (idx + 1));

        var inner = document.createElement('div');
        inner.className = 'mem-card-inner';

        var back = document.createElement('div');
        back.className = 'mem-face mem-face-back';
        back.innerHTML = '<span class="mem-back-icon">' + backIcons[idx % backIcons.length] + '</span>';

        var front = document.createElement('div');
        front.className = 'mem-face mem-face-front';
        var vis = document.createElement('div');
        vis.className = 'mem-visual';
        app.renderVisualInto(vis, cardObj.item, false, idx % app.FONT_STYLES.length);
        var lbl = document.createElement('span');
        lbl.className = 'mem-label';
        lbl.textContent = (S.learnLang === 'en' && cardObj.item.nameEN) ? cardObj.item.nameEN : cardObj.item.nameVN;
        front.appendChild(vis);
        front.appendChild(lbl);

        inner.appendChild(back);
        inner.appendChild(front);
        btn.appendChild(inner);

        btn.addEventListener('pointerdown', function(e) {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          e.preventDefault();
          btn._lastMemTap = Date.now();
          handleMemoryCardFlip(idx, btn);
        });
        btn.onclick = function() {
          if (btn._lastMemTap && (Date.now() - btn._lastMemTap) < 500) return;
          handleMemoryCardFlip(idx, btn);
        };
        grid.appendChild(btn);
      });

      updateMemoryStatsUI();
      var c = app.getChildCallInfo();
      app.showToast('🃏 ' + c.vnCap + ' hãy tìm ' + actualPairs + ' cặp hình giống nhau nhé!');
    });
  }

  function handleMemoryCardFlip(idx, btnEl) {
    var app = getApp(), S = getS();
    if (S.mode !== 'memory' || M.lockBoard) return;
    var cardObj = M.cards[idx];
    if (!cardObj || cardObj.flipped || cardObj.matched) return;

    app.unlockAudio();
    cardObj.flipped = true;
    btnEl.classList.add('is-flipped');
    M.flippedIdx.push(idx);

    if (M.flippedIdx.length === 1) {
      // Lật lá thứ nhất: phát tiếng chạm nhẹ nhàng (không đọc tên quá ồn, để khi khớp cặp mới đọc vang)
      app.playItemSound(cardObj.item);
      return;
    }

    // Lật lá thứ 2 -> đối chiếu
    M.lockBoard = true;
    var idxA = M.flippedIdx[0];
    var idxB = M.flippedIdx[1];
    var cardA = M.cards[idxA];
    var cardB = M.cards[idxB];
    var elA = $('memoryGrid').querySelector('[data-idx="' + idxA + '"]');
    var elB = $('memoryGrid').querySelector('[data-idx="' + idxB + '"]');

    if (cardA.item.id === cardB.item.id) {
      cardA.matched = true;
      cardB.matched = true;
      M.matchedCount++;
      M.flippedIdx = [];
      if (elA) elA.classList.add('is-matched');
      if (elB) elB.classList.add('is-matched');

      app.playWinChime();
      var rect = btnEl.getBoundingClientRect();
      app.launchFireworks(rect.left + rect.width / 2, rect.top + rect.height / 2);
      app.recordProgressEvent(cardA.item.id, true);
      updateMemoryStatsUI();

      var starBadge = $('memoryStarBadge');
      if (starBadge) {
        starBadge.classList.remove('pop'); void starBadge.offsetWidth; starBadge.classList.add('pop');
      }

      var isWinBoard = (M.matchedCount >= M.actualPairs);
      if (!isWinBoard) {
        app.speakItemByLangMode(cardA.item, S.learnLang);
        M.lockBoard = false;
      } else {
        // Chiến thắng cả bàn!
        var bonus = M.actualPairs >= 6 ? 5 : (M.actualPairs >= 3 ? 3 : 2);
        app.addBonusStars(bonus);
        updateMemoryStatsUI();
        setTimeout(function() {
          if (S.mode !== 'memory') return;
          M.lockBoard = false;
          var c = app.getChildCallInfo();
          var isEN = S.learnLang === 'en';
          var speech = isEN
            ? (c.en ? ('Awesome, ' + c.en + '! You matched all pairs!') : 'Awesome! You matched all pairs!')
            : ('Hoan hô ' + c.vnLower + ' siêu quá! ' + c.vnCap + ' đã tìm đúng hết tất cả các cặp hình rồi!');
          app.speakQueue([{ text: speech, lang: isEN ? 'en' : 'vi' }]);
          openRoundVictoryModal({
            emoji: '🃏🏆',
            title: 'Hoan hô ' + c.vnLower + ' siêu trí nhớ!',
            desc: c.vnCap + ' đã lật đúng trọn vẹn ' + M.actualPairs + ' cặp hình xuất sắc!',
            bonusText: '⭐ Thưởng thêm +' + bonus + ' ngôi sao',
            replayLabel: '▶ Chơi ván Lật thẻ mới',
            onReplay: function() { startMemoryGame(); }
          });
        }, 550);
      }
    } else {
      app.playGentleOops();
      if (elA) elA.classList.add('is-mismatch');
      if (elB) elB.classList.add('is-mismatch');
      M.mismatchTimer = setTimeout(function() {
        cardA.flipped = false;
        cardB.flipped = false;
        if (elA) elA.classList.remove('is-flipped', 'is-mismatch');
        if (elB) elB.classList.remove('is-flipped', 'is-mismatch');
        M.flippedIdx = [];
        M.lockBoard = false;
      }, 920);
    }
  }

  // ============================================================================
  // 2. MODAL CHIẾN THẮNG VÒNG CHƠI (DÙNG CHUNG CHO ĐỐ BÉ 5/10 CÂU & LẬT THẺ)
  // ============================================================================
  function clearVictoryAutoTimer() {
    clearInterval(M.victoryAutoTimer);
    M.victoryAutoTimer = null;
  }

  function closeRoundVictoryModal() {
    clearVictoryAutoTimer();
    var m = $('roundVictoryModal');
    if (m) m.classList.remove('open');
  }

  function openRoundVictoryModal(opts) {
    opts = opts || {};
    clearVictoryAutoTimer();
    var app = getApp();
    M.victoryOnReplay = typeof opts.onReplay === 'function' ? opts.onReplay : null;
    M.victoryBaseLabel = opts.replayLabel || '▶ Chơi vòng mới ngay';
    $('victoryEmoji').textContent = opts.emoji || '🏆';
    $('victoryTitle').textContent = opts.title || 'Hoan hô bé xuất sắc!';
    $('victoryDesc').textContent = opts.desc || 'Bé đã hoàn thành xuất sắc vòng chơi!';
    $('victoryStarsPill').textContent = opts.bonusText || '⭐ +2 sao thưởng';
    $('btnVictoryPlayAgain').textContent = M.victoryBaseLabel;
    $('roundVictoryModal').classList.add('open');

    var vw = window.innerWidth || 400, vh = window.innerHeight || 600;
    app.launchFireworks(vw * 0.3, vh * 0.35);
    setTimeout(function() { app.launchFireworks(vw * 0.7, vh * 0.35); }, 260);
    setTimeout(function() { app.launchFireworks(vw * 0.5, vh * 0.28); }, 520);

    // Tự động sang ván mới sau 5 giây để bé 2-5 tuổi không phải tự bấm nút!
    var autoSec = (typeof opts.autoNextSec === 'number') ? opts.autoNextSec : 5;
    if (autoSec > 0 && M.victoryOnReplay) {
      var remain = autoSec;
      $('btnVictoryPlayAgain').textContent = M.victoryBaseLabel + ' (' + remain + 's)';
      M.victoryAutoTimer = setInterval(function() {
        var modalEl = $('roundVictoryModal');
        if (!modalEl || !modalEl.classList.contains('open')) {
          clearVictoryAutoTimer();
          return;
        }
        remain--;
        if (remain <= 0) {
          var cb = M.victoryOnReplay;
          closeRoundVictoryModal();
          if (typeof cb === 'function') cb();
        } else {
          $('btnVictoryPlayAgain').textContent = M.victoryBaseLabel + ' (' + remain + 's)';
        }
      }, 1000);
    }
  }

  // ============================================================================
  // 3. THẺ ẢNH "BẢNG VÀNG KHEN THƯỞNG" (CANVAS 1080×1350 PNG · 100% OFFLINE)
  // ============================================================================
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStarShape(ctx, cx, cy, spikes, outerR, innerR, fillColor) {
    var rot = Math.PI / 2 * 3;
    var step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (var i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
  }

  function drawAwardCanvas(customDisplayName) {
    var app = getApp(), S = getS();
    var canvas = $('awardCanvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height; // 1080 x 1350

    // 1. Nền giấy khen chuyển sắc kem vàng ấm áp
    var bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#FFFDF2');
    bgGrad.addColorStop(0.5, '#FEF9C3');
    bgGrad.addColorStop(1, '#FDE68A');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Chấm bi trang trí mờ nhẹ
    ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
    for (var px = 70; px < W; px += 140) {
      for (var py = 70; py < H; py += 140) {
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Khung thẻ trắng giữa có viền vàng hoàng kim kép
    roundRectPath(ctx, 48, 48, W - 96, H - 96, 48);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#F59E0B';
    ctx.stroke();

    roundRectPath(ctx, 74, 74, W - 148, H - 148, 34);
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = '#FBBF24';
    ctx.stroke();
    ctx.setLineDash([]);

    // 4 ngôi sao 4 góc khung
    drawStarShape(ctx, 118, 118, 5, 22, 10, '#F59E0B');
    drawStarShape(ctx, W - 118, 118, 5, 22, 10, '#F59E0B');
    drawStarShape(ctx, 118, H - 118, 5, 22, 10, '#F59E0B');
    drawStarShape(ctx, W - 118, H - 118, 5, 22, 10, '#F59E0B');

    // 3. Dải ruy-băng tiêu đề trên cùng
    var ribGrad = ctx.createLinearGradient(180, 120, W - 180, 220);
    ribGrad.addColorStop(0, '#F59E0B');
    ribGrad.addColorStop(0.5, '#EA580C');
    ribGrad.addColorStop(1, '#F59E0B');
    roundRectPath(ctx, 160, 116, W - 320, 102, 51);
    ctx.fillStyle = ribGrad;
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 44px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText('🏆 BẢNG VÀNG KHEN THƯỞNG', W / 2, 169);

    // 4. Huy chương lớn ở giữa
    var stars = Number((S.progress && S.progress.totalStars) || 0);
    var correct = Number((S.progress && S.progress.totalCorrect) || 0);
    var earnedBadges = (S.badges || []).filter(function(b) { return stars >= b.stars; });
    var topBadge = earnedBadges.length ? earnedBadges[earnedBadges.length - 1] : null;

    ctx.beginPath();
    ctx.arc(W / 2, 355, 104, 0, Math.PI * 2);
    var medGrad = ctx.createRadialGradient(W / 2 - 20, 325, 12, W / 2, 355, 104);
    medGrad.addColorStop(0, '#FEF08A');
    medGrad.addColorStop(0.65, '#FACC15');
    medGrad.addColorStop(1, '#D97706');
    ctx.fillStyle = medGrad;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#FFFBEB';
    ctx.stroke();

    ctx.font = '96px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    ctx.fillText((topBadge && topBadge.emoji) ? topBadge.emoji : '🌟', W / 2, 362);

    // 5. Dòng vinh danh + Tên bé to rõ
    ctx.fillStyle = '#64748B';
    ctx.font = '700 32px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText('VINH DANH BÉ NGOAN HỌC GIỎI', W / 2, 505);

    var cInfo = app.getChildCallInfo();
    var displayName = String(customDisplayName || '').trim() ||
      (cInfo.enabled ? cInfo.vnCap : ((S.user && S.user.fullName && S.user.role !== 'admin') ? S.user.fullName : 'Bé Yêu Xuất Sắc'));
    if (displayName.length > 26) displayName = displayName.slice(0, 26);

    ctx.fillStyle = '#B45309';
    ctx.font = '900 72px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(displayName, W / 2, 588);

    // Gạch chân vàng dưới tên bé
    roundRectPath(ctx, W / 2 - 210, 636, 420, 8, 4);
    ctx.fillStyle = '#F59E0B';
    ctx.fill();

    // 6. 2 thẻ thành tích lớn: Tổng Sao & Câu trả lời đúng
    roundRectPath(ctx, 130, 682, 390, 178, 28);
    ctx.fillStyle = '#FEF9C3';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FACC15';
    ctx.stroke();

    ctx.fillStyle = '#A16207';
    ctx.font = '800 28px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText('TỔNG NGÔI SAO', 325, 730);
    ctx.fillStyle = '#CA8A04';
    ctx.font = '900 66px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText('⭐ ' + stars, 325, 804);

    roundRectPath(ctx, 560, 682, 390, 178, 28);
    ctx.fillStyle = '#DCFCE7';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#4ADE80';
    ctx.stroke();

    ctx.fillStyle = '#166534';
    ctx.font = '800 28px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText('LẦN TRẢ LỜI ĐÚNG', 755, 730);
    ctx.fillStyle = '#15803D';
    ctx.font = '900 66px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText('✅ ' + correct, 755, 804);

    // 7. Khung danh hiệu Huy hiệu cao nhất
    roundRectPath(ctx, 130, 894, W - 260, 128, 26);
    ctx.fillStyle = '#EFF6FF';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#93C5FD';
    ctx.stroke();

    ctx.fillStyle = '#1E40AF';
    ctx.font = '800 26px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText('DANH HIỆU ĐANG SỞ HỮU (' + earnedBadges.length + '/' + (S.badges ? S.badges.length : 0) + ' HUY HIỆU)', W / 2, 934);
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 38px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(topBadge ? (topBadge.emoji + ' ' + topBadge.nameVN) : '🌱 Mầm Non Chăm Chỉ', W / 2, 984);

    // 8. Lời khen & Ngày tháng
    var now = new Date();
    var dd = String(now.getDate()).padStart(2, '0');
    var mm = String(now.getMonth() + 1).padStart(2, '0');
    var yyyy = now.getFullYear();

    ctx.fillStyle = '#334155';
    ctx.font = '700 30px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText('Chúc bé luôn chăm ngoan, học vui mỗi ngày! 💐', W / 2, 1084);
    ctx.fillStyle = '#64748B';
    ctx.font = '700 26px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText('Ngày khen thưởng: ' + dd + '/' + mm + '/' + yyyy, W / 2, 1134);

    // 9. Chân trang thương hiệu web
    var appTitle = (S.config && S.config.APP_TITLE) ? S.config.APP_TITLE : 'Thế Giới Quanh Bé — Học & Đố Vui';
    var siteUrl = (window.HL_IS_EXTERNAL_HOST && location.origin) ? (location.origin + location.pathname).replace(/\/$/, '') : '';
    ctx.fillStyle = '#15803D';
    ctx.font = '900 28px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText('🌟 ' + appTitle, W / 2, 1200);
    if (siteUrl) {
      ctx.fillStyle = '#64748B';
      ctx.font = '600 22px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.fillText(siteUrl, W / 2, 1240);
    }
  }

  function openAwardCardModal() {
    var app = getApp(), S = getS();
    var cInfo = app.getChildCallInfo();
    var defName = cInfo.enabled
      ? cInfo.vnCap
      : ((S.user && S.user.fullName && S.user.role !== 'admin' && S.user.role !== 'guest') ? S.user.fullName : 'Bé Yêu Xuất Sắc');
    var inp = $('awardChildNameInput');
    if (inp) inp.value = defName;
    drawAwardCanvas(defName);
    var shareBtn = $('btnAwardShare');
    if (shareBtn) {
      shareBtn.style.display = (navigator.share && typeof File === 'function') ? 'inline-flex' : 'none';
    }
    $('awardCardModal').classList.add('open');
  }

  function downloadAwardPng() {
    var canvas = $('awardCanvas');
    if (!canvas) return;
    var nameSlug = ($('awardChildNameInput') ? $('awardChildNameInput').value.trim() : 'BeYeu')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'BeYeu';
    var a = document.createElement('a');
    a.download = 'Bang_Vang_' + nameSlug + '.png';
    a.href = canvas.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    getApp().showToast('📥 Đã lưu ảnh Bảng vàng về máy!');
  }

  function shareAwardPng() {
    var canvas = $('awardCanvas');
    if (!canvas || !navigator.share) { downloadAwardPng(); return; }
    canvas.toBlob(function(blob) {
      if (!blob) { downloadAwardPng(); return; }
      try {
        var file = new File([blob], 'Bang_Vang_Khen_Thuong.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({
            title: 'Bảng Vàng Khen Thưởng Của Bé',
            text: 'Khoe thành tích học tập hôm nay của bé! 🌟',
            files: [file]
          }).catch(function() {});
        } else {
          downloadAwardPng();
        }
      } catch (e) {
        downloadAwardPng();
      }
    }, 'image/png');
  }

  function bindEvents() {
    if ($('btnModeMemory')) {
      $('btnModeMemory').onclick = function() {
        var app = getApp(), S = getS();
        if (app.closeModeDropdown) app.closeModeDropdown();
        app.unlockAudio();
        if (S.mode !== 'memory') app.switchMode('memory', true);
        else openMemorySetupModal();
      };
    }
    if ($('btnOpenMemorySetup')) $('btnOpenMemorySetup').onclick = openMemorySetupModal;
    if ($('btnMemorySummaryStrip')) $('btnMemorySummaryStrip').onclick = openMemorySetupModal;
    if ($('btnMemoryRestart')) $('btnMemoryRestart').onclick = function() { getApp().unlockAudio(); startMemoryGame(); };

    if ($('btnCloseMemorySetup')) $('btnCloseMemorySetup').onclick = function() { $('memorySetupModal').classList.remove('open'); };
    if ($('memorySetupModal')) $('memorySetupModal').onclick = function(e) { if (e.target === $('memorySetupModal')) $('memorySetupModal').classList.remove('open'); };

    if ($('msPairsSeg')) {
      $('msPairsSeg').addEventListener('click', function(e) {
        var b = e.target.closest('.qs-seg-btn'); if (!b) return;
        M.totalPairs = Number(b.dataset.val) || 3;
        saveMemPrefs();
        $('msPairsSeg').querySelectorAll('.qs-seg-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
        renderMemorySetupTree();
      });
    }
    if ($('msSearchInput')) $('msSearchInput').oninput = renderMemorySetupTree;
    if ($('btnMsSelectAll')) {
      $('btnMsSelectAll').onclick = function() {
        var app = getApp(), S = getS();
        app.getActiveVisibleTopics().filter(function(t) { return !t.isLocked; }).forEach(function(t) {
          app.getPlayableGroupsForTopic(t.id).forEach(function(g) { S.memorySelectedGroupIds.add(g.id); });
        });
        renderMemorySetupTree();
      };
    }
    if ($('btnMsClearAll')) {
      $('btnMsClearAll').onclick = function() {
        getS().memorySelectedGroupIds.clear();
        renderMemorySetupTree();
      };
    }
    if ($('btnStartMemoryFromSetup')) {
      $('btnStartMemoryFromSetup').onclick = function() {
        getApp().unlockAudio();
        $('memorySetupModal').classList.remove('open');
        startMemoryGame();
      };
    }

    // Round Victory Modal (hủy tự chuyển ngay khi phụ huynh bấm bất kỳ nút nào)
    if ($('btnVictoryPlayAgain')) {
      $('btnVictoryPlayAgain').onclick = function() {
        getApp().unlockAudio();
        var cb = M.victoryOnReplay;
        closeRoundVictoryModal();
        if (typeof cb === 'function') cb();
      };
    }
    if ($('btnVictoryOpenAward')) {
      $('btnVictoryOpenAward').onclick = function() {
        closeRoundVictoryModal();
        openAwardCardModal();
      };
    }
    if ($('btnVictoryClose')) {
      $('btnVictoryClose').onclick = function() { closeRoundVictoryModal(); };
    }
    if ($('roundVictoryModal')) {
      $('roundVictoryModal').onclick = function(e) { if (e.target === $('roundVictoryModal')) closeRoundVictoryModal(); };
    }

    // Award Card Modal
    if ($('btnOpenAwardFromSettings')) {
      $('btnOpenAwardFromSettings').onclick = function() {
        $('settingsModal').classList.remove('open');
        openAwardCardModal();
      };
    }
    if ($('btnOpenAwardFromBadges')) {
      $('btnOpenAwardFromBadges').onclick = function() {
        $('badgesModal').classList.remove('open');
        openAwardCardModal();
      };
    }
    if ($('btnCloseAwardCard')) $('btnCloseAwardCard').onclick = function() { $('awardCardModal').classList.remove('open'); };
    if ($('awardCardModal')) $('awardCardModal').onclick = function(e) { if (e.target === $('awardCardModal')) $('awardCardModal').classList.remove('open'); };
    if ($('btnAwardRedraw')) $('btnAwardRedraw').onclick = function() { drawAwardCanvas($('awardChildNameInput').value); };
    if ($('awardChildNameInput')) {
      $('awardChildNameInput').oninput = function() { drawAwardCanvas($('awardChildNameInput').value); };
    }
    if ($('btnAwardDownload')) $('btnAwardDownload').onclick = downloadAwardPng;
    if ($('btnAwardShare')) $('btnAwardShare').onclick = shareAwardPng;
  }

  document.addEventListener('DOMContentLoaded', bindEvents);

  return {
    onUserHydrated: function() {
      loadMemPrefs();
      M.startedOnce = false;
      clearMemoryTimers();
      var S = getS();
      S.memorySelectedGroupIds = new Set();
      S.memoryExpandedTopics = new Set();
      ensureDefaultMemoryGroupsSelected();
    },
    onEnterMemoryMode: function(triggeredByUser) {
      updateMemoryStatsUI();
      if (!M.startedOnce) {
        if (triggeredByUser) openMemorySetupModal();
        else startMemoryGame();
      }
    },
    onLeaveMemoryMode: function() {
      clearMemoryTimers();
      closeRoundVictoryModal();
      $('memorySetupModal').classList.remove('open');
    },
    closeRoundVictoryModal: closeRoundVictoryModal,
    refreshCardLabels: function() {
      var S = getS();
      var grid = $('memoryGrid');
      if (!grid || !M.cards || !M.cards.length) return;
      M.cards.forEach(function(cardObj, idx) {
        var btn = grid.querySelector('[data-idx="' + idx + '"]');
        var lbl = btn ? btn.querySelector('.mem-label') : null;
        if (lbl && cardObj && cardObj.item) {
          lbl.textContent = (S.learnLang === 'en' && cardObj.item.nameEN) ? cardObj.item.nameEN : cardObj.item.nameVN;
        }
      });
    },
    syncStarDisplay: function() {
      var S = getS();
      if ($('memoryScoreVal')) $('memoryScoreVal').textContent = String((S.progress && S.progress.totalStars) || 0);
    },
    openMemorySetupModal: openMemorySetupModal,
    startMemoryGame: startMemoryGame,
    openRoundVictoryModal: openRoundVictoryModal,
    openAwardCardModal: openAwardCardModal
  };
})();
