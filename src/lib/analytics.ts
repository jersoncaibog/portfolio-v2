import type { PostHog } from "posthog-js";

// Public by design: the key can only send events, not read them.
const KEY = "phc_qyePwDx3BpYAKB8hk2MBGBdqPjPjmUMoSidCChNcYwJB";
const HOST = "https://us.i.posthog.com";

// Only the live site is counted, not local or preview builds. Add a custom domain here.
const LIVE_HOSTS = ["jersondereal.vercel.app", "jersoncaibog.vercel.app"];

export type Events = {
  connect_opened: undefined;
  contact_clicked: { method: string; place: "connect" | "footer" | "activity" };
  project_link_clicked: { project: string; link: string };
  atlas_opened: undefined;
};

let loading: Promise<PostHog | null> | undefined;

// Loaded after the page, in its own file. No cookies or storage, so a reload counts as a new
// visitor. Only page views and the events above are sent, with no recordings or typed text.
export function startAnalytics() {
  if (!LIVE_HOSTS.includes(window.location.hostname)) return;
  loading ??= import("posthog-js")
    .then(({ default: posthog }) => {
      posthog.init(KEY, {
        api_host: HOST,
        persistence: "memory",
        person_profiles: "identified_only",
        capture_pageview: "history_change",
        capture_pageleave: true,
        respect_dnt: true,
        autocapture: false,
        capture_dead_clicks: false,
        capture_exceptions: false,
        capture_heatmaps: false,
        capture_performance: false,
        disable_session_recording: true,
        disable_surveys: true,
        disable_external_dependency_loading: true,
        advanced_disable_flags: true,
      });
      return posthog;
    })
    // Blocked or offline: the site works the same without it.
    .catch(() => null);
}

export function track<E extends keyof Events>(event: E, ...[details]: Events[E] extends undefined ? [] : [Events[E]]) {
  void loading?.then((posthog) => posthog?.capture(event, details));
}
