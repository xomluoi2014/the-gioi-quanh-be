/**
 * ============================================================================
 * CẦU NỐI API: GITHUB PAGES <-> GOOGLE APPS SCRIPT (api-bridge.js v10)
 * Giả lập chuẩn 100% giao diện google.script.run để toàn bộ code cũ chạy mượt
 * mà không cần sửa lại logic Học, Đố bé, Chiếu TV hay Quản trị Admin.
 * ============================================================================
 */
(function() {
  // Nếu đang mở trực tiếp trong khung Google Apps Script thì giữ nguyên engine gốc
  if (window.google && window.google.script && window.google.script.run) {
    window.HL_IS_EXTERNAL_HOST = false;
    window.HL_API_CONFIGURED = true;
    return;
  }

  window.HL_IS_EXTERNAL_HOST = true;

  var API_METHODS = ["apiLogin", "apiAutoLogin", "apiGuestDemo", "apiSaveUserSettings", "apiSaveParentalTimeSettings", "apiVerifyParentPassword", "apiRefreshCatalog", "apiGetTopicSvgs", "apiGetSingleItemSvg", "apiSyncProgress", "apiAdminListUsers", "apiAdminSaveUser", "apiAdminResetDevice", "apiAdminDeleteUser", "apiAdminSaveTopic", "apiAdminDeleteTopic", "apiAdminSaveGroup", "apiAdminDeleteGroup", "apiAdminSaveItem", "apiAdminDeleteItem", "apiAdminBulkImportItems", "apiAdminSaveBadge", "apiAdminDeleteBadge", "apiAdminSeedDefaultBadges", "apiAdminSaveConfig", "apiAdminSeedSampleData"];

  function getValidApiUrl() {
    var url = String(window.HL_API_URL || '').trim();
    if (!url || url.indexOf('DAN_LINK_WEB_APP') !== -1 || !/^https?:\/\//i.test(url)) {
      return '';
    }
    return url;
  }

  window.HL_API_CONFIGURED = !!getValidApiUrl();

  function invokeGasApi(action, args, onSuccess, onFailure) {
    var apiUrl = getValidApiUrl();
    if (!apiUrl) {
      var cfgErr = new Error('Chưa dán link Google Apps Script (/exec) vào file config.js trên GitHub!');
      if (typeof onFailure === 'function') onFailure(cfgErr);
      return;
    }

    var controller = (typeof AbortController === 'function') ? new AbortController() : null;
    var timeoutId = controller ? setTimeout(function() {
      try { controller.abort(); } catch (e) {}
    }, 45000) : null;

    var fetchOpts = {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: action, args: args })
    };
    if (controller) fetchOpts.signal = controller.signal;

    fetch(apiUrl, fetchOpts)
      .then(function(resp) {
        return resp.text().then(function(txt) {
          return { status: resp.status, ok: resp.ok, text: txt };
        });
      })
      .then(function(res) {
        if (timeoutId) clearTimeout(timeoutId);
        var raw = String(res.text || '').trim();
        if (!raw || raw.charAt(0) === '<') {
          throw new Error('Không kết nối được API Apps Script! Hãy kiểm tra đã dán đúng link đuôi /exec và đã chọn quyền truy cập "Bất kỳ ai (Anyone)" khi Triển khai.');
        }
        var parsed;
        try {
          parsed = JSON.parse(raw);
        } catch (parseErr) {
          throw new Error('Dữ liệu máy chủ trả về không đúng định dạng JSON.');
        }
        if (parsed && parsed.ok === true) {
          if (typeof onSuccess === 'function') onSuccess(parsed.data);
        } else {
          throw new Error((parsed && parsed.error) || 'Lỗi xử lý từ máy chủ Apps Script!');
        }
      })
      .catch(function(err) {
        if (timeoutId) clearTimeout(timeoutId);
        var msg = (err && err.name === 'AbortError')
          ? 'Quá thời gian kết nối máy chủ (45 giây). Vui lòng kiểm tra mạng và thử lại!'
          : ((err && err.message) || 'Lỗi kết nối mạng tới Google Apps Script!');
        if (typeof onFailure === 'function') {
          onFailure(new Error(msg));
        } else {
          try { console.warn('[HL API]', action, msg); } catch (e) {}
        }
      });
  }

  function createRunner(successHandler, failureHandler) {
    var runner = {
      withSuccessHandler: function(fn) {
        return createRunner(typeof fn === 'function' ? fn : null, failureHandler);
      },
      withFailureHandler: function(fn) {
        return createRunner(successHandler, typeof fn === 'function' ? fn : null);
      }
    };

    for (var i = 0; i < API_METHODS.length; i++) {
      (function(methodName) {
        runner[methodName] = function() {
          var args = Array.prototype.slice.call(arguments);
          invokeGasApi(methodName, args, successHandler, failureHandler);
        };
      })(API_METHODS[i]);
    }

    if (typeof Proxy === 'function') {
      return new Proxy(runner, {
        get: function(target, prop) {
          if (prop in target) return target[prop];
          if (typeof prop === 'string' && prop.indexOf('api') === 0) {
            return function() {
              var args = Array.prototype.slice.call(arguments);
              invokeGasApi(prop, args, successHandler, failureHandler);
            };
          }
          return target[prop];
        }
      });
    }
    return runner;
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  window.google.script.run = createRunner(null, null);
})();
