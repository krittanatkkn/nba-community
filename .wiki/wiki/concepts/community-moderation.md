---
title: "Community moderation"
category: concept
compiled-from: conversation
created: 2026-12-25
updated: 2026-12-25
tags: [moderation, community]
aliases: []
confidence: medium
volatility: warm
summary: "How a small community with one moderator handles reports, blocking and removal."
---

# Community moderation

> These are project decisions, not findings from a source. They assume one moderator who is not always online.

## Rules

- Anyone can read. Only members can post.
- Three reports from different members hide an item until a moderator reviews it.
- Reports count only from accounts at least 24 hours old, so new accounts cannot be created to silence someone.
- A moderator can restore or remove an item. Every action records who, when and why.
- Blocking hides a member's content from the person who blocked them. It is private.
- Rate limits are enforced in the database, so they hold when the page is bypassed.

## Known weakness

Three coordinated older accounts can still hide a fair comment until it is reviewed. The moderator queue lists auto-hidden items first.

## See Also

- [[database-security|Database security]] ([Database security](database-security.md)): how these rules are enforced
