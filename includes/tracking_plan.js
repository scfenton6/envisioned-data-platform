// The tracking plan: every event the iOS and Android apps send, and those
// Firebase and RevenueCat send for them. checks/assert_known_events fails on
// any name not listed here, so a new event in an app release shows up the day
// after it ships instead of going unnoticed.
//
// sender:  app (logged by the app's code), firebase (logged by the SDK),
//          revenuecat (sent by RevenueCat's servers)
// daily:   expected every day; checks/assert_daily_events fails when one goes
//          missing for 3 days (a release that stopped logging it, a broken
//          screen). Only events common enough that a quiet day isn't chance.
// params:  the parameters it carries beyond the ones Analytics adds to all.

const events = [
  // ── Firebase, automatic ──
  { name: "first_open", sender: "firebase", daily: true, desc: "First launch of an install." },
  { name: "session_start", sender: "firebase", daily: true, desc: "A session began." },
  { name: "user_engagement", sender: "firebase", daily: true, desc: "Carries foreground time (engagement_time_msec)." },
  { name: "screen_view", sender: "app", daily: true, params: ["firebase_screen"], desc: "A screen came up. Logged by hand with route patterns; the SDK's own screen tracking is off." },
  { name: "app_update", sender: "firebase", desc: "The app was updated." },
  { name: "os_update", sender: "firebase", desc: "The OS was updated." },
  { name: "app_remove", sender: "firebase", desc: "Uninstalled. Android only: never compare across platforms." },
  { name: "app_clear_data", sender: "firebase", desc: "App data cleared (Android)." },
  { name: "app_exception", sender: "firebase", desc: "A crash." },
  { name: "firebase_campaign", sender: "firebase", desc: "Opened from a campaign link." },
  { name: "in_app_purchase", sender: "firebase", desc: "A store purchase seen by the iOS SDK. RevenueCat's purchase is the one to count." },
  { name: "notification_receive", sender: "firebase", desc: "Push received." },
  { name: "notification_foreground", sender: "firebase", desc: "Push received with the app open." },
  { name: "notification_open", sender: "firebase", desc: "Push tapped." },
  { name: "notification_dismiss", sender: "firebase", desc: "Push dismissed." },

  // ── Onboarding and sign-in ──
  { name: "onboarding_step_viewed", sender: "app", daily: true, params: ["step", "index"], desc: "One onboarding screen came up." },
  { name: "onboarding_example_picked", sender: "app", params: ["template"], desc: "The example vision picked in onboarding." },
  { name: "onboarding_completed", sender: "app", daily: true, desc: "Reached the end of onboarding." },
  { name: "sign_up", sender: "app", params: ["method"], desc: "Account created." },
  { name: "login", sender: "app", params: ["method"], desc: "Signed in." },
  { name: "notifications_prompt", sender: "app", params: ["result"], desc: "The notifications sheet on the first Home: shown, granted, denied, later." },

  // ── Paywall and the way in ──
  { name: "paywall_viewed", sender: "app", daily: true, params: ["source", "lapsed", "reason", "team_note", "three_days"], desc: "A paywall came up." },
  { name: "paywall_plan_selected", sender: "app", params: ["source", "plan"], desc: "A plan tapped." },
  { name: "paywall_purchase_started", sender: "app", params: ["source", "plan"], desc: "Store purchase sheet opened." },
  { name: "paywall_purchase_completed", sender: "app", params: ["source", "plan"], desc: "Store purchase went through (usually a trial start)." },
  { name: "paywall_purchase_failed", sender: "app", params: ["source", "plan", "reason"], desc: "cancelled (backed out) or failed (store error)." },
  { name: "paywall_restore_tapped", sender: "app", params: ["source", "restored"], desc: "Restore purchases." },
  { name: "paywall_offerings_failed", sender: "app", params: ["source"], desc: "Prices didn't load: could not buy." },
  { name: "paywall_account_deleted", sender: "app", params: ["source"], desc: "Deleted the account from the paywall." },
  { name: "paywall_exit_tapped", sender: "app", params: ["source"], desc: "The way to the 3 free days: the X (x) or the link under the button (link)." },
  { name: "three_days_started", sender: "app", desc: "Took the 3 free days." },
  { name: "three_days_ended", sender: "app", desc: "The 3 days are over; the day-4 offer is on screen." },
  { name: "team_note_exposure", sender: "app", params: ["group"], desc: "Team note test (ended 2026-12-07; older builds still send it)." },
  { name: "team_note_dismissed", sender: "app", params: ["seconds"], desc: "Team note closed (test ended)." },

  // ── Visions, milestones, actions ──
  { name: "vision_created", sender: "app", params: ["source", "template", "covers", "has_why"], desc: "A vision (goal) created." },
  { name: "vision_deleted", sender: "app", desc: "A vision deleted." },
  { name: "vision_status_changed", sender: "app", params: ["new_status"], desc: "Moved between focus and paused." },
  { name: "vision_achieved", sender: "app", desc: "A vision marked achieved." },
  { name: "template_opened", sender: "app", params: ["template", "from"], desc: "A template opened: gallery or suggestion." },
  { name: "template_used", sender: "app", params: ["template", "milestones_offered", "milestones_picked", "picked", "renamed_vision", "renamed_milestones", "dropped_actions", "edited_habits", "covers_library", "covers_own"], desc: "A vision made from a template, and what was changed." },
  { name: "cover_used", sender: "app", params: ["cover", "from"], desc: "A picture put on a vision." },
  { name: "cover_image_uploaded", sender: "app", desc: "Own photo uploaded as a cover." },
  { name: "milestone_created", sender: "app", params: ["measure"], desc: "A milestone (key result) created." },
  { name: "milestone_completed", sender: "app", desc: "A milestone marked complete." },
  { name: "milestone_deleted", sender: "app", desc: "A milestone deleted." },
  { name: "action_created", sender: "app", params: ["is_habit"], desc: "An action (task) or habit created." },
  { name: "action_completed", sender: "app", desc: "An action ticked in the app (widget ticks are separate)." },
  { name: "action_deleted", sender: "app", desc: "An action deleted." },
  { name: "check_in_recorded", sender: "app", desc: "A number milestone checked in." },

  // ── Other features ──
  { name: "getting_started_opened", sender: "app", params: ["done"], desc: "The getting-started checklist opened." },
  { name: "getting_started_item_tapped", sender: "app", params: ["item"], desc: "A checklist item tapped." },
  { name: "getting_started_item_done", sender: "app", params: ["item"], desc: "A checklist item first seen done (once per account)." },
  { name: "getting_started_completed", sender: "app", desc: "The whole checklist done." },
  { name: "scrapbook_entry_added", sender: "app", desc: "A scrapbook entry added." },
  { name: "monthly_recap_viewed", sender: "app", desc: "The monthly recap opened." },
  { name: "insights_tab_opened", sender: "app", params: ["tab"], desc: "An Insights tab on Profile (from 1.2.3)." },
  { name: "widget_opened", sender: "app", params: ["target"], desc: "A home screen widget opened the app (from 1.2.3)." },
  { name: "widget_action_completed", sender: "app", params: ["kind"], desc: "An action ticked on a widget, logged when the app next opens." },
  { name: "invite_shared", sender: "app", params: ["from"], desc: "A friend invite went out through the share sheet." },
  { name: "invite_accepted", sender: "app", params: ["via", "new_user"], desc: "A friend's invite accepted." },

  // ── RevenueCat (server) ──
  { name: "rc_trial_start", sender: "revenuecat", desc: "A free trial began." },
  { name: "purchase", sender: "revenuecat", desc: "A payment: first purchase, trial conversion or renewal." },
  { name: "rc_cancellation", sender: "revenuecat", desc: "Auto-renew turned off." },
  { name: "rc_expiration", sender: "revenuecat", desc: "Access ended." },
];

/** Event names as an SQL list, for IN (...). */
function sqlNames(list) {
  return list.map((e) => `'${e.name}'`).join(", ");
}

module.exports = {
  events,
  allNames: sqlNames(events),
  dailyNames: sqlNames(events.filter((e) => e.daily)),
};
