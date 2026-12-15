# Interior Design Tracker (React + Express + Supabase)

This is the IM2 Interior Design Tracker rebuilt from PHP/MySQL into:

| Layer    | Before (XAMPP)              | Now                                   |
|----------|-----------------------------|---------------------------------------|
| Frontend | HTML inside `.php` files    | **React** (Vite) in `client/`         |
| Backend  | PHP (`*_back.php`)          | **Express** (Node.js) in `server/`    |
| Database | MySQL / phpMyAdmin          | **Supabase** (PostgreSQL)             |
| Uploads  | `uploads/proposals/` folder | **Supabase Storage** bucket `proposals` |

No PHP is needed anymore. Express does everything the PHP files did (login, sessions,
permission checks, SQL queries), and Supabase only stores the data and files.

```
React (browser)  --fetch /api/...-->  Express (server)  --SQL-->  Supabase Postgres
```

---

## 1. What you need

* **Node.js 22 LTS** (20.19 or newer also works): https://nodejs.org
* A free **Supabase** account: https://supabase.com

## 2. Set up Supabase (one time)

1. Create a new Supabase project. Save the **database password** you choose.
2. Open **SQL Editor**, click **New query**, paste everything from
   [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   This creates all 11 tables, loads the same sample data as the phpMyAdmin dump,
   and creates the `proposals` storage bucket.

   **Already set up your database before the Archive feature?** Don't run `schema.sql`
   again. Run [`supabase/migrations/001_add_archive.sql`](supabase/migrations/001_add_archive.sql)
   once instead. It only adds the `ArchivedDate` columns and keeps all your data.
3. Click **Connect** at the top of the dashboard, choose **Session pooler**, and copy the URI.
   It looks like
   `postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres`

## 3. Configure the server

Copy `server/.env.example` to `server/.env` and fill it in:

```env
DATABASE_URL=postgresql://postgres.abcdefgh:YourDbPassword@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
SESSION_SECRET=any-long-random-text
```

Optional, so new proposal uploads go to Supabase Storage:

```env
SUPABASE_URL=https://abcdefgh.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
```

Both are under **Project Settings > API Keys** (use the *secret* key, or the legacy
*service_role* key). Keep this key in `server/.env` only, never in the React code.
If you leave these out, uploads are saved in `server/uploads/proposals/` instead.

## 4. Run it

From the project folder:

```bash
npm install      # installs root, server and client packages
npm run dev      # starts Express (port 5000) and React (port 5173) together
```

Open **http://localhost:5173**.

Existing accounts from the old database keep their passwords (the bcrypt hashes were
copied over). You can also register a new account.

Check the database connection anytime at http://localhost:5000/api/health

## 5. Deploying (one server)

```bash
npm run build    # builds React into client/dist
npm start        # Express serves the API and the React app on one port
```

Set `NODE_ENV=production` on the host so the login cookie is HTTPS-only.

---

## Where each PHP file went

| Old PHP file                                   | New file(s)                                                          |
|------------------------------------------------|----------------------------------------------------------------------|
| `Login/login.php`, `Login/register.php`        | `client/src/pages/Login.jsx`, `Register.jsx`                         |
| `Login/back.php`, `logout.php`                 | `server/src/routes/auth.js`                                          |
| `Dashboard/Dashboard.php`                      | `client/src/pages/Dashboard.jsx`                                     |
| `Dashboard/dash_back.php`                      | `server/src/routes/dashboard.js` + proposal upload in `projects.js`  |
| `Project/Project.php`                          | `client/src/pages/project/*.jsx`                                     |
| `Project/project_back.php`                     | `server/src/routes/projects.js`                                      |
| `Transactions/financial_transactions.php`      | `client/src/pages/Transactions.jsx`                                  |
| `Transactions/transactions_back.php`           | `server/src/routes/transactions.js`                                  |
| `mysqli_connect(...)` in every file            | `server/src/db.js` (one shared connection pool)                      |
| `$_SESSION['Account_ID']`                      | signed cookie session (`cookie-session`) in `server/src/index.js`    |
| `interior_design_tracker.sql`                  | `supabase/schema.sql`                                                |

`Inventory/Inventory.php` was empty, so there is no Inventory page.

## Folder structure

```
interior-design-tracker/
├── supabase/
│   ├── schema.sql               database tables + sample data for Supabase
│   └── migrations/              updates for a database that already exists
├── server/                      Express API
│   ├── .env.example
│   ├── uploads/proposals/       the 3 proposal PDFs the old database points to
│   └── src/
│       ├── index.js             app setup, sessions, error handling
│       ├── db.js                Postgres connection + transaction helper
│       ├── storage.js           proposal uploads (Supabase Storage or local)
│       ├── validate.js
│       ├── middleware/auth.js   "must be logged in" check
│       └── routes/              auth, dashboard, projects, transactions, archived
└── client/                      React app
    └── src/
        ├── App.jsx              page routes + login protection
        ├── api.js               fetch helper
        ├── auth/AuthContext.jsx who is logged in
        ├── components/          sidebar layout, modal, top bar
        ├── pages/               Login, Register, Dashboard, Transactions, Archived, project/
        └── styles/
```

## API endpoints

| Method | URL                                                  | Who          |
|--------|------------------------------------------------------|--------------|
| POST   | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | anyone |
| GET    | `/api/auth/me`                                       | logged in    |
| GET    | `/api/dashboard`                                     | logged in    |
| POST   | `/api/projects/proposals` (multipart)                | logged in    |
| GET    | `/api/projects/:id`                                  | project members |
| POST   | `/api/projects/:id/proposal` `{action: accept/decline}` | client    |
| POST   | `/api/projects/:id/milestones/:mid/review`           | client       |
| POST   | `/api/projects/:id/status` `{status: In Progress/Completed}` | project creator |
| POST   | `/api/projects/:id/completion` `{action: approve/reject}` | client   |
| POST   | `/api/projects/:id/rooms`                            | designer     |
| POST   | `/api/projects/:id/rooms/:roomId/archive` and `/restore` | designer |
| POST   | `/api/projects/:id/rooms/:roomId/furnishings`        | designer     |
| PUT    | `/api/projects/:id/furnishings/:furnishingId`        | designer     |
| POST   | `/api/projects/:id/furnishings/:furnishingId/archive` and `/restore` | designer |
| POST   | `/api/projects/:id/milestones`                       | designer     |
| PATCH  | `/api/projects/:id/tasks/:taskId`                    | designer     |
| GET / POST | `/api/transactions`                              | logged in    |
| PATCH  | `/api/transactions/:id/status`                       | client       |
| POST   | `/api/transactions/:id/archive` ("Hide") and `/restore` | project members |
| GET    | `/api/archived` (archived projects, rooms, furnishings) | logged in |

"Designer" means anyone on the project who is not its client (creator or assigned).
Every change to an archived (Completed or Rejected) project is refused with a 409 error.

## Archived Projects and archiving

**Projects archive themselves.** A project moves to the **Archived Projects** page (sidebar)
as soon as its status is **Completed** or **Rejected**. An archived project:

* disappears from the dashboard project list and Critical Assignments
* opens read-only, with a grey "This project has been archived" notice (no adding, editing or archiving)

How a project gets there:

1. **Rejected:** the client clicks **Decline** on the proposal.
2. **Completed:** once every milestone is Completed, the project creator sets the status
   dropdown to **Completed**. It becomes **Pending Completion**, and the client clicks
   **Approve & Mark Completed** (or **Reject Request**, which returns it to In Progress).

**Nothing is deleted.** Rooms and room furnishings have **Archive** buttons instead of Delete,
and they show under "Archived Rooms & Furnishings" on the Archived Projects page with **Restore**.
A restored room comes back with its contractor and furnishings.

**Transactions** have a **Hide** button once the client has reviewed them (not while Pending).
Hidden transactions stop counting in the totals and are listed under **Archived** on the
Transactions page, where they can be restored.

Rooms, furnishings and transactions use an `ArchivedDate` column (empty = active).
Projects don't need a new column: their status decides it.

## Small fixes made during the conversion

* Opening a project now checks you are part of it. In PHP, any logged-in user could open
  any project by changing `?id=` in the URL.
* Room, furnishing and task actions check that the item belongs to that project.
* Milestone approval is checked on the server, not only hidden in the page.
* Sending a proposal to a registered user who has no client record now links to that
  user instead of creating a duplicate placeholder account.
* The transactions list no longer shows duplicate rows when a project has several assignments.
* Email login is case-insensitive, like it was in MySQL.
* Approving or rejecting a milestone also fills `ApprovalStatus` / `ApprovalDate`.

## Good to know

* **Column names are case-sensitive in Postgres.** They were kept the same as the ERD
  (`"Project_ID"`, `"LocationAddress"`), so in your own SQL wrap them in double quotes:
  `SELECT "FirstName" FROM useraccount;`
* Row Level Security is on for every table with no policies. That blocks the public
  Supabase API key from reading your data (like password hashes). The Express server
  uses the database password, so it is not affected.
* `schema.sql` has a commented-out "reset" block at the top if you need to start over.

## Troubleshooting

| Problem                                         | Fix                                                                 |
|-------------------------------------------------|---------------------------------------------------------------------|
| `DATABASE_URL is missing`                       | Create `server/.env` from `.env.example`.                           |
| `password authentication failed`                | Use the **database** password, not your Supabase login.             |
| `ENOTFOUND` / `ENETUNREACH` / timeout           | Use the **Session pooler** string, not "Direct connection".         |
| `relation "useraccount" does not exist`         | Run `supabase/schema.sql` in the SQL Editor.                        |
| `column "ArchivedDate" does not exist`          | Run `supabase/migrations/001_add_archive.sql` in the SQL Editor.    |
| `column "project_id" does not exist` in your SQL| Put the column name in double quotes: `"Project_ID"`.               |
| Upload error mentioning Storage                 | Check `SUPABASE_URL` / `SUPABASE_SECRET_KEY`, or remove both to save files locally. |
