'use strict';

chrome.commands.onCommand.addListener(function (command) {
  if (command !== 'toggle-focus-reading') return;
  chrome.storage.sync.get(['focusReadingGlobalEnabled'], function (result) {
    var cur =
      typeof result.focusReadingGlobalEnabled === 'boolean'
        ? result.focusReadingGlobalEnabled
        : false;
    var next = !cur;
    chrome.storage.sync.set({ focusReadingGlobalEnabled: next }, function () {
      chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
        if (!tabs.length || tabs[0].id == null) return;
        chrome.tabs
          .sendMessage(tabs[0].id, { type: 'SETTINGS_CHANGED' })
          .catch(function () {});
      });
    });
  });
});
