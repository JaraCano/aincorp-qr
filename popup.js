'use strict';

(function () {
  var S = self.AincorpFocusSettings;
  if (!S) return;

  var globalToggle = document.getElementById('globalToggle');
  var globalHint = document.getElementById('globalHint');
  var modeSelect = document.getElementById('modeSelect');
  var sitePolicy = document.getElementById('sitePolicy');
  var hostLabel = document.getElementById('hostLabel');
  var openOptions = document.getElementById('openOptions');

  function notifyActiveTab() {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (!tabs.length || tabs[0].id == null) return;
      chrome.tabs.sendMessage(tabs[0].id, { type: 'SETTINGS_CHANGED' }).catch(function () {});
    });
  }

  function setHint(on) {
    globalHint.textContent = on ? 'On' : 'Off';
  }

  function init() {
    openOptions.addEventListener('click', function () {
      if (chrome.runtime.openOptionsPage) {
        chrome.runtime.openOptionsPage();
      }
    });

    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      var tab = tabs[0];
      var url = (tab && tab.url) || '';
      var host = '';
      try {
        host = url ? new URL(url).hostname : '';
      } catch (e) {
        host = '';
      }
      var restricted = S.isRestrictedUrl(url);

      if (restricted) {
        hostLabel.textContent = 'Not available on this page';
        sitePolicy.disabled = true;
      } else {
        hostLabel.textContent = host || '(no host)';
      }

      S.loadSettings().then(function (settings) {
        globalToggle.checked = settings.globalEnabled;
        setHint(settings.globalEnabled);
        modeSelect.value = S.normalizeMode(settings.mode);

        if (!restricted) {
          var policy =
            (settings.siteOverrides && settings.siteOverrides[host]) || 'global';
          sitePolicy.value = S.normalizeSitePolicy(policy);
        }
      });

      globalToggle.addEventListener('change', function () {
        var on = globalToggle.checked;
        setHint(on);
        S.saveSettings({ globalEnabled: on }).then(notifyActiveTab);
      });

      modeSelect.addEventListener('change', function () {
        S.saveSettings({ mode: modeSelect.value }).then(notifyActiveTab);
      });

      sitePolicy.addEventListener('change', function () {
        if (restricted) return;
        S.setSitePolicy(host, sitePolicy.value).then(notifyActiveTab);
      });
    });
  }

  init();
})();
