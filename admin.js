window.HLAdmin = (function() {
  var $ = function(id) { return document.getElementById(id); };
  var admState = {
    users: [],
    userFilter: 'all',
    userSearch: '',
    selectedTopicForGroups: '',
    itemSearch: '',
    itemTopicFilter: 'ALL',
    itemGroupFilter: 'ALL',
    itemPage: 1,
    itemPerPage: 20,
    svgTouched: false,
    badgeSvgTouched: false,
    recentPasswords: {}
  };

  var COLOR_LIST = [
    ['forest', '🌿 Xanh rừng'], ['green', '🍃 Xanh lá'], ['olive', '🪖 Xanh rêu'],
    ['amber', '🌟 Vàng'], ['orange', '🍊 Cam'], ['brown', '🪵 Nâu'],
    ['teal', '🌊 Xanh ngọc'], ['blue', '💙 Xanh dương'], ['purple', '💜 Tím'],
    ['red', '❤️ Đỏ'], ['pink', '🌸 Hồng']
  ];

  var SFX_LIST = [
    ['', '(Chạm nhẹ mặc định)'], ['splash', '🫧 Nước / Cá'], ['roar', '🦁 Gầm gừ'],
    ['elephant', '🐘 Voi rống'], ['bark', '🐶 Chó sủa'], ['meow', '🐱 Mèo kêu'],
    ['moo', '🐮 Bò kêu'], ['oink', '🐷 Lợn ủn ỉn'], ['baa', '🐑 Cừu/Dê'],
    ['neigh', '🐴 Ngựa hí'], ['cluck', '🐔 Gà/Vịt'], ['chirp', '🐦 Chim hót'],
    ['owl', '🦉 Cú mèo'], ['monkey', '🐒 Khỉ kêu'], ['ribbit', '🐸 Ếch kêu'],
    ['buzz', '🐝 Ong/Côn trùng'], ['hiss', '🐍 Rắn'], ['squeak', '🐭 Chít chít'],
    ['horn', '🚗 Còi ô tô'], ['siren', '🚒 Còi cứu hỏa'], ['police', '🚓 Còi cảnh sát'],
    ['tank', '🪖 Xe tăng'], ['heavy', '🚜 Xe tải lớn'], ['jet', '✈️ Phản lực'],
    ['heli', '🚁 Trực thăng'], ['train', '🚂 Tàu hỏa'], ['ship', '🚢 Tàu thủy'],
    ['sub', '🌊 Sonar tàu ngầm'], ['race', '🏎️ Xe đua'], ['bell', '🚲 Chuông'],
    ['beep', '🏗️ Còi lùi'], ['icecream', '🍦 Xe kem'], ['air', '🚀 Tên lửa'], ['ufo', '🛸 Đĩa bay']
  ];

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fillSelect(sel, list, includeBlank) {
    sel.innerHTML = '';
    if (includeBlank) {
      var o0 = document.createElement('option');
      o0.value = ''; o0.textContent = includeBlank;
      sel.appendChild(o0);
    }
    list.forEach(function(pair) {
      var o = document.createElement('option');
      o.value = pair[0]; o.textContent = pair[1];
      sel.appendChild(o);
    });
  }

  function calcDaysLeft(ymd) {
    if (!ymd) return null;
    var p = ymd.split('-');
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var expD = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return Math.ceil((expD - today) / 86400000);
  }

  function bindAntiAutofill(el, relockWhenEmpty) {
    if (!el || el._antiAutofillBound) return;
    el._antiAutofillBound = true;
    var unlock = function() {
      if (el.hasAttribute('readonly')) el.removeAttribute('readonly');
    };
    el.addEventListener('pointerdown', unlock);
    el.addEventListener('focus', unlock);
    if (relockWhenEmpty) {
      el.addEventListener('blur', function() {
        if (!String(el.value || '').trim()) el.setAttribute('readonly', 'readonly');
      });
    }
  }

  function resetAdminUserSearchUI() {
    admState.userSearch = '';
    admState.userFilter = 'all';
    var inp = $('admUserSearch');
    if (inp) {
      inp.value = '';
      inp.setAttribute('readonly', 'readonly');
    }
    var fltWrap = $('admUserFilterBar');
    if (fltWrap) {
      fltWrap.querySelectorAll('.adm-filter-pill').forEach(function(b) {
        b.classList.toggle('active', b.dataset.flt === 'all');
      });
    }
  }

  function open() {
    $('adminScreen').classList.add('open');
    resetAdminUserSearchUI();
    var appS = window.HLApp.state;
    $('admCfgTitle').value = appS.config.APP_TITLE || '';
    $('admCfgBridge').value = appS.config.BILINGUAL_BRIDGE || 'hay còn gọi là';
    $('admCfgContact').value = appS.config.OWNER_CONTACT || '';
    $('admCfgZalo').value = appS.config.ZALO_URL || '';
    $('admCfgQr').value = appS.config.CONTACT_QR_URL || '';
    if (!admState.selectedTopicForGroups && appS.topics[0]) {
      admState.selectedTopicForGroups = appS.topics[0].id;
    }
    fetchAdminUsers();
    renderTopicsAndGroups();
    renderItemFilters();
    renderItemsList();
    renderBadgesAdminList();
  }

  function close() {
    $('adminScreen').classList.remove('open');
    var S = window.HLApp.state;
    if (S.user && S.user.deviceType === 'tv') {
      if (window.HLFeatures) window.HLFeatures.openTvLauncher();
    } else {
      window.HLApp.switchMode(S.mode, false);
    }
  }

  // ==================== TAB 1: USERS & CUSTOMER CARE ====================
  function fetchAdminUsers() {
    var app = window.HLApp;
    app.showLoader('Đang tải danh sách tài khoản...');
    google.script.run
      .withSuccessHandler(function(res) {
        app.hideLoader();
        if (res && res.ok) { admState.users = res.users || []; renderUsersTable(); }
        else app.showToast((res && res.error) || 'Lỗi tải tài khoản');
      })
      .withFailureHandler(function(e) { app.hideLoader(); app.showToast('Lỗi: ' + e.message); })
      .apiAdminListUsers(app.state.auth);
  }

  function buildHandoverMessage(u, explicitPassword) {
    var appS = window.HLApp.state;
    var appTitle = (appS.config && appS.config.APP_TITLE) ? appS.config.APP_TITLE : 'Thế Giới Quanh Bé — Học & Đố Vui';
    var webUrl = (location.origin && location.origin.indexOf('http') === 0)
      ? (location.origin + location.pathname)
      : 'https://xomluoi2014.github.io/the-gioi-quanh-be/';

    var passStr = explicitPassword || admState.recentPasswords[u.username] || '(như mật khẩu đã cấp)';
    var expStr = 'Vĩnh viễn';
    if (u.role !== 'admin' && u.expiresAt) {
      var ep = String(u.expiresAt).split('-');
      expStr = ep.length === 3 ? (ep[2] + '/' + ep[1] + '/' + ep[0]) : u.expiresAt;
    }

    var vipStr = 'Các chủ đề cơ bản (FREE)';
    if (u.role === 'admin' || String(u.unlockedTopics || '').toUpperCase() === 'ALL') {
      vipStr = '⭐ FULL VIP (Tất cả chủ đề)';
    } else if (u.unlockedTopics) {
      var tMap = {};
      (appS.topics || []).forEach(function(t) { tMap[t.id] = t.nameVN; });
      var names = String(u.unlockedTopics).split(',').map(function(x) { return tMap[x.trim()] || x.trim(); }).filter(Boolean);
      if (names.length) vipStr = '🔓 ' + names.join(', ');
    }

    var lines = [
      '🌟 THÔNG TIN TÀI KHOẢN ' + appTitle.toUpperCase(),
      '────────────────────',
      '🌐 Link truy cập: ' + webUrl,
      '👤 Tên đăng nhập: ' + u.username,
      '🔑 Mật khẩu: ' + passStr,
      '📅 Hạn sử dụng: ' + expStr,
      '🎁 Gói nội dung: ' + vipStr,
      '────────────────────',
      '📱 HƯỚNG DẪN ĐƯA RA MÀN HÌNH CHÍNH (dùng như app thật, mở 1 chạm):',
      '• iPhone (Safari): Mở link bằng Safari → bấm nút Chia sẻ (ô vuông mũi tên lên) → chọn "Thêm vào MH chính".',
      '• Android (Chrome): Mở link bằng Chrome → bấm dấu 3 chấm (⋮) góc trên phải → chọn "Thêm vào màn hình chính".',
      '💡 Lưu ý: Không mở trực tiếp trong Zalo để giữ đăng nhập tự động và âm thanh mượt nhất ạ!'
    ];
    return lines.join('\n');
  }

  function openHandoverModal(u, explicitPassword) {
    if (!u) return;
    $('admHandoverText').value = buildHandoverMessage(u, explicitPassword);
    $('admHandoverModal').classList.add('open');
  }

  function renderUsersTable() {
    var tb = $('admUsersTbody');
    tb.innerHTML = '';
    var kw = (admState.userSearch || '').toLowerCase().trim();
    var flt = admState.userFilter;

    var filtered = admState.users.filter(function(u) {
      var days = (u.role !== 'admin' && u.expiresAt) ? calcDaysLeft(u.expiresAt) : null;
      if (flt === 'expiring' && !(days !== null && days >= 0 && days <= 7)) return false;
      if (flt === 'expired' && !(days !== null && days < 0)) return false;
      if (flt === 'locked' && u.status !== 'LOCKED') return false;
      if (kw) {
        var hay = (u.username + ' ' + u.fullName + ' ' + (u.note || '') + ' ' + (u.deviceInfo || '')).toLowerCase();
        if (hay.indexOf(kw) === -1) return false;
      }
      return true;
    });

    if (!filtered.length) {
      tb.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:18px;color:#64748b;font-weight:700;">Không có tài khoản nào khớp bộ lọc.</td></tr>';
      return;
    }

    var tMap = {};
    window.HLApp.state.topics.forEach(function(t) { tMap[t.id] = t.nameVN; });

    filtered.forEach(function(u) {
      var tr = document.createElement('tr');
      var devHtml = u.hasDeviceLock
        ? '<span class="pill pill-blue">🔒 Đã khóa</span> <span style="font-size:11px;color:#475569;">' + esc(u.deviceInfo || '') + '</span>'
        : '<span class="pill pill-amber">🔓 Chưa gắn máy</span>';
      var devTypeBadge = u.deviceType === 'tv' ? ' · 📺 TV' : (u.deviceType === 'ipad' ? ' · 📲 iPad' : (u.deviceType === 'phone' ? ' · 📱 Phone' : ''));

      var expHtml = '<span class="pill pill-green">♾️ Vĩnh viễn</span>';
      if (u.role !== 'admin' && u.expiresAt) {
        var ep = u.expiresAt.split('-');
        var dmy = ep[2] + '/' + ep[1] + '/' + ep[0];
        var days = calcDaysLeft(u.expiresAt);
        if (days < 0) expHtml = '<span class="pill pill-red">⛔ Hết hạn (' + dmy + ')</span>';
        else if (days <= 7) expHtml = '<span class="pill pill-amber">⏳ Còn ' + days + 'ng (' + dmy + ')</span>';
        else expHtml = '<span class="pill pill-blue">📅 ' + dmy + ' (' + days + 'ng)</span>';
      }

      var vipHtml = '<span style="font-size:11px;color:#94a3b8;">Chỉ FREE</span>';
      if (u.role === 'admin' || String(u.unlockedTopics || '').toUpperCase() === 'ALL') {
        vipHtml = '<span class="pill pill-amber">⭐ FULL VIP</span>';
      } else if (u.unlockedTopics) {
        var ids = u.unlockedTopics.split(',').map(function(x) { return x.trim(); }).filter(Boolean);
        vipHtml = '<span class="pill pill-blue">🔓 ' + ids.length + ' VIP</span>' +
          '<div style="font-size:10.5px;color:#475569;margin-top:2px;">' + esc(ids.map(function(i) { return tMap[i] || i; }).join(', ')) + '</div>';
      }

      var playedMin = Math.floor((Number(u.playedSecondsToday) || 0) / 60);
      var timeHtml = (u.dailyLimitMinutes > 0 ? ('<strong>' + playedMin + '/' + u.dailyLimitMinutes + 'p</strong>') : ('∞ (' + playedMin + 'p)')) +
        (u.bedtimeRange ? ('<div style="font-size:10.5px;color:#6366F1;">🌙 ' + esc(u.bedtimeRange) + '</div>') : '');

      tr.innerHTML =
        '<td><strong>' + esc(u.username) + '</strong></td>' +
        '<td><div>' + esc(u.fullName) + '</div>' + (u.note ? '<div style="font-size:11px;color:#0284C7;margin-top:2px;">📝 ' + esc(u.note) + '</div>' : '') + '</td>' +
        '<td><span class="pill ' + (u.role === 'admin' ? 'pill-amber' : 'pill-blue') + '">' + esc(u.role) + '</span> ' +
          '<span class="pill ' + (u.status === 'ACTIVE' ? 'pill-green' : 'pill-red') + '">' + (u.status === 'ACTIVE' ? 'Mở' : 'Khóa') + '</span></td>' +
        '<td style="white-space:nowrap;">' + expHtml + '</td>' +
        '<td>' + vipHtml + '</td>' +
        '<td style="font-size:11.5px;white-space:nowrap;">' + timeHtml + '</td>' +
        '<td>' + devHtml + '<span style="font-size:11px;font-weight:700;">' + devTypeBadge + '</span></td>' +
        '<td><strong>⭐ ' + (u.totalStars || 0) + '</strong></td>' +
        '<td style="white-space:nowrap;display:flex;gap:4px;">' +
          '<button type="button" class="adm-btn adm-btn-outline adm-btn-sm" data-act="handover" title="Copy tin nhắn bàn giao Zalo">📋</button>' +
          '<button type="button" class="adm-btn adm-btn-outline adm-btn-sm" data-act="edit" title="Sửa tài khoản">✏️</button>' +
          '<button type="button" class="adm-btn adm-btn-warning adm-btn-sm" data-act="reset" title="Gỡ khóa trình duyệt">🔓</button>' +
          '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-act="del">🗑️</button>' +
        '</td>';

      tr.querySelector('[data-act="handover"]').onclick = function() { openHandoverModal(u, ''); };
      tr.querySelector('[data-act="edit"]').onclick = function() { openUserModal(u); };
      tr.querySelector('[data-act="reset"]').onclick = function() {
        if (!confirm('Gỡ khóa trình duyệt cho tài khoản "' + u.username + '"?')) return;
        window.HLApp.showLoader('Đang gỡ khóa thiết bị...');
        google.script.run
          .withSuccessHandler(function(res) {
            window.HLApp.hideLoader();
            window.HLApp.showToast((res && (res.message || res.error)) || 'Xong');
            if (res && res.ok) fetchAdminUsers();
          })
          .withFailureHandler(function(e) { window.HLApp.hideLoader(); window.HLApp.showToast(e.message); })
          .apiAdminResetDevice(window.HLApp.state.auth, u.userId);
      };
      tr.querySelector('[data-act="del"]').onclick = function() {
        if (!confirm('Xóa vĩnh viễn tài khoản "' + u.username + '"?')) return;
        window.HLApp.showLoader('Đang xóa...');
        google.script.run
          .withSuccessHandler(function(res) {
            window.HLApp.hideLoader();
            window.HLApp.showToast((res && (res.message || res.error)) || 'Xong');
            if (res && res.ok) fetchAdminUsers();
          })
          .withFailureHandler(function(e) { window.HLApp.hideLoader(); window.HLApp.showToast(e.message); })
          .apiAdminDeleteUser(window.HLApp.state.auth, u.userId);
      };
      tb.appendChild(tr);
    });
  }

  function renderVipTopicsChecklist(unlockedStr) {
    var box = $('auVipTopicsBox');
    box.innerHTML = '';
    var isAll = String(unlockedStr || '').trim().toUpperCase() === 'ALL';
    $('auUnlockAll').checked = isAll;
    var selectedSet = new Set(String(unlockedStr || '').split(',').map(function(x) { return x.trim(); }).filter(Boolean));
    var vipTopics = window.HLApp.state.topics.filter(function(t) { return t.accessType === 'VIP'; });

    if (!vipTopics.length) {
      box.innerHTML = '<span style="font-size:11.5px;color:#64748b;">Hiện chưa có chủ đề nào được gắn nhãn VIP (vào tab Chủ đề để chuyển chủ đề sang VIP).</span>';
      return;
    }
    vipTopics.forEach(function(t) {
      var lbl = document.createElement('label');
      lbl.className = 'adm-vip-chk';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = t.id;
      cb.checked = isAll || selectedSet.has(t.id);
      cb.disabled = isAll;
      lbl.appendChild(cb);
      var sp = document.createElement('span');
      sp.textContent = (t.icon || '') + ' ' + t.nameVN;
      lbl.appendChild(sp);
      box.appendChild(lbl);
    });
  }

  function openUserModal(u) {
    $('admUserModalTitle').textContent = u ? ('Sửa tài khoản: ' + u.username) : 'Cấp tài khoản mới';
    $('auId').value = u ? u.userId : '';
    $('auUsername').value = u ? u.username : '';
    $('auFullName').value = u ? u.fullName : '';
    $('auPassword').value = '';
    if (!u) {
      $('auUsername').setAttribute('readonly', 'readonly');
      $('auPassword').setAttribute('readonly', 'readonly');
    }
    $('auPassHint').textContent = u ? '(trống = giữ cũ)' : '(tối thiểu 4 ký tự)';
    $('auRole').value = u ? u.role : 'user';
    $('auStatus').value = u ? u.status : 'ACTIVE';
    $('auExpiresAt').value = (u && u.expiresAt) ? u.expiresAt : '';
    $('auDailyLimit').value = u ? (u.dailyLimitMinutes || 0) : 0;
    $('auBedtime').value = u ? (u.bedtimeRange || '') : '';
    $('auNote').value = u ? (u.note || '') : '';
    renderVipTopicsChecklist(u ? u.unlockedTopics : '');
    syncUserExpiryPreview();
    $('admUserModal').classList.add('open');
  }

  function syncUserExpiryPreview() {
    var role = $('auRole').value;
    $('auUserOnlyBox').style.display = role === 'admin' ? 'none' : 'flex';
    var val = $('auExpiresAt').value;
    var pv = $('auExpiryPreview');
    if (!val) { pv.textContent = '♾️ Vĩnh viễn'; pv.style.color = '#16A34A'; }
    else { var p = val.split('-'); pv.textContent = '📅 Đến hết ' + p[2] + '/' + p[1] + '/' + p[0]; pv.style.color = '#2563EB'; }
  }

  function addMonthsYmd(months) {
    var d = new Date(); d.setMonth(d.getMonth() + months);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  // ==================== TAB 2: TOPICS (FREE / VIP) & GROUPS ====================
  function renderTopicsAndGroups() {
    var appS = window.HLApp.state;
    var tWrap = $('admTopicsList');
    tWrap.innerHTML = '';

    appS.topics.forEach(function(t) {
      var cnt = appS.items.filter(function(x) { return x.topicId === t.id; }).length;
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;cursor:pointer;border:2px solid ' +
        (admState.selectedTopicForGroups === t.id ? '#2563EB' : '#E2E8F0') + ';background:' +
        (admState.selectedTopicForGroups === t.id ? '#EFF6FF' : '#F8FAFC') + ';';

      row.innerHTML =
        '<div style="width:36px;height:36px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:20px;background:linear-gradient(135deg,' + esc(t.bgColorTop) + ',' + esc(t.primaryColor) + ');flex-shrink:0;">' + esc(t.icon || '📁') + '</div>' +
        '<div style="flex:1;min-width:0;">' +
          '<div style="font-size:13.5px;font-weight:800;">' + esc(t.nameVN) +
            (t.accessType === 'VIP' ? ' <span class="pill pill-amber">🔒 VIP</span>' : ' <span class="pill pill-green">FREE</span>') +
            (t.status === 'HIDDEN' ? ' <span class="pill pill-red">Ẩn</span>' : '') +
          '</div>' +
          '<div style="font-size:11.5px;color:#64748b;">' + esc(t.nameEN || '') + ' · ' + cnt + ' vật thể · Nền: ' + esc(t.bgImageUrl ? 'Ảnh URL' : t.bgPreset) + '</div>' +
        '</div>' +
        '<button type="button" class="adm-btn adm-btn-outline adm-btn-sm">✏️</button>';

      row.onclick = function() { admState.selectedTopicForGroups = t.id; renderTopicsAndGroups(); };
      row.querySelector('button').onclick = function(e) { e.stopPropagation(); openTopicModal(t); };
      tWrap.appendChild(row);
    });

    var selTopic = appS.topics.find(function(t) { return t.id === admState.selectedTopicForGroups; });
    $('admGroupsHeading').textContent = selTopic ? ('2. Nhóm con — ' + selTopic.nameVN) : '2. Nhóm con';
    var gWrap = $('admGroupsList');
    gWrap.innerHTML = '';
    var groups = appS.groups.filter(function(g) { return g.topicId === admState.selectedTopicForGroups; });
    if (!groups.length) {
      gWrap.innerHTML = '<div style="font-size:12px;color:#64748b;padding:12px;text-align:center;">Chưa có nhóm con nào trong chủ đề này.</div>';
      return;
    }
    groups.forEach(function(g) {
      var cnt = appS.items.filter(function(x) { return x.groupId === g.id; }).length;
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:9px;border:1px solid #E2E8F0;background:#fff;';
      row.innerHTML =
        '<span style="font-size:18px;">' + esc(g.icon || '🏷️') + '</span>' +
        '<div style="flex:1;"><div style="font-size:13px;font-weight:700;">' + esc(g.nameVN) + '</div><div style="font-size:11px;color:#64748b;">' + esc(g.nameEN || '') + ' · ' + cnt + ' mục · ' + esc(g.habitat) + '</div></div>' +
        '<button type="button" class="adm-btn adm-btn-outline adm-btn-sm">✏️</button>';
      row.querySelector('button').onclick = function() { openGroupModal(g); };
      gWrap.appendChild(row);
    });
  }

  function openTopicModal(t) {
    $('admTopicModalTitle').textContent = t ? ('Sửa Chủ đề: ' + t.nameVN) : 'Thêm Chủ đề mới';
    $('atId').value = t ? t.id : '';
    $('atNameVN').value = t ? t.nameVN : '';
    $('atNameEN').value = t ? t.nameEN : '';
    $('atIcon').value = t ? t.icon : '🌟';
    $('atCatalogName').value = t ? t.catalogName : '';
    $('atOrder').value = t ? t.order : (window.HLApp.state.topics.length + 1);
    $('atStatus').value = t ? t.status : 'ACTIVE';
    $('atAccessType').value = (t && t.accessType === 'VIP') ? 'VIP' : 'FREE';
    $('atPrimaryColor').value = t ? t.primaryColor : '#2563EB';
    $('atDiceColor').value = t ? t.diceBtnColor : '#EA580C';
    $('atBgPreset').value = t ? t.bgPreset : 'polka';
    $('atBgTop').value = t ? t.bgColorTop : '#FFFDF7';
    $('atBgBottom').value = t ? t.bgColorBottom : '#E0F2FE';
    $('atBgImageUrl').value = t ? t.bgImageUrl : '';
    $('btnAdmDeleteTopic').style.display = t ? 'inline-flex' : 'none';
    $('admTopicModal').classList.add('open');
  }

  function openGroupModal(g) {
    var appS = window.HLApp.state;
    $('admGroupModalTitle').textContent = g ? ('Sửa Nhóm: ' + g.nameVN) : 'Thêm Nhóm mới';
    $('agId').value = g ? g.id : '';
    var tSel = $('agTopicId'); tSel.innerHTML = '';
    appS.topics.forEach(function(t) {
      var o = document.createElement('option'); o.value = t.id; o.textContent = (t.icon || '') + ' ' + t.nameVN; tSel.appendChild(o);
    });
    tSel.value = g ? g.topicId : (admState.selectedTopicForGroups || (appS.topics[0] && appS.topics[0].id));
    $('agNameVN').value = g ? g.nameVN : '';
    $('agNameEN').value = g ? g.nameEN : '';
    $('agIcon').value = g ? g.icon : '🐟';
    $('agHabitat').value = g ? g.habitat : 'none';
    fillSelect($('agDefaultColor'), COLOR_LIST);
    $('agDefaultColor').value = g ? g.defaultColor : 'teal';
    $('agOrder').value = g ? g.order : 1;
    $('btnAdmDeleteGroup').style.display = g ? 'inline-flex' : 'none';
    $('admGroupModal').classList.add('open');
  }

  // ==================== TAB 3: ITEMS & SVG ====================
  function renderItemFilters() {
    var appS = window.HLApp.state;
    var tf = $('admItemTopicFilter');
    tf.innerHTML = '<option value="ALL">📚 Tất cả chủ đề</option>';
    appS.topics.forEach(function(t) {
      var o = document.createElement('option'); o.value = t.id; o.textContent = (t.icon || '') + ' ' + t.nameVN; tf.appendChild(o);
    });
    tf.value = admState.itemTopicFilter;

    var gf = $('admItemGroupFilter');
    gf.innerHTML = '<option value="ALL">🏷️ Tất cả nhóm</option>';
    var groups = admState.itemTopicFilter === 'ALL' ? appS.groups : appS.groups.filter(function(g) { return g.topicId === admState.itemTopicFilter; });
    groups.forEach(function(g) {
      var o = document.createElement('option'); o.value = g.id; o.textContent = (g.icon || '') + ' ' + g.nameVN; gf.appendChild(o);
    });
    gf.value = admState.itemGroupFilter;
  }

  function renderItemsList() {
    var appS = window.HLApp.state;
    var kw = admState.itemSearch.toLowerCase().trim();
    var filtered = appS.items.filter(function(it) {
      if (admState.itemTopicFilter !== 'ALL' && it.topicId !== admState.itemTopicFilter) return false;
      if (admState.itemGroupFilter !== 'ALL' && it.groupId !== admState.itemGroupFilter) return false;
      if (kw) {
        var hay = (it.nameVN + ' ' + it.nameEN + ' ' + it.speakVN + ' ' + it.similarTag).toLowerCase();
        if (hay.indexOf(kw) === -1) return false;
      }
      return true;
    });

    $('admItemsTitle').textContent = 'Kho Vật thể (' + filtered.length + ' / ' + appS.items.length + ')';
    var totalPages = Math.max(1, Math.ceil(filtered.length / admState.itemPerPage));
    if (admState.itemPage > totalPages) admState.itemPage = totalPages;
    var start = (admState.itemPage - 1) * admState.itemPerPage;
    var slice = filtered.slice(start, start + admState.itemPerPage);

    $('admPageInfo').textContent = filtered.length ? ('Hiển thị ' + (start + 1) + ' – ' + (start + slice.length) + ' / ' + filtered.length) : 'Không có dữ liệu';
    $('admPageNum').textContent = admState.itemPage + ' / ' + totalPages;
    $('btnAdmPrevPage').disabled = admState.itemPage <= 1;
    $('btnAdmNextPage').disabled = admState.itemPage >= totalPages;

    var tMap = {}; appS.topics.forEach(function(t) { tMap[t.id] = t; });
    var gMap = {}; appS.groups.forEach(function(g) { gMap[g.id] = g; });

    var list = $('admItemsList');
    list.innerHTML = '';
    slice.forEach(function(it) {
      var row = document.createElement('div');
      row.className = 'adm-item-row';

      var th = document.createElement('div');
      th.className = 'adm-item-thumb';
      th.setAttribute('data-svg-item-id', it.id);
      if (it.imageUrl) th.innerHTML = '<img loading="lazy" referrerpolicy="no-referrer" src="' + esc(it.imageUrl) + '">';
      else if (appS.svgCache[it.id]) th.innerHTML = appS.svgCache[it.id];
      else if (it.hasSvg) th.innerHTML = '<span style="font-size:11px;font-weight:700;color:#64748b;">⏳</span>';
      else th.innerHTML = '<span style="font-size:26px;font-weight:800;">' + esc(it.emoji || '❓') + '</span>';

      var info = document.createElement('div');
      info.innerHTML =
        '<div style="font-size:13.5px;font-weight:800;">' + esc(it.nameVN) +
          (it.nameEN ? ' <span style="color:#2563EB;font-weight:700;">(' + esc(it.nameEN) + ')</span>' : '') +
        '</div>' +
        '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px;">' +
          (tMap[it.topicId] ? '<span class="pill pill-blue">' + esc(tMap[it.topicId].nameVN) + '</span>' : '') +
          (gMap[it.groupId] ? '<span class="pill pill-green">' + esc(gMap[it.groupId].nameVN) + '</span>' : '') +
          (it.hasSvg ? '<span class="pill pill-amber">📐 SVG</span>' : '') +
          (it.imageUrl ? '<span class="pill pill-amber">🔗 Ảnh URL</span>' : '') +
          (it.similarTag ? '<span class="pill" style="background:#F3E8FF;color:#6B21A8;">Tag: ' + esc(it.similarTag) + '</span>' : '') +
        '</div>';

      var acts = document.createElement('div');
      acts.style.cssText = 'display:flex;gap:5px;';
      acts.innerHTML =
        '<button type="button" class="adm-btn adm-btn-outline adm-btn-sm" data-a="spk" title="Đọc thử song ngữ">🔊</button>' +
        '<button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-a="edit">✏️ Sửa</button>' +
        '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-a="del">🗑️</button>';

      acts.querySelector('[data-a="spk"]').onclick = function() { window.HLApp.speakItemByLangMode(it, 'both'); };
      acts.querySelector('[data-a="edit"]').onclick = function() { openItemModal(it); };
      acts.querySelector('[data-a="del"]').onclick = function() {
        if (!confirm('Xóa vật thể "' + it.nameVN + '"?')) return;
        window.HLApp.showLoader('Đang xóa...');
        google.script.run
          .withSuccessHandler(function(res) {
            window.HLApp.hideLoader();
            if (res && res.ok) { window.HLApp.reloadBundleFromAdmin(res.bundle); renderItemsList(); window.HLApp.showToast('🗑️ Đã xóa vật thể!'); }
          })
          .withFailureHandler(function(e) { window.HLApp.hideLoader(); window.HLApp.showToast(e.message); })
          .apiAdminDeleteItem(window.HLApp.state.auth, it.id);
      };

      row.appendChild(th); row.appendChild(info); row.appendChild(acts);
      list.appendChild(row);
    });

    var missingTopicSet = new Set();
    slice.forEach(function(it) { if (it.hasSvg && !appS.svgCache[it.id]) missingTopicSet.add(it.topicId); });
    if (missingTopicSet.size > 0 && window.HLApp.ensureTopicsSvgsLoaded) {
      window.HLApp.ensureTopicsSvgsLoaded(Array.from(missingTopicSet)).then(function() {
        slice.forEach(function(it) {
          if (it.hasSvg && appS.svgCache[it.id]) {
            var box = list.querySelector('[data-svg-item-id="' + it.id + '"]');
            if (box && !it.imageUrl) box.innerHTML = appS.svgCache[it.id];
          }
        });
      });
    }
  }

  function fillAiGroupSelect(topicId, chosenGroupId) {
    var gSel = $('aiGroupId'); gSel.innerHTML = '';
    var groups = window.HLApp.state.groups.filter(function(g) { return g.topicId === topicId; });
    groups.forEach(function(g) {
      var o = document.createElement('option'); o.value = g.id; o.textContent = (g.icon || '') + ' ' + g.nameVN; gSel.appendChild(o);
    });
    if (chosenGroupId && groups.some(function(g) { return g.id === chosenGroupId; })) gSel.value = chosenGroupId;
  }

  function updateItemModalPreview() {
    var box = $('aiPreviewBox');
    var url = $('aiImageUrl').value.trim(), svg = $('aiSvgCode').value.trim(), emo = $('aiEmoji').value.trim();
    box.innerHTML = '';
    if (url) box.innerHTML = '<img referrerpolicy="no-referrer" style="max-width:95%;max-height:95%;object-fit:contain;" src="' + esc(url) + '">';
    else if (svg) {
      box.innerHTML = '<div style="width:90%;height:90%;display:flex;align-items:center;justify-content:center;">' + svg + '</div>';
      var sEl = box.querySelector('svg'); if (sEl) { sEl.style.width = '100%'; sEl.style.height = '100%'; }
    } else box.innerHTML = '<span style="font-size:84px;font-weight:800;">' + esc(emo || '❓') + '</span>';

    if (svg) $('aiSvgStat').textContent = '📐 SVG: ' + svg.length.toLocaleString() + ' ký tự (~' + (svg.length / 1024).toFixed(1) + ' KB) → tự lưu ' + Math.ceil(svg.length / 40000) + ' ô trên KHO_SVG';
    else $('aiSvgStat').textContent = 'Không có mã SVG (để trống nếu dùng Ảnh URL hoặc Emoji)';
  }

  function openItemModal(it) {
    var appS = window.HLApp.state;
    admState.svgTouched = false;
    $('admItemModalTitle').textContent = it ? ('Sửa: ' + it.nameVN) : 'Thêm Vật thể mới';
    $('aiId').value = it ? it.id : '';
    var tSel = $('aiTopicId'); tSel.innerHTML = '';
    appS.topics.forEach(function(t) {
      var o = document.createElement('option'); o.value = t.id; o.textContent = (t.icon || '') + ' ' + t.nameVN; tSel.appendChild(o);
    });
    var tid = it ? it.topicId : (admState.itemTopicFilter !== 'ALL' ? admState.itemTopicFilter : (appS.topics[0] && appS.topics[0].id));
    tSel.value = tid;
    fillAiGroupSelect(tid, it ? it.groupId : '');
    fillSelect($('aiColor'), COLOR_LIST, '(Mặc định nhóm)');
    fillSelect($('aiSfx'), SFX_LIST);

    $('aiNameVN').value = it ? it.nameVN : ''; $('aiSpeakVN').value = it ? it.speakVN : '';
    $('aiNameEN').value = it ? it.nameEN : ''; $('aiSpeakEN').value = it ? it.speakEN : '';
    $('aiEmoji').value = it ? it.emoji : ''; $('aiImageUrl').value = it ? it.imageUrl : '';
    $('aiColor').value = it ? it.color : ''; $('aiSfx').value = it ? it.sfx : '';
    $('aiAudioUrl').value = it ? it.audioUrl : ''; $('aiSimilarTag').value = it ? it.similarTag : '';
    $('aiSvgCode').value = '';
    $('btnAdmDeleteItem').style.display = it ? 'inline-flex' : 'none';
    $('admItemModal').classList.add('open');

    if (it && it.hasSvg) {
      if (appS.svgCache[it.id]) { $('aiSvgCode').value = appS.svgCache[it.id]; updateItemModalPreview(); }
      else {
        $('aiSvgStat').textContent = '⏳ Đang tải mã SVG từ KHO_SVG...';
        google.script.run.withSuccessHandler(function(res) {
          if (res && res.ok) { $('aiSvgCode').value = res.svgCode || ''; if (res.svgCode) appS.svgCache[it.id] = res.svgCode; updateItemModalPreview(); }
        }).apiGetSingleItemSvg(appS.auth, it.id);
      }
    } else updateItemModalPreview();
  }

  // ==================== TAB 4: HUY HIỆU (IMAGE_URL + SVG + EMOJI) ====================
  function renderBadgesAdminList() {
    var appS = window.HLApp.state;
    var badges = appS.badges || [];
    $('admBadgesTitle').textContent = '🏅 Kho Huy hiệu / Sticker thưởng (' + badges.length + ')';
    var list = $('admBadgesList');
    list.innerHTML = '';

    if (!badges.length) {
      list.innerHTML = '<div style="text-align:center;padding:20px;color:#64748b;">Chưa có huy hiệu nào. Bấm "✨ Nạp 8 huy hiệu mẫu" để khởi tạo ngay!</div>';
      return;
    }

    var needSvgFetch = false;
    badges.forEach(function(b) {
      var row = document.createElement('div');
      row.className = 'adm-item-row';

      var th = document.createElement('div');
      th.className = 'adm-item-thumb';
      th.setAttribute('data-badge-svg-id', b.id);
      if (b.imageUrl) th.innerHTML = '<img loading="lazy" referrerpolicy="no-referrer" src="' + esc(b.imageUrl) + '">';
      else if (appS.svgCache[b.id]) th.innerHTML = appS.svgCache[b.id];
      else if (b.hasSvg) { needSvgFetch = true; th.innerHTML = '<span style="font-size:11px;color:#64748b;">⏳</span>'; }
      else th.innerHTML = '<span style="font-size:28px;">' + esc(b.emoji || '🏅') + '</span>';

      var info = document.createElement('div');
      info.innerHTML =
        '<div style="font-size:13.5px;font-weight:800;">' + esc(b.nameVN) +
          (b.nameEN ? ' <span style="color:#2563EB;font-weight:700;">(' + esc(b.nameEN) + ')</span>' : '') +
        '</div>' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:3px;">' +
          '<span class="pill pill-amber">⭐ Mốc ' + b.stars + ' sao</span>' +
          (b.imageUrl ? '<span class="pill pill-blue">🔗 Ảnh URL</span>' : '') +
          (b.hasSvg ? '<span class="pill pill-green">📐 SVG</span>' : '') +
          (b.desc ? '<span style="font-size:11.5px;color:#64748b;">' + esc(b.desc) + '</span>' : '') +
        '</div>';

      var acts = document.createElement('div');
      acts.style.cssText = 'display:flex;gap:5px;';
      acts.innerHTML =
        '<button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-a="edit">✏️ Sửa</button>' +
        '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-a="del">🗑️</button>';
      acts.querySelector('[data-a="edit"]').onclick = function() { openBadgeModal(b); };
      acts.querySelector('[data-a="del"]').onclick = function() {
        if (!confirm('Xóa huy hiệu "' + b.nameVN + '"?')) return;
        window.HLApp.showLoader('Đang xóa huy hiệu...');
        google.script.run.withSuccessHandler(function(res) {
          window.HLApp.hideLoader();
          if (res && res.ok) { window.HLApp.reloadBundleFromAdmin(res.bundle); renderBadgesAdminList(); window.HLApp.showToast('🗑️ Đã xóa huy hiệu!'); }
        }).apiAdminDeleteBadge(appS.auth, b.id);
      };

      row.appendChild(th); row.appendChild(info); row.appendChild(acts);
      list.appendChild(row);
    });

    if (needSvgFetch && window.HLApp.ensureTopicSvgsLoaded) {
      window.HLApp.ensureTopicSvgsLoaded('__BADGES__').then(function() {
        badges.forEach(function(b) {
          if (b.hasSvg && appS.svgCache[b.id] && !b.imageUrl) {
            var box = list.querySelector('[data-badge-svg-id="' + b.id + '"]');
            if (box) box.innerHTML = appS.svgCache[b.id];
          }
        });
      });
    }
  }

  function updateBadgeModalPreview() {
    var box = $('abgPreviewBox');
    var url = $('abgImageUrl').value.trim(), svg = $('abgSvgCode').value.trim(), emo = $('abgEmoji').value.trim();
    box.innerHTML = '';
    if (url) box.innerHTML = '<img referrerpolicy="no-referrer" style="max-width:95%;max-height:95%;object-fit:contain;" src="' + esc(url) + '">';
    else if (svg) {
      box.innerHTML = '<div style="width:90%;height:90%;display:flex;align-items:center;justify-content:center;">' + svg + '</div>';
      var sEl = box.querySelector('svg'); if (sEl) { sEl.style.width = '100%'; sEl.style.height = '100%'; }
    } else box.innerHTML = '<span style="font-size:76px;">' + esc(emo || '🏅') + '</span>';

    if (svg) $('abgSvgStat').textContent = '📐 SVG: ' + svg.length.toLocaleString() + ' ký tự (~' + (svg.length / 1024).toFixed(1) + ' KB)';
    else $('abgSvgStat').textContent = 'Chưa có SVG (dùng Link ảnh URL hoặc Emoji)';
  }

  function openBadgeModal(b) {
    var appS = window.HLApp.state;
    admState.badgeSvgTouched = false;
    $('admBadgeModalTitle').textContent = b ? ('Sửa Huy hiệu: ' + b.nameVN) : 'Thêm Huy hiệu mới';
    $('abgId').value = b ? b.id : '';
    $('abgNameVN').value = b ? b.nameVN : '';
    $('abgNameEN').value = b ? b.nameEN : '';
    $('abgStars').value = b ? b.stars : 50;
    $('abgEmoji').value = b ? b.emoji : '🏅';
    $('abgOrder').value = b ? b.order : ((appS.badges || []).length + 1);
    $('abgDesc').value = b ? b.desc : '';
    $('abgImageUrl').value = b ? b.imageUrl : '';
    $('abgSvgCode').value = '';
    $('btnAdmDeleteBadge').style.display = b ? 'inline-flex' : 'none';
    $('admBadgeModal').classList.add('open');

    if (b && b.hasSvg) {
      if (appS.svgCache[b.id]) { $('abgSvgCode').value = appS.svgCache[b.id]; updateBadgeModalPreview(); }
      else {
        $('abgSvgStat').textContent = '⏳ Đang tải SVG...';
        google.script.run.withSuccessHandler(function(res) {
          if (res && res.ok) { $('abgSvgCode').value = res.svgCode || ''; if (res.svgCode) appS.svgCache[b.id] = res.svgCode; updateBadgeModalPreview(); }
        }).apiGetSingleItemSvg(appS.auth, b.id);
      }
    } else updateBadgeModalPreview();
  }

  // ==================== EVENTS ====================
  function bindAdminEvents() {
    $('btnExitAdmin').onclick = close;
    $('admTabBar').addEventListener('click', function(e) {
      var b = e.target.closest('.adm-tab-btn');
      if (!b) return;
      $('admTabBar').querySelectorAll('.adm-tab-btn').forEach(function(x) { x.classList.toggle('active', x === b); });
      var map = { users: 'admPaneUsers', topics: 'admPaneTopics', items: 'admPaneItems', badges: 'admPaneBadges', config: 'admPaneConfig' };
      Object.keys(map).forEach(function(k) { $(map[k]).classList.toggle('active', k === b.dataset.tab); });
    });

    // Users & Filters
    $('btnAdmRefreshUsers').onclick = fetchAdminUsers;
    $('btnAdmAddUser').onclick = function() { openUserModal(null); };
    $('btnCloseAdmUserModal').onclick = function() { $('admUserModal').classList.remove('open'); };
    $('btnCloseAdmHandover').onclick = function() { $('admHandoverModal').classList.remove('open'); };
    $('btnAdmHandoverClose2').onclick = function() { $('admHandoverModal').classList.remove('open'); };
    $('admHandoverModal').onclick = function(e) { if (e.target === $('admHandoverModal')) $('admHandoverModal').classList.remove('open'); };
    $('btnAdmHandoverCopy').onclick = function() {
      var ta = $('admHandoverText');
      var txt = ta ? ta.value : '';
      if (!txt) return;
      var okToast = function() { window.HLApp.showToast('📋 Đã sao chép tin nhắn bàn giao! Dán thẳng sang Zalo nhé!'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(okToast).catch(function() {
          ta.select(); try { document.execCommand('copy'); } catch (e) {} okToast();
        });
      } else {
        ta.select(); try { document.execCommand('copy'); } catch (e) {} okToast();
      }
    };
    $('admUserFilterBar').addEventListener('click', function(e) {
      var b = e.target.closest('.adm-filter-pill'); if (!b) return;
      admState.userFilter = b.dataset.flt;
      $('admUserFilterBar').querySelectorAll('.adm-filter-pill').forEach(function(x) { x.classList.toggle('active', x === b); });
      renderUsersTable();
    });
    bindAntiAutofill($('admUserSearch'), true);
    bindAntiAutofill($('admItemSearch'), true);
    bindAntiAutofill($('auUsername'), false);
    bindAntiAutofill($('auPassword'), false);
    if ($('admUserSearch')) { $('admUserSearch').value = ''; admState.userSearch = ''; }
    $('admUserSearch').oninput = function(e) { admState.userSearch = e.target.value; renderUsersTable(); };
    $('auRole').onchange = syncUserExpiryPreview;
    $('auExpiresAt').oninput = syncUserExpiryPreview;
    $('auUnlockAll').onchange = function() {
      var isAll = $('auUnlockAll').checked;
      $('auVipTopicsBox').querySelectorAll('input[type="checkbox"]').forEach(function(cb) {
        cb.disabled = isAll;
        if (isAll) cb.checked = true;
      });
    };
    $('auExpiryPresets').addEventListener('click', function(e) {
      var b = e.target.closest('button[data-exp]'); if (!b) return;
      var k = b.dataset.exp;
      if (k === 'forever') $('auExpiresAt').value = '';
      else if (k === '1m') $('auExpiresAt').value = addMonthsYmd(1);
      else if (k === '3m') $('auExpiresAt').value = addMonthsYmd(3);
      else if (k === '6m') $('auExpiresAt').value = addMonthsYmd(6);
      else if (k === '1y') $('auExpiresAt').value = addMonthsYmd(12);
      syncUserExpiryPreview();
    });
    $('btnAdmSaveUser').onclick = function() {
      var unlocked = '';
      if ($('auRole').value === 'admin' || $('auUnlockAll').checked) {
        unlocked = 'ALL';
      } else {
        unlocked = Array.from($('auVipTopicsBox').querySelectorAll('input[type="checkbox"]:checked'))
          .map(function(cb) { return cb.value; }).join(',');
      }
      var payload = {
        userId: $('auId').value, username: $('auUsername').value.trim(),
        fullName: $('auFullName').value.trim(), password: $('auPassword').value,
        role: $('auRole').value, status: $('auStatus').value,
        expiresAt: $('auRole').value === 'admin' ? '' : $('auExpiresAt').value,
        unlockedTopics: unlocked,
        dailyLimitMinutes: Number($('auDailyLimit').value) || 0,
        bedtimeRange: $('auBedtime').value.trim(),
        note: $('auNote').value.trim()
      };
      window.HLApp.showLoader('Đang lưu tài khoản...');
      google.script.run
        .withSuccessHandler(function(res) {
          window.HLApp.hideLoader();
          if (res && res.ok) {
            if (payload.password) admState.recentPasswords[payload.username.toLowerCase()] = payload.password;
            $('admUserModal').classList.remove('open');
            fetchAdminUsers();
            window.HLApp.showToast('✅ ' + res.message);
            if (!payload.userId && payload.role !== 'admin') {
              openHandoverModal({
                username: payload.username.toLowerCase(),
                fullName: payload.fullName,
                role: payload.role,
                expiresAt: payload.expiresAt,
                unlockedTopics: payload.unlockedTopics
              }, payload.password);
            }
          }
          else alert((res && res.error) || 'Lỗi lưu tài khoản!');
        })
        .withFailureHandler(function(e) { window.HLApp.hideLoader(); alert(e.message); })
        .apiAdminSaveUser(window.HLApp.state.auth, payload);
    };

    // Topics & Groups
    $('btnAdmAddTopic').onclick = function() { openTopicModal(null); };
    $('btnCloseAdmTopicModal').onclick = function() { $('admTopicModal').classList.remove('open'); };
    $('btnAdmSaveTopic').onclick = function() {
      var obj = {
        id: $('atId').value, nameVN: $('atNameVN').value.trim(), nameEN: $('atNameEN').value.trim(),
        icon: $('atIcon').value.trim(), catalogName: $('atCatalogName').value.trim(),
        order: Number($('atOrder').value) || 1, status: $('atStatus').value,
        accessType: $('atAccessType').value,
        primaryColor: $('atPrimaryColor').value, diceBtnColor: $('atDiceColor').value,
        bgPreset: $('atBgPreset').value, bgColorTop: $('atBgTop').value,
        bgColorBottom: $('atBgBottom').value, bgImageUrl: $('atBgImageUrl').value.trim()
      };
      window.HLApp.showLoader('Đang lưu chủ đề...');
      google.script.run
        .withSuccessHandler(function(res) {
          window.HLApp.hideLoader();
          if (res && res.ok) {
            window.HLApp.reloadBundleFromAdmin(res.bundle);
            admState.selectedTopicForGroups = res.id;
            $('admTopicModal').classList.remove('open');
            renderTopicsAndGroups(); renderItemFilters(); renderItemsList();
            window.HLApp.showToast('✅ Đã lưu chủ đề!');
          } else alert((res && res.error) || 'Lỗi!');
        })
        .withFailureHandler(function(e) { window.HLApp.hideLoader(); alert(e.message); })
        .apiAdminSaveTopic(window.HLApp.state.auth, obj);
    };
    $('btnAdmDeleteTopic').onclick = function() {
      var id = $('atId').value;
      if (!id || !confirm('Xóa chủ đề này cùng toàn bộ nhóm, vật thể và SVG bên trong?')) return;
      window.HLApp.showLoader('Đang xóa chủ đề...');
      google.script.run.withSuccessHandler(function(res) {
        window.HLApp.hideLoader();
        if (res && res.ok) {
          window.HLApp.reloadBundleFromAdmin(res.bundle);
          admState.selectedTopicForGroups = window.HLApp.state.topics[0] ? window.HLApp.state.topics[0].id : '';
          $('admTopicModal').classList.remove('open');
          renderTopicsAndGroups(); renderItemFilters(); renderItemsList();
          window.HLApp.showToast('🗑️ Đã xóa chủ đề!');
        }
      }).apiAdminDeleteTopic(window.HLApp.state.auth, id);
    };

    $('btnAdmAddGroup').onclick = function() { openGroupModal(null); };
    $('btnCloseAdmGroupModal').onclick = function() { $('admGroupModal').classList.remove('open'); };
    $('btnAdmSaveGroup').onclick = function() {
      var obj = {
        id: $('agId').value, topicId: $('agTopicId').value, nameVN: $('agNameVN').value.trim(),
        nameEN: $('agNameEN').value.trim(), icon: $('agIcon').value.trim(),
        habitat: $('agHabitat').value, defaultColor: $('agDefaultColor').value, order: Number($('agOrder').value) || 1
      };
      window.HLApp.showLoader('Đang lưu nhóm...');
      google.script.run.withSuccessHandler(function(res) {
        window.HLApp.hideLoader();
        if (res && res.ok) {
          window.HLApp.reloadBundleFromAdmin(res.bundle);
          $('admGroupModal').classList.remove('open');
          renderTopicsAndGroups(); renderItemFilters();
          window.HLApp.showToast('✅ Đã lưu nhóm!');
        } else alert((res && res.error) || 'Lỗi!');
      }).apiAdminSaveGroup(window.HLApp.state.auth, obj);
    };
    $('btnAdmDeleteGroup').onclick = function() {
      var id = $('agId').value;
      if (!id || !confirm('Xóa nhóm này cùng toàn bộ vật thể thuộc nhóm?')) return;
      window.HLApp.showLoader('Đang xóa nhóm...');
      google.script.run.withSuccessHandler(function(res) {
        window.HLApp.hideLoader();
        if (res && res.ok) {
          window.HLApp.reloadBundleFromAdmin(res.bundle);
          $('admGroupModal').classList.remove('open');
          renderTopicsAndGroups(); renderItemFilters(); renderItemsList();
          window.HLApp.showToast('🗑️ Đã xóa nhóm!');
        }
      }).apiAdminDeleteGroup(window.HLApp.state.auth, id);
    };

    // Items & SVG
    $('admItemSearch').oninput = function(e) { admState.itemSearch = e.target.value; admState.itemPage = 1; renderItemsList(); };
    $('admItemTopicFilter').onchange = function(e) { admState.itemTopicFilter = e.target.value; admState.itemGroupFilter = 'ALL'; admState.itemPage = 1; renderItemFilters(); renderItemsList(); };
    $('admItemGroupFilter').onchange = function(e) { admState.itemGroupFilter = e.target.value; admState.itemPage = 1; renderItemsList(); };
    $('btnAdmPrevPage').onclick = function() { if (admState.itemPage > 1) { admState.itemPage--; renderItemsList(); } };
    $('btnAdmNextPage').onclick = function() { admState.itemPage++; renderItemsList(); };
    $('btnAdmAddItem').onclick = function() { openItemModal(null); };
    $('btnCloseAdmItemModal').onclick = function() { $('admItemModal').classList.remove('open'); };
    $('aiTopicId').onchange = function(e) { fillAiGroupSelect(e.target.value, ''); };
    $('aiImageUrl').oninput = updateItemModalPreview;
    $('aiEmoji').oninput = updateItemModalPreview;
    $('aiSvgCode').oninput = function() { admState.svgTouched = true; updateItemModalPreview(); };
    $('btnAiClearSvg').onclick = function() { $('aiSvgCode').value = ''; admState.svgTouched = true; updateItemModalPreview(); };
    $('btnAiLoadSvgFile').onclick = function() { $('aiSvgFileInput').click(); };
    $('aiSvgFileInput').onchange = function(e) {
      var f = e.target.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function(ev) { $('aiSvgCode').value = String(ev.target.result || '').trim(); admState.svgTouched = true; updateItemModalPreview(); e.target.value = ''; };
      r.readAsText(f, 'UTF-8');
    };
    function getDraftItemForTest() {
      return { nameVN: $('aiNameVN').value.trim(), speakVN: $('aiSpeakVN').value.trim(), nameEN: $('aiNameEN').value.trim(), speakEN: $('aiSpeakEN').value.trim(), sfx: $('aiSfx').value, audioUrl: $('aiAudioUrl').value.trim() };
    }
    $('btnAiTestVN').onclick = function() { window.HLApp.speakItemByLangMode(getDraftItemForTest(), 'vi'); };
    $('btnAiTestEN').onclick = function() { window.HLApp.speakItemByLangMode(getDraftItemForTest(), 'en'); };
    $('btnAiTestBoth').onclick = function() { window.HLApp.speakItemByLangMode(getDraftItemForTest(), 'both'); };
    $('btnAiTestSfx').onclick = function() { window.HLApp.playItemSound(getDraftItemForTest()); };
    $('btnAdmSaveItem').onclick = function() {
      var nameVN = $('aiNameVN').value.trim(); if (!nameVN) { alert('Vui lòng nhập Tên Tiếng Việt!'); return; }
      var id = $('aiId').value;
      var existing = id ? window.HLApp.state.items.find(function(x) { return x.id === id; }) : null;
      var payload = {
        id: id, topicId: $('aiTopicId').value, groupId: $('aiGroupId').value,
        nameVN: nameVN, speakVN: $('aiSpeakVN').value.trim(), nameEN: $('aiNameEN').value.trim(), speakEN: $('aiSpeakEN').value.trim(),
        emoji: $('aiEmoji').value.trim(), imageUrl: $('aiImageUrl').value.trim(), color: $('aiColor').value,
        sfx: $('aiSfx').value, audioUrl: $('aiAudioUrl').value.trim(), similarTag: $('aiSimilarTag').value.trim(),
        habitat: existing ? existing.habitat : '', hasSvg: existing ? existing.hasSvg : false,
        svgTouched: admState.svgTouched || !id, svgCode: $('aiSvgCode').value.trim()
      };
      window.HLApp.showLoader('Đang lưu vật thể & SVG lên Sheets...');
      google.script.run.withSuccessHandler(function(res) {
        window.HLApp.hideLoader();
        if (res && res.ok) { window.HLApp.reloadBundleFromAdmin(res.bundle); $('admItemModal').classList.remove('open'); renderTopicsAndGroups(); renderItemsList(); window.HLApp.showToast('✅ Đã lưu vật thể!'); }
        else alert((res && res.error) || 'Lỗi!');
      }).apiAdminSaveItem(window.HLApp.state.auth, payload);
    };
    $('btnAdmDeleteItem').onclick = function() {
      var id = $('aiId').value; if (!id || !confirm('Xóa vĩnh viễn vật thể này?')) return;
      window.HLApp.showLoader('Đang xóa...');
      google.script.run.withSuccessHandler(function(res) {
        window.HLApp.hideLoader();
        if (res && res.ok) { window.HLApp.reloadBundleFromAdmin(res.bundle); $('admItemModal').classList.remove('open'); renderItemsList(); window.HLApp.showToast('🗑️ Đã xóa!'); }
      }).apiAdminDeleteItem(window.HLApp.state.auth, id);
    };

    // Badges CRUD
    $('btnAdmAddBadge').onclick = function() { openBadgeModal(null); };
    $('btnCloseAdmBadgeModal').onclick = function() { $('admBadgeModal').classList.remove('open'); };
    $('abgImageUrl').oninput = updateBadgeModalPreview;
    $('abgEmoji').oninput = updateBadgeModalPreview;
    $('abgSvgCode').oninput = function() { admState.badgeSvgTouched = true; updateBadgeModalPreview(); };
    $('btnAbgClearSvg').onclick = function() { $('abgSvgCode').value = ''; admState.badgeSvgTouched = true; updateBadgeModalPreview(); };
    $('btnAbgLoadSvg').onclick = function() { $('abgSvgFileInput').click(); };
    $('abgSvgFileInput').onchange = function(e) {
      var f = e.target.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function(ev) { $('abgSvgCode').value = String(ev.target.result || '').trim(); admState.badgeSvgTouched = true; updateBadgeModalPreview(); e.target.value = ''; };
      r.readAsText(f, 'UTF-8');
    };
    $('btnAdmSaveBadge').onclick = function() {
      var nameVN = $('abgNameVN').value.trim(); if (!nameVN) { alert('Nhập tên huy hiệu!'); return; }
      var id = $('abgId').value;
      var existing = id ? (window.HLApp.state.badges || []).find(function(x) { return x.id === id; }) : null;
      var payload = {
        id: id, nameVN: nameVN, nameEN: $('abgNameEN').value.trim(), desc: $('abgDesc').value.trim(),
        stars: Number($('abgStars').value) || 10, emoji: $('abgEmoji').value.trim() || '🏅',
        imageUrl: $('abgImageUrl').value.trim(), order: Number($('abgOrder').value) || 1,
        hasSvg: existing ? existing.hasSvg : false, svgTouched: admState.badgeSvgTouched || !id,
        svgCode: $('abgSvgCode').value.trim()
      };
      window.HLApp.showLoader('Đang lưu huy hiệu...');
      google.script.run.withSuccessHandler(function(res) {
        window.HLApp.hideLoader();
        if (res && res.ok) { window.HLApp.reloadBundleFromAdmin(res.bundle); $('admBadgeModal').classList.remove('open'); renderBadgesAdminList(); window.HLApp.showToast('✅ Đã lưu huy hiệu!'); }
        else alert((res && res.error) || 'Lỗi!');
      }).apiAdminSaveBadge(window.HLApp.state.auth, payload);
    };
    $('btnAdmDeleteBadge').onclick = function() {
      var id = $('abgId').value; if (!id || !confirm('Xóa huy hiệu này?')) return;
      window.HLApp.showLoader('Đang xóa...');
      google.script.run.withSuccessHandler(function(res) {
        window.HLApp.hideLoader();
        if (res && res.ok) { window.HLApp.reloadBundleFromAdmin(res.bundle); $('admBadgeModal').classList.remove('open'); renderBadgesAdminList(); window.HLApp.showToast('🗑️ Đã xóa huy hiệu!'); }
      }).apiAdminDeleteBadge(window.HLApp.state.auth, id);
    };
    $('btnAdmSeedBadges').onclick = function() {
      if (!confirm('Nạp bổ sung 8 huy hiệu SVG mặc định (mốc 10 → 1000 sao) vào bảng HUY_HIEU?')) return;
      window.HLApp.showLoader('Đang nạp 8 huy hiệu mẫu...');
      google.script.run.withSuccessHandler(function(res) {
        window.HLApp.hideLoader();
        if (res && res.ok) { window.HLApp.reloadBundleFromAdmin(res.bundle); renderBadgesAdminList(); window.HLApp.showToast('✨ ' + res.summary); }
      }).apiAdminSeedDefaultBadges(window.HLApp.state.auth, false);
    };

    // Bulk Import
    $('btnAdmBulkImport').onclick = function() {
      var tSel = $('abTopicId'); tSel.innerHTML = '';
      window.HLApp.state.topics.forEach(function(t) {
        var o = document.createElement('option'); o.value = t.id; o.textContent = (t.icon || '') + ' ' + t.nameVN; tSel.appendChild(o);
      });
      var fillAbGroups = function(tid) {
        var gSel = $('abGroupId'); gSel.innerHTML = '';
        window.HLApp.state.groups.filter(function(g) { return g.topicId === tid; }).forEach(function(g) {
          var o = document.createElement('option'); o.value = g.id; o.textContent = (g.icon || '') + ' ' + g.nameVN; gSel.appendChild(o);
        });
      };
      tSel.onchange = function() { fillAbGroups(tSel.value); };
      fillAbGroups(tSel.value);
      $('abText').value = '';
      $('admBulkModal').classList.add('open');
    };
    $('btnCloseAdmBulkModal').onclick = function() { $('admBulkModal').classList.remove('open'); };
    $('btnAbSample').onclick = function() {
      $('abText').value =
        'Con cá rô | Dưới nước | Climbing perch | 🐟 | | teal | splash | ca_nuoc_ngot\n' +
        'Con cá chép | Dưới nước | Common carp | 🐠 | | orange | splash | ca_nuoc_ngot\n' +
        'Con cá trê | Dưới nước | Catfish | 🐟 | | brown | splash | \n' +
        'Con cá quả | Dưới nước | Snakehead fish | 🐟 | | forest | splash | ';
    };
    $('btnAbRun').onclick = function() {
      var raw = $('abText').value.trim(); if (!raw) return;
      var rows = [];
      if (raw.charAt(0) === '[') { try { rows = JSON.parse(raw); } catch (e) { alert('JSON sai: ' + e.message); return; } }
      else {
        raw.split(/\r?\n/).forEach(function(line) {
          line = line.trim(); if (!line) return;
          var sep = line.indexOf('\t') !== -1 ? '\t' : '|';
          var c = line.split(sep).map(function(x) { return x.trim(); });
          if (c[0]) rows.push({ nameVN: c[0], groupName: c[1] || '', nameEN: c[2] || '', emoji: c[3] || '', imageUrl: c[4] || '', color: c[5] || '', sfx: c[6] || '', similarTag: c[7] || '' });
        });
      }
      if (!rows.length) { alert('Không có dòng hợp lệ!'); return; }
      window.HLApp.showLoader('Đang ghi ' + rows.length + ' vật thể lên Google Sheets...');
      google.script.run.withSuccessHandler(function(res) {
        window.HLApp.hideLoader();
        if (res && res.ok) { window.HLApp.reloadBundleFromAdmin(res.bundle); $('admBulkModal').classList.remove('open'); renderTopicsAndGroups(); renderItemFilters(); renderItemsList(); window.HLApp.showToast('🎉 Đã thêm ' + res.added + ' vật thể!'); }
        else alert((res && res.error) || 'Lỗi!');
      }).apiAdminBulkImportItems(window.HLApp.state.auth, $('abTopicId').value, $('abGroupId').value, rows);
    };

    // Config & Seed
    $('btnAdmSaveConfig').onclick = function() {
      window.HLApp.showLoader('Đang lưu cấu hình...');
      google.script.run.withSuccessHandler(function(res) {
        window.HLApp.hideLoader();
        if (res && res.ok) { window.HLApp.state.config = res.config; window.HLApp.showToast('✅ Đã lưu cấu hình & cập nhật phiên bản!'); }
      }).apiAdminSaveConfig(window.HLApp.state.auth, {
        APP_TITLE: $('admCfgTitle').value.trim(),
        BILINGUAL_BRIDGE: $('admCfgBridge').value.trim(),
        OWNER_CONTACT: $('admCfgContact').value.trim(),
        ZALO_URL: $('admCfgZalo').value.trim(),
        CONTACT_QR_URL: $('admCfgQr').value.trim()
      });
    };

    function runSeed(forceReset) {
      var msg = forceReset ? 'XÓA toàn bộ Chủ đề/Nhóm/Vật thể/SVG hiện tại và nạp mới 284 mục mẫu gốc?' : 'Nạp bổ sung các mục mẫu còn thiếu?';
      if (!confirm(msg)) return;
      window.HLApp.showLoader('Đang nạp dữ liệu mẫu...');
      google.script.run.withSuccessHandler(function(res) {
        window.HLApp.hideLoader();
        if (res && res.ok) { window.HLApp.reloadBundleFromAdmin(res.bundle); renderTopicsAndGroups(); renderItemFilters(); renderItemsList(); renderBadgesAdminList(); window.HLApp.showToast('✨ ' + res.summary); }
        else alert((res && res.error) || 'Lỗi!');
      }).apiAdminSeedSampleData(window.HLApp.state.auth, forceReset);
    }
    $('btnAdmSeedMerge').onclick = function() { runSeed(false); };
    $('btnAdmSeedReset').onclick = function() { runSeed(true); };
  }

  document.addEventListener('DOMContentLoaded', bindAdminEvents);
  return { open: open, close: close };
})();
