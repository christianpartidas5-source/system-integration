## My system: AplayLumina: Job Application Tracker

**Developer:** Christian Partidas (BSIT-3B)

### The problem in my own words
Graduating LCC students apply to many companies at once and lose track of deadlines and interviews. The placement office also has no data on how many graduates received job offers. My system lets students track their applications and interviews in one place, and gives the placement office a summary of results.

### Roles
| Role | What they can do |
| --- | --- |
| Graduating student | Log in, manage only their own applications and interviews (create, view, update, delete), manage companies, see their own applications grouped by stage (applied, interview, offer, rejected), search/filter their list |
| Placement officer | Log in, view summary counts (including the number of students with offers per program), view the company list. Cannot see individual students' notes |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| Users (for login) | id, name, email, password_hash, role, program |
| Companies | id, name, industry, location, contact_email |
| Applications | id, user_id, company_id, position, status (applied / interview / offer / rejected), date_applied, notes |
| Interviews | id, application_id, interview_date, mode, location, result, notes |

### Key feature
Each student's applications are grouped by stage (applied, interview, offer, rejected), and the system counts how many students have offers per program. This is computed and enforced in PHP (with role checks and prepared-statement queries), so a student can only see their own data and the placement officer only gets summary counts, even if someone calls the API directly and bypasses React.

### Rules (who can do what)
- Every PHP endpoint checks the logged-in user's role on the server, not just in React.
- Students can create, read, update and delete only their own applications and interviews.
- The placement officer can see summary counts and the company list, but not individual students' notes.
- Companies have full CRUD; the placement officer has read-only access to them.
- Passwords are stored hashed, and all queries use prepared statements (`?` placeholders).
- Lists have search/filter, with pagination once records pass 20.
