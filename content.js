(function () {
  'use strict';

  var S = self.AincorpFocusSettings;
  var D = self.AincorpFocusDom;
  if (!S || !D) return;

  var state = {
    settings: null,
    enabled: false,
    mode: 'smart',
    applying: false,
    observer: null,
    flushTimer: null,
    pendingRoots: null,
  };

  function hostname() {
    return S.getHostname();
  }

  function refreshEffective() {
    if (!state.settings) return;
    state.enabled = S.effectiveEnabled(state.settings, hostname());
    state.mode = state.settings.mode;
  }

  function disconnectObserver() {
    if (state.observer) {
      state.observer.disconnect();
      state.observer = null;
    }
    if (state.flushTimer) {
      clearTimeout(state.flushTimer);
      state.flushTimer = null;
    }
    state.pendingRoots = null;
  }

  function attachObserver() {
    if (!document.body || state.observer) return;
    state.pendingRoots = new Set();
    state.observer = new MutationObserver(function (records) {
      if (state.applying) return;
      if (!state.enabled) return;
      for (var i = 0; i < records.length; i++) {
        var r = records[i];
        if (r.type === 'characterData' && r.target && r.target.parentElement) {
          state.pendingRoots.add(r.target.parentElement);
        }
        if (r.addedNodes && r.addedNodes.length) {
          for (var j = 0; j < r.addedNodes.length; j++) {
            var n = r.addedNodes[j];
            if (n.nodeType === 1) state.pendingRoots.add(n);
            else if (n.nodeType === 3 && n.parentElement) state.pendingRoots.add(n.parentElement);
          }
        }
      }
      scheduleFlush();
    });
    state.observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  function scheduleFlush() {
    if (!state.pendingRoots || !state.pendingRoots.size) return;
    if (state.flushTimer) return;
    state.flushTimer = setTimeout(function () {
      state.flushTimer = null;
      if (!state.enabled || !state.pendingRoots) return;
      var roots = Array.from(state.pendingRoots);
      state.pendingRoots.clear();
      state.applying = true;
      try {
        for (var i = 0; i < roots.length; i++) {
          var root = roots[i];
          if (!root || !root.isConnected) continue;
          D.processRoot(root, state.mode);
        }
      } finally {
        state.applying = false;
      }
    }, 160);
  }

  function applyDocument() {
    if (!document.body) return;
    state.applying = true;
    try {
      D.processRoot(document.body, state.mode);
    } finally {
      state.applying = false;
    }
  }

  function restoreAndMaybeApply() {
    disconnectObserver();
    D.restoreDocumentBody();
    refreshEffective();
    if (state.enabled) {
      applyDocument();
      attachObserver();
    }
  }

  function initFromStorage() {
    if (S.isRestrictedUrl(location.href)) return;
    S.loadSettings().then(function (settings) {
      state.settings = settings;
      refreshEffective();
      if (state.enabled) {
        applyDocument();
        attachObserver();
      }
    });
  }

  function onStorageChanged(changes, area) {
    if (area !== 'sync') return;
    var keys = S.STORAGE_KEYS;
    if (
      !changes[keys.globalEnabled] &&
      !changes[keys.mode] &&
      !changes[keys.siteOverrides]
    ) {
      return;
    }
    S.loadSettings().then(function (settings) {
      state.settings = settings;
      restoreAndMaybeApply();
    });
  }

  function onMessage(msg) {
    if (!msg || !msg.type) return;
    if (msg.type === 'SETTINGS_CHANGED' || msg.type === 'RELOAD_SETTINGS') {
      S.loadSettings().then(function (settings) {
        state.settings = settings;
        restoreAndMaybeApply();
      });
    }
  }

  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(onStorageChanged);
  }
  chrome.runtime.onMessage.addListener(function (msg) {
    onMessage(msg);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFromStorage);
  } else {
    initFromStorage();
  }
})();
