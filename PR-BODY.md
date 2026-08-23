# fix: prevent commit-and-sync after a failed pull

## Problem

On mobile (Android, isomorphic-git backend), a pull can advance the local ref
and index while file writes to the vault fail: `Vault.modifyBinary()` errors
for files that are open/cached, so existing modified files are silently left
at their old content even though git believes the pull succeeded. The user
sees no conflict and no error. The working tree now differs from HEAD, so the
plugin stages phantom "modifications" (the stale content), and the next
commit-and-sync pushes a commit that reverts the remote changes — silent data
loss for other devices.

Observed on a Samsung S25 (Obsidian + Obsidian Git, HTTPS/PAT): pull created
new files correctly but never applied updates to an existing locally-known
file, then pushed a reverting commit. Reproducible with both merge strategies.

## Fix

- Write checkout results through `DataAdapter.writeBinary` instead of
  `Vault.modifyBinary`, which fails on Android after the ref has advanced.
- Treat a failed pull as fatal for the sync cycle: commit-and-sync is blocked
  until a subsequent pull completes cleanly, so a partial checkout can never
  be committed/pushed as if it were user edits.

## Testing

- New unit tests for the adapter write path and the failed-pull guard.
- Full suite: 72/72 passing; typecheck, Svelte check, lint, format, build all
  green.
- On-device acceptance (Android): remote→device update of an existing
  modified file now applies correctly; device→remote push contains only the
  intended diff; round-trip clean with no phantom staged files.
