// The Google Analytics (Firebase) export: one events_YYYYMMDD table per day,
// plus events_intraday_YYYYMMDD for the day in progress. RevenueCat's
// subscription events arrive in the same tables (rc_* and purchase), sent by
// its servers through the Firebase integration.
//
// Declared as a wildcard, so models read it with _TABLE_SUFFIX.

declare({
  schema: settings.ga4Dataset,
  name: "events_*",
  description:
    "Google Analytics export for the Envisioned apps (iOS, Android, web), with RevenueCat events. Daily and intraday tables.",
});
