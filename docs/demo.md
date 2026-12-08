# Demo Script

The script for the dry run. It runs against **production**, starts from a fresh account created
live, and leads with the vertical slice from the [PRD](prd.md): **log a shower and see the streak
and score update** (PRD-4, PRD-5). For operations (deploy, roll back, logs, secrets, admins), see
the [runbook](runbook.md).

| What | Where |
|---|---|
| Web app | <https://hygiene-tracker-web.onrender.com> |
| API health | <https://hygiene-tracker.onrender.com/actuator/health> |
| Swagger UI | <https://hygiene-tracker.onrender.com/swagger-ui.html> |
| Release running | `v1.0.0` |

## Part 1: The vertical slice (PRD-1, PRD-4, PRD-5)

### 1. Sign in with a fresh account (PRD-1)

- **Do:** open the web app in a private window, press the Google sign-in button and sign in with
  the demo Google account.
- **See:** **Home**: "Welcome back" and "No showers logged yet" instead of zeros. The tabs are 
Home, Testing, Leaderboard and Account. There is no Admin tab for a regular user.
- **Say:** "No password is stored. The API checks the sign-in with Google, creates the user and
  issues its own JWT."

### 2. Invalid input is rejected (PRD-4)

- **Do:** in **Log a shower**, type `0` and press **Log shower**.
- **See:** "Enter a duration between 1 and 120 minutes." and nothing is sent. The API enforces
  the same rule and answers `400` "Duration must be 1–120 minutes" if a request gets through.

### 3. Log a shower (PRD-4)

- **Do:** type `10`, check **Shampoo**, press **Log shower**.
- **See:** "Shower logged successfully!"

### 4. The streak and score update (PRD-5)

- **Do:** scroll up to the stats above the form.
- **See:** without reloading, they show streak **1 day**, score **10**,
  "Showered today" and 0 points lost.
- **Say:** "The first shower of a day is worth 10 points, the second 5, more are worth 0. Each
  missed day in a row costs 2 more points than the last."

## Part 2: The rest of the app (PRD-2, PRD-6, PRD-7, PRD-3)

### 5. Set a display name and avatar (PRD-2)

- **Do:** open **Account**. Press **Save profile** with the display name empty.
- **See:** "Display name is required", and nothing is sent.
- **Do:** type a display name, pick an avatar, press **Save profile**.
- **See:** "Profile saved." The page shows the name and avatar, never the email. Home now greets
  the new name.

### 6. Leaderboard (PRD-6)

- **Do:** open **Leaderboard**.
- **See:** display names, 30-day scores and streaks, never emails. Users without a display name
  show "—".
- **Do:** press **Display Loser**.
- **See:** the "LOWEST SCORE" panel with the lowest-scoring user (all of them, if tied).

### 7. Admins (PRD-7)

Needs two team members who are admins (see [runbook: Manage admins](runbook.md#manage-admins)). Admin A and admin B are each signed in
in their own browser.

- **Do:** as a regular user, go to `/admin` in the address bar.
- **See:** sent back to Home.
- **Do:** as admin A, open **Admin**.
- **See:** every user's ID, display name, role and ban status, never emails.
- **Do:** press ⚙ on admin B's row and flip **Admin / User**.
- **See:** B's role changes to USER.
- **Do:** as admin B, reload the Admin page without signing out.
- **See:** "You don't have permission to do that". The API checks the role in the database on
  every request, so the revoke takes effect on B's next request.
- **Do:** as admin A, flip your own **Admin / User** switch.
- **See:** "You can't revoke your own admin role".
- Afterward, admin A makes B an admin again.
- **Do:** as admin A, press ⚙ on the demo user's row and flip **Ban / Unban**.
- **See:** Banned changes to Yes. Open **Leaderboard**: the demo user is gone. Their account and
  showers are kept; banning only hides them.

Unbanning ([#136]) and the Admin page's **Delete account** button are not connected to the API yet;
don't use them in the demo.

### 8. Delete the account (PRD-3)

- **Do:** Account, **Delete My Account**, then **Yes, Delete**.
- **See:** signed out and sent to the sign-in page. Signing in again with the same account starts
  with "No showers logged yet", which shows the data was deleted.

## If something goes wrong

| Problem | Do this |
|---|---|
| The app hangs on load | Production is cold. Open the health URL, wait for `UP`, reload. |
| Sign-in fails | Check the API logs ([runbook: Find logs](runbook.md#find-logs)). |
| No Admin tab for an admin | Sign out and in again; the app reads the role at sign-in. Check `ADMIN_EMAILS` ([runbook: Manage admins](runbook.md#manage-admins)). |
| A screen shows an error | Say what happened and keep going. Note it for a `dry-run` issue. |
| Production is down | Follow [runbook: Roll back](runbook.md#roll-back) to the previous release. |

Write down every stall, error or step that runs long. After the demo, each one becomes an issue
labeled `dry-run` with an owner and a milestone.

## Scenario cards

We draw one card and perform it live on production, using the [runbook](runbook.md). If the
runbook doesn't cover a step, say so and keep going.

### A user who does not own a resource requests it (not ready)

- **Say:** "`GET /api/showers/{id}` is in our contract and PRD-4 ([#4]), but it isn't built yet,
  so there is no shower ID to request. When it is, another user's shower returns 404 'Not found'."
- **Show what exists:** every endpoint takes the user from the token, never from the URL, so there
  is no way to name someone else's data. The tests that prove it:
  `ProfileApiIntegrationTest.updatingMyProfileNeverChangesAnotherUser` and
  `StatsApiIntegrationTest.countsOnlyTheSignedInUsersShowers`.

### Roll back production, then forward

[Runbook: Roll back](runbook.md#roll-back). No migrations were added after `v0.3.0`, so rolling
back is safe.

1. Render, `hygiene-tracker`, **Manual Deploy**, **Deploy a specific commit**, `bd04ae5`
   (`v0.3.0`). Do the same for `hygiene-tracker-web`.
2. When both are live: Swagger no longer lists `/api/showers` or `/api/admin/users`, and the web
   app has no Account or Leaderboard tab and no shower form.
3. Roll forward: deploy `5a55cd5` (`v1.0.0`) to both services the same way.
4. Check health, and that Home shows **Log a shower** again.

Each deploy takes a few minutes; talk through the runbook while it builds.

### The health endpoint and the log line for a request (partly ready)

1. Open <https://hygiene-tracker.onrender.com/actuator/health>: HTTP 200 with
   `{"groups":["liveness","readiness"],"status":"UP"}` ([runbook: Check health](runbook.md#check-health)).
2. Render, `hygiene-tracker`, **Logs** ([runbook: Find logs](runbook.md#find-logs)).
3. **Say:** "The API doesn't write a log line per request yet, so we can't show that request's
   line. That's a follow-up issue."

### Revoke a user's admin role and show the 403

Step 7 above. Without the web app, [runbook: Manage admins](runbook.md#manage-admins) has the curl
commands.

### Rotate a leaked secret

[Runbook: Rotate a secret](runbook.md#rotate-a-secret), using `JWT_SECRET`.

1. Off-screen, run `openssl rand -base64 48`. Never show a secret value on the projector.
2. Render, `hygiene-tracker`, **Environment**, replace `JWT_SECRET`, **Save**. Render redeploys.
3. When it's live, reload the web app: the old token no longer works, so the app signs out.
4. Sign in again: it works with the new secret.
5. Update the team password manager.

### The database is unreachable

Don't break the production database live. Walk through
[runbook: Database unreachable](runbook.md#database-unreachable):

- **What users see:** screens that need data show an error; health returns HTTP 503 with
  `"status":"DOWN"`.
- **Not an outage:** Neon sleeps after 5 minutes idle and wakes on the next query.
- **What to do:** the runbook's 5 steps (health, Render logs, Neon status, the password, restart).

[#4]: https://github.com/hygiene-tracker/hygiene-tracker/issues/4
[#136]: https://github.com/hygiene-tracker/hygiene-tracker/issues/136
