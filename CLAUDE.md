## Structure
- `backend/`: Laravel API, MySQL, Sanctum bearer tokens
- `frontend/`: React, TypeScript, Vite, Tailwind CSS v4, axios, react-router-dom
- `docs/`: ERD and reports

## Commands
- Backend: `php artisan serve`, `php artisan migrate`, `php artisan test`
- Frontend: `npm run dev`, `npm run build`, `npm run lint`

## Backend rules
- Keep controllers short. Put calculations in `app/Services`.
- Tables use the ERD names: `roles`, `staff`, `categories`, `menu_items`,
  `orders`, `order_items`, `transactions`, `receipts`, `operational_expenses`.
- Primary keys are `staff_id`, `item_id`, `order_id` and so on, not `id`.
- Protect routes with `auth:sanctum` and `role:admin` or `role:admin,cashier`.
- Prices and totals always come from the database, never from React.
- Calculate money in cents, not decimals.
- Do not delete menu items or categories. Mark them sold out or hidden.
- Order status: new -> preparing -> ready -> completed. Only new can be cancelled.

## Frontend rules
- API calls go in `src/api`, types in `src/types`, pages in `src/pages`.
- Use the colors in `src/index.css`: espresso, coffee, latte, cream, danger,
  success (green, for paid and ready). Charts use chart-cash and chart-khqr
  for the two payment methods (checked for color blindness).
- New admin pages go in the `sections` list in `src/layouts/AdminLayout.tsx`.
- The backend runs on Cambodia time (`Asia/Phnom_Penh` in `config/app.php`).
- Use the shared animations in `src/index.css` (`animate-rise`, `animate-pop`,
  `animate-slide-in`, `animate-fade-in`, `animate-shake`, `stagger`).
- Use the shared classes: `card`, `input`, `btn`, `btn-light`, `btn-icon`.
- Write custom CSS inside `@layer`.
- Style: rounded cards, pill buttons, lucide-react icons, Montserrat font.

## Scope
Build: login, menu, orders, queue, payment (cash in USD/KHR, and Bakong KHQR),
receipts, inventory, suppliers, expenses and reports.
Do not build: online ordering, delivery, card gateways, multi-branch,
payroll or loyalty points.

## Payment
- KHQR uses Bakong via `fidele007/bakong-khqr-php` in `app/Services/BakongClient.php`.
- Bakong settings live in `backend/.env` (`BAKONG_*`). Never print or commit them.
- The token and account ID stay in `.env` only. Shop name, receipt note, WiFi,
  exchange rate and QR name/city/minutes can be changed on the Settings page
  (`settings` table, `app/Services/SettingService.php`); `.env` is the default.
- An order goes to the queue only after it has a paid transaction.

## Safety
- Never run `migrate:fresh`, `migrate:refresh` or `db:wipe` without asking me.
- Never commit `.env` files or show passwords and keys.
- Ask me before adding a package or changing an existing table.
