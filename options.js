'use strict';

(function () {
  var S = self.AincorpFocusSettings;
  if (!S) return;

  var optGlobalToggle = document.getElementById('optGlobalToggle');
  var optMode = document.getElementById('optMode');
  var newHost = document.getElementById('newHost');
  var newPolicy = document.getElementById('newPolicy');
  var addSite = document.getElementById('addSite');
  var siteTableBody = document.getElementById('siteTableBody');
  var emptySites = document.getElementById('emptySites');
  var siteTable = document.getElementById('siteTable');

  function notifyAllTabs() {
    chrome.tabs.query({}, function (tabs) {
      for (var i = 0; i < tabs.length; i++) {
        var id = tabs[i].id;
        if (id == null) continue;
        chrome.tabs.sendMessage(id, { type: 'SETTINGS_CHANGED' }).catch(function () {});
      }
    });
  }

  function renderRows(overrides) {
    siteTableBody.textContent = '';
    var keys = Object.keys(overrides || {}).sort();
    emptySites.style.display = keys.length ? 'none' : 'block';
    siteTable.style.display = keys.length ? 'table' : 'none';

    for (var i = 0; i < keys.length; i++) {
      var host = keys[i];
      var pol = S.normalizeSitePolicy(overrides[host]);
      var tr = document.createElement('tr');

      var tdHost = document.createElement('td');
      tdHost.textContent = host;

      var tdPol = document.createElement('td');
      var sel = document.createElement('select');
      ;['global', 'on', 'off'].forEach(function (v) {
        var o = document.createElement('option');
        o.value = v;
        o.textContent =
          v === 'global' ? 'Follow global' : v === 'on' ? 'Always on' : 'Always off';
        if (v === pol) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', function (h) {
        return function () {
          S.setSitePolicy(h, sel.value).then(function () {
            return S.loadSettings();
          }).then(refreshFromSettings);
        };
      }(host));
      tdPol.appendChild(sel);

      var tdDel = document.createElement('td');
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'btn btn--ghost';
      rm.textContent = 'Remove';
      rm.addEventListener('click', function (h) {
        return function () {
          S.setSitePolicy(h, 'global').then(function () {
            return S.loadSettings();
          }).then(refreshFromSettings);
        };
      }(host));
      tdDel.appendChild(rm);

      tr.appendChild(tdHost);
      tr.appendChild(tdPol);
      tr.appendChild(tdDel);
      siteTableBody.appendChild(tr);
    }
  }

  function refreshFromSettings(settings) {
    optGlobalToggle.checked = settings.globalEnabled;
    optMode.value = S.normalizeMode(settings.mode);
    renderRows(settings.siteOverrides);
  }

  function load() {
    S.loadSettings().then(refreshFromSettings);
  }

  optGlobalToggle.addEventListener('change', function () {
    S.saveSettings({ globalEnabled: optGlobalToggle.checked }).then(notifyAllTabs);
  });

  optMode.addEventListener('change', function () {
    S.saveSettings({ mode: optMode.value }).then(notifyAllTabs);
  });

  addSite.addEventListener('click', function () {
    var host = (newHost.value || '').trim().toLowerCase();
    if (!host) return;
    host = host.replace(/^https?:\/\//, '').split('/')[0];
    S.setSitePolicy(host, newPolicy.value).then(function () {
      newHost.value = '';
      return S.loadSettings();
    }).then(refreshFromSettings).then(notifyAllTabs);
  });

  load();
})();
