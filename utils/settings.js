(function (global) {
  'use strict';

  var STORAGE_KEYS = {
    globalEnabled: 'focusReadingGlobalEnabled',
    mode: 'focusReadingMode',
    siteOverrides: 'focusReadingSiteOverrides',
  };

  var DEFAULTS = {
    globalEnabled: false,
    mode: 'smart',
    siteOverrides: {},
  };

  var MODES = ['smart', 'first1', 'first2', 'first3', 'first4'];
  var SITE_POLICIES = ['global', 'on', 'off'];

  function normalizeMode(mode) {
    return MODES.indexOf(mode) !== -1 ? mode : DEFAULTS.mode;
  }

  function normalizeSitePolicy(policy) {
    return SITE_POLICIES.indexOf(policy) !== -1 ? policy : 'global';
  }

  function getHostname() {
    try {
      return global.location && global.location.hostname ? global.location.hostname : '';
    } catch (e) {
      return '';
    }
  }

  function isRestrictedUrl(url) {
    if (!url || typeof url !== 'string') return true;
    var u = url.toLowerCase();
    return (
      u.indexOf('chrome://') === 0 ||
      u.indexOf('chrome-extension://') === 0 ||
      u.indexOf('edge://') === 0 ||
      u.indexOf('about:') === 0 ||
      u.indexOf('devtools://') === 0 ||
      u.indexOf('view-source:') === 0 ||
      u.indexOf('moz-extension://') === 0
    );
  }

  function effectiveEnabled(settings, hostname) {
    hostname = hostname || '';
    var policy = normalizeSitePolicy(
      (settings.siteOverrides && settings.siteOverrides[hostname]) || 'global'
    );
    if (policy === 'on') return true;
    if (policy === 'off') return false;
    return !!settings.globalEnabled;
  }

  function loadSettings() {
    if (!global.chrome || !chrome.storage || !chrome.storage.sync) {
      return Promise.resolve({
        globalEnabled: DEFAULTS.globalEnabled,
        mode: DEFAULTS.mode,
        siteOverrides: Object.assign({}, DEFAULTS.siteOverrides),
      });
    }
    return new Promise(function (resolve) {
      chrome.storage.sync.get(
        [STORAGE_KEYS.globalEnabled, STORAGE_KEYS.mode, STORAGE_KEYS.siteOverrides],
        function (result) {
          var siteOverrides = result[STORAGE_KEYS.siteOverrides];
          if (!siteOverrides || typeof siteOverrides !== 'object') {
            siteOverrides = {};
          }
          resolve({
            globalEnabled:
              typeof result[STORAGE_KEYS.globalEnabled] === 'boolean'
                ? result[STORAGE_KEYS.globalEnabled]
                : DEFAULTS.globalEnabled,
            mode: normalizeMode(result[STORAGE_KEYS.mode]),
            siteOverrides: siteOverrides,
          });
        }
      );
    });
  }

  function saveSettings(partial) {
    if (!global.chrome || !chrome.storage || !chrome.storage.sync) {
      return Promise.resolve();
    }
    var payload = {};
    if (typeof partial.globalEnabled === 'boolean') {
      payload[STORAGE_KEYS.globalEnabled] = partial.globalEnabled;
    }
    if (partial.mode !== undefined) {
      payload[STORAGE_KEYS.mode] = normalizeMode(partial.mode);
    }
    if (partial.siteOverrides !== undefined) {
      payload[STORAGE_KEYS.siteOverrides] = partial.siteOverrides;
    }
    return new Promise(function (resolve) {
      chrome.storage.sync.set(payload, resolve);
    });
  }

  function setSitePolicy(hostname, policy) {
    if (!hostname) return loadSettings().then(function (s) { return s; });
    return loadSettings().then(function (settings) {
      var next = Object.assign({}, settings.siteOverrides);
      if (normalizeSitePolicy(policy) === 'global') {
        delete next[hostname];
      } else {
        next[hostname] = normalizeSitePolicy(policy);
      }
      return saveSettings({ siteOverrides: next }).then(function () {
        return loadSettings();
      });
    });
  }

  global.AincorpFocusSettings = {
    STORAGE_KEYS: STORAGE_KEYS,
    DEFAULTS: DEFAULTS,
    MODES: MODES,
    SITE_POLICIES: SITE_POLICIES,
    normalizeMode: normalizeMode,
    normalizeSitePolicy: normalizeSitePolicy,
    getHostname: getHostname,
    isRestrictedUrl: isRestrictedUrl,
    effectiveEnabled: effectiveEnabled,
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    setSitePolicy: setSitePolicy,
  };
})(typeof self !== 'undefined' ? self : this);
