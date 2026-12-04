# Design system

## Status and direction

**Orbit design system v2.9 — “Ink & Sun” workspaces. Refined on 2026-11-12 under [DEC-045](DECISIONS.md#dec-045--month-overview-and-device-navigation-preferences), extending the 2026-10-25 refinement
under [DEC-039](DECISIONS.md#dec-039--compact-pages-and-direct-scheduling), following
[DEC-037](DECISIONS.md#dec-037--phone-today-with-progressive-controls) and
[DEC-036](DECISIONS.md#dec-036--compact-task-first-today-header), following the 2026-10-22 refinements
under [DEC-035](DECISIONS.md#dec-035--compact-planner-and-actionable-day-agenda),
[DEC-034](DECISIONS.md#dec-034--semantic-status-and-action-iconography) and [DEC-032](DECISIONS.md#dec-032--full-width-pages-and-restrained-corners),
following [DEC-031](DECISIONS.md#dec-031--task-first-today-and-unlimited-favourites),
extending [DEC-027](DECISIONS.md#dec-027--workspaces-and-actionable-scheduling).** See [DEC-024](DECISIONS.md#dec-024--ink--sun-visual-system-and-three-orbit-navigation)
(supersedes DEC-005) and [DEC-025](DECISIONS.md#dec-025--bundled-open-licence-typefaces).
This document is authoritative for new UI. Sections marked _Proposed_ are not yet built.

Orbit is a personal environment, not a dashboard. Its identity rests on three ideas:

1. **Three orbits.** Everything lives on one of three rhythms — the Day (Today,
   Inbox), the Week (Planner, Habits, Review) and the Horizon (Goals, Projects,
   Rewards). Navigation, grouping and copy follow that order.
2. **One signal.** _Sun_ orange means now, next or “this needs a decision”.
   Nothing else is orange. Calm comes from the absence of competing accents.
3. **Ink does the work.** Primary actions, completion and selection are near-black
   ink (light ink at night). Structure comes from type, spacing and quiet surfaces.

Personal and spiritual routines are ordinary, respected activities. No streaks,
scores, celebration effects, motivational slogans or shame for missed days.
Avoid gradients, glass, glows, decorative charts, emoji and left-border “accent cards”.

## Color tokens

Implemented in [index.css](../src/styles/index.css) under historical `--orbit-*`
names (Tailwind mappings: `canvas`, `surface`, `ink`, `muted`, `accent`).

| Token                       | Day (light) | Night (dark) | Use                                             |
| --------------------------- | ----------- | ------------ | ----------------------------------------------- |
| `--orbit-bg`                | `#F2F2EE`   | `#0D0E12`    | Canvas                                          |
| `--orbit-surface`           | `#FFFFFF`   | `#1B1D24`    | Raised cards, rows, dialogs, inputs             |
| `--orbit-surface-secondary` | `#E9E9E3`   | `#23262E`    | Quiet groups, hover fill, segmented track       |
| `--orbit-text`              | `#16171C`   | `#ECEBE5`    | Primary text                                    |
| `--orbit-text-secondary`    | `#53555D`   | `#A9ABA6`    | Metadata, help, inactive navigation             |
| `--orbit-border`            | `#DEDED6`   | `#2A2D36`    | Decorative dividers only                        |
| `--orbit-control-border`    | `#85877F`   | `#757986`    | Necessary control outlines (≥3:1)               |
| `--orbit-accent`            | `#16171C`   | `#ECEBE5`    | Ink: primary buttons, checked marks, selection  |
| `--orbit-accent-hover`      | `#2F3139`   | `#FFFFFF`    | Primary hover/pressed                           |
| `--orbit-on-accent`         | `#FAFAF7`   | `#0D0E12`    | Text/icons on ink                               |
| `--orbit-sun`               | `#E8590C`   | `#FF7A2E`    | Now marker, current nav dot, focus ring, badges |
| `--orbit-sun-text`          | `#B24204`   | `#FF9152`    | Text-safe sun: now, soon and favourite signals  |
| `--orbit-sun-subtle`        | `#FBE4D5`   | `#36200F`    | Background for decision-needed notes            |
| `--orbit-lunar`             | `#3A52CF`   | `#97A8FF`    | Appointment time text and bars                  |
| `--orbit-lunar-subtle`      | `#E2E6FA`   | `#1C2240`    | Appointment blocks on the day track             |
| `--orbit-lunar-line`        | `#B7C1F2`   | `#3B4782`    | Appointment block outline                       |
| `--orbit-success`           | `#2D6A47`   | `#8FD3A6`    | Storage-ready dot, rare success text            |
| `--orbit-warning`           | `#825300`   | `#F1C568`    | Warning / medium priority text                  |
| `--orbit-error`             | `#B3261E`   | `#FF8A80`    | Errors, destructive actions                     |
| `--orbit-focus`             | `#E8590C`   | `#FF7A2E`    | 2px focus outline                               |

Rules: body text ≥4.5:1 on bg, surface and surface-secondary in both themes
(checked arithmetically and with axe in Playwright); control boundaries and
graphical indicators ≥3:1. Sun is never body text — use sun-text. Status is never
colour alone: completion is a filled shape, overdue and deadlines carry words.
Modal scrim: `--orbit-scrim`. Selection highlight uses sun-subtle.

## Typography

Self-hosted variable fonts (OFL 1.1), bundled by Vite — no remote requests. Latin
files are requested at start-up so later screens render offline; other subsets
load by unicode-range. Fallback: system UI stack.

| Role                      | Family                       | Size                      | Weight |
| ------------------------- | ---------------------------- | ------------------------- | ------ |
| Today date (display)      | Bricolage Grotesque Variable | clamp(1.875rem → 2.75rem) | 620    |
| Page title (h1)           | Geist Variable               | 1.25rem                   | 650    |
| Section heading (h2)      | Bricolage Grotesque Variable | 1.375rem                  | 620    |
| Card / row heading        | Bricolage Grotesque Variable | 1.125–1.375rem            | 620    |
| Body, task title, input   | Geist Variable               | 1rem (task titles 500)    | 400    |
| Labels, buttons, metadata | Geist Variable               | 0.875rem                  | 500    |
| Eyebrow / group label     | Geist Variable, uppercase    | 0.75rem, +0.1em tracking  | 560    |

Display tracking −0.02 to −0.035em with `text-wrap: balance`. Times, counts and
dates use tabular figures. Sizes are rem-based; text scales to 200%. Keep prose
near 60–65 characters.

## Space, shape, elevation, motion

- Spacing scale (rem): 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4.
- Radii: cell/badge 2px; buttons, fields, rows and surfaces 4px; dialogs 6px.
  Decorative pill shapes use the cell radius. Functional task/capture/status circles and native radio choices remain.
- Shape carries meaning: **circles** for one-off tasks, **rounded squares** for
  repeating habits. Native checkboxes are styled with `appearance: none` and fall
  back to native rendering in forced-colors mode.
- Elevation: `--shadow-raised` for priority cards, selected nav and day track;
  `--shadow-overlay` for dialogs, drawer and menus. No other shadows.
- Motion: 160ms state changes; 280ms dialog/drawer entrance with
  `cubic-bezier(.2,.8,.2,1)`; the day-track now dot pulses every 2.6s (the only
  loop). `prefers-reduced-motion` removes all of it; nothing depends on motion.
- Icons: Lucide outline, 1.75px stroke, 18–22px, with visible navigation labels;
  the optional compact desktop rail uses hover/focus labels and accessible names
  (DEC-030). Brand mark: [OrbitMark](../src/components/ui/OrbitMark.tsx) — core,
  orbit and one sun satellite.

## Layout and navigation

- **Desktop ≥1024px:** fixed 224px sidebar — brand, Capture (with `N` hint), three
  labelled groups (`role="group"`), Settings, storage status and theme toggle.
  A plain chevron beside the logo switches to an 80px icon rail and back. Its desktop
  target is 32×44px, with no visible border or floating container. The device remembers the
  choice; page/editor ownership stays stable. Compact links retain accessible names,
  hover/focus labels and Inbox counts, and the navigation remains scrollable.
  Selected item: raised surface, shadow, weight 620, sun dot and
  `aria-current="page"`. Inbox shows its unprocessed count (visual only; the
  link name stays “Inbox”).
- **Below 1024px (DEC-038):** slim top bar with a 44px menu button at the top left,
  followed by the brand. The menu opens the full navigation drawer. A fixed bottom
  bar (“Quick access”, DEC-039) has five equal ordinary links: Today, Planner,
  Inbox (count badge), Habits and Settings. Capture stays in the drawer/sidebar and
  N shortcut, with no circular bottom action. The header menu is never duplicated below. Main content pads
  for the bar and `scroll-padding-bottom` keeps focused fields visible.
  The Italian Settings shortcut uses the short label “Opzioni” (full Settings title
  on hover) so ordinary phone widths retain complete labels.
- Page columns and footers fill the available main area, with no max-width.
  Gutters remain 16px base and 32px on larger screens. Headers use compact display type and action toolbars.
- Today (DEC-031/036): compact Tasks h1 → one task surface with a slim wrapping
  Add task/date/weekday/search toolbar → Today/All tasks/Favourites/Completed controls.
  No large date, week number, introductory hero or duplicate Tasks title. Favourites sort first;
  the active view is underlined and counts are decorative. Filters wrap on narrow
  screens. Keep appointments, rituals and Inbox under the closed Also today disclosure.
  Its optional day track opens the real appointment editor. No Top 3 cards or rail.
- Dialogs: centred up to 32rem; phones retain 8px outer gutters and a bounded,
  scrolling surface. Mobile/coarse-pointer opening focuses the heading without
  requesting the software keyboard. Desktop retains first-field focus. Mobile form
  actions stay sticky while fields scroll; controls use 1rem text to avoid input zoom.
- 320px must reflow without page-level horizontal scroll.

## Patterns

| Pattern            | Convention                                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Page header        | Compact 1.25rem UI-font h1 as the route focus target, with 0.75rem bottom spacing. Generic eyebrow/introduction remain screen-reader-only (DEC-039).                                                   |
| Buttons            | One ink primary per region; secondary outlined; ghost text. 44px minimum. Destructive = error text/outline; filled only inside confirmation.                                                           |
| Collection filters | `.view-controls`: underline selection, weight and `aria-pressed`. The Planner Calendar/Agenda/Month presentation switch uses a quiet track with a raised selected segment.                             |
| Task rows          | Circle check (44px target), title 500, project link, metadata words. Star toggles an unlimited task favourite (sun when selected). Actions in a named `…` disclosure.                                  |
| Today tasks        | One list, unlimited favourites, selected-day/all/favourites/completed views and search; restore focus when an action removes the current row.                                                          |
| Appointment rows   | Lunar left rule, title then time range, description after. Past appointments may dim.                                                                                                                  |
| Day track          | Optional decorative timeline behind a native disclosure; the always-visible summary has an action opening the actual appointment.                                                                      |
| Cards              | `.direction-row` for goals, projects, rewards, review lists; heading link underlines on hover. Available rewards gain a sun outline and compact badge.                                                 |
| Progress           | Literal counts first; optional thin ink bar mirrors the same ratio, hidden from assistive tech. No rings, scores or percentages as goals.                                                              |
| Inputs             | Persistent labels, 44px, 4px radius, focus = ink border + sun outline; `aria-invalid` turns the border error.                                                                                          |
| Task creation      | Today, Planner and Projects open the shared `TaskEditor` dialog from an “Add task” button (Today: top-right of the day toolbar, defaulting to the shown day). No inline form; Enter in Title submits.  |
| Capture            | Global dialog reusing QuickCapture; unsaved text asks “Discard this unsaved thought?” with Keep writing as the safe choice.                                                                            |
| Preferences        | Settings choices (theme, language) are radio cards in a fieldset with a hidden legend; they apply instantly and confirm in a polite status line (“… saved on this device.”), or an alert if not saved. |
| Disclosures        | Native `details` with a rotating chevron; counts in the summary.                                                                                                                                       |
| Empty states       | Short sentence of what is absent and one useful action; the orbit motif may appear in large empty states. Never invented example data.                                                                 |
| Loading / errors   | Stable layout; “Loading…” text; persistent inline errors with retry; storage notices never imply data was cleared.                                                                                     |

Reliability conventions from DEC-023 remain: editors and drafts are owned outside
reactive rows and query branches; success messages follow committed writes only.

## Content and microcopy

Phase 7 account, installation and conflict screens reuse existing native dialogs,
settings sections, buttons, field borders and Ink & Sun tokens. Account use is
optional. Distinguish saved locally, syncing, synced, offline, verification needed,
sign-in required and conflicts using words, not colour alone. Show conflicts as
labelled device/synced fields with explicit choices; the scrolling comparison region
is keyboard-focusable. Guest copying and account-wide replacement use reviewed counts
and explicit confirmation. Installation readiness follows worker completion; an
available update never forces a reload. All copy exists in English and Italian.
Installed windows respect status-bar, landscape-cutout and home-indicator safe areas;
physical phone/notch and onscreen-keyboard verification remains a separate release gate.

Concise natural English: “Add task”, “Move to today”, “Capture to Inbox”, “Try
again”. Respect people's own names for activities (for example Paath or visiting
the Gurughar). Missed routines read “Not completed”; never streak pressure.
Rewards are optional and personal. Guest data stays on this device. Only claim
synchronization when the verified account's actual state confirms it (DEC-028).

**Italian** ([DEC-026](DECISIONS.md#dec-026--english-and-italian-interface)): every
string exists in English and Italian in the feature's `*-messages.ts` bundle. Italian
uses informal “tu”, sentence case and the same calm tone (“Aggiungi attività”,
“Sposta a oggi”, “Annota nell’Inbox”, “Riprova”). Fixed vocabulary: task = attività,
habit = abitudine, routine/ritual = routine/rituale, goal = obiettivo, project =
progetto, reward = ricompensa, appointment = appuntamento, Planner = Agenda, Review =
Revisione and Inbox stay as they are, the orbits are Giorno/Settimana/Orizzonte.
Use typographic apostrophes (’) and quotes (“ ”). Dates come from `Intl` (`it-IT`);
weekday headings are capitalised (“Martedì 20 ottobre”). Language names are shown in
their own language (English, Italiano) with a matching `lang` attribute. Italian runs
about 15–25% longer: buttons and tab labels must wrap or truncate, never overflow.

## Accessibility and review checklist

Target WCAG 2.2 AA (not a conformance claim). Semantic landmarks with unique
labels (“Primary”, “Quick access”), skip link, logical DOM order, visible focus,
44px targets, no hover-only information, no drag-only actions. Icon-only controls
have names; decorative graphics are hidden. Accessible names are part of the
visible label (the phone “Navigation” tab is named “Open navigation”).

For each changed screen:

- [ ] Tokens, type and layout above in Day and Night themes.
- [ ] Clear primary action; honest loading, empty, error and saved states.
- [ ] Keyboard and screen-reader names; focus visible and not hidden by the phone bar.
- [ ] Contrast in hover, selected, error and focus states.
- [ ] Reflow at 320px and 200% text; bounded dialogs and actions remain usable.
- [ ] Reduced motion respected; no added network requests.

## Workspace patterns (DEC-027)

- Account email requests show labelled progress and disable duplicate submission.
  Registration/recovery keep a “Check your email” dialog with the entered address,
  spam guidance and sign-in/recovery actions. Completion focuses the heading;
  SMTP failures keep editable inputs and a retry action. Generic responses preserve
  account privacy and do not claim confirmed inbox delivery. EN/IT copy, semantic
  error surfaces and reduced-motion-aware Lucide progress follow existing tokens.
- Planner defaults to a desktop weekly calendar with a task strip and timed event
  buttons. Calendar/Agenda/Month switches the presentation, with the full textual weekly agenda
  retained. Selecting a day scrolls/focuses its agenda region. On narrow screens,
  Calendar uses the selected-day agenda; Agenda/Elenco shows the full week (DEC-046).
  The calendar scroll region is keyboard reachable.
- Calendar coordinates use exact instants clipped to the local day, with separate
  overlap lanes. DST days retain their real 23/25-hour proportions; detailed labels
  and the agenda carry exact times. Columns whose clock labels differ from the shared
  time axis show their own local hour labels. Very short blocks retain a minimum hit height.
- Inbox, Habits, Goals, Projects and Rewards have collection search, clear-search
  focus restoration and a distinct no-results state. Search is transient and never
  changes stored records. Existing lifecycle filters remain independent.
- Goals/projects/rewards use two-column cards where width permits, with visible
  detail-link arrows and honest statuses/counts. Nested relationship lists remain lists.
- Habit rows show seven civil dates of the current week. Filled checks mean actual
  saved completions; future dates are outlined. This is recorded history, not a streak
  or an inference of historical schedule compliance.
- Inbox separates its capture form from the processing collection on desktop and
  stacks them on phones. Review separates saved reflection from activity context.
  Settings pairs section introductions with their controls on desktop.
- Core styles remain in index.css; workspaces.css owns the refinement layout layer.
  English and Italian labels, existing field names and stable editor ownership remain.

_Proposed (not built):_ Inbox triage one-at-a-time mode on phones.

## Appointment detail and optional fields (DEC-033)

DEC-048 adds a compact Import .ics action alongside Planner search, with a labelled
upload icon on narrow screens. The existing native dialog presents a file field,
plain-text privacy/compatibility guidance and checkbox preview rows with full dates,
times and explicit duplicate/unsupported reasons. Notes/resources/contacts are behind
native disclosures; links remain inert text in preview. Fifty rows render initially.
The existing footer provides Cancel and a counted Import selected primary action.
Phone opening focuses the heading, never the keyboard. Pending writes disable
replacement/close; failures retain the preview and selection for retry.

Appointment titles and calendar blocks open a read-only dialog over the current
workspace; editing is explicit. The detail presents the civil date, exact local time
and viewing zone, notes, a primary Join action, resources, contact compose actions and
reminder/sync status. Other resource links stay out of compact rows. A notification
deep link checks its expected account before showing details.

The detail footer includes an explicit Delete/Elimina action with the existing
danger styling and trash icon, alongside Close and Edit (owner refinement,
2026-11-13). It opens the standard confirmation. Cancel/Escape returns focus to
Delete; failed deletion retains the appointment and offers retry. Successful
deletion closes the detail. This also serves appointments opened from calendar blocks.

The existing editor uses three optional native disclosures: Meeting and links,
Email contacts and Reminders. Labelled repeatable fieldsets retain stable UUIDs,
visible remove actions, counts and bounded add controls. Existing modal sizing,
full-width pages, restrained corners, typography and 44px controls remain in force.
Reminder rows offer the five quick offsets (start, 15/30 minutes, 1 hour, 1 day)
and Custom. Custom quantity and Minutes/Hours/Days share two bounded columns using
existing form controls; conversion and duplicate errors appear at their row. On
phones, focused reminder controls scroll clear of the existing sticky save footer.
Consent is a separate Settings action per device; no permission prompt occurs on
page load. Generic system copy keeps private appointment content inside Orbit.

## Semantic status and iconography (DEC-034)

Use compact rectangular StatusBadge labels for priority and lifecycle state, and the
plain variant for low-emphasis metadata and footer sync state. Each has a visible
label and a decorative Lucide icon. Use 14px glyphs in metadata, 16px in labelled
buttons and 18–20px for existing navigation/standalone actions, all with a 2px stroke.
A button's expanded hit area remains at least 44px. No emoji, extra icon library or
remote asset/font is introduced.

| Meaning     | Light foreground / surface / border    | Dark foreground / surface / border     |
| ----------- | -------------------------------------- | -------------------------------------- |
| Information | #3153B5 / #EDF2FC / #CBD7F0            | #A7BCFF / #1C2944 / #354B75            |
| Success     | #2D6A47 / #EDF6EF / #C7DFCE            | #8FD3A6 / #142B21 / #2A503D            |
| Warning     | #825300 / #FFF4DC / #E8D5A4            | #F1C568 / #322814 / #66512B            |
| Danger      | #B3261E / #FDF0EF / #EDCBC8            | #FF8A80 / #351E21 / #66383D            |
| Neutral     | Existing secondary text/surface/border | Existing secondary text/surface/border |

Tokens live in semantics.css, loaded after the feature styles. Decorative borders
need not be the sole indicator: text and distinct glyphs carry the meaning and must
meet text contrast in each theme. High/medium/low task priorities use signal-bar
icons with danger/warning/neutral tones. Overdue and due-today badges use separate
clock/alert icons; completed/cancelled tasks retain metadata with neutral emphasis.

Cloud state uses hard-drive/local, cloud-off/offline, refresh/syncing, check/synced,
key/sign-in, comparison/conflicts, shield/verification and alert/error glyphs. Only
confirmed success receives green; offline or account-free storage is neutral.
Direction status distinguishes active, paused, completed and archived using visible
words and matching glyphs. Permission badges describe permission separately from
whether push is enabled. No additional live regions are added inside badges.

Menus add explicit edit, schedule, archive/restore, unlink and delete icons. Destructive
menu entries have a quiet divider and error hover treatment. Appointment details use
clock, meeting, resource, contact and reminder cues while preserving explicit Edit.
Existing inline validation gains a compact alert icon and error-tinted surface; it
keeps its original text, error focus, ARIA role and recovery action. Sync rotation is
restricted to active synchronization and disabled with reduced-motion preferences.

Goal/project detail headers separate record management from lifecycle decisions.
Edit and Archive align at the upper right beside the title on desktop. Below the
title/status, Achieve/Complete uses a solid success button; Pause uses warning
foreground, border and subtle surface. Reopen/Resume/Restore uses information
tokens. Semantic colors persist on hover/press with a restrained inset outline.
On phones the heading, management and lifecycle groups stack in DOM/focus order.
Permanent deletion replaces Archive only for archived records and retains its
red treatment and confirmation. A divider separates these controls from record
metadata and supporting content. Full width, 44px targets and 4px corners remain.

## Planner command bar and agenda (DEC-035)

Use one flat, wrapping command bar for named previous/next arrows, week range,
Current week when browsing another week, an icon disclosing the labelled native
date picker, Calendar/Agenda and creation actions (DEC-039). The range omits the
duplicate year within one year. Timezone appears once beneath it. On phones,
Calendar, Agenda and Month use text labels in one row with the named search and
import buttons. On phones the two 44px icon controls have reserved space before
the view switch sizes its translated labels. The two creation buttons share a row and match heights when one
label wraps. The time grid remains a desktop presentation (DEC-045/046).
At enlarged text, toolbar/creation controls wrap into full readable rows. Day cells
keep a 2.75rem minimum width and the day strip scrolls locally when necessary;
native keyboard focus reveals off-screen days without page-level horizontal overflow.

Agenda day buttons use a single quiet track, compact day numbers and appointment/
open-task counts with explicit accessible descriptions. Ink denotes selection,
Sun denotes today; selected agenda rows also have an informational inset marker.
Desktop day rows have a large date, weekday/month/year and two named 44px direct-add
controls aligned at the upper right. Each opens the existing editor for that day's
date. Below 1024px, replace those duplicate
actions with quiet calendar/list icons and appointment/open-task counts, including
zero. Creation stays in the command bar and uses the selected date. Counts have
EN/IT accessible descriptions and wait for loaded data; below 360px they stack to
leave room for the date. Sparse days stay short and available.

Appointments and tasks have icons, labels and literal counts; on wide screens with
both present they form two columns. Routines span beneath them as a quiet strip,
using explicit completion/scheduled/not-recorded words and success/neutral icons.
Mobile Calendar shows the selected day; Elenco shows every day of the week in
sequence, including empty days. Month retains its selected-day detail (DEC-046).
All views retain keyboard/focus restoration and selected-date creation.
The existing time grid, overlap lanes, DST labels, detailed appointment opening,
completion/favourites and unscheduled disclosure remain available. No remote assets.
planner.css owns this refinement after workspaces.css and before semantics.css.
compact.css supplies DEC-039's final compact page/dialog/date controls after semantics.css.

### Direct appointment entry (DEC-039)

Put Title, Date and the two-column start/end time range before notes and optional
extras. Default to one hour and preserve elapsed duration when moving the start;
the visible end updates automatically. Editing the end updates the duration.
End date is opt-in unless the range crosses days. Repeated start times require a
choice; deriving an end from that explicit start preserves elapsed duration through
DST. Existing unchanged instants and origin timezone remain exact. No point-event
or new storage semantics are implied. Review uses the same compact week/date controls.

## Compact task-first Today (DEC-036)

Tasks are the primary page content. Use a 1.25rem Tasks h1 as the stable route focus
target, followed immediately by the task surface. Its first toolbar groups Add task,
the accessible Plan for date input, optional return-to-today control, small inline
weekday/day buttons and search. Controls retain 44px targets; the day strip has no
large background panel and scrolls locally when enlarged/narrow text needs room.
Keep the date input's label and per-view help available to assistive technology.
Desktop task filters use compact left-aligned controls. Committed feedback
sits inside the surface. Appointments, routines and Inbox stay in closed Also today.

Narrow task surfaces move favourite/action controls below the task text when needed
using an inline-size container query, preserving readable titles at 200% text.
Day labels do not split into letter columns. Existing modal/editor ownership,
selection, filtering, completion and midnight rules remain unchanged.

### Phone Today (DEC-037)

Below 768px, remove the task surface's outer border, background and padding. Show
only Add, the native view picker with counts and a 44px Search and date button above
the list. Use the shorter Add label visually while retaining the full accessible
Add task name. The picker replaces four visible filter buttons. Hide the weekday
strip; disclose the labelled date input and search field inline on demand.

Keep applied date/search controls visible and removable when the panel closes.
Escape closes it without resetting search and returns focus to its opener. When
completion removes the final row, focus the visible view picker. At enlarged text,
controls wrap into readable rows; never reduce targets or scale down text to fit.
Planned dates matching the current day view are redundant; preserve earlier-day
dates and cross-date metadata. Also today stays closed with one short summary.

## Month overview and entry preferences (DEC-045)

Month uses four to six Monday–Sunday rows, short weekday labels and separate
calendar/list counts inside day buttons. Zero counts are visually omitted but named
accessibly; unknown counts never become zero. Today has the existing sun marker and
`aria-current`, selection has ink fill plus a check, adjacent dates have a quiet
surface and dotted-underlined numbers. At 320px the month alone reduces side gutters
to retain seven 44px targets; counts stack and text reflows without page horizontal
scrolling. Arrows, Home/End and PageUp/PageDown select/focus dates without moving
focus into details; native Enter/Space activates day buttons.

The selected-day agenda sits below the month on narrow screens and alongside from
1024px when the content has room (stacking again for enlarged text), with appointments
before tasks/routines. Creation stays in the command bar.
No appointments is literal, never a promise of availability. Planner has one compact
month/year jump dialog with existing bounded-modal focus and sticky actions. Settings
uses native radio patterns for device-only Today/Planner start choice. Preference
write failure reports visit-only behavior; active tabs retain their own navigation.

## Appointment search (DEC-047)

Search is a transient section replacing the Planner presentation while preserving
its date/view. Put its compact command beside the view switch; phones show the
44px named search icon so creation controls keep their compact two-button row.
The section has a heading, Back to planner, a labelled search field and ordinary
All/Upcoming/Past filter buttons with pressed state. Focus the field on desktop;
phone entry focuses the heading until the user taps the field. Empty input,
loading, recoverable read failure and no matches have distinct feedback.
Reuse appointment rows with full civil dates, existing time/DST labels, short notes,
join/actions and Show in planner. Groups distinguish ongoing/upcoming from past;
count all matches while initially rendering 50 with Show more. Details/editors keep
their existing modal focus, confirmation and draft behavior. Search text is not saved.
Start-page help explains full launch versus foreground resume. The marked/legacy
standalone entry policy in DEC-045 retains the existing visual design.

## Appointment location

Place the optional MapPin-labelled text field between scheduling and notes.
Show the saved place in the detail with Directions and Copy address. Preserve
the Join action for hybrid meetings. Keep ordinary calendar cells and lists
compact. Search results can show the place that matched the query. Display
addresses as wrapping plain text and preserve the existing focus and touch
treatment. Reviewed calendar imports show the place before confirmation.
