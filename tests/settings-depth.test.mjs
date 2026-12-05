// Settings depth — contract tests for the Reading & display / Notifications
// additions (competitive-audit P0-3). Text scale + density apply pre-paint via
// the layout bootstrap and never shrink tap targets; the reminder is
// device-local and once-a-day.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const q = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("the layout bootstrap applies text scale + density before first paint", () => {
  const layout = q("src/app/layout.tsx");
  assert.match(layout, /gnostiri\.text-scale/, "text scale read pre-paint");
  assert.match(layout, /setAttribute\("data-text-scale",\s*ts\)/, "applied as data-text-scale");
  assert.match(layout, /gnostiri\.density/, "density read pre-paint");
  assert.match(layout, /setAttribute\("data-density",\s*"compact"\)/, "applied as data-density");
  assert.match(layout, /gnostiri\.reduce-motion/, "the motion switch also applies pre-paint now (no flash)");
});

test("text scale and compact density have real CSS — and never shrink tap targets", () => {
  const css = q("src/app/globals.css");
  assert.match(css, /html\[data-text-scale="112"\] \{ font-size: 112%; \}/, "112% text scale");
  assert.match(css, /html\[data-text-scale="125"\] \{ font-size: 125%; \}/, "125% text scale");
  assert.match(css, /html\[data-density="compact"\] \.p-10/, "compact steps card padding down");
  assert.doesNotMatch(css, /data-density="compact"\][^}]*min-h/, "compact never touches min-h — the 44px tap floor survives");
  assert.match(css, /html\.reduce-motion \*/, "the user's reduce-motion switch freezes motion via class, same as the OS media query");
});

test("settings exposes Reading & display and Notifications sections with 44px controls", () => {
  const page = q("src/app/settings/page.tsx");
  assert.match(page, /aria-labelledby="reading-settings"/, "Reading & display section exists");
  assert.match(page, /<ReadingPrefs \/>/, "reading prefs mounted");
  assert.match(page, /aria-labelledby="notification-settings"/, "Notifications section exists");
  assert.match(page, /<NotificationPrefs \/>/, "notification prefs mounted");
  const reading = q("src/components/settings/ReadingPrefs.tsx");
  assert.match(reading, /min-h-\[44px\]/, "segmented controls keep 44px targets");
  assert.match(reading, /role="radiogroup"/, "text size + density are proper radio groups");
  assert.match(reading, /gnostiri\.text-scale/, "text scale persisted");
  assert.match(reading, /gnostiri\.density/, "density persisted");
  const notif = q("src/components/settings/NotificationPrefs.tsx");
  assert.match(notif, /role="switch"/, "reminder is a real switch");
  assert.match(notif, /min-h-\[44px\]/, "the switch keeps a 44px target");
  assert.match(notif, /gnostiri\.reminders/, "reminder persisted device-locally");
  assert.match(notif, /this device/, "the label is honest — server-side delivery is not wired yet");
});

test("the reminder banner is once-a-day, dismissible, and 44px tappable", () => {
  const banner = q("src/components/dashboard/ReminderBanner.tsx");
  assert.match(banner, /gnostiri\.reminders"\) !== "true"/, "off unless the switch is on");
  assert.match(banner, /reminder-dismissed/, "dismissed date suppresses it for the day");
  assert.match(banner, /min-h-\[44px\]/, "Open plan + dismiss keep 44px targets");
  const home = q("src/app/page.tsx");
  assert.match(home, /<ReminderBanner \/>/, "Today mounts the banner");
});
