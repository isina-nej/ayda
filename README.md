# پنل مدیریت آکادمی سپهر

پنل ادمین کامل (فارسی و راست‌چین) برای بک‌اند Sepehr Academy روی قالب **Vuexy React (v9)**.

- بک‌اند: `https://fe-api.hexorix.net` — مستندات: https://fe-api.hexorix.net/api-docs/
- قالب: کامپوننت‌های اصلی Vuexy (reactstrap، react-data-table-component، react-hook-form، react-select، flatpickr، ApexCharts، FullCalendar، SweetAlert2، react-hot-toast)

## اجرا

```bash
cd admin-panel
npm install      # یا yarn (node_modules از قبل کپی شده است)
npm start        # http://localhost:3000
npm run build    # خروجی در dist/
```

آدرس بک‌اند در فایل `.env` تنظیم می‌شود:

```
VITE_API_URL=https://fe-api.hexorix.net
```

ورود با حساب‌هایی که نقش `admin`، `superadmin` یا `teacher` دارند امکان‌پذیر است (حساب‌هایی که فقط `student` هستند اجازه ورود ندارند). ورود دو مرحله‌ای (`/Sign/LoginTelegram`) هم پشتیبانی می‌شود.

## ساختار

```
src/
  services/        api.js (axios + توکن + مدیریت 401 + نرمال‌سازی پاسخ‌ها)، authStorage.js، session.js
  components/      DataTableCard، FormModal، SelectInput، UserSelect/CourseSelect، DateInput، دیالوگ‌های تایید، ...
  utility/         format.js (تاریخ شمسی، قیمت، EditorJS)، hooks/useApi.js، hooks/useDebounce.js
  navigation/      منوی کناری
  router/routes/   AppRoutes.js (تمام صفحات)
  views/           صفحات هر ماژول
  @core/           هسته Vuexy (لایوت، نوار بالا، کامپوننت‌ها)
docs/              فهرست endpointها، شکل پاسخ‌ها و OpenAPI
```

## ماژول‌ها

| بخش | مسیر |
| --- | --- |
| داشبورد (گزارش‌ها و نمودارها) | `/dashboard` |
| کاربران، جزئیات و نقش‌ها | `/users`, `/users/:id` |
| سوابق شغلی | `/job-histories` |
| ارسال اعلان | `/notifications` |
| سیستم مسدودسازی | `/ban-system` |
| دوره‌ها (لیست، ساخت/ویرایش مرحله‌ای، جزئیات) | `/courses`, `/courses/new`, `/courses/:id` |
| گروه‌ها، رزروها، نظرات، پرداخت‌ها، گروه‌های اجتماعی دوره | `/course-groups`, `/course-reserves`, `/course-comments`, `/course-payments`, `/course-social-groups` |
| دستیاران و وظایف | `/course-assistants`, `/assistance-works` |
| برنامه زمانی (تقویم) | `/schedules` |
| مسابقات و منتورها | `/tournaments`, `/tournaments/:id`, `/mentors` |
| اخبار، دسته‌بندی‌ها و نظرات | `/news`, `/news/new`, `/news/:id`, `/news-categories` |
| تیکت‌ها و گفتگو | `/tickets`, `/tickets/:id` |
| ترم‌ها، ساختمان‌ها، کلاس‌ها، دپارتمان‌ها | `/terms`, `/buildings`, `/classrooms`, `/departments` |
| تکنولوژی‌ها، وضعیت‌ها، سطوح دوره | `/technologies`, `/course-statuses`, `/course-levels` |
| گزارش درخواست‌ها | `/request-logs` |
| تنظیمات حساب (پروفایل، امنیت، حساب‌های متصل) | `/account-settings` |

## نکات مهم

- مستندات API برای پاسخ‌ها schema ندارد و بدنه درخواست‌های multipart (ساخت دوره، خبر، گروه، پروفایل و ...) هم مستند نشده‌اند. نام فیلدها بر اساس قراردادهای Sepehr Academy (PascalCase) فرض شده‌اند — فهرست کامل در `docs/AGENT_BRIEF.md`. اگر بک‌اند نام دیگری انتظار دارد فقط همان صفحه باید اصلاح شود.
- همه لیست‌ها با `unwrapList` / `unwrapTotal` در `src/services/api.js` نرمال می‌شوند تا با شکل‌های مختلف پاسخ کار کنند.
- مشکلات مشاهده‌شده در بک‌اند (پنل برای آن‌ها پیام مناسب نشان می‌دهد):
  - `GET /SharePanel/GetJobHistoriesAdmin` و `GET /User/UserSkills/{id}` روی سرور وجود ندارند (404).
  - `GET /User/UserMannage` پارامترهای `SortingCol/SortType` و `IsDeletedUser` را نادیده می‌گیرد و فیلد `password` کاربران را برمی‌گرداند (مشکل امنیتی سمت سرور).
  - `GET /Term/{Id}` برای هر شناسه همان ترم را برمی‌گرداند و تاریخ‌های تعطیلی ترم را ندارد.
  - برای حذف تورنمنت، منتور، دستیار، وظیفه دستیار، گروه اجتماعی و حذف تکنولوژی از دوره endpoint وجود ندارد.
- ویرایش گروه اجتماعی دوره با `PUT /CourseSocialGroup` فرض شده است (در مستندات به اشتباه GET ثبت شده).
