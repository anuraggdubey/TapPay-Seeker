# Release signing

Release APKs/bundles are signed **only** with the TapPay release key. The committed
`android/app/debug.keystore` (password `android`) is public and is used for debug builds only.
`./gradlew assembleRelease` / `bundleRelease` fails if the release key is not provided; there is no
fallback to the debug key.

## Create the key (once, maintainer only)

```sh
keytool -genkeypair -v -keystore tappay-release.jks -alias tappay -keyalg RSA -keysize 4096 -validity 10000
```

Store the file and passwords in a password manager. **Never commit the keystore or passwords.**
Losing the key means you cannot update the installed app.

## Build locally

```sh
export TAPPAY_KEYSTORE_FILE=/absolute/path/tappay-release.jks
export TAPPAY_KEYSTORE_PASSWORD=...
export TAPPAY_KEY_ALIAS=tappay
export TAPPAY_KEY_PASSWORD=...
cd android && ./gradlew assembleRelease
```

## GitHub Actions

The release key is only ever available to one job, `sign-release` in
`.github/workflows/build.yml`. Every other job (tests, the Gradle/Metro build) runs npm and Gradle
code, so it never receives the key or its passwords.

| Job | Runs on | Has the release key? | Output |
|:----|:--------|:---------------------|:-------|
| `build` | every push and pull request | **No** | `tappay-release-unsigned` (input for signing) and `tappay-ci-apk-NOT-FOR-DISTRIBUTION`, signed with a throwaway key generated in that run. Never share it. |
| `sign-release` | a `v*` tag, or **Run workflow** on `main` | Yes, from the `release-signing` environment | `tappay-release-apk` |

`sign-release` checks out no code and runs no npm/Gradle: it downloads the unsigned APK built in
the same workflow run, aligns it with `zipalign` and signs it with `apksigner`. Passwords are
passed through step-level environment variables (`--ks-pass env:...`), never through
`$GITHUB_ENV`, and the decoded keystore is deleted when the step ends. Locally,
`./gradlew assembleRelease -PtappayUnsignedRelease` produces the same unsigned APK.

### One-time setup (maintainer)

On 11 December 2026 the GitHub API rejected required-reviewer protection for
this private repository with HTTP 422: the billing plan does not support that
rule. The incomplete environment created by that request was removed; no signing
secrets were uploaded. The user authorized protected local signing; that identity
is now provisioned as described below. A portable owner-controlled backup remains
outstanding. Do not replace
the required-reviewer gate with an unprotected environment. Repository visibility
must remain private unless the owner explicitly authorizes a change.

1. **Settings → Environments → New environment** `release-signing`:
   - **Required reviewers**: the maintainer(s). Every signing run then waits for approval.
   - **Deployment branches and tags**: *Selected* → `main` and tags `v*`.
2. Add these as **environment secrets** of `release-signing` (not repository secrets, which any
   workflow job could read): `TAPPAY_KEYSTORE_BASE64` (`base64 -w0 tappay-release.jks`),
   `TAPPAY_KEYSTORE_PASSWORD`, `TAPPAY_KEY_ALIAS`, `TAPPAY_KEY_PASSWORD`.
3. Delete any repository-level `TAPPAY_*` secrets.
4. Add the **repository variables** `TAPPAY_SUPABASE_URL`, `TAPPAY_SUPABASE_ANON_KEY` and `PRICE_PROXY_URL` (HTTPS)
   (Settings → Secrets and variables → Actions → Variables). They are build-time app config
   (#27), not signing secrets. Release runs fail without them; other runs use a placeholder.

To release: push a tag such as `v1.2.0` (or run the workflow on `main`), approve the
`release-signing` deployment, then download `tappay-release-apk`.

## App links / Digital Asset Links

The stable passkey relying party is `tappay-seeker.vercel.app`. Its live HTTPS
`/.well-known/assetlinks.json` pins package `com.tappay` to the protected local
release certificate, SHA-256:

`E5:D9:EE:77:2D:99:E0:58:33:80:B1:68:B8:ED:78:87:53:9C:AD:4D:85:45:79:6C:17:68:77:47:F9:06:AC:FF`

PR #7 published this public association after all checks passed. The production
endpoint returned HTTP 200, JSON, without a redirect. Debug/throwaway certificates
are deliberately absent. Credential-provider acceptance still needs a native test.
Keep the Vercel project/domain under owner control; renaming it can strand recovery
credentials. Changing to Play App Signing later requires adding its real certificate.

## Protected local signing on this Windows account

`scripts/sign-android-release.ps1` created `.secrets/release-signing/tappay-release.p12`
with RSA-4096 and a random password protected by current-user Windows DPAPI.
The private directory permits only this Windows user and SYSTEM. These files are
ignored, and no signing secrets were uploaded to GitHub. Never run `-Initialize`
again for this identity. DPAPI is tied to this Windows account: merely copying
`password.dpapi` is not a portable backup. Before distribution, the owner must
securely back up the keystore and recoverable password in an independent encrypted
vault and test restoration. No portable backup has been confirmed.

```powershell
.\android\gradlew.bat -p android :app:assembleRelease -PtappayUnsignedRelease --max-workers=2
.\scripts\sign-android-release.ps1
```

The script aligns, signs and verifies `.scratchpad/tappay-devnet-wallet.apk`, using
password environment variables only for the signing subprocesses. Public certificate
and artifact hashes are written to `.scratchpad/signing-public.json`. Signing the
devnet APK does not imply production readiness or an independent security audit.
