# MySQL compatibility test

This branch is a test only. It does not replace the current Supabase/PostgreSQL architecture.

## Local test with XAMPP
1. Start Apache and MySQL in XAMPP.
2. Open phpMyAdmin and import `mysql/schema-test.sql`.
3. Create a MySQL user with access to `school_results` (do not use root for the application).
4. Copy `.env.example` to `.env.local` and enter the database credentials.
5. Run `npm install`.
6. Run `npm run build`.
7. Run `npm start`.
8. Open `/api/health/database` and expect `{ "ok": true, ... }`.

## Production test
The same application can be deployed to a Node.js host that provides MySQL/MariaDB. Do not put production credentials in the repository.

## Important
The schema here is only a compatibility test. The complete school schema should be migrated from the existing design only after the hosting/database test passes and the school's final requirements are confirmed.


## Local XAMPP note
For a default XAMPP MariaDB installation where `root` has no password, set `DB_USER=root` and leave `DB_PASSWORD` empty. An empty local database password is valid; production must use a dedicated non-root database user with a strong password.


## Write + read test

After configuring `.env.local` and starting the app, open:

`http://localhost:3000/mysql-test`

Click **Run Write + Read Test**. It will insert/update the fake `TEST-001` student using the restricted `school_app` account and read it back.

Then confirm the `TEST-001` record appears in phpMyAdmin under `school_results` → `students`.


## Full school schema migration test

The file `mysql/full-school-schema.sql` is a MySQL/MariaDB version of the planned school result-management schema.

It covers schools, sessions, terms, classes, students, student-class assignments, teachers, subjects, teacher-subject assignments, scores, psychomotor assessments, class remarks, principal remarks, results, result PINs, user profiles, settings and audit logs.

This is a schema compatibility test. Frank's final grading rules, template fields and exact workflow should be confirmed before production use.
