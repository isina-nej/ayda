# Visual polish pass – brief

The panel works, but the owner says many screens look messy ("کثیف‌کاری"). Example they sent: a stats card where a number was cut off with "…", labels wrapped onto two lines, and spacing was uneven. Your job: make every screen you own **tidy, consistent and professional**, matching the quality of the original Vuexy demo pages (`/Users/arshia/Desktop/panel-admin-c/vuexy/full-version/src/views/`). This is a visual/UX pass, not a feature pass — keep behaviour and API calls as they are unless something is clearly broken.

Read first: `docs/AGENT_BRIEF.md` (ownership rules, shared components — still apply), then the shared code in `src/components/` (note the new `EntityAvatar`), and look at `src/views/dashboard/` + `src/views/infrastructure/buildings/` as the polished reference.

## How to see your pages
The dev server runs at `http://127.0.0.1:5199` (already started; don't start another). Screenshot tool:

```bash
cd /private/tmp/claude-501/-Users-arshia-Desktop-panel-admin-c/f920efb5-eff8-4cd3-ade8-dec6d79a8ebc/scratchpad/pw
# desktop / laptop / mobile / dark
node shot.js ../polish-<you> --auth /courses
W=1280 H=800 node shot.js ../polish-<you> --auth /courses
W=390 H=844 node shot.js ../polish-<you> --auth /courses
node shot.js ../polish-<you> --auth --dark /courses
# full page, open a modal / tab first
CLICK="text=افزودن دوره" node shot.js ../polish-<you> --auth /courses
CLICK="text=رزروها || text=پذیرش" node shot.js ../polish-<you> --auth --full /courses/<id>
# populated data for endpoints that need a token: write a mocks JSON
MOCKS=../polish-<you>/mocks.json node shot.js ../polish-<you> --auth /tickets
```
Read the header comment of `shot.js` for details. It prints `[HORIZONTAL OVERFLOW]` when the page is wider than the viewport, plus console/page errors. View PNGs with the Read tool. Non-GET requests are intercepted — nothing is sent to the real backend.

**Most protected endpoints return nothing without a token, so empty tables tell you nothing.** Write a `mocks.json` with realistic Persian sample data (5–10 rows, long and short names, long titles, missing optional fields, both active/inactive) in the shapes your code expects, and check the populated state. Also check the empty and the loading state at least once.

## Checklist (apply to every page, modal, sidebar and tab you own)
1. **No clipped or broken text.** Key numbers and labels are never cut with "…". Stat labels stay on one line (`text-nowrap`, shorter wording). Long free text (titles, descriptions, emails) may truncate *only* with a `title` tooltip, or wrap cleanly.
2. **Tables:** no horizontal scroll at 1440 and 1280 (on mobile, scrolling *inside* the table is fine, the page itself must not overflow). Give columns sensible `minWidth`/`maxWidth`/`width`, use `wrap: true` for multi-line text, keep the main entity first, status near the end, the actions column last and narrow (`width: '90px'`, centered). Avoid more than ~7 columns; move secondary info into the subtitle of the main cell or into the detail view. Numbers/dates use `text-nowrap`.
3. **Avatars:** people → `UserAvatar`/`AvatarCell` (initials are now max 2 letters). Courses, news, groups, tickets, etc. → `EntityAvatar` (image or an icon), never initials of a title.
4. **Card headers:** title on one side, actions/links on the other; a subtitle goes *under* the title (`<div><CardTitle tag='h4'/><CardText className='font-small-3 text-muted mb-0 mt-25'/></div>`), never squeezed beside it.
5. **Stat cards:** use Vuexy `StatsHorizontal` / `StatsVertical` / the dashboard `card-statistics` pattern; equal heights in a row (`Row className='match-height'`), consistent icon colours, short labels, compact numbers.
6. **Spacing & alignment:** use Vuexy/Bootstrap utility classes only (no ad-hoc inline margins). Consistent gaps between cards (`mb-2` / grid gutters). Buttons in a group have equal height and consistent order (primary action first, cancel outline-secondary). Icons in buttons: `size={14}` + `me-50`. Forms: two-column grid (`md='6'`) for short fields, full width for textareas, labels with `form-label`, required fields marked consistently, validation messages under the field.
7. **Page header:** every page uses `Breadcrumbs` with a title and the main action(s) in `actions`. Don't repeat the same "add" button both in the header and the table toolbar.
8. **States:** loading = `Loader`/table spinner, empty = `EmptyState` with a helpful Persian sentence, error = `ErrorState` with retry. No raw `[]`, `undefined`, `NaN`, `Invalid Date`, `null`, English words or JSON on screen. Use "—" for missing values.
9. **Persian copy:** natural, consistent terms across pages (ویرایش، حذف، فعال‌سازی/غیرفعال‌سازی، مشاهده جزئیات، افزودن …، انصراف، ذخیره). Persian digits via `formatNumber`, Jalali dates, money via `formatPrice`. LTR for emails/phones/URLs/ids (`ltr-text`).
10. **Modals:** appropriate size (`size='lg'` only for wide forms), centered, no inner overflow, footer buttons aligned. Sidebars (Vuexy `@components/sidebar`) for long create forms are fine.
11. **Responsive:** check 390px — toolbars wrap neatly, tabs don't overflow the page (use `Nav pills` with `flex-nowrap overflow-auto` if needed), two-column layouts stack.
12. **Dark skin:** no white boxes, readable text, borders visible.
13. **Badges:** use `light-*` colours, pill, short text; consistent meaning (success=active/accepted, secondary=inactive, warning=pending, danger=deleted/rejected).

Before you finish: build to your own outDir (`npx vite build --outDir /private/tmp/claude-501/-Users-arshia-Desktop-panel-admin-c/f920efb5-eff8-4cd3-ade8-dec6d79a8ebc/scratchpad/build-<you>`) with exit 0, and re-screenshot every page once more to confirm.

If a fix really needs a change in a shared file (`src/components`, `src/@core`, `src/assets/scss/style.scss`, services), don't edit it — describe the exact change in your report.

## Report (short)
Per page: what was messy and what you changed. Shared-file changes you need. Anything left that you couldn't fix.
