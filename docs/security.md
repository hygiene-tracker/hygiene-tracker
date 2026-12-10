# Threat model

Five threats to Hygiene Tracker, grouped by STRIDE category. Each mitigation links to the test,
config or workflow that implements it.

| # | Threat | STRIDE | Status |
|---|---|---|---|
| 1 | [Cross-user access](#1-information-disclosure-cross-user-access) | Information disclosure | In place |
| 2 | [Token theft or replay](#2-spoofing-token-theft-or-replay) | Spoofing | In place |
| 3 | [Secret leakage](#3-information-disclosure-secret-leakage) | Information disclosure | In place |
| 4 | [Vulnerable dependencies](#4-tampering-vulnerable-dependencies) | Tampering | In place |
| 5 | [Destructive admin action](#5-elevation-of-privilege-destructive-admin-action) | Elevation of privilege | In place |

---

## 1. Information disclosure: cross-user access

**Threat:** a signed-in user reads or changes another user's showers or profile by changing an ID
in the URL (an IDOR).

**Mitigations:**
- Every endpoint takes the user's ID from the verified JWT (`sub`), never from the request body or
  query string.
- Owned resources are looked up by ID **and** owner. Another user's resource returns 404, the same
  as one that doesn't exist, so IDs can't be probed.
- Ownership tests for each owned resource:
  - Showers: requesting another user's shower returns 404 "Not found" without their data
    ([`ShowerApiIntegrationTest`](../api/src/test/java/com/hygienetracker/api/controller/ShowerApiIntegrationTest.java)
    `anotherUsersShowerGets404AndRevealsNothing`), and the history lists only your own showers
    (`getShowersReturnsOnlyAuthenticatedUsersHistory`).
  - Profile: updating your profile never changes another user's
    ([`ProfileApiIntegrationTest`](../api/src/test/java/com/hygienetracker/api/controller/ProfileApiIntegrationTest.java)
    `updatingMyProfileNeverChangesAnotherUser`).
  - Stats: your stats count only your own showers
    ([`StatsApiIntegrationTest`](../api/src/test/java/com/hygienetracker/api/controller/StatsApiIntegrationTest.java)
    `countsOnlyTheSignedInUsersShowers`).

## 2. Spoofing: token theft or replay

**Threat:** an attacker steals or forges a token and calls the API as someone else.

**Mitigations:**
- The API issues its own JWT, signed with HS256 and a secret of at least 32 bytes. Tokens signed
  with another key or edited after signing are rejected:
  [`AppTokenServiceTest`](../api/src/test/java/com/hygienetracker/api/auth/AppTokenServiceTest.java)
  (`rejectsTokenSignedWithADifferentSecret`, `rejectsTamperedToken`).
- Tokens expire after one hour and must have this API's issuer, which limits how long a stolen
  token works: `issuedTokenCarriesUserIdRolesIssuerAndOneHourExpiry` in the same test, and the
  issuer check in [`JwtConfig`](../api/src/main/java/com/hygienetracker/api/config/JwtConfig.java).
- Sign-in uses Authorization Code with PKCE, and the client secret stays on the API, so an
  intercepted code can't be exchanged by someone else.
- Sign-in rejects unverified emails:
  [`GithubAuthControllerTest`](../api/src/test/java/com/hygienetracker/api/controller/GithubAuthControllerTest.java),
  [`GoogleAuthControllerTest`](../api/src/test/java/com/hygienetracker/api/controller/GoogleAuthControllerTest.java).
- Browsers may call the API only from the deployed web app's origin:
  [`CorsConfigTest`](../api/src/test/java/com/hygienetracker/api/config/CorsConfigTest.java).
- The token is sent in the `Authorization` header, not a cookie, so cross-site request forgery
  doesn't apply. CodeQL's CSRF alert on
  [`SecurityConfig`](../api/src/main/java/com/hygienetracker/api/config/SecurityConfig.java) was
  dismissed for this reason.
- All traffic to Render is HTTPS.
- The test-only `POST /api/test/token`, which the end-to-end test uses to sign in, exists only with
  the `e2e` profile and only signs in `@example.test` accounts. Without the profile it doesn't
  exist ([`E2eProfileAbsentTest`](../api/src/test/java/com/hygienetracker/api/e2e/E2eProfileAbsentTest.java)), and the profile refuses to
  start with `prod` or on Render ([`E2eConfigTest`](../api/src/test/java/com/hygienetracker/api/e2e/E2eConfigTest.java)).
- Known risk: the web app keeps the token in `localStorage`, where a cross-site scripting bug could
  read it. The one-hour expiry limits how long a stolen token works, and the app renders no
  user-supplied HTML. Android keeps it in the device's secure storage (`expo-secure-store`).

## 3. Information disclosure: secret leakage

**Threat:** a database password, JWT secret or OAuth client secret is committed to the public repo.

**Mitigations:**
- gitleaks scans every commit on every pull request and push to `main`, and is a required check:
  [`.github/workflows/gitleaks.yml`](../.github/workflows/gitleaks.yml). One reviewed finding (a
  fake key in an old test) is listed in [`.gitleaksignore`](../.gitleaksignore).
- GitHub secret scanning with push protection is on, so a push containing a known secret format is
  blocked.
- `.env` files are ignored by Git; only [`.env.example`](../.env.example) with placeholders is
  committed: [`.gitignore`](../.gitignore).
- Secrets live only in Render's environment variables. Only public client IDs ship to the app
  (`EXPO_PUBLIC_*`).
- The API refuses to start with a JWT secret under 32 bytes:
  [`JwtConfig`](../api/src/main/java/com/hygienetracker/api/config/JwtConfig.java).

## 4. Tampering: vulnerable dependencies

**Threat:** a library with a known vulnerability is used by the API or the app.

**Mitigations:**
- Dependabot opens weekly update PRs for npm and Gradle, capped with `open-pull-requests-limit`:
  [`.github/dependabot.yml`](../.github/dependabot.yml). Dependabot PRs need an approval and
  passing CI like any other; for example
  [#80](https://github.com/hygiene-tracker/hygiene-tracker/pull/80) (Gradle wrapper) was reviewed
  and merged.
- Dependabot alerts are on. The two alerts found so far (glob and minimatch) were fixed in
  [#70](https://github.com/hygiene-tracker/hygiene-tracker/pull/70).
- CodeQL scans the Java, TypeScript and workflow code on every pull request.

## 5. Elevation of privilege: destructive admin action

**Threat:** a regular user, or an admin whose role was revoked, bans users or revokes admin roles.

**Mitigations:**
- `/api/admin/**` requires the `ADMIN` role, read from the database on every request rather than
  from the token, so revoking it takes effect on the user's next request
  ([`SecurityConfig`](../api/src/main/java/com/hygienetracker/api/config/SecurityConfig.java),
  [ADR-0004](adr/0004-roles-from-database.md)). Tested in
  [`AdminApiIntegrationTest`](../api/src/test/java/com/hygienetracker/api/controller/AdminApiIntegrationTest.java):
  `adminRoleIsReadFromTheDatabaseNotTheToken`, `revokedAdminCannotBan` and
  `revokedAdminCannotRevokeTheAdminWhoRevokedThem`.
- An admin can't revoke their own role or ban themselves, so the last admin can't lock everyone
  out: `adminCannotRevokeTheirOwnRole`, `adminCannotBanThemselves`.
- Banning hides a user from the leaderboard but deletes nothing, and unbanning restores them:
  `bannedUserLeavesTheLeaderboardButKeepsTheirAccountAndShowers`,
  `unbanRemovesTheBanAndTheUserIsListedAsFree`.
