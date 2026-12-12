# Repository layout and local disk cleanup

Git ignores local files; it does not remove them from disk. `.scratchpad/` and
`.secrets/` were already ignored. `.vscode/` is now fully ignored too, including
the previously tracked machine-specific setting. APKs and their `.apk.idsig`
sidecars are ignored everywhere.

## What stays in Git

| Folder | Purpose |
| --- | --- |
| `src/` | React Native app and payment/wallet logic |
| `android/`, `ios/` | Native build projects, platform code and assets |
| `web/` | Marketing site source and public assets |
| `onchain/` | Solana program source, canonical IDL and deployment evidence |
| `backend/` | Optional standalone Rust market gateway |
| `supabase/` | Hosted functions, migrations and service tests |
| `tests/unit/` | Jest tests for app components and services |
| `tests/protocol/` | Node tests for wallet, protocol and settlement behavior |
| `scripts/`, `docs/` | Build/deployment tooling and documentation |

The old root `__tests__/` suite moved to `tests/unit/`. The former flat `tests/`
suite moved to `tests/protocol/`. Both remain active in package scripts and CI.
The empty `test/` and `contracts/` folders belong to the retired Solidity scaffold;
they are not part of the Solana app. Native JVM tests and service-specific tests
remain beside the projects that own them.

Do not ignore `onchain/`, `tests/`, `android/`, `ios/`, `backend/`, or `scripts/`:
doing so would omit source or validation needed by other checkouts and CI.

## Reclaim local space on Windows

Close builds and emulators before applying cleanup. Preview the exact generated
directories and their sizes:

```powershell
npm run clean:local
```

Apply that cleanup locally:

```powershell
npm run clean:local -- -Apply
```

The script only accepts named directories within this checkout, refuses links
and junctions, and verifies private program-key backups before clearing generated
output. It deletes checked files individually without force, then removes only
empty directories; it does not use recursive deletion. It removes scratch workspaces and emulator disks, old scratch APKs,
Android build caches, Rust `target/` directories, and generated web output.
It removes retired scaffold directories only if they are empty.

It preserves `.secrets/`, `.env`, all source and tests, installed `node_modules/`,
and the root `dist/` folder. Keep only the latest useful APK under ignored `dist/`;
publish distributable builds through release artifacts rather than committing
binaries. A development-certificate review APK is not a production release.

Private deployment keys found during this cleanup audit were also backed up under
ignored `.secrets/cleanup-preserved/`. Preserve that folder along with the existing
release-signing and wallet backups. Historical acceptance documents may refer to
old `.scratchpad/` artifacts; their recorded results do not require retaining
those temporary binaries or emulator images.

Removing generated files means the next Android or Rust build will take longer.
Dependencies and their lockfiles remain in place, so an ordinary cache cleanup
does not require reinstalling npm packages.
