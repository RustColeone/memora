#!/usr/bin/env python3
"""
Snapshot Compaction Script
Run this periodically (e.g., nightly cron job) to compact old operations into snapshots
This keeps the operation log size manageable

    python compact_snapshots.py [--server URL] [--password PW] [--keep-days N]

The sync password (when the server has one) comes from --password or the
MEMO_SYNC_PASSWORD environment variable, and is sent as X-Sync-Password.
"""

import argparse
import os
import sys

import requests

# Every collection the sync log carries (BackendContext.VARIANTS).
VARIANTS = ['default', 'finance', 'planner', 'vault', 'contacts', 'messages']
DEFAULT_SERVER_URL = os.environ.get('MEMO_SERVER_URL', 'http://localhost:5050')
KEEP_DAYS = 30  # Keep operations from last 30 days


def compact_variant(server_url, variant, keep_days=KEEP_DAYS, password=''):
    """Compact operations for a specific variant"""
    print(f"\n📦 Compacting {variant} variant...")
    print(f"   Keeping operations from last {keep_days} days")

    url = f"{server_url}/api/operations/compact?variant={variant}"
    headers = {'X-Sync-Password': password} if password else {}

    try:
        response = requests.post(url, json={'keepDays': keep_days}, headers=headers)

        if response.status_code == 200:
            result = response.json()
            if result.get('success'):
                print(f"   ✅ Success!")
                print(f"      Compacted: {result.get('compactedCount', 0)} operations")
                print(f"      Snapshot ID: {result.get('snapshotId', 0)}")
                print(f"      Remaining operations: {result.get('remainingOps', 0)}")
                return True
            else:
                print(f"   ❌ Failed: {result.get('message', 'Unknown error')}")
                return False
        elif response.status_code == 401:
            print("   ❌ The server needs its sync password: pass --password or set MEMO_SYNC_PASSWORD")
            return False
        else:
            print(f"   ❌ HTTP Error {response.status_code}: {response.text}")
            return False

    except requests.exceptions.ConnectionError:
        print(f"   ❌ Connection Error: Could not connect to {server_url}")
        print(f"      Make sure the server is running!")
        return False
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return False


def main():
    parser = argparse.ArgumentParser(description='Compact old sync operations into snapshots.')
    parser.add_argument('--server', default=DEFAULT_SERVER_URL, help='server URL (default: %(default)s)')
    parser.add_argument('--password', default=os.environ.get('MEMO_SYNC_PASSWORD', ''),
                        help='sync password (default: $MEMO_SYNC_PASSWORD)')
    parser.add_argument('--keep-days', type=int, default=KEEP_DAYS, help='keep this many days of operations (default: %(default)s)')
    args = parser.parse_args()
    server_url = args.server.rstrip('/')

    print("=" * 60)
    print("Snapshot Compaction Script")
    print("=" * 60)
    print(f"\nServer: {server_url}")
    print(f"Variants: {', '.join(VARIANTS)}")
    print(f"Retention: {args.keep_days} days")
    print("=" * 60)

    success_count = 0

    for variant in VARIANTS:
        if compact_variant(server_url, variant, args.keep_days, args.password):
            success_count += 1

    print("\n" + "=" * 60)
    if success_count == len(VARIANTS):
        print("✅ All variants compacted successfully!")
    elif success_count > 0:
        print(f"⚠️  Partial success: {success_count}/{len(VARIANTS)} variants compacted")
    else:
        print("❌ Compaction failed for all variants")
    print("=" * 60)
    print()

    sys.exit(0 if success_count == len(VARIANTS) else 1)


if __name__ == '__main__':
    main()
