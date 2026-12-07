// memo-agent-tokens.js — Settings → Agent access: tokens for outside agents.
//
// An outside agent (say, one that files receipts from a mailbox) gets its own
// token instead of the sync password. Each token reaches only the pages it is
// given, at one level per page; Safe notes are never shown to an agent. The
// server keeps only a hash, so a new token is shown once, here.
//
// Server API (backend/api/agent_routes.py, behind the sync password, which the
// fetch wrapper in memo-auth.js adds):
//   GET    /api/agent-tokens            → { tokens: [record] }
//   POST   /api/agent-tokens {name, scopes}  → { token, record }
//   DELETE /api/agent-tokens/<id>       → { revoked: true }
// record: { id, name, prefix, scopes: {notes|spending|plans: read|propose|write},
//           createdAt, lastUsedAt, revoked, revokedAt }
//
// The section is built here (like Mods) so it sits in whichever Settings
// dialog is mounted (memo/finance or planner). It is a Settings page that
// loads the list when opened; it is hidden while no server is connected.
(function (global) {
  'use strict';

  var PAGES = [['notes', 'Notes'], ['spending', 'Spending'], ['plans', 'Plans']];
  var LEVELS = ['read', 'propose', 'write'];
  var loading = false;

  function t(s, v) { return global.MemoI18n && global.MemoI18n.t ? global.MemoI18n.t(s, v) : String(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function apiBase() {
    var base = (global.MemoRuntime && global.MemoRuntime.getApiBase && global.MemoRuntime.getApiBase()) ||
      (global.MemoContracts && global.MemoContracts.getApiBase && global.MemoContracts.getApiBase()) || '';
    return String(base).replace(/\/$/, '');
  }
  function serverConnected() {
    var mode = (global.MemoRuntime && global.MemoRuntime.getMode && global.MemoRuntime.getMode()) || global.MODE;
    return !!apiBase() || mode === 'server';
  }
  function box() { return document.querySelector('#settingsDlg #agentTokensSection'); }
  function el(id) { var b = box(); return b ? b.querySelector('#' + id) : null; }

  // ── build the section once per mounted Settings dialog ──
  function mount() {
    var content = document.querySelector('#settingsDlg .content');
    if (!content) return;
    var section = content.querySelector('#agentTokensSection');
    if (!section) {
      section = document.createElement('div');
      section.id = 'agentTokensSection';
      section.className = 'settings-section agent-tokens collapsed';
      section.innerHTML =
        '<h3><span class="svg-icon svg-icon-key"></span> <span>' + esc(t('Agent access')) + '</span></h3>' +
        '<p class="muted">' + esc(t('Give an outside agent, such as one that files receipts from your mailbox, its own token instead of your sync password. It reaches only the pages you allow. Safe notes are never shown.')) + '</p>' +
        '<div id="agentTokenList" class="agent-token-list" role="list"></div>' +
        '<div id="agentTokenStatus" class="muted settings-status" role="status"></div>' +
        '<div id="agentTokenReveal" class="agent-token-reveal" role="alert" hidden>' +
          '<p><strong>' + esc(t('Copy this token now.')) + '</strong> ' + esc(t('Memora keeps only a fingerprint of it, so it cannot be shown again.')) + '</p>' +
          '<code id="agentTokenValue"></code>' +
          '<div class="agent-token-actions"><button type="button" class="primary" id="agentTokenCopy">' + esc(t('Copy')) + '</button>' +
          '<button type="button" class="ghost" id="agentTokenDone">' + esc(t('Done')) + '</button></div>' +
        '</div>' +
        '<div class="form-row agent-token-new">' +
          '<label for="agentTokenName">' + esc(t('New token')) + '</label>' +
          '<input type="text" id="agentTokenName" maxlength="60" autocomplete="off" placeholder="' + esc(t('Name, e.g. Receipt mailbox')) + '" />' +
          '<div class="agent-token-scopes">' + PAGES.map(function (p) {
            return '<label for="agentScope-' + p[0] + '">' + esc(t(p[1])) + '</label>' +
              '<select id="agentScope-' + p[0] + '" data-page="' + p[0] + '">' +
                '<option value="">' + esc(t('No access')) + '</option>' +
                LEVELS.map(function (l) { return '<option value="' + l + '">' + esc(t(levelName(l))) + '</option>'; }).join('') +
              '</select>';
          }).join('') + '</div>' +
          '<p class="muted settings-note">' + esc(t('Read: search and open. Propose: also suggest changes that wait for your tap in the app. Write: also add items directly.')) + '</p>' +
        '</div>' +
        '<div class="form-row"><button type="button" class="primary" id="agentTokenCreate">' + esc(t('Create token')) + '</button></div>';
      var mods = content.querySelector('#modsSection');
      content.insertBefore(section, mods || null);
    }
    section.hidden = !serverConnected();
  }

  function levelName(level) { return level === 'read' ? 'Read' : level === 'propose' ? 'Propose' : 'Write'; }
  function when(ms) {
    if (!ms) return t('Never used');
    try { return t('Last used {when}', { when: new Date(ms).toLocaleString(global.MemoI18n && global.MemoI18n.getLocale ? global.MemoI18n.getLocale() : undefined) }); }
    catch (_e) { return t('Last used {when}', { when: new Date(ms).toISOString() }); }
  }
  function setStatus(text, isError) {
    var s = el('agentTokenStatus');
    if (!s) return;
    s.textContent = text || '';
    s.classList.toggle('sync-save-error', !!isError);
  }
  function failText(resp, data) {
    if (resp && resp.status === 401) return t('Sync password required');
    if (resp && resp.status === 404 && !(data && data.message)) return t('This server does not offer agent tokens yet. Update the server.');
    return (data && data.message) || t('Server unavailable');
  }
  async function call(method, path, body) {
    var resp, data = null;
    try {
      resp = await fetch(apiBase() + path, {
        method: method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined
      });
      try { data = await resp.json(); } catch (_e) { data = null; }
    } catch (_e) { throw new Error(t('Server unavailable')); }
    if (!resp.ok) throw new Error(failText(resp, data));
    return data || {};
  }

  // ── list ──
  function render(tokens) {
    var list = el('agentTokenList');
    if (!list) return;
    var live = tokens.filter(function (r) { return !r.revoked; });
    var revoked = tokens.length - live.length;
    if (!live.length) {
      list.innerHTML = '<p class="muted settings-note">' + esc(t('No agent tokens yet.')) + '</p>';
    } else {
      list.innerHTML = live.map(function (r) {
        var scopes = PAGES.filter(function (p) { return r.scopes && r.scopes[p[0]]; })
          .map(function (p) { return '<span class="agent-token-scope">' + esc(t(p[1])) + ': ' + esc(t(levelName(r.scopes[p[0]]))) + '</span>'; }).join('');
        return '<div class="agent-token-row" role="listitem" data-id="' + esc(r.id) + '">' +
          '<div class="agent-token-main"><strong>' + esc(r.name) + '</strong> <code>' + esc(r.prefix) + '…</code>' +
          '<div class="agent-token-scopes-line">' + scopes + '</div>' +
          '<div class="muted settings-note">' + esc(when(r.lastUsedAt)) + '</div></div>' +
          '<button type="button" class="ghost agent-token-revoke" data-revoke="' + esc(r.id) + '">' + esc(t('Revoke')) + '</button></div>';
      }).join('');
    }
    if (revoked) list.insertAdjacentHTML('beforeend', '<p class="muted settings-note">' + esc(t('{count} revoked', { count: revoked })) + '</p>');
  }
  async function load() {
    if (loading || !box() || !serverConnected()) return;
    loading = true;
    setStatus(t('Loading…'));
    try {
      var data = await call('GET', '/api/agent-tokens');
      render(data.tokens || []);
      setStatus('');
    } catch (e) {
      render([]);
      setStatus(e.message, true);
    } finally { loading = false; }
  }

  // ── create / revoke ──
  async function create() {
    var name = (el('agentTokenName') && el('agentTokenName').value || '').trim();
    var scopes = {};
    PAGES.forEach(function (p) { var s = el('agentScope-' + p[0]); if (s && s.value) scopes[p[0]] = s.value; });
    if (!name) { setStatus(t('Give the token a name.'), true); if (el('agentTokenName')) el('agentTokenName').focus(); return; }
    if (!Object.keys(scopes).length) { setStatus(t('Allow at least one page.'), true); return; }
    var btn = el('agentTokenCreate');
    if (btn) btn.disabled = true;
    try {
      var data = await call('POST', '/api/agent-tokens', { name: name, scopes: scopes });
      el('agentTokenValue').textContent = data.token || '';
      el('agentTokenReveal').hidden = false;
      el('agentTokenName').value = '';
      PAGES.forEach(function (p) { var s = el('agentScope-' + p[0]); if (s) s.value = ''; });
      setStatus('');
      await load();
    } catch (e) { setStatus(e.message, true); }
    finally { if (btn) btn.disabled = false; }
  }
  async function revoke(id, name) {
    var ask = t('Revoke the token "{name}"? The agent using it stops working at once.', { name: name });
    var ok = global.MemoShell && global.MemoShell.confirm ? await global.MemoShell.confirm(ask, { okLabel: t('Revoke'), danger: true }) : global.confirm(ask);
    if (!ok) return;
    try { await call('DELETE', '/api/agent-tokens/' + encodeURIComponent(id)); await load(); }
    catch (e) { setStatus(e.message, true); }
  }
  async function copyToken() {
    var value = el('agentTokenValue') && el('agentTokenValue').textContent;
    if (!value) return;
    try { await navigator.clipboard.writeText(value); setStatus(t('Copied.')); }
    catch (_e) { setStatus(t('Select the token and copy it.'), true); }
  }

  // ── wiring (delegated: the planner view is mounted later in the SPA) ──
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest || !target.closest('#agentTokensSection')) return;
    if (target.closest('#agentTokenCreate')) { create(); return; }
    if (target.closest('#agentTokenCopy')) { copyToken(); return; }
    if (target.closest('#agentTokenDone')) { el('agentTokenReveal').hidden = true; el('agentTokenValue').textContent = ''; return; }
    var rev = target.closest('[data-revoke]');
    if (rev) {
      var row = rev.closest('.agent-token-row');
      revoke(rev.getAttribute('data-revoke'), row ? row.querySelector('strong').textContent : '');
    }
  });
  // Load the list when its Settings page opens (memo-settings-nav.js).
  document.addEventListener('memo:settings-page', function (event) { if (event.detail && event.detail.id === 'agentTokensSection') load(); });
  function remount() { mount(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', remount); else remount();
  document.addEventListener('memo:variant-changed', remount);
  global.addEventListener('memo:sync-state', function () { var b = box(); if (b) b.hidden = !serverConnected(); });
  document.addEventListener('click', function (event) {
    // Opening Settings: make sure the section is in the dialog now shown.
    if (event.target && event.target.closest && event.target.closest('#mobileSettingsBtn, #settingsBtn')) setTimeout(remount, 0);
  }, true);

  global.MemoAgentTokens = { mount: mount, load: load };

  if (global.MemoI18n && global.MemoI18n.addMessages) global.MemoI18n.addMessages([
    ['Agent access', 'Acceso de agentes', 'Accès des agents', 'Agentenzugriff', '代理访问'],
    ['Give an outside agent, such as one that files receipts from your mailbox, its own token instead of your sync password. It reaches only the pages you allow. Safe notes are never shown.',
      'Da a un agente externo, como uno que archiva recibos de tu correo, su propio token en lugar de tu contraseña de sincronización. Solo accede a las páginas que permitas. Las notas seguras nunca se muestran.',
      'Donnez à un agent externe, par exemple un agent qui classe les reçus de votre boîte mail, son propre jeton au lieu de votre mot de passe de synchronisation. Il n’accède qu’aux pages que vous autorisez. Les notes protégées ne sont jamais montrées.',
      'Gib einem externen Agenten, etwa einem, der Belege aus deinem Postfach ablegt, ein eigenes Token statt deines Sync-Passworts. Er erreicht nur die Seiten, die du erlaubst. Geschützte Notizen werden nie gezeigt.',
      '为外部代理（例如从邮箱整理收据的代理）单独创建令牌，而不是使用同步密码。它只能访问你允许的页面，安全笔记永远不会显示。'],
    ['Copy this token now.', 'Copia este token ahora.', 'Copiez ce jeton maintenant.', 'Kopiere dieses Token jetzt.', '请立即复制此令牌。'],
    ['Memora keeps only a fingerprint of it, so it cannot be shown again.', 'Memora solo guarda una huella, así que no se puede volver a mostrar.', 'Memora n’en garde qu’une empreinte : il ne pourra plus être affiché.', 'Memora speichert nur einen Fingerabdruck davon, es kann also nicht erneut angezeigt werden.', 'Memora 只保存它的指纹，因此无法再次显示。'],
    ['New token', 'Nuevo token', 'Nouveau jeton', 'Neues Token', '新令牌'],
    ['Name, e.g. Receipt mailbox', 'Nombre, p. ej. Buzón de recibos', 'Nom, par ex. Boîte des reçus', 'Name, z. B. Beleg-Postfach', '名称，例如：收据邮箱'],
    ['No access', 'Sin acceso', 'Aucun accès', 'Kein Zugriff', '无权限'],
    ['Propose', 'Proponer', 'Proposer', 'Vorschlagen', '提议'],
    ['Write', 'Escribir', 'Écriture', 'Schreiben', '写入'],
    ['Read: search and open. Propose: also suggest changes that wait for your tap in the app. Write: also add items directly.',
      'Leer: buscar y abrir. Proponer: además sugerir cambios que esperan tu toque en la app. Escribir: además añadir elementos directamente.',
      'Lecture : chercher et ouvrir. Proposer : suggérer aussi des modifications qui attendent votre validation dans l’app. Écriture : ajouter aussi des éléments directement.',
      'Lesen: suchen und öffnen. Vorschlagen: zusätzlich Änderungen vorschlagen, die in der App auf deine Bestätigung warten. Schreiben: zusätzlich Einträge direkt hinzufügen.',
      '读取：搜索和打开。提议：还可以提出更改，需你在应用中确认。写入：还可以直接添加条目。'],
    ['Create token', 'Crear token', 'Créer un jeton', 'Token erstellen', '创建令牌'],
    ['Never used', 'Nunca usado', 'Jamais utilisé', 'Nie benutzt', '从未使用'],
    ['Last used {when}', 'Último uso: {when}', 'Dernière utilisation : {when}', 'Zuletzt benutzt: {when}', '上次使用：{when}'],
    ['This server does not offer agent tokens yet. Update the server.', 'Este servidor aún no ofrece tokens de agente. Actualiza el servidor.', 'Ce serveur ne propose pas encore de jetons d’agent. Mettez le serveur à jour.', 'Dieser Server bietet noch keine Agenten-Tokens. Aktualisiere den Server.', '此服务器尚不支持代理令牌。请更新服务器。'],
    ['No agent tokens yet.', 'Aún no hay tokens de agente.', 'Aucun jeton d’agent pour l’instant.', 'Noch keine Agenten-Tokens.', '还没有代理令牌。'],
    ['Revoke', 'Revocar', 'Révoquer', 'Widerrufen', '撤销'],
    ['{count} revoked', '{count} revocados', '{count} révoqués', '{count} widerrufen', '已撤销 {count} 个'],
    ['Loading…', 'Cargando…', 'Chargement…', 'Wird geladen…', '加载中…'],
    ['Give the token a name.', 'Ponle un nombre al token.', 'Donnez un nom au jeton.', 'Gib dem Token einen Namen.', '请为令牌命名。'],
    ['Allow at least one page.', 'Permite al menos una página.', 'Autorisez au moins une page.', 'Erlaube mindestens eine Seite.', '请至少允许一个页面。'],
    ['Revoke the token "{name}"? The agent using it stops working at once.', '¿Revocar el token "{name}"? El agente que lo usa dejará de funcionar al instante.', 'Révoquer le jeton « {name} » ? L’agent qui l’utilise cesse aussitôt de fonctionner.', 'Token „{name}“ widerrufen? Der Agent, der es nutzt, funktioniert sofort nicht mehr.', '撤销令牌“{name}”？使用它的代理将立即停止工作。'],
    ['Select the token and copy it.', 'Selecciona el token y cópialo.', 'Sélectionnez le jeton et copiez-le.', 'Markiere das Token und kopiere es.', '请选中令牌并复制。']
  ]);
})(window);
