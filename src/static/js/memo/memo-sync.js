/**
 * Memo Sync Manager (Operation Queue Only)
 * Keeps the init/performSync/manualSync entry points used by core/settings.
 */

const SyncContracts = (typeof window !== 'undefined' && window.MemoContracts) ? window.MemoContracts : null;
const SyncRuntime = (typeof window !== 'undefined' && window.MemoRuntime) ? window.MemoRuntime : null;

function getOperationQueue() {
  if (SyncRuntime && typeof SyncRuntime.getService === 'function') {
    return SyncRuntime.getService('operationQueue', window.OperationQueue);
  }
  if (SyncContracts && typeof SyncContracts.getService === 'function') {
    const svc = SyncContracts.getService('operationQueue');
    if (svc) return svc;
  }
  return window.OperationQueue;
}

// SyncManager is a thin facade: the operation queue owns the sync cadence,
// listeners and file downloads (MemoOfflineFiles).
const SyncManager = {
  async init() {
    const operationQueue = getOperationQueue();
    if (operationQueue && operationQueue.init) operationQueue.init();
    else console.warn('⚠️ OperationQueue not found; sync is unavailable.');
  },
  performSync() { return getOperationQueue()?.processQueue(); },
  manualSync() { return getOperationQueue()?.manualSync(); }
};

window.SyncManager = SyncManager;
if (SyncContracts && typeof SyncContracts.registerService === 'function') {
  SyncContracts.registerService('syncManager', SyncManager);
}
