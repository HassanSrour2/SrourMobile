# Srour Mobile

An online mobile store (phones, tablets, accessories) with a repair service.
Customers can browse, buy, and send repair requests and follow their progress.
Admins manage products, categories, stock, orders, repairs and users.

Node.js + Express 5 + EJS + MySQL. Login uses **sessions and cookies only** (no JWT).

## Setup

1. Install Node.js 18+ and MySQL 8 (or MariaDB 10.6+).
2. Install dependencies:

   ```
   npm install
   ```

3. Copy `.env.example` to `.env` and fill it in:
   - `DB_USER` / `DB_PASSWORD`: your MySQL login
   - `SESSION_SECRET`: any long random string. Generate one with
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

4. Create the database, tables and demo data (this **drops and recreates** `mobile_store`):

   ```
   npm run db:setup
   ```

5. Start the server and open http://localhost:3000

   ```
   npm start
   ```

## Demo accounts

| Role     | Email                  | Password       |
| -------- | ---------------------- | -------------- |
| Admin    | admin@srourmobile.com  | `Admin123!`    |
| Customer | customer@example.com   | `Customer123!` |

Admins are sent to `/admin` after login. Customers get the cart, orders and repairs pages.

## Folder structure

```
app.js              Express setup: sessions, middleware order, routes
server.js           Starts the server
db/                 pool.js, transaction.js, schema.sql, seed.sql
scripts/setup-db.js Runs schema.sql + seed.sql
routes/             *.routes.js  JSON API (/api/*)
                    web.routes.js, adminWeb.routes.js  HTML pages
controllers/        JSON API controllers
  pages/            controllers for the customer pages (render EJS)
  admin/            controllers for the admin pages
models/             all SQL and business rules (checkout, stock, cancel...)
middlewares/        loadUser, requireAuth, requireAdmin, pageGuards, csrf, flash, ...
utils/              helpers (auth, validators, format, ...)
views/              EJS pages; partials/ holds header, footer, cards, icons
  admin/            admin pages
public/             css (bootstrap, theme.css, site.css), js, images
```

## Pages

**Public:** `/`, `/shop`, `/products/:id`, `/about`, `/contact`, `/faq`, `/login`, `/register`

**Customer (login required):** `/cart`, `/checkout`, `/orders`, `/orders/:id`,
`/repairs`, `/repairs/new`, `/repairs/:id`

**Admin (`/admin`):** dashboard, products (add/edit/delete), categories, inventory
(restock/adjust with movement log), orders (change status, cancel), repairs
(status updates and notes), users (change role)

The JSON API under `/api/*` still works and uses the same session cookie.

## How login works

- Logging in stores the user id in a server-side session (table `sessions` in MySQL).
  The browser only holds the signed `connect.sid` cookie (HttpOnly, SameSite=Lax,
  `secure` when `NODE_ENV=production`).
- The session id is regenerated on login, register and logout.
- Every HTML form carries a CSRF token.
- Roles are checked on the server for every page and API call.

### How `/admin` is protected

Typing `/admin` in the address bar is not enough. Everything under `/admin` (and
`/api/admin`) goes through a guard first (`requireAdminPage` / `requireAuth` + `requireAdmin`):

| Visitor                          | What happens                                   |
| -------------------------------- | ---------------------------------------------- |
| not logged in / fake cookie      | redirected to `/login` (API: `401`)            |
| logged in as a customer          | `403` "no permission" page (API: `403`)        |
| logged in as an admin            | the page                                       |

The role is read from the `users` table on every request (`middlewares/loadUser.js`),
never from the cookie, so an admin who is demoted loses access immediately and logging
out deletes the session row, so a copied cookie stops working.

## Theme

Colors live in `public/css/theme.css` (navy header/footer, blue buttons, amber for the
main call to action). Change the variables at the top of that file to re-color the site.

## Notes

- Card payment is simulated: the payment is saved as completed immediately. Connect a
  payment gateway before using this for real.
- Product specifications are stored one per line in the product `description`.
- The contact page uses a `mailto:` link because the schema has no messages table.
