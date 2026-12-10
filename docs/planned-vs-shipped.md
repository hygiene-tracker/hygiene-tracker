# Planned versus shipped

Each acceptance criterion in the [PRD](prd.md), marked met or not met at the final release, with
the issues that delivered it and the test that checks it.

**Summary:** 13 of 15 acceptance criteria met. PRD-1 to PRD-5 and PRD-7 are fully met. PRD-6 is
partly met: the leaderboard and the loser work, but two of its rules were not built.

## Acceptance criteria

| PRD | Acceptance criterion | Met? | Issues | Checked by |
|---|---|---|---|---|
| PRD-1 | Signing in with GitHub or Google on web or Android shows the stats screen | Met. Admins open on the Testing page first, then reach Home from the nav | [#1], [#87] | `GithubAuthControllerTest`, `GoogleAuthControllerTest`; live demo |
| PRD-1 | Google sign-in with an email registered through GitHub shows "This email is registered with GitHub" and creates no account | Met | [#1], [#87] | `AccountLinkerTest.verifiedEmailAlreadyUsedByOtherProviderReturnsConflictWithoutSaving` |
| PRD-2 | A saved display name and avatar show on the leaderboard, never the email | Met | [#2], [#96], [#97], [#115] | `ProfileApiIntegrationTest.savedDisplayNameAndAvatarAreStoredAndReturnedInMyProfile`; the leaderboard response (`LeaderboardEntry`) has no email field |
| PRD-2 | Saving an empty display name shows "Display name is required" | Met | [#18], [#96], [#97] | `display-name.test.ts`, `ProfileServiceTest` |
| PRD-3 | Deleting the account signs out, deletes the showers and removes the user from the leaderboard | Met | [#3], [#31], [#32], [#33], [#34], [#35], [#36] | `AccountServiceTest`, `EntityRelationshipTest` |
| PRD-4 | Logging a 10-minute shower with shampoo raises the streak by 1 and the score by 10 and adds it to the history | Met | [#4], [#38], [#41], [#42], [#43], [#44] | `e2e/vertical-slice.spec.ts`, `ShowerApiIntegrationTest` |
| PRD-4 | A duration of 0 or over 120 is rejected and nothing is logged | Met. The API answers "Duration must be 1–120 minutes"; the app checks first and shows "Enter a duration between 1 and 120 minutes." | [#39] | `ShowerApiIntegrationTest.invalidDurationGets400AndDoesNotSaveShower`, `e2e/vertical-slice.spec.ts` |
| PRD-4 | Requesting another user's shower returns "Not found" | Met | [#4], [#45] | `ShowerApiIntegrationTest.anotherUsersShowerGets404AndRevealsNothing` |
| PRD-5 | A second and third shower in a day add 5, then 0 | Met | [#5], [#92] | `ScoreCalculatorTest.secondAndThirdShowerOfTheDayAdd5ThenNothing` |
| PRD-5 | A last shower 3 days ago shows "3 days since last shower" and 6 points lost | Met | [#5], [#92], [#94], [#95] | `StatsApiIntegrationTest.lastShowerThreeDaysAgoGivesThreeDaysAndSixPointsLost`, `stats.test.ts` |
| PRD-6 | The leaderboard shows the 10 highest 30-day scores in order and the lowest as the loser | Met | [#6], [#113], [#114], [#115] | `LeaderboardServiceTest.leaderboardReturnsTheTenHighestScores` |
| PRD-6 | A user with no shower in the last 7 days is never the loser | **Not met.** Only users who have never showered are left out | [#6] | |
| PRD-6 | A user who logged more than 10 showers in one day is left off the leaderboard | **Not met** | [#6] | |
| PRD-7 | A banned user disappears from the leaderboard, and reappears when unbanned | Met | [#7], [#135], [#136] | `AdminApiIntegrationTest.bannedUserLeavesTheLeaderboardButKeepsTheirAccountAndShowers`, `unbanRemovesTheBanAndTheUserIsListedAsFree` |
| PRD-7 | An admin whose role was revoked gets 403 on admin actions and nothing changes | Met | [#7], [#138], [#139] | `AdminApiIntegrationTest.revokedAdminCannotBan`, `adminRoleIsReadFromTheDatabaseNotTheToken` |

## Success measures

| # | Measure | Result |
|---|---|---|
| S1 | A user who showers daily for 7 days sees a streak of 7 and a score of 70 | Met: `ScoreCalculatorTest.oneShowerADayForSevenDaysIsAStreakOf7AndScoreOf70` |
| S2 | With 12 seeded users, the top 10 and the loser are correct every time | Partly met: a unit test with 11 users checks the top 10 and the loser (`LeaderboardServiceTest`), not an integration test with 12, and the 7-day rule above is missing |
| S3 | 7 of 7 MVP stories work on web and Android against production | 6 of 7 fully; PRD-6 partly. Shown live on web and Android at the final presentation |

[#1]: https://github.com/hygiene-tracker/hygiene-tracker/issues/1
[#2]: https://github.com/hygiene-tracker/hygiene-tracker/issues/2
[#3]: https://github.com/hygiene-tracker/hygiene-tracker/issues/3
[#4]: https://github.com/hygiene-tracker/hygiene-tracker/issues/4
[#5]: https://github.com/hygiene-tracker/hygiene-tracker/issues/5
[#6]: https://github.com/hygiene-tracker/hygiene-tracker/issues/6
[#7]: https://github.com/hygiene-tracker/hygiene-tracker/issues/7
[#18]: https://github.com/hygiene-tracker/hygiene-tracker/issues/18
[#31]: https://github.com/hygiene-tracker/hygiene-tracker/issues/31
[#32]: https://github.com/hygiene-tracker/hygiene-tracker/issues/32
[#33]: https://github.com/hygiene-tracker/hygiene-tracker/issues/33
[#34]: https://github.com/hygiene-tracker/hygiene-tracker/issues/34
[#35]: https://github.com/hygiene-tracker/hygiene-tracker/issues/35
[#36]: https://github.com/hygiene-tracker/hygiene-tracker/issues/36
[#38]: https://github.com/hygiene-tracker/hygiene-tracker/issues/38
[#39]: https://github.com/hygiene-tracker/hygiene-tracker/issues/39
[#41]: https://github.com/hygiene-tracker/hygiene-tracker/issues/41
[#42]: https://github.com/hygiene-tracker/hygiene-tracker/issues/42
[#43]: https://github.com/hygiene-tracker/hygiene-tracker/issues/43
[#44]: https://github.com/hygiene-tracker/hygiene-tracker/issues/44
[#45]: https://github.com/hygiene-tracker/hygiene-tracker/issues/45
[#87]: https://github.com/hygiene-tracker/hygiene-tracker/issues/87
[#92]: https://github.com/hygiene-tracker/hygiene-tracker/issues/92
[#94]: https://github.com/hygiene-tracker/hygiene-tracker/issues/94
[#95]: https://github.com/hygiene-tracker/hygiene-tracker/issues/95
[#96]: https://github.com/hygiene-tracker/hygiene-tracker/issues/96
[#97]: https://github.com/hygiene-tracker/hygiene-tracker/issues/97
[#113]: https://github.com/hygiene-tracker/hygiene-tracker/issues/113
[#114]: https://github.com/hygiene-tracker/hygiene-tracker/issues/114
[#115]: https://github.com/hygiene-tracker/hygiene-tracker/issues/115
[#135]: https://github.com/hygiene-tracker/hygiene-tracker/issues/135
[#136]: https://github.com/hygiene-tracker/hygiene-tracker/issues/136
[#138]: https://github.com/hygiene-tracker/hygiene-tracker/issues/138
[#139]: https://github.com/hygiene-tracker/hygiene-tracker/issues/139
