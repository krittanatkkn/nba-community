# Free plan limits

Checked on **2026-12-25**. Recheck before adding a service and at each milestone.

"Not stated" means the pages read did not say. It does not mean "no card needed".

| Service | Free limits that matter | Card required? | Source |
|---|---|---|---|
| Supabase | 2 active projects, 500 MB database, 5 GB egress + 5 GB cached, 50,000 monthly users, 500,000 function calls, 200 realtime connections, 2 million realtime messages. Paused after 1 week of inactivity. No backups | Not stated. Confirm at sign-up | [Pricing](https://supabase.com/pricing), [Realtime limits](https://supabase.com/docs/guides/realtime/limits) |
| Supabase Auth email | 2 emails an hour, only to project team addresses. We use OAuth only | - | [SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp) |
| Supabase Cron | No plan restriction stated. Advice: at most 8 jobs at once, 10 minutes each | - | [Cron guide](https://supabase.com/docs/guides/cron) |
| Vercel Hobby | 100 GB transfer, 1 million function calls, 4 CPU-hours, 100 deployments a day. Personal or non-commercial use only; "commercial" is not defined. Cannot connect repos owned by a Git organisation | Not stated. Confirm at sign-up | [Hobby](https://vercel.com/docs/plans/hobby), [Limits](https://vercel.com/docs/limits), [Terms](https://vercel.com/legal/terms) |
| GitHub Actions | Standard runners are free for public repositories. A private repository would have a monthly limit | Not needed for public repositories | [Billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |
| Highlightly NBA | 100 requests a day; core data including box scores and standings; no odds | No, according to its own pages | [API docs](https://highlightly.net/nba-api/documentation/), [Terms](https://highlightly.net/terms/) |

## Not verified

- **Highlightly** figures and terms come from search extracts of its own pages, because the site cannot be reached from the development machine. The extract of the [terms](https://highlightly.net/terms/) (section "Data Usage Rights") allows storing the data and displaying it to users of our own site. It forbids supplying the data to third parties, including by API, feed, export or dataset. The extract may predate the 3 November 2026 update, so the owner confirms the current wording before M1 stores data.
- **Vercel:** the owner signed up and deployed on 2026-12-25 without reporting a card request.
- **Supabase** card requirement: confirm at sign-up. If it asks for a card, stop.
