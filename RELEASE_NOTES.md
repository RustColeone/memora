The first public release of Memora: notes, spending and plans in one private notebook, with a Vault for
passwords and AI contacts that suggest changes you approve with a tap. Bring your own AI key.

## Which download?

| You want | Download |
|---|---|
| Memora on a home server or NAS, for all your devices | `memora-server-<version>.zip` (Docker or Python, see `SERVER.md` inside) |
| Memora on a Windows PC | `Memora-<version>-win-x64.zip`: unzip, run `Memora.exe` |
| Memora on a Mac with Apple silicon | `Memora-<version>-mac-arm64.zip`: unzip, move `Memora.app` to Applications |
| Memora on Linux | `Memora-<version>-linux-x86_64.AppImage` (or the `.tar.gz`) |
| Memora on Android | [Google Play](https://play.google.com/store/apps/details?id=com.laplacengan.memora) |

The desktop apps can host the sync server themselves (Settings → Host sync on this computer), so you
don't need a separate server to sync your phone.

The desktop builds are not signed. Windows SmartScreen may say "Windows protected your PC": choose
More info → Run anyway. On a Mac, if macOS says the app is damaged or can't be opened, run
`xattr -dr com.apple.quarantine /Applications/Memora.app` once.

How Memora is built, as diagrams you can tap through on a phone: https://rustcoleone.github.io/memora/architecture/

## In this version

- Settings is a list of sections, each with its status, that open as their own pages (side by side on a
  wide screen). Appearance, App lock and About are there too.
- Agents on your server: their proposals show as a banner and a count on Discover, even without an AI key.
  Settings → Agent access makes and revokes the tokens agents use.
- The sync indicator is three quiet dots, and only moves when a sync takes a while.
- Thumbnails load faster, on the phone and from the server.
- Restoring a backup that holds only some pages or dates, or only some parts of a set, adds and updates
  entries and never deletes the rest.
- Connecting to a different server downloads what is already on it.
- A note restored from the Recycle Bin comes back on your other devices too.
- Server: backups now keep the Vault, AI contacts and chats, purchase sheets and Safe notes; a database left
  by an older version gets any missing tables back at start; one backup format (`.memora`/zip) only; fixes
  for uploads, sync passwords with accented letters, and the password-guess limit.
- Desktop app: "this device" instead of "this phone"; a stored key that cannot be unlocked for a moment asks
  you to try again instead of offering to start fresh; a server left by a crash is stopped at the next start.
- Android: a share is never imported twice, and other apps cannot make Memora attach its own files.
