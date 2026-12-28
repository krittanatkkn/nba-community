# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added
- Sign-in with Google or GitHub, a settings page, a favourite team and public fan profiles.
- Schedule by day and team, game pages, and standings by conference or whole league.
- Scheduled sync from Highlightly into Postgres, with daily request limits, retries, a lock and a run log.
- Database tables with Row Level Security, tested as visitor, member, another member and moderator.
- CI runs the database rules, the sync and the member journey against a throwaway Supabase.
- Setup guide for the live services.
- App shell with the "Scorer's Table" design, scoreboard with invented sample data, and About page.
- Unit tests, browser tests at phone and laptop width, and accessibility checks.
- Browser tests can target a deployed site with `E2E_BASE_URL`.
- CI for lint, type check, tests, build and secret scanning.
- Research wiki with articles on data sync, database security, free-plan limits and moderation.
- Project plan, decisions, free-plan limits and working rules.
