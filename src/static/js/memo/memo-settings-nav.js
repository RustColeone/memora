// memo-settings-nav.js — Settings as pages.
//
// Settings opens on a grouped list (General, Sync & storage, Privacy & AI,
// Library, More). Each row shows a live status line and opens its own page;
// Back (the header button, Escape, Android back) returns to the list. On a
// wide window the list stays on the left and the page shows on the right.
//
// The pages are the existing .settings-section elements, so their ids and the
// code that fills them are unchanged. The rule that ties it together: a
// section WITHOUT .collapsed is the open page. Code that "opens a section" by
// removing .collapsed (memo-navigation.js, memo-sync-status.js, tests) still
// works: the change is noticed and that section becomes the page.
//
// Theme, Privacy and About keep their own screens; their rows open them.
// Works for whichever Settings dialog is mounted (memo/finance or planner).
(function (global) {
  'use strict';

  var WIDE = '(min-width: 900px)';
  var GROUPS = [
    ['general', 'General'],
    ['sync', 'Sync & storage'],
    ['privacy', 'Privacy & AI'],
    ['library', 'Library'],
    ['more', 'More']
  ];
  // Rows in order. A section row names its page; an action row opens a screen
  // of its own. Sections not listed here (a mod's, say) land under More.
  var ROWS = [
    { id: 'language', group: 'general', section: 'languageSection', status: languageStatus },
    { id: 'appearance', group: 'general', icon: 'palette', title: 'Appearance', action: openTheme, status: themeStatus },
    { id: 'host', group: 'sync', section: 'desktopServerSection', status: hostStatus },
    { id: 'sync', group: 'sync', section: 'serverSyncSection', status: syncStatus },
    { id: 'backup', group: 'sync', section: 'dataBackupSection' },
    { id: 'folder', group: 'sync', section: 'localFolderSection', status: folderStatus },
    { id: 'privacy', group: 'privacy', icon: 'key', title: 'App lock', action: openPrivacy, available: hasPrivacy },
    { id: 'keys', group: 'privacy', section: 'clientAiKeySection' },
    { id: 'ai', group: 'privacy', section: 'aiSettingsSection', status: aiStatus },
    { id: 'agents', group: 'privacy', section: 'agentTokensSection' },
    { id: 'verify', group: 'library', section: 'verifyRepairSection' },
    { id: 'health', group: 'library', section: 'libraryHealthSection', status: healthStatus },
    { id: 'mods', group: 'more', section: 'modsSection', status: modsStatus },
    { id: 'about', group: 'more', icon: 'info', title: 'About Memora', action: openAbout }
  ];

  var watching = null;     // the dialog whose sections are observed
  var classObserver = null;
  var busy = false;        // our own class changes are not "legacy opens"

  function t(s, v) { return global.MemoI18n && global.MemoI18n.t ? global.MemoI18n.t(s, v) : String(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dlg() { return document.getElementById('settingsDlg'); }
  function content(d) { return d && d.querySelector('.content'); }
  function wide() { return !!(global.matchMedia && global.matchMedia(WIDE).matches); }
  function sections(d) { return Array.prototype.slice.call(d.querySelectorAll('.content > .settings-section')); }
  function shown(section) { return !!section && !section.hidden && section.style.display !== 'none'; }
  function sectionOf(row, d) { return row.section ? d.querySelector('#' + row.section) : null; }
  function openSection(d) { return sections(d).filter(function (s) { return !s.classList.contains('collapsed') && shown(s); })[0] || null; }

  // ── status lines (cheap; read what the page already shows) ──
  function selectedText(id) { var s = document.getElementById(id); return s && s.selectedIndex >= 0 && s.options[s.selectedIndex] ? s.options[s.selectedIndex].text : ''; }
  function languageStatus() { return selectedText('languageSelect'); }
  function themeStatus() {
    var th = global.MemoShell && global.MemoShell.theme && global.MemoShell.theme();
    if (!th) return '';
    return th.mode === 'system' ? t('System') : th.mode === 'light' ? t('Light') : t('Dark');
  }
  function syncStatus() { return global.MemoSyncStatus && global.MemoSyncStatus.describe ? global.MemoSyncStatus.describe() : ''; }
  function hostStatus() {
    var info = global.MemoDesktopSync && global.MemoDesktopSync.info && global.MemoDesktopSync.info();
    return info && info.running ? t('Sync server is on') : '';
  }
  function folderStatus() { var f = document.getElementById('folderStatus'); return f ? f.textContent.trim() : ''; }
  function aiStatus() { return selectedText('llmProviderSelect'); }
  function healthStatus() { var h = document.getElementById('healthScore'); var v = h ? h.textContent.trim() : ''; return v && v !== '—' ? v : ''; }
  function modsStatus() {
    try { var n = JSON.parse(localStorage.getItem('memora_mods_enabled') || '[]').length; return n ? t('{count} on', { count: n }) : ''; }
    catch (_e) { return ''; }
  }

  // ── action rows ──
  function openTheme() { if (global.MemoShell && global.MemoShell.openThemeSheet) global.MemoShell.openThemeSheet(); }
  function hasPrivacy() { return !!(global.MemoPrivacy && global.MemoPrivacy.openSettings && document.getElementById('privacySettingsDlg')); }
  function openPrivacy() { global.MemoPrivacy.openSettings(); }
  function openAbout() { if (global.MemoAbout && global.MemoAbout.open) global.MemoAbout.open(); }

  // ── the list ──
  function rowsFor(d) {
    var listed = {};
    var rows = ROWS.map(function (row) { if (row.section) listed[row.section] = true; return row; });
    sections(d).forEach(function (s) {
      if (s.id && !listed[s.id]) rows.push({ id: 'section-' + s.id, group: 'more', section: s.id });
    });
    return rows.filter(function (row) {
      if (row.section) return shown(sectionOf(row, d));
      return row.available ? row.available() : true;
    });
  }
  function rowLabel(row, d) {
    if (!row.section) return '<span class="svg-icon svg-icon-' + row.icon + '"></span> <span>' + esc(t(row.title)) + '</span>';
    var h = sectionOf(row, d).querySelector('h3');
    return h ? h.innerHTML : esc(row.section);
  }
  function render(d) {
    d = d || dlg();
    var c = content(d);
    if (!c) return;
    var nav = c.querySelector('.settings-home');
    if (!nav) {
      nav = document.createElement('nav');
      nav.className = 'settings-home';
      c.insertBefore(nav, c.firstChild);
    }
    nav.setAttribute('aria-label', t('settings'));
    var rows = rowsFor(d), current = openSection(d);
    nav.innerHTML = GROUPS.map(function (g) {
      var inGroup = rows.filter(function (r) { return r.group === g[0]; });
      if (!inGroup.length) return '';
      return '<div class="settings-group"><div class="settings-group-title">' + esc(t(g[1])) + '</div><div class="settings-rows">' +
        inGroup.map(function (row) {
          var status = '';
          try { status = row.status ? row.status() : ''; } catch (_e) { status = ''; }
          var on = row.section && current && current.id === row.section;
          return '<button type="button" class="settings-row" data-settings-row="' + esc(row.id) + '"' + (on ? ' aria-current="page"' : '') + '>' +
            '<span class="settings-row-main"><span class="settings-row-title">' + rowLabel(row, d) + '</span>' +
            (status ? '<span class="settings-row-status">' + esc(status) + '</span>' : '') + '</span>' +
            '<span class="settings-row-go" aria-hidden="true">' + (row.section ? '›' : '↗') + '</span></button>';
        }).join('') + '</div></div>';
    }).join('');
  }

  // ── pages ──
  function setPage(d, section) {
    busy = true;
    sections(d).forEach(function (s) { s.classList.toggle('collapsed', s !== section); });
    busy = false;
    var was = d.getAttribute('data-page');
    if (section) d.setAttribute('data-page', section.id || 'page'); else d.removeAttribute('data-page');
    header(d, section);
    render(d);
    // Pages that load on demand (Agent access) listen for this.
    if (section && section.id !== was) document.dispatchEvent(new CustomEvent('memo:settings-page', { detail: { id: section.id } }));
  }
  function header(d, section) {
    var head = d.querySelector('.modal > header');
    if (!head) return;
    var back = head.querySelector('.settings-back');
    if (!back) {
      back = document.createElement('button');
      back.type = 'button';
      back.className = 'ghost settings-back';
      back.innerHTML = '<span aria-hidden="true">‹</span> <span></span>';
      head.insertBefore(back, head.firstChild);
    }
    back.lastChild.textContent = t('settings');
    back.setAttribute('aria-label', t('Back to Settings'));
    back.hidden = !section;
  }
  function open(target) {
    var d = dlg();
    if (!d) return false;
    var section = typeof target === 'string'
      ? (d.querySelector('#' + target) || sectionOf(ROWS.filter(function (r) { return r.id === target; })[0] || {}, d))
      : target;
    if (!section) return false;
    if (!d.open) d.showModal();
    setPage(d, section);
    var c = content(d);
    if (c && !wide()) c.scrollTop = 0;
    var title = section.querySelector('h3');
    if (title) { title.tabIndex = -1; try { title.focus({ preventScroll: true }); } catch (_e) {} }
    return true;
  }
  function home() {
    var d = dlg();
    if (!d) return;
    if (wide()) { render(d); return; }   // the list is always beside the page
    setPage(d, null);
    var c = content(d);
    if (c) c.scrollTop = 0;
  }
  // Android back / Escape: a page goes back to the list before the dialog closes.
  function handleBack() {
    var d = dlg();
    if (!d || !d.open || wide() || !openSection(d)) return false;
    home();
    return true;
  }
  function defaultPage(d) {
    var rows = rowsFor(d).filter(function (r) { return r.section; });
    var first = rows.filter(function (r) { return r.id === 'sync'; })[0] || rows[0];
    return first ? sectionOf(first, d) : null;
  }

  // ── opening and closing the dialog ──
  function onOpen(d) {
    watch(d);
    var current = openSection(d);
    if (!current && wide()) current = defaultPage(d);
    setPage(d, current);
  }
  function onClose(d) {
    if (watching === d) { if (classObserver) classObserver.disconnect(); classObserver = null; watching = null; }
    setPage(d, null);   // next time Settings opens on the list
  }
  // Legacy opens: something removed .collapsed from a section.
  function watch(d) {
    if (watching === d) return;
    if (classObserver) classObserver.disconnect();
    watching = d;
    classObserver = new MutationObserver(function (records) {
      if (busy) return;
      var opened = null, changed = false;
      records.forEach(function (r) {
        var s = r.target;
        if (!s.classList || !s.classList.contains('settings-section')) return;
        changed = true;
        if (!s.classList.contains('collapsed')) opened = s;
      });
      if (opened) setPage(d, opened);
      else if (changed) render(d);
    });
    classObserver.observe(content(d), { attributes: true, attributeFilter: ['class', 'hidden', 'style'], subtree: true });
  }
  var openObserver = new MutationObserver(function (records) {
    records.forEach(function (r) {
      if (r.target.id !== 'settingsDlg') return;
      if (r.target.open) onOpen(r.target); else onClose(r.target);
    });
  });
  function start() {
    openObserver.observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true });
    var d = dlg();
    if (d && d.open) onOpen(d);
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var row = target.closest('#settingsDlg [data-settings-row]');
    if (row) {
      var d = dlg(), id = row.getAttribute('data-settings-row');
      var def = ROWS.filter(function (r) { return r.id === id; })[0] || { section: id.replace(/^section-/, '') };
      if (def.action) { def.action(); return; }
      open(sectionOf(def, d));
      return;
    }
    if (target.closest('#settingsDlg .settings-back')) home();
  });
  document.addEventListener('cancel', function (event) {
    if (event.target && event.target.id === 'settingsDlg' && handleBack()) event.preventDefault();
  }, true);
  if (global.matchMedia) global.matchMedia(WIDE).addEventListener('change', function () { var d = dlg(); if (d && d.open) onOpen(d); });
  ['memo:localechange', 'memo:sync-state'].forEach(function (name) {
    (name === 'memo:sync-state' ? global : document).addEventListener(name, function () { var d = dlg(); if (d && d.open) { render(d); header(d, openSection(d)); } });
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  global.MemoSettingsNav = { open: open, home: home, handleBack: handleBack, render: render };

  if (global.MemoI18n && global.MemoI18n.addMessages) {
    var rows = [
      ['General', 'General', 'Général', 'Allgemein', '常规'],
      ['Sync & storage', 'Sincronización y almacenamiento', 'Synchronisation et stockage', 'Sync und Speicher', '同步与存储'],
      ['Privacy & AI', 'Privacidad e IA', 'Confidentialité et IA', 'Datenschutz und KI', '隐私与 AI'],
      ['Library', 'Biblioteca', 'Bibliothèque', 'Bibliothek', '资料库'],
      ['More', 'Más', 'Plus', 'Mehr', '更多'],
      ['Appearance', 'Apariencia', 'Apparence', 'Darstellung', '外观'],
      ['App lock', 'Bloqueo de la app', 'Verrouillage de l’app', 'App-Sperre', '应用锁'],
      ['Back to Settings', 'Volver a Ajustes', 'Retour aux paramètres', 'Zurück zu den Einstellungen', '返回设置'],
      ['{count} on', '{count} activados', '{count} activés', '{count} an', '已开启 {count} 个'],
      ['Not connected', 'Sin conectar', 'Non connecté', 'Nicht verbunden', '未连接'],
      // Theme modes (also used by the theme sheet in memo-shell.js)
      ['Light', 'Claro', 'Clair', 'Hell', '浅色'],
      ['Dark', 'Oscuro', 'Sombre', 'Dunkel', '深色'],
      ['System', 'Sistema', 'Système', 'System', '跟随系统'],
      // Agent cards (memo-chats.js)
      ['From your agents', 'De tus agentes', 'De vos agents', 'Von deinen Agenten', '来自你的代理'],
      ['{count} waiting for your tap', '{count} esperando tu toque', '{count} en attente de votre validation', '{count} warten auf deine Bestätigung', '{count} 项等待你确认'],
      ['{count} change(s) waiting for your tap in Discover.', '{count} cambio(s) esperan tu toque en Descubrir.', '{count} modification(s) attendent votre validation dans Découvrir.', '{count} Änderung(en) warten in Entdecken auf deine Bestätigung.', '发现中有 {count} 项更改等待你确认。']
    ];
    // None of these keys exist elsewhere (checked), so nothing is overwritten.
    global.MemoI18n.addMessages(rows);
  }
})(window);
