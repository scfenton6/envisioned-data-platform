# envisioned-data-platform

The analytics repo for [Envisioned](https://envisioned.app), an iOS and Android app for planning and tracking personal goals.

It turns three raw sources in BigQuery into models the product decisions are made on: the Firebase Analytics export (what people do in the app), RevenueCat events (trials and payments) and Meta Ads (spend). Staging models clean each source, intermediate models leave out developer installs, and the marts answer the questions: who gets through onboarding, which way in they take at the paywall, who pays, who comes back, and what each of those costs in ads.

The main models are `dim_users` (one row per install), the facts `fct_user_days`, `fct_onboarding`, `fct_paywall`, `fct_payments`, `fct_subscriptions` and `fct_three_days`, and the aggregates `agg_daily_kpis`, `agg_daily_marketing` and `agg_retention`. A tracking plan lists every event the apps send, and checks run daily to catch a stopped export, an event a release dropped or renamed, and duplicates.

Built with Dataform on BigQuery, scheduled daily in Google Cloud, compiled in CI on every pull request. Code only: no data lives here.

Design decisions and known data limits are in [docs/design.md](docs/design.md).
