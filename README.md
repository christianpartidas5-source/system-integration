# AplayLumina: Job Application Tracker

**Developer:** Christian Partidas (BSIT-3B)
**Stack:** React (Vite) frontend, PHP API, MySQL

## The problem in my own words
Graduating LCC students apply to many companies at once and lose track of deadlines and interviews. The placement office also has no data on how many graduates received job offers. My system lets students track their applications and interviews in one place, and gives the placement office a summary of results.

## Roles
| Role | What they can do |
|---|---|
| Graduating student | Log in, manage only their own applications and interviews (create, view, update, delete), manage companies, see their own applications grouped by stage (applied, interview, offer, rejected), search/filter their list |
| Placement officer | Log in, view summary counts (including the number of students with offers per program), view the company list. Cannot see individual students' notes |

## Resources (database tables)
| Resource | Fields |
|---|---|
| Users (for login) | id, name, email, password_hash, role (`student` / `placement_officer`), program |
| Companies | id, name, industry, location, contact_email |
| Applications | id, user_id, company_id, position, status (`applied` / `interview` / `offer` / `rejected`), date_applied, notes |
| Interviews | id, application_id, interview_date, mode (`online` / `onsite` / `phone`), location, result (`pending` / `passed` / `failed`), notes |

## Rules
1. Every PHP endpoint checks the logged-in user's role on the server, not just in React (401 if not logged in, 403 if the role is wrong).
2. A student can create, read, update and delete only their own applications. Another student's application returns 404.
3. A student can create, read, update and delete only interviews that belong to their own applications. Anyone else's returns 404.
4. The placement officer can see summary counts and the company list, but not individual students' notes. The applications and interviews endpoints return 403 for the officer.
5. Companies have full CRUD for students; the placement officer has read-only access (403 on any write).
6. A company that still has applications cannot be deleted (409).
7. An application's status must be one of applied, interview, offer, rejected (422 otherwise).
8. An application needs a position, an existing company and a valid `date_applied` (422 otherwise).
9. An interview needs a valid date, mode (online/onsite/phone) and result (pending/passed/failed) (422 otherwise).
10. Passwords are stored hashed, emails are unique (409), passwords are at least 8 characters (422), and public sign-up only creates students.
11. Lists have search/filter, with pagination (20 per page) once records pass 20.
12. All queries use prepared statements (`?` placeholders).

## Key feature
Each student's applications are grouped by stage (applied, interview, offer, rejected), and the system counts how many students have offers per program. This is computed and enforced in PHP (with role checks and prepared-statement queries), so a student can only see their own data and the placement officer only gets summary counts, even if someone calls the API directly and bypasses React. React only hides buttons; PHP is what actually refuses the request.

## Folder layout
```
database.sql        tables + sample data (pass and fail cases)
api/
  _db.php           helper: connection, session, JSON output
  _auth.php         helper: current user, role check (Rule 1)
  _rules.php        helper: validation and business rules (Rules 2, 3, 5-9, 11)
  auth.php          login / register / logout / me
  companies.php     GET, POST, PUT, DELETE
  applications.php  GET, POST, PUT, DELETE
  interviews.php    GET, POST, PUT, DELETE
  summary.php       GET (placement officer only)
postman/            AplayLumina.postman_collection.json
frontend/           React + Vite app
```

## Setup (XAMPP)
1. Put the project folder (the one that contains `frontend/` and `api/`) in `C:\xampp\htdocs\`. Start Apache and MySQL.
2. In phpMyAdmin create an empty database `aplaylumina`, open it and import `database.sql`.
3. Frontend: open a terminal INSIDE the folder that contains `frontend/`, then `cd frontend`, `npm install`, `npm run dev`. The proxy finds your htdocs folder name by itself.
4. Before a pull request: `npm run build` inside `frontend/` and commit `frontend/dist`.

Demo logins (sample data): `student1@lcc.test` / `student123`, `placement@lcc.test` / `placement123`.

## Demo logins
| Account | Email | Password |
|---|---|---|
| Placement officer | placement@lcc.test | placement123 |
| Student 1 (Ana, BSIT) | student1@lcc.test | student123 |
| Student 2 (Ben, BSCS) | student2@lcc.test | student123 |
| Student 3 (Carla, BSIT) | student3@lcc.test | student123 |

## Testing in Postman
1. Import `postman/AplayLumina.postman_collection.json`.
2. Open the collection's **Variables** tab and set `baseUrl` to your API folder, for example `http://localhost/my-folder/api`.
3. Import `database.sql` fresh first (the tests use ids from the sample data), then run the collection with **Run** (the runner keeps the login cookie between requests).
4. Each request name shows its rule and the expected status, for example `[Rule 2 FAIL] Read Ben's application 4 -> 404`.

Pass and fail examples from the sample data:

| Rule | PASS request | FAIL request |
|---|---|---|
| 1 Role check | Officer `GET summary.php` -> 200 | Student `GET summary.php` -> 403, no login -> 401 |
| 2 Own applications | Ana `GET applications.php?id=1` -> 200 | Ana `GET applications.php?id=4` (Ben's) -> 404 |
| 3 Own interviews | Ana `POST interviews.php?application_id=2` -> 201 | Ana `POST interviews.php?application_id=4` -> 404 |
| 4 Officer sees counts only | Officer `GET summary.php` -> 200, no notes | Officer `GET applications.php` -> 403 |
| 5 Companies | Student `POST companies.php` -> 201 | Officer `POST companies.php` -> 403 |
| 6 Company in use | Delete a company with no applications -> 200 | `DELETE companies.php?id=1` -> 409 |
| 7 Status values | status `offer` -> 201 | status `hired` -> 422 |
| 8 Application fields | valid company and date -> 201 | company 999 or bad date -> 422 |
| 9 Interview fields | mode `online` -> 201 | mode `teleport` -> 422 |
| 10 Accounts | register new student -> 201 | duplicate email -> 409, short password -> 422 |
| 11 Search/pagination | `applications.php?q=Concentrix` -> 200 | |
| 12 Prepared statements | | `applications.php?q=' OR '1'='1` returns 0 rows |
