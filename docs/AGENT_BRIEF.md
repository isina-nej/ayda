# Admin panel – build brief

Project: `/Users/arshia/Desktop/panel-admin-c/admin-panel` — a React 18 + Vite admin panel built on the **Vuexy React (v9) template** (reactstrap / Bootstrap 5, react-data-table-component, react-hook-form, react-select, react-flatpickr, apexcharts, sweetalert2, react-hot-toast, react-feather, FullCalendar). Backend: **Sepehr Academy LMS API** at `https://fe-api.hexorix.net` (no `/api` prefix).

The UI is **Persian (fa) and RTL**. Every visible string must be Persian. Font is Vazirmatn (already configured).

## Ground rules
- Use the template's own components and markup patterns ("دقیقا از کامپوننت‌های Vuexy"): `Card/CardHeader/CardBody`, `Row/Col`, `Badge`, `Button`, `Nav/TabContent`, `Modal`, Vuexy `@components/avatar`, `@components/breadcrumbs`, `@components/widgets/stats/StatsHorizontal|StatsVertical`, `@components/statistics-card`, `@components/timeline`, `@components/sidebar`, apexcharts via `react-apexcharts`, etc.
- The untouched original template (all demo pages) is at `/Users/arshia/Desktop/panel-admin-c/vuexy/full-version/src/views/` — read it for markup to copy. Useful references:
  - users list/view: `apps/user/list/*`, `apps/user/view/*` (UserInfoCard, Tabs, edit modal)
  - calendar: `apps/calendar/*`; chat: `apps/chat/*`; invoice preview: `apps/invoice/*`
  - dashboards & cards: `dashboard/ecommerce/*`, `dashboard/analytics/*`, `ui-elements/cards/*`
  - account settings: `pages/account-settings/*`; profile: `pages/profile/*`; blog: `pages/blog/*`
  - forms/wizard: `forms/wizard/*`, `forms/form-elements/*`, file upload: `forms/form-elements/file-uploader/*`
- **Only create/edit files inside the directories you own** (listed in your task). Do NOT edit `src/components`, `src/services`, `src/router`, `src/navigation`, `src/@core`, `package.json`. If you need a helper component, put it inside your own module folder. If you truly need a new route, say so in your final report instead of adding it.
- Each page file already exists as a placeholder `index.js` exporting a default component — replace it.
- **Never send mutating requests (POST/PUT/PATCH/DELETE) to the live backend** while developing. You may `curl` GET endpoints to learn real response shapes (many work without a token).
- No new npm dependencies.

## Aliases
`@src` → src, `@components` → src/@core/components, `@hooks` → src/utility/hooks, `@utils` → src/utility/Utils, `@styles` → src/@core/scss, `@store` → src/redux, `@configs` → src/configs. Files are `.js` with JSX.

## Shared building blocks (already written – read them before starting)
- `src/services/api.js`
  - `api` – axios instance (baseURL + Bearer token + 401 → logout). Use it for every call: `api.get('/Building')`, `api.put('/Building', body)`, `api.delete('/User/DeleteUser', { data: { userId } })` (DELETE bodies go in `data`).
  - `unwrapList(payload, preferredKey?)`, `unwrapTotal(payload, list?)` – normalise list responses (`[...]`, `{listUser:[]}`, `{courseDtos:[], totalCount}`, `{data:[], count}` ...).
  - `ensureSuccess(res)` – throws if body is `{ success:false }`. `notifySuccess(res, fallbackText)`, `notifyError(err, fallbackText)`, `getErrorMessage(err)`.
  - `toFormData(obj)` – multipart body (skips empty values, arrays appended repeatedly).
  - `resolveImage(path)` – image URL or null (ignores `blob:` leftovers).
- `src/utility/hooks/useApi.js` – `const { data, setData, loading, error, reload } = useApi(() => api.get(url, { params }), [deps], { initialData, select })`. `select` maps the payload (e.g. `d => unwrapList(d)`).
- `src/utility/hooks/useDebounce.js`.
- `src/utility/format.js` – `formatDate`, `formatShortDate`, `formatDateTime`, `formatTime` (Jalali via Intl fa-IR), `formatNumber`, `formatPrice` ("… تومان"), `toInputDate`, `toISO`, `fullName(obj)`, `describeToHtml(describe)` / `describeToText` (descriptions may be EditorJS JSON), `textToEditorJs(text)`.
- `src/components/index.js` exports:
  - `DataTableCard` – Vuexy-styled list table (search, rows-per-page, CSV export, react-paginate). Client mode: pass full `data` + `searchKeys`. Server mode: `serverSide total page perPage onPageChange onPerPageChange searchValue onSearchChange`. Props `actions` (header buttons), `filters` (rendered in a "فیلترها" card above), `title`, any react-data-table-component prop (e.g. `onSort sortServer expandableRows`).
  - `FormModal` – Vuexy centered modal with form + submit/cancel (`isOpen toggle title subtitle onSubmit loading submitText size`). Children are `<Col>`s.
  - `SelectInput` – react-select taking raw values: `<SelectInput options={[{value,label}]} value={id} onChange={(id, opt) => …} isMulti? />`.
  - `UserSelect`, `CourseSelect` – async search selects (value/onChange use the option object `{value,label,user|course}`), `userToOption`, `courseToOption`.
  - `DateInput` – flatpickr with Persian locale, value/onChange are ISO strings (`enableTime`, `noCalendar` for time-only).
  - `confirmAction({title,text,confirmText,danger})`, `confirmDelete(what)`, `promptText({title,inputLabel,textarea})` – sweetalert2 dialogs (async → boolean/string).
  - `StatusBadge`, `UserAvatar`, `AvatarCell`, `RowActions` (dropdown: `[{label, icon, onClick | to, color, hidden}]`), `Loader`, `EmptyState`, `ErrorState`, `DetailItem`.
- Page header: `<Breadcrumbs title='…' data={[{ title: 'گروه', link?: '/x' }, { title: 'صفحه' }]} actions={<Button/>} />` from `@components/breadcrumbs`.
- **Reference implementation: `src/views/infrastructure/buildings/index.js`** – copy its structure (list + create/edit modal with react-hook-form `Controller` + confirm + toast + reload).

## API notes
- Endpoint list with params/bodies: `docs/api-endpoints.txt`. Observed response shapes: `docs/api-response-shapes.txt`. Most protected GETs return 401 without a token, so their shapes are unknown — always normalise with `unwrapList/unwrapTotal` and use optional chaining with sensible fallbacks for field names (e.g. `row.fullName || fullName(row)`).
- Paginated list params are `PageNumber`, `RowsOfPage`, `SortingCol`, `SortType` (`ASC`/`DESC`), `Query`.
- Roles: `[{id:1,name:'admin'},{id:10,name:'superadmin'},{id:2,name:'teacher'},{id:3,name:'student'}]`.
- Writes usually answer `{ success, message }` – wrap with `ensureSuccess` and show `notifySuccess(res, '…')`.
- Multipart endpoints have no documented fields. Use these (Sepehr Academy conventions, PascalCase, send with `toFormData`):
  - `POST /Course`: Title, Describe, MiniDescribe, Capacity, CourseTypeId, SessionNumber, CurrentCoursePaymentNumber, TremId, ClassId, CourseLvlId, TeacherId, Cost, UniqeUrlString, Image, StartTime, EndTime, GoogleSchema, GoogleTitle, ShortLink, TumbImageAddress, ImageAddress. `PUT /Course`: same + Id.
  - `PUT /Course/UpdateCourseStatus`: CourseId, StatusId.
  - `POST /CourseGroup`: GroupName, CourseId, GroupCapacity. `PUT /CourseGroup`: + Id. `DELETE /CourseGroup`: multipart Id.
  - `POST /Course/AddReplyCourseComment`: CommentId, CourseId, Title, Describe. `PUT /Course/UpdateCourseComment`: CommentId, CourseId, Title, Describe.
  - `POST /News/CreateNews`: Title, GoogleTitle, GoogleDescribe, MiniDescribe, Describe, Keyword, IsSlider, NewsCatregoryId, Image. `PUT /News/UpdateNews`: Id, Active, CurrentImageAddress, CurrentImageAddressTumb + the same fields.
  - `PUT /News/ActiveDeactiveNews`: Active, Id.
  - `POST /News/CreateNewsCategory`: CategoryName, Image, IconAddress, IconName, GoogleTitle, GoogleDescribe. `PUT /News/UpdateNewsCategory`: + Id.
  - `PUT /SharePanel/UpdateProfileInfo`: FName, LName, UserAbout, LinkdinProfile, TelegramLink, ReceiveMessageEvent, HomeAdderess, NationalCode, Gender, BirthDay, Latitude, Longitude. `POST /SharePanel/AddProfileImage`: formFile. `POST /SharePanel/SelectProfileImage`: ImageId. `DELETE /SharePanel/DeleteProfileImage`: multipart DeleteEntityId.
  - `POST /News/CreateNewsFile`: File, NewsId. `PUT /News/UpdateNewsFile`: File, Id, NewsId.

## Quality bar
- Every list: loading state, empty state, search, pagination, row actions. Every write: confirm for destructive actions, spinner on the submit button, success/error toast, then refresh.
- Forms validate required fields with Persian messages.
- Dates shown with `formatDate*` (Jalali). Money with `formatPrice`. Ids / emails / phones / URLs wrapped in `<span className='ltr-text'>` or `dir='ltr'`.
- Must work in light and dark skin (use Vuexy classes, no hard-coded colours).
- Verify with a build to your OWN output dir so parallel builds don't collide:
  `cd /Users/arshia/Desktop/panel-admin-c/admin-panel && npx vite build --outDir /private/tmp/claude-501/-Users-arshia-Desktop-panel-admin-c/f920efb5-eff8-4cd3-ade8-dec6d79a8ebc/scratchpad/build-<yourname> 2>&1 | grep -iE "error|built in"`
  Fix every error before finishing. Also run `npx eslint <your files>` and fix real problems (undefined vars, unused imports). The template config also enforces purely stylistic rules (multiline-ternary, implicit-arrow-linebreak, no-mixed-operators) — `npx eslint --fix <your files>` handles most; the rest can be ignored. `no-unused-vars` on a capitalised icon param used only in JSX is a false positive.

## Final report (keep it short)
Files written, endpoints used per page, assumptions about unknown response/request fields, anything you could not do, and the build result.
- Full OpenAPI spec (descriptions, examples): docs/openapi.json
