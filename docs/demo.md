# Demo Script

The script for the dry run and the final presentation. It runs against **production**, starts
from a fresh account created live, runs on web and Android, and leads with the vertical slice
from the [PRD](prd.md): **log a shower and see the streak and score update** (PRD-4). For
operations (deploy, roll back, logs, secrets), see the [runbook](runbook.md).

| What | Where |
|---|---|
| Web app | <https://hygiene-tracker-web.onrender.com> |
| API health | <https://hygiene-tracker.onrender.com/actuator/health> |
| Swagger UI | <https://hygiene-tracker.onrender.com/swagger-ui.html> |
| Release running | `vX.Y.Z` (fill in on the day; see [captains.md](captains.md)) |

## Before the demo (15 minutes ahead)

1. **Wake production.** Open the health URL and wait for `{"status":"UP"}`. Render's free tier
   sleeps, so the first request can take a few minutes.
2. **Check the release.** The commit deployed on both Render services (`hygiene-tracker` and
   `hygiene-tracker-web`) is the release tag above. The web app should show an **Account** tab
   and stats on Home; the API's Swagger UI should list `/api/showers` and `/api/me`.
3. **Reset the demo accounts.** Sign in with the team's demo GitHub or Google account on web and
   on Android and delete each one (Account, Delete My Account), so the demo creates fresh
   accounts. Never use a personal account: the leaderboard is public.
4. **Android:** the app is installed and its API URL is production
   (`EXPO_PUBLIC_API_BASE_URL=https://hygiene-tracker.onrender.com`).
5. Zoom the browser to 125%. Until the app can log showers (#42), keep a terminal open for
   step 2.

## Part 1: The vertical slice on web (PRD-1, PRD-4, PRD-5)

### 1. Sign in with a fresh account (PRD-1)

- **Do:** open the web app, choose **Sign in with GitHub** (or Google) and sign in with the demo
  account.
- **See:** the app opens on the **Testing** page after sign-in. Open **Home**: a greeting and
  "No showers logged yet" instead of zeros.
- **Say:** "No password is stored. The API checks the provider's sign-in, creates the user and
  issues its own JWT."

### 2. Log a shower (PRD-4)

- **Do:** log a 10-minute shower with shampoo checked.
  - **In the app** once the shower logging screen is merged
    ([#42](https://github.com/hygiene-tracker/hygiene-tracker/issues/42)).
  - **Until then, with curl:** copy the token from the browser (DevTools, Application,
    Local Storage, `hygiene-tracker.auth-response`, the `token` value), then run:

    ```bash
    TOKEN='<paste token>'
    curl -i -X POST https://hygiene-tracker.onrender.com/api/showers \
      -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
      -d "{\"localDate\": \"$(TZ=America/Los_Angeles date +%F)\", \"minutes\": 10, \"shampoo\": true}"
    ```

- **See:** `201 Created` with the saved `shower` and the updated `stats`.

### 3. The streak and score update (PRD-5)

- **Do:** reload Home.
- **See:** streak **1 day**, score **10**, "Showered today", 0 points lost.
- **Show the history** (until the history screen is merged,
  [#43](https://github.com/hygiene-tracker/hygiene-tracker/issues/43)):
  `curl -H "Authorization: Bearer $TOKEN" https://hygiene-tracker.onrender.com/api/showers`
  lists the shower just logged.
- **Say:** "The first shower of a day is worth 10 points, the second 5, more are worth 0. Each
  missed day in a row costs 2 more points than the last."

### 4. Invalid input is rejected (PRD-4)

- **Do:** log a shower with a duration of `0` (the same curl with `"minutes": 0`).
- **See:** `400` with "Duration must be 1–120 minutes". Nothing is saved; Home is unchanged.

## Part 2: The rest of the MVP on web (PRD-2, PRD-6, PRD-3)

### 5. Set a display name and avatar (PRD-2)

Needs the profile screen (PR [#137](https://github.com/hygiene-tracker/hygiene-tracker/pull/137)).
If it is not on production, say so and skip.

- **Do:** open **Account**. Clear the display name and press **Save profile**.
- **See:** "Display name is required", and nothing is sent.
- **Do:** type a display name, pick an avatar, press **Save profile**.
- **See:** "Profile saved." The page shows the name and avatar, never the email. Home now greets
  the new name.

### 6. Leaderboard (PRD-6)

- **Do:** open **Leaderboard**.
- **See:** the top 10 by 30-day score with display names, never emails, and the "Loser".
- Needs the leaderboard (PR [#140](https://github.com/hygiene-tracker/hygiene-tracker/pull/140)).
  Until then the page is a placeholder: say so and skip.

### 7. Delete the account (PRD-3)

- **Do:** Account, **Delete My Account**, then **Yes, Delete**.
- **See:** signed out immediately. Signing in again with the same account starts with "No showers
  logged yet", which shows the data was deleted.

## Part 3: The vertical slice on Android

- **Do:** on Android, repeat steps 1 to 3 with the demo account: sign in, log a shower, see the
  streak and score.
- Known gap: the top nav sits under the status bar and runs off-screen, so Account is hard to
  reach on Android.

## If something goes wrong

| Problem | Do this |
|---|---|
| The app hangs on load | Production is cold. Open the health URL, wait for `UP`, reload. |
| Sign-in fails | Try the other provider. Check the API logs ([runbook: Find logs](runbook.md#find-logs)). |
| A screen shows an error | Say what happened and keep going. Note it for a `dry-run` issue. |
| Production is down | Follow [runbook: Roll back](runbook.md#roll-back) to the previous release. |

Write down every stall, error or step that runs long. After the demo, each one becomes an issue
labeled `dry-run` with an owner and a milestone.

## Scenario cards

At the dry run we draw one card and perform it live on production. Rehearse all of them.

| Card | How | Ready? |
|---|---|---|
| A user who does not own a resource requests it | Every endpoint reads the user from the JWT, so there is no way to name someone else's data. | No owned resource with an ID yet (`GET /api/showers/{id}` is not built) |
| Roll back production, then forward | [Runbook: Roll back](runbook.md#roll-back) | Yes, once production runs from a tag |
| The health endpoint and the log line for a request | [Runbook: Check health](runbook.md#check-health), [Find logs](runbook.md#find-logs) | Health yes; no per-request log line with a request ID yet |
| Revoke a user's admin role and show the 403 | Admin endpoints ([PRD-7](https://github.com/hygiene-tracker/hygiene-tracker/issues/7)) | No, not built |
| Rotate a leaked secret | [Runbook: Rotate a secret](runbook.md#rotate-a-secret) | Yes |
| The database is unreachable | [Runbook: Database unreachable](runbook.md#database-unreachable) | Yes |

## Planned versus shipped

Each PRD acceptance criterion, as of `main` on 2026-12-02. Update this table before the final
presentation.

[#1]: https://github.com/hygiene-tracker/hygiene-tracker/issues/1
[#4]: https://github.com/hygiene-tracker/hygiene-tracker/issues/4
[#6]: https://github.com/hygiene-tracker/hygiene-tracker/issues/6
[#18]: https://github.com/hygiene-tracker/hygiene-tracker/issues/18
[#31]: https://github.com/hygiene-tracker/hygiene-tracker/issues/31
[#34]: https://github.com/hygiene-tracker/hygiene-tracker/issues/34
[#35]: https://github.com/hygiene-tracker/hygiene-tracker/issues/35
[#38]: https://github.com/hygiene-tracker/hygiene-tracker/issues/38
[#39]: https://github.com/hygiene-tracker/hygiene-tracker/issues/39
[#41]: https://github.com/hygiene-tracker/hygiene-tracker/issues/41
[#42]: https://github.com/hygiene-tracker/hygiene-tracker/issues/42
[#43]: https://github.com/hygiene-tracker/hygiene-tracker/issues/43
[#44]: https://github.com/hygiene-tracker/hygiene-tracker/issues/44
[#87]: https://github.com/hygiene-tracker/hygiene-tracker/issues/87
[#92]: https://github.com/hygiene-tracker/hygiene-tracker/issues/92
[#94]: https://github.com/hygiene-tracker/hygiene-tracker/issues/94
[#95]: https://github.com/hygiene-tracker/hygiene-tracker/issues/95
[#96]: https://github.com/hygiene-tracker/hygiene-tracker/issues/96
[#97]: https://github.com/hygiene-tracker/hygiene-tracker/issues/97
[#114]: https://github.com/hygiene-tracker/hygiene-tracker/issues/114
[#115]: https://github.com/hygiene-tracker/hygiene-tracker/issues/115
[#135]: https://github.com/hygiene-tracker/hygiene-tracker/issues/135
[#136]: https://github.com/hygiene-tracker/hygiene-tracker/issues/136
[#138]: https://github.com/hygiene-tracker/hygiene-tracker/issues/138
[#139]: https://github.com/hygiene-tracker/hygiene-tracker/issues/139

| PRD | Acceptance criterion | Met? | Issues |
|---|---|---|---|
| PRD-1 | Signing in with GitHub or Google on web or Android shows the stats screen | Web: signs in but opens the Testing page, not stats; Android not verified | [#1] |
| PRD-1 | Google sign-in with an email registered through GitHub shows "This email is registered with GitHub" and creates no account | Yes (API) | [#1], [#87] |
| PRD-2 | A saved display name and avatar show on the leaderboard, never the email | In review | [#96], [#97], [#115] |
| PRD-2 | An empty display name shows "Display name is required" | Yes | [#18], [#96], [#97] |
| PRD-3 | Deleting the account signs out, deletes showers and removes the user from the leaderboard | Yes | [#31], [#34], [#35] |
| PRD-4 | Logging a 10-minute shower raises the streak by 1 and the score by 10 and adds it to the history | API yes; app screens not built | [#38], [#41], [#44], [#42], [#43] |
| PRD-4 | A duration of 0 or over 120 shows "Duration must be 1–120 minutes" and logs nothing | Yes (API) | [#39] |
| PRD-4 | Requesting another user's shower returns "Not found" | No: no endpoint for one shower | [#4] |
| PRD-5 | A second and third shower in a day add 5, then 0 | Yes | [#92], [#44] |
| PRD-5 | A last shower 3 days ago shows "3 days since last shower" and 6 points lost | Yes | [#92], [#94], [#95] |
| PRD-6 | The top 10 by 30-day score in order, and the lowest active user as "Loser" | In review | [#114], [#115] |
| PRD-6 | A user with more than 10 showers in one day is left off | No | [#6] |
| PRD-7 | A banned user leaves the leaderboard and returns when unbanned | No | [#135], [#136] |
| PRD-7 | An admin whose role was revoked gets 403 on admin actions | No | [#138], [#139] |
