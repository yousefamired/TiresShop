# Khater Tires — Deployment Guide

How to roll out a new version to the client PC. Three things must go over together:

1. **Database** — run `schema-update.sql` (adds columns, fixes discount precision).
2. **Backend** — the rebuilt exe (all the Java changes + logging).
3. **Frontend** — the rebuilt `tire-track-hub` bundle (baked into the exe's `static/`).

The SQL only prepares the database; the new exe + frontend are what use it.

---

## A. Build (on your machine)

1. **Frontend** — in `tire-track-hub`:
   ```
   npm run build
   ```
   Copy the contents of `dist/` into `khater/src/main/resources/static/`.

2. **Backend** — in `khater`:
   ```
   mvnw clean package
   ```
   This produces the runnable app in `target/` (your exe). Because the frontend
   was copied into `static/` first, the single exe serves both API and UI.

---

## B. Deploy (on the client PC)

3. **Stop** the currently running app.

4. **Back up the database first** (always):
   ```
   pg_dump -U postgres khater_tires > khater_backup_YYYY-MM-DD.sql
   ```

5. **Apply the schema update** (safe, idempotent, wrapped in a transaction):
   ```
   psql -U postgres -d khater_tires -f schema-update.sql
   ```
   Adjust the db name / user if the client differs. It's fine to run twice.

6. **Replace** the old exe with the new build.

7. **Start** the app.

---

## C. Verify (5-minute smoke test)

8. App loads; dashboard and list pages show data.
9. Place a **test order with a discount** → the total and discount % show correctly.
10. **Start then stop a worker shift** → the timer ticks live, and the pay shows on stop.
11. Open **`logs/khater-errors.log`** (next to the exe) — no new `ERROR` lines means a clean start.

---

## Logs — where problems show up

The app writes two rolling log files to a **`logs/` folder next to the exe**
(override the location with `-DLOG_PATH=C:\some\path`):

| File | Contains | When to open it |
| --- | --- | --- |
| `logs/khater.log` | Everything (INFO and up) | Full history / detailed tracing |
| `logs/khater-errors.log` | **Only warnings & errors** | First stop when something breaks |

- Files roll daily and at 10 MB, older ones are gzipped, ~30–60 days kept.
- Every API error carries a short **trace id** (e.g. `a1b2c3d4`) shown to the user
  **and** written to the log. If the shop reports an error, search that id in
  `khater-errors.log` to jump straight to the cause (with full stack trace).

---

## Rollback (if something goes wrong)

1. Stop the app.
2. Restore the old exe.
3. If needed, restore the database from the backup made in step 4:
   ```
   psql -U postgres -d khater_tires -f khater_backup_YYYY-MM-DD.sql
   ```
   (The schema update is additive, so this is rarely necessary — the new columns
   are simply ignored by the old exe.)

---

## What changed in this release

**Features**
- Tire production week + year (DOT)
- Inventory original / cost price
- Per-customer installments (combined balance, deduct from the total)
- Worker shift timer with pro-rated pay (12-hour standard shift)
- Worker editing (was missing)
- Order "enter final price → auto discount %" helper

**Fixes**
- Order discount/tax now actually applied to the total
- Discount rate precision (no longer rounded away)
- Tire edit (brand/model change was silently dropped)

**Operational**
- File logging (`khater.log` + `khater-errors.log`)
- Friendlier error messages with a trace id in every response
