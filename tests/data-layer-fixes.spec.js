// Client data-layer fixes: atomic tab switches, saves that outlive a switch,
// per-server pull cursors, partial/incomplete backup restores, safe blob paths,
// and creates whose files were deleted before they synced.
const { test, expect } = require('@playwright/test');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');
const source = name => fs.readFileSync(path.join(process.cwd(), 'src/static/js/memo', name), 'utf8');

async function queueHarness(page) {
  await page.goto('/queue-harness.html');
  await page.setContent('<html><body></body></html>');
  await page.evaluate(() => {
    const state = { entries: [], renders: 0, variant: 'default', apiBase: 'https://home.test' };
    window.__state = state;
    window.MemoRuntime = { getApiBase: () => state.apiBase, getMode: () => 'local',
      getService: name => name === 'entryStore' ? {
        getEntries: () => state.entries, replaceAll: entries => { state.entries = entries; },
        save: () => {}, render: () => state.renders++
      } : null };
    window.MemoContracts = { getVariant: () => state.variant };
  });
  await page.addScriptTag({ content: source('memo-operation-queue.js') });
  await page.evaluate(() => { OperationQueue.deviceId = 'A'; });
}

async function boot(page) {
  await page.goto('/index.html');
  await page.waitForFunction(() => window.MemoCore && window.MemoStateDb?.ready());
  await page.evaluate(() => MemoCore.start());
  await page.evaluate(() => window.MemoAppReady);
}

test('switching tabs never pairs one variant name with another variant store', async ({ page }) => {
  await boot(page);
  const mismatches = await page.evaluate(async () => {
    const seen = [];
    let running = true;
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      const store = MemoContracts.getService('entryStore');
      const holds = store ? store.variant : MemoCore.getVariant();
      if (holds !== window.MEMO_VARIANT) seen.push(window.MEMO_VARIANT + ' with ' + holds + ' store');
      if (running) channel.port2.postMessage(0);
    };
    channel.port2.postMessage(0);
    await MemoSpaShell.switchTo('planner');
    await MemoSpaShell.switchTo('finance');
    await MemoSpaShell.switchTo('planner');
    await MemoSpaShell.switchTo('default');
    running = false;
    return [...new Set(seen)];
  });
  expect(mismatches).toEqual([]);
});

test('during a tab switch a planner pull never reads or writes the memo store', async ({ page }) => {
  await queueHarness(page);
  const result = await page.evaluate(async () => {
    const stored = { planner: [{ id: 'plan-1', kind: 'todo' }] }, settings = {};
    window.MemoStateDb = { ready: () => true, getItem: k => settings[k] || null, setItem: (k, v) => { settings[k] = v; },
      isDocVariant: v => v === 'planner', loadDocs: v => stored[v] || [], loadEntries: () => [],
      saveSyncBatch: (v, entries, q) => { stored[v] = entries; settings['memo_operation_queue_' + v] = q; }, flush: async () => {} };
    const memoStore = { variant: 'default', entries: [{ id: 'memo-1' }], getEntries() { return this.entries; },
      replaceAll(entries) { this.entries = entries; }, save() {}, render() { __state.renders++; } };
    MemoRuntime.getService = name => name === 'entryStore' ? memoStore : null;
    __state.variant = 'planner';   // the variant flipped before the planner store was registered
    window.fetch = async () => ({ ok: true, json: async () => ({ operations: [
      { opId: 5, type: 'create', entryId: 'plan-2', timestamp: 1, deviceId: 'B', data: { kind: 'todo' } }] }) });
    await OperationQueue.pullServerOperations();
    return { planner: stored.planner.map(e => e.id), memo: memoStore.entries.map(e => e.id), renders: __state.renders,
      cursor: settings.memo_operation_queue_planner.lastServerOpId, memoCursor: OperationQueue.readState('default').lastServerOpId };
  });
  expect(result).toEqual({ planner: ['plan-1', 'plan-2'], memo: ['memo-1'], renders: 0, cursor: 5, memoCursor: 0 });
});

test('a memo whose photo finishes writing after a switch to Finance is saved and queued in Memo', async ({ page }) => {
  await boot(page);
  const result = await page.evaluate(async () => {
    const write = MemoStateDb.writeBlob;
    let release, started;
    const gate = new Promise(resolve => { release = resolve; });
    const writing = new Promise(resolve => { started = resolve; });
    MemoStateDb.writeBlob = async (...args) => { started(); await gate; return write.apply(MemoStateDb, args); };
    try {
      openEntryModal(null);
      document.getElementById('desc').value = 'Memo with a photo';
      const file = new File(['png bytes'], 'photo.png', { type: 'image/png' });
      modalImages = [{ src: URL.createObjectURL(file), file }];
      await onSaveEntry();
      await writing;
      await MemoSpaShell.switchTo('finance');
      release();
      const mine = entries => entries.filter(e => e.description === 'Memo with a photo');
      for (let i = 0; i < 100 && !mine(MemoStateDb.loadEntries('default')).length; i++) await new Promise(r => setTimeout(r, 50));
      await new Promise(r => setTimeout(r, 200));
      const queued = v => OperationQueue.readState(v).queue.filter(op => op.data?.description === 'Memo with a photo').map(op => op.type);
      const out = {
        memo: mine(MemoStateDb.loadEntries('default')).map(e => e._storedPaths.length),
        finance: mine(MemoStateDb.loadEntries('finance')).length,
        financeView: mine(MemoCore.getState().db.entries).length,
        memoQueue: queued('default'), financeQueue: queued('finance'),
      };
      await MemoSpaShell.switchTo('default');
      out.memoView = mine(MemoCore.getState().db.entries).length;
      return out;
    } finally { MemoStateDb.writeBlob = write; }
  });
  expect(result).toEqual({ memo: [1], finance: 0, financeView: 0, memoQueue: ['create'], financeQueue: [], memoView: 1 });
});

test('the pull cursor belongs to the server: another server starts from 0 and receives the local entries', async ({ page }) => {
  await queueHarness(page);
  const result = await page.evaluate(async () => {
    const stored = { default: [{ id: 'synced-memo', description: 'Already on server A', images: ['/uploads/a/photo.jpg'], attachments: [] }] };
    const settings = { memo_operation_queue_default: { queue: [], lastServerOpId: 40 } };
    const copy = value => JSON.parse(JSON.stringify(value));
    window.MemoStateDb = { ready: () => true, SYNC_VARIANTS: ['default'], isDocVariant: () => false,
      getItem: k => settings[k] ? copy(settings[k]) : null, setItem: (k, v) => { settings[k] = copy(v); },
      loadEntries: v => stored[v] || [], loadDocs: () => [],
      saveSyncBatch: (v, entries, q) => { stored[v] = entries; settings['memo_operation_queue_' + v] = copy(q); },
      enumerateBlobs: async () => ['uploads/a/photo.jpg'], readBlob: async () => new Blob(['jpeg']), flush: async () => {} };
    __state.entries = stored.default;
    let serverId = 'server-A';
    const pulls = [], pushes = [], uploads = [];
    window.fetch = async (url, options = {}) => {
      if (url.endsWith('/api/config')) return { ok: true, json: async () => ({ server: true, serverId }) };
      if (url.endsWith('/api/upload')) { uploads.push(serverId); return { ok: true, json: async () => ({ url: '/uploads/b/photo.jpg' }) }; }
      if (options.method === 'POST') {
        const ops = JSON.parse(options.body).operations;
        ops.forEach(op => pushes.push(serverId + ' ' + op.type + ' ' + op.entryId + ' ' + JSON.stringify(op.data.images)));
        return { ok: true, json: async () => ({ operations: ops.map((op, i) => ({ clientOpId: op.clientOpId, serverOpId: 100 + i })) }) };
      }
      pulls.push(serverId + ' since ' + new URL(url).searchParams.get('sinceOpId'));
      return { ok: true, json: async () => ({ operations: [] }) };
    };
    const pass = async () => { OperationQueue._configs = {}; return (await OperationQueue.processQueue()).status; };
    const statuses = [];
    statuses.push(await pass());                                   // first run: the cursor is server A's
    serverId = 'server-B'; statuses.push(await pass());            // a different server at the same address
    serverId = 'server-A'; statuses.push(await pass());            // back to A: its own cursor again
    __state.apiBase = 'https://new-address.test'; statuses.push(await pass());   // A found at a new address
    const saved = settings.memo_operation_queue_default;
    return { statuses, pulls, pushes, uploads, serverId: saved.serverId, cursors: saved.cursors };
  });
  expect(result.statuses).toEqual(['success', 'success', 'success', 'success']);
  expect(result.pulls).toEqual(['server-A since 40', 'server-B since 0', 'server-A since 40', 'server-A since 40']);
  expect(result.pushes).toEqual([
    'server-B create synced-memo ["/uploads/b/photo.jpg"]',
    'server-A create synced-memo ["/uploads/b/photo.jpg"]']);
  expect(result.uploads).toEqual(['server-B', 'server-A']);
  expect(result.serverId).toBe('server-A');
  expect(result.cursors).toEqual({ 'server-A': 40, 'server-B': 0 });
});

test('a create whose files were deleted with the entry still syncs without them and unblocks the delete', async ({ page }) => {
  await queueHarness(page);
  const result = await page.evaluate(async () => {
    window.MemoStateDb = { ready: () => true, getItem: () => null, setItem: () => {}, readBlob: async () => null,
      loadEntries: () => [], loadDocs: () => [], saveSyncBatch: () => {}, flush: async () => {} };
    window.fetch = async () => ({ ok: false, status: 404 });
    const q = OperationQueue, pushed = [];
    q.queue = [
      { type: 'create', entryId: 'gone', clientOpId: 'c', synced: false, nextRetry: 0, timestamp: 1,
        data: { description: 'Deleted before sync', _filesToUpload: ['uploads/d/photo.jpg'], _storedPaths: ['uploads/d/photo.jpg'], _attachments: [] } },
      { type: 'delete', entryId: 'gone', clientOpId: 'd', synced: false, nextRetry: 0, timestamp: 2 }];
    q.uploadFile = async () => { throw new Error('nothing to upload'); };
    q.pushOperationToServer = async op => { pushed.push(op.type + ' ' + JSON.stringify(op.data?.images || null)); op.serverOpId = 1; };
    q.pullServerOperations = async () => {};
    const status = (await q.processQueue()).status;
    // A file still on the live entry but missing from the store keeps failing.
    __state.entries = [{ id: 'kept', _storedPaths: ['uploads/d/kept.jpg'] }];
    q.queue.push({ type: 'update', entryId: 'kept', clientOpId: 'u', synced: false, nextRetry: 0, timestamp: 3,
      data: { _filesToUpload: ['uploads/d/kept.jpg'], _storedPaths: ['uploads/d/kept.jpg'] } });
    const second = await q.processQueue();
    return { status, pushed, second: second.status, failed: second.failed };
  });
  expect(result).toEqual({ status: 'success', pushed: ['create []', 'delete null'], second: 'pending', failed: 1 });
});

test('blob paths cannot leave the store, and server URLs that try are never downloaded', async ({ page }) => {
  await boot(page);
  const result = await page.evaluate(async () => {
    const refused = [];
    for (const p of ['uploads/../../escape.txt', '../escape.txt', '/abs.txt', 'uploads\\..\\x.txt', 'uploads/./x.txt', 'uploads//x.txt', 'C:/x.txt', 'file:///x.txt']) {
      try { await MemoStateDb.writeBlob(p, new Blob(['x'])); } catch (_) { refused.push(p); }
    }
    await MemoStateDb.writeBlob('uploads/ok/fine.txt', new Blob(['fine']));
    await MemoOfflineFiles.enqueue([{ id: 'e', images: ['https://evil.test/uploads/../../x.jpg', '/uploads/ok/fine.txt'] }], 'default', '', false);
    const files = MemoOfflineFiles.snapshot();
    return { refused, read: await MemoStateDb.readBlob('uploads/../../escape.txt'),
      ok: await (await MemoStateDb.readBlob('uploads/ok/fine.txt')).text(), total: files.total, ready: files.ready };
  });
  expect(result.refused).toHaveLength(8);
  expect(result).toMatchObject({ read: null, ok: 'fine', total: 1, ready: 1 });
});

// ── Backup restores that must not delete ───────────────────────────────────
async function part(id, set, extra = {}) {
  const z = new JSZip();
  z.file('memosystem.json', JSON.stringify({ version: 1, ...(set ? { backup_set: set } : {}),
    memos: [{ id: id + '-memo', description: id, ts: 1000 }], finance: [], planner: [], ...extra }));
  return { name: (set ? 'memoSystem-backup-' + set.id + '-0' + set.part + '_2026-01-01_2026-01-02' : id) + '.zip',
    mimeType: 'application/zip', buffer: await z.generateAsync({ type: 'nodebuffer' }) };
}
async function restoreBoot(page) {
  await page.goto('/index.html');
  await page.evaluate(() => MemoAppReady);
  await page.waitForFunction(() => MemoStateDb.ready());
  await page.evaluate(async () => {
    MemoStateDb.saveEntries([{ id: 'original-memo', description: 'Original memo', ts: 1 }], 'default');
    MemoStateDb.saveEntries([{ id: 'original-finance', description: 'Original finance', ts: 1, price: 20 }], 'finance');
    MemoStateDb.saveDocs('planner', [{ id: 'original-planner', kind: 'todo', title: 'Original task' }]);
    await MemoStateDb.flush();
  });
}
async function mergeOnlyRestore(page, files, message) {
  await page.setInputFiles('#importDataInput', files);
  const dialog = page.locator('#memoConfirmDlg');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(message);
  await expect(dialog.locator('.memo-confirm-ok')).toHaveText('Merge');
  await expect(dialog.locator('.memo-confirm-secondary')).toBeHidden();
  await dialog.locator('.memo-confirm-ok').click();
  await expect(page.locator('#importExportStatus')).toContainText(/Import (failed|complete)/);
  await page.waitForFunction(() => !MemoBackupUI.isRestoring());
  return page.evaluate(() => ({
    memos: MemoStateDb.loadEntries('default').map(e => e.id).sort(),
    finance: MemoStateDb.loadEntries('finance').map(e => e.id),
    planner: MemoStateDb.loadDocs('planner').map(e => e.id),
    deletes: ['default', 'finance', 'planner'].flatMap(v => OperationQueue.readState(v).queue.filter(o => o.type === 'delete').map(o => o.entryId)),
  }));
}

test('a backup made for some pages or dates restores as Merge only and deletes nothing', async ({ page }) => {
  await restoreBoot(page);
  const scope = { variants: ['default'], from: '2026-01-01', to: null };
  const result = await mergeOnlyRestore(page, [await part('scoped', { id: 'scopedset', part: 1, parts: 1, scope })], 'does not hold your whole library');
  expect(result).toEqual({ memos: ['original-memo', 'scoped-memo'], finance: ['original-finance'], planner: ['original-planner'], deletes: [] });
});

test('a manifest that is not a full library restores as Merge only', async ({ page }) => {
  await restoreBoot(page);
  const data = await part('listed', { id: 'manifestset', part: 1, parts: 1 });
  const manifest = { type: 'memosystem-backup-set', version: 1, id: 'manifestset', created_at: '2026-01-02T00:00:00Z',
    full_library: false, counts: { memos: 1, finance: 0, planner: 0 }, missing_blobs: ['uploads/x.jpg'],
    parts: [{ name: data.name, part: 1, bytes: data.buffer.length, sha256: crypto.createHash('sha256').update(data.buffer).digest('hex'),
      counts: { memos: 1, finance: 0, planner: 0 } }] };
  const zip = new JSZip(); zip.file('memosystem-backup.json', JSON.stringify(manifest));
  const manifestFile = { name: 'memoSystem-backup-00_manifest_2026-01-02_manifestset.zip', mimeType: 'application/zip',
    buffer: await zip.generateAsync({ type: 'nodebuffer' }) };
  const result = await mergeOnlyRestore(page, [manifestFile, data], 'does not hold your whole library');
  expect(result).toEqual({ memos: ['listed-memo', 'original-memo'], finance: ['original-finance'], planner: ['original-planner'], deletes: [] });
});

test('an incomplete multi-part set without its manifest restores as Merge only', async ({ page }) => {
  await restoreBoot(page);
  const files = [await part('first', { id: 'threeparts', part: 1, parts: 3 }), await part('third', { id: 'threeparts', part: 3, parts: 3 })];
  const result = await mergeOnlyRestore(page, files, 'Not every part of this backup set is selected');
  expect(result).toEqual({ memos: ['first-memo', 'original-memo', 'third-memo'], finance: ['original-finance'], planner: ['original-planner'], deletes: [] });
});

test('a complete multi-part set without its manifest may still Replace', async ({ page }) => {
  await restoreBoot(page);
  const files = [await part('first', { id: 'twoparts', part: 1, parts: 2 }), await part('second', { id: 'twoparts', part: 2, parts: 2 })];
  await page.setInputFiles('#importDataInput', files);
  await expect(page.locator('#memoConfirmDlg .memo-confirm-secondary')).toBeVisible();
  await page.click('#memoConfirmDlg .memo-confirm-ok');
  await expect(page.locator('#importExportStatus')).toContainText('Import complete');
  await page.waitForFunction(() => !MemoBackupUI.isRestoring());
  expect(await page.evaluate(() => MemoStateDb.loadEntries('default').map(e => e.id).sort())).toEqual(['first-memo', 'second-memo']);
});
