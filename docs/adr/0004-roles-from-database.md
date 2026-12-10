# ADR-0004: Sign-in by backend token exchange, with roles read from the database

**Status:** Accepted
**Date:** 2026-12-03 (decided and built in PR #142; recorded here 2026-12-09)
**Deciders:** Hugo Ruiz-Mireles (@Hugo-RM), Jaime Serrano Acevedo (@jai-serr-ace)
**Supersedes:** [ADR-0002](0002-backend-token-exchange.md)
**Related PR(s):** [#142](https://github.com/hygiene-tracker/hygiene-tracker/pull/142)

## Context

ADR-0002 had the API issue its own one-hour JWT with a `roles` claim, and every endpoint trusted
that claim. PRD-7 then required that "an admin whose role I revoked gets 403 on admin actions", and
the revoke-admin scenario card has to show it live. With the role in the token, a revoked admin
keeps admin access until their token expires, up to an hour later.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Keep trusting the `roles` claim | No database read per request | A revoked admin keeps access for up to an hour; fails PRD-7 |
| Shorter tokens (e.g. 5 minutes) | Revocation takes effect sooner | Still not immediate; users are signed out every few minutes, since there are no refresh tokens |
| Read the role from the database on every request | Revoking is immediate, with the token the user already has | One indexed lookup by primary key per request |

## Decision

We keep ADR-0002's sign-in (PKCE in the app, token exchange on the API, our own HS256 JWT with a
one-hour expiry). The difference is authorization: the API reads the user's role from `users.role`
on every request (`SecurityConfig.databaseRolesConverter`). The token's `roles` claim is kept only
as information for the app, and is never used for access checks.

## Consequences

- **Good:** revoking or granting the admin role takes effect on the user's next request.
  `AdminApiIntegrationTest.adminRoleIsReadFromTheDatabaseNotTheToken` and
  `revokedAdminCannotRevokeTheAdminWhoRevokedThem` prove it, and the revoke-admin scenario card
  works without waiting for a token to expire.
- **Good:** along the same lines, `JwtConfig` checks that the token's user still exists, so a deleted
  user's token gets 401 (PRD-3).
- **Bad:** one extra database read on every authenticated request. Neon's first request after it
  idles is slower.
- **Follow-up:** the app reads the role at sign-in to decide whether to show the Admin tab, so a
  revoked admin still sees the tab until they sign in again. The API still returns 403, so nothing
  changes.
