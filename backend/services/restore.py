"""Keep restored records, snapshots and already acknowledged retries coherent."""
from services.doc_store import DocStore
from services.memo_store import MemoStore
from services.operations import OperationsService
from services.operations_store import OperationsStore

VARIANTS = ('default', 'finance', 'planner', 'vault', 'contacts', 'messages')


def sync_floors(db):
    store = OperationsStore(db)
    return {variant: max(store.max_op_id(variant), store.get_snapshot(variant)['snapshotId'])
            for variant in VARIANTS}


def reseat_restored_records(db, floors):
    service = OperationsService(OperationsStore(db))
    memos = MemoStore(db)
    docs = {'planner': DocStore(db, 'planner_entries'), 'vault': DocStore(db, 'vault_entries'),
            'contacts': DocStore(db, 'ai_contacts'), 'messages': DocStore(db, 'ai_messages')}
    for variant in VARIANTS:
        entries = docs[variant].get_all(variant) if variant in docs else memos.get_all(variant)
        service.reseat_snapshot_from_entries(entries, variant, floors[variant])
