# Design notes

The analytics behind [Envisioned](https://envisioned.app), an iOS and Android
app for planning and tracking personal goals. It takes the raw Google
Analytics (Firebase) export and RevenueCat's subscription events in BigQuery,
builds them into models that answer the product's questions (who gets through
onboarding, which way in they take at the paywall, who pays, what paying
people use), and checks the data every day.

Built with [Dataform](https://cloud.google.com/dataform) on BigQuery. This
repo is code only: no data and no query output.

## How it fits together

```
Firebase / GA4 export  ──┐
  events_YYYYMMDD        │   sources      definitions/sources
  events_intraday_*      │
RevenueCat (via GA4) ────┤
Meta Ads (Data Transfer)─┘
                              staging      stg_ga4__events          one row per app event, params as columns
                                           stg_revenuecat__events   production subscription events
                                           stg_meta__ad_insights    ad delivery per ad, day, region (latest load)
                              intermediate int_installs             one row per install; flags developer installs
                                           int_events               app events from real users only
                              marts        dim_users                one row per install: funnel and payer status
                                           fct_payments             subscription events of real users
                                           fct_user_days            one row per install per active day
                                           fct_paywall              first paywall, way in taken, next 24 hours
                                           fct_onboarding           furthest onboarding step, finished or not
                                           fct_subscriptions        one row per subscription: trial, paid, cancelled, status
                                           fct_three_days           one row per 3 free days taken: use per day, paid or not
                                           agg_daily_kpis           the funnel per day and platform
                                           agg_daily_marketing      Meta spend beside installs, trials, payments
                                           agg_retention            install week x day number: who came back
                              checks       definitions/checks       run daily; fail on bad data
```

Staging and intermediate models are views: nobody reads them directly, so
they cost nothing and are always current. The marts are tables, rebuilt in
full by the daily run: they are what people and dashboards read, and as views
they took several seconds per read, since every read recomputed the whole
chain from raw events. One staging model is a table too: `stg_ga4__events`,
partitioned by date and clustered by event name. Everything reads events
through it, and as a view each of those reads went back to every raw daily
table, which BigQuery bills at no less than 10 MB each; as a table the export
is read once per run, which matters since the run is scheduled every 3 hours
to show today's numbers. A full rebuild also picks up GA4's rewrites of the
last 72 hours and Meta's revisions without extra logic.

### Scaling

The whole export is about 25 MB (some 1.6 MB a day) and a full run takes
under a minute, so nothing is incremental: an incremental model would add the
late data problem (GA4 rewrites a day for 72 hours, Meta for days) and save
nothing measurable. When a full run takes more than about ten minutes, or the
export reaches tens of GB, `int_events` and `fct_user_days` would become
incremental, partitioned by date, reprocessing the last 3 days on each run
and merging on their unique keys, with a check that compares the last week
against a full recompute.

### Decisions worth knowing

- **Developer installs are excluded per install, not per event.** RevenueCat's
  events arrive without an install source, so filtering events by store
  source would silently drop every payment. `int_installs` marks an install
  as internal if it ever ran a non-store build or is a listed test phone;
  everything past staging goes through it.
- **Daily and intraday tables are merged once.** `events_*` matches both; the
  staging model keeps intraday rows only for days whose daily table hasn't
  landed, so today is visible and no day is counted twice.
- **The grain is the install.** App builds before 1.2.3 never logged the
  account id, so `user_pseudo_id` is the only key that covers everyone.
  `user_id` is filled in where a build has logged it.
- **Meta loads are deduplicated by ad date.** The transfer partitions by
  load date and re-fetches recent days as Meta revises them, so one ad day
  can arrive more than once; staging keeps the newest load.
- **Spend is compared by day, not attributed.** Meta doesn't say which
  install came from which ad, so `agg_daily_marketing` divides a day's spend
  by everything that happened that day.
- **Location at the finest grain, rolled up on top.** Country, region and
  city stay on the event, user and user-day models; the daily aggregate keeps
  only country, since per city most cells would be one person. Any finer
  split is a GROUP BY on `fct_user_days` and `dim_users`.
- **Two kinds of churn.** Usage churn is not opening the app for 14 days
  (`churn_days`), on `dim_users`; subscription churn is a cancellation (the
  early warning, access continues) or an expiration (access ended), on
  `fct_subscriptions`.
- **One calendar.** The export dates events in the property's time zone, so
  install dates come from the date of the `first_open` event, not from a UTC
  timestamp. Retention checks it: day 0 must always be 100%.
- **Config, not constants.** The project, export dataset, store sources and
  test devices are in `workflow_settings.yaml`; no model hardcodes them.

## Tracking plan

`includes/tracking_plan.js` lists every event the apps, the Firebase SDK and
RevenueCat send, with its parameters. Two checks read it:

| Check | Fails when |
|---|---|
| `assert_known_events` | a real user sent an event name not in the plan in the last 7 days (a release added or renamed one) |
| `assert_daily_events` | an event marked `daily` hasn't come in for 3 days (a release stopped logging it) |
| `assert_export_fresh` | no daily export table for 3 days |
| `assert_meta_ads_fresh` | no Meta Ads load for 3 days (token revoked, access lost) |
| `uniqueKey` / `nonNull` on models | duplicate installs or RevenueCat events, missing keys |

## Running it

Every day a Dataform workflow configuration compiles `main`, rebuilds the
views and runs the checks. A failed run sends an email.

Locally, with the Dataform CLI (Node 22+):

```sh
npx @dataform/cli@3.2.1 compile          # also run in CI on every PR
npx @dataform/cli@3.2.1 init-creds       # once; writes .df-credentials.json (git-ignored)
npx @dataform/cli@3.2.1 run --dry-run
npx @dataform/cli@3.2.1 run
```

## Known limits of the data

- The export starts on 2026-11-29: nothing earlier.
- Payments are known from 2026-12-08, when RevenueCat's events start. Earlier
  subscribers aren't flagged as payers.
- Builds up to 1.2.2 log per install only (no account id).
- Builds 1.1.2 and older log no screen names. `insights_tab_opened` and
  `widget_opened` exist from 1.2.3.
- `app_remove` is logged on Android only, so uninstalls can't be compared
  across platforms.
- Web events are left out.
- "First" in the funnel means first seen in the export, so people who
  installed before 2026-11-29 count as reaching a step on the day the export
  first saw them do it.
- Meta days are in the ad account's time zone, app days in the export's.
