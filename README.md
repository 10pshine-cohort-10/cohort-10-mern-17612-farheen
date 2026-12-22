# Quick Notes

A notes app made with the MERN stack: MongoDB, Express, React and Node.js. You sign up, write notes with rich text, and find, label, export and import them.

Cohort 10 MERN (NodeJS + ReactJS) assignment by Farheen Imam.

<img src="docs/screenshots/dashboard.png" alt="Dashboard with notes in different colors" width="100%">

**Contents:** [Key features](#key-features) · [Additional features](#additional-features) · [Application screens](#application-screens) · [Technologies](#technologies) · [Project structure](#project-structure) · [Run the app](#running-the-backend) · [Tests](#tests-and-code-quality)

## Key features

| Done | Feature | What is in the app |
|:---:|---|---|
| ✅ | **User authentication and authorization** | Sign up, log in and log out with JWT. Passwords are hashed with bcrypt. Each user sees only their own notes. |
| ✅ | **Note management** | Create, read, edit and delete notes |
| ✅ | **Rich text editing** | Bold, italic, underline, headings, lists, quotes, code blocks, fonts, sizes, text colors and highlights |
| ✅ | **Application logging with Pino** | Requests and responses, user activity, warnings and errors. Tokens are hidden in the logs. |
| ✅ | **Database** | Users, notes and labels are stored in **MongoDB** with Mongoose. The description asks for MySQL or PostgreSQL; MongoDB is used because this is the MERN version. |
| ✅ | **Exception handling** | One global error middleware gives clear messages to the user and logs the error with Pino |
| ✅ | **Unit testing** | Mocha and Chai on the backend, Jest on the frontend. Controllers, services and the data layer are tested. |
| ✅ | **SonarQube integration** | SonarQube Cloud analysis, with the JavaScript/TypeScript rules also running locally in ESLint. [See the report](https://sonarcloud.io/project/overview?id=quick-note_quick-note) |
| ✅ | **React.js frontend** | A responsive dashboard with the notes, user profile and note details |
| ✅ | **Git version control** | Feature branches, pull requests and merges |
| ✅ | **Node.js backend** | Create, read, update and delete APIs with Express |

## Additional features

These were optional in the description. All three are done.

| Done | Feature | What is in the app | Screen |
|:---:|---|---|---|
| ✅ | **Real-time updates** | A change in one window shows in the others without a reload, through Socket.IO | [Live updates](#real-time-updates) |
| ✅ | **Export and import** | Export one note or all notes as Word, text or JSON. Import Word, text or JSON files. | [Export and import](#export-and-import) |
| ✅ | **Search and filter** | Search while typing, filter by label or important notes, and sort | [Search and filter](#search-and-filter) |

**Also added:** labels, archive, important notes, card colors, and grid, table and timeline views.

## Application screens

The notes in these pictures are examples.

### Sign up and log in

| Sign up, with errors shown while typing | Log in |
|---|---|
| <img src="docs/screenshots/signup.png" alt="Sign up form showing email and password errors" width="100%"> | <img src="docs/screenshots/login.png" alt="Log in form" width="100%"> |

### Dashboard and profile

| Dashboard | User profile |
|---|---|
| <img src="docs/screenshots/dashboard.png" alt="Dashboard with note cards" width="100%"> | <img src="docs/screenshots/profile.png" alt="Profile page with note counts and export" width="100%"> |

### Create, read, edit and delete notes

| Create a note | Read a note |
|---|---|
| <img src="docs/screenshots/new-note.png" alt="Empty note editor with the formatting toolbar" width="100%"> | <img src="docs/screenshots/read-note.png" alt="A note opened for reading" width="100%"> |

| Edit a note with rich text | Delete a note, after a question |
|---|---|
| <img src="docs/screenshots/edit-note.png" alt="Editor with a heading, list, highlight, quote and label" width="100%"> | <img src="docs/screenshots/delete-note.png" alt="Dialog asking before a note is removed" width="100%"> |

### Real-time updates

Two windows of the same user. The note "Call the bank" was saved in the left one and appeared in the right one by itself.

<img src="docs/screenshots/live-updates.png" alt="Two windows showing the same new note" width="100%">

### Export and import

| Export as Word, text or JSON | A Word file imported as a note |
|---|---|
| <img src="docs/screenshots/export.png" alt="Dialog with the three export formats" width="100%"> | <img src="docs/screenshots/import.png" alt="Dashboard after importing a Word file" width="100%"> |

### Search and filter

| Search while typing | Filter by label |
|---|---|
| <img src="docs/screenshots/search.png" alt="Search for trip showing one note" width="100%"> | <img src="docs/screenshots/filter-label.png" alt="Notes with the label Personal" width="100%"> |

### More screens

| Table view | Timeline |
|---|---|
| <img src="docs/screenshots/table-view.png" alt="Notes in a table" width="100%"> | <img src="docs/screenshots/timeline.png" alt="Notes grouped by day" width="100%"> |

| Labels | Archive |
|---|---|
| <img src="docs/screenshots/labels.png" alt="Page to create, rename and delete labels" width="100%"> | <img src="docs/screenshots/archive.png" alt="Archived notes" width="100%"> |

## Technologies

| Part | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Axios, Socket.IO client, docx and fflate (Word files) |
| **Backend** | Node.js, Express 5, JavaScript and TypeScript, Socket.IO |
| **Database** | MongoDB with Mongoose |
| **Security** | JSON Web Tokens (jsonwebtoken), bcryptjs, CORS, a limit on sign in tries |
| **Logging** | Pino and pino-http |
| **Testing** | Mocha, Chai and Sinon (backend), Jest and Testing Library (frontend) |
| **Code quality** | SonarQube Cloud, ESLint with the SonarJS rules |
| **Version control** | Git and GitHub |

## Project structure

```
/backend            Express + MongoDB API (port 3600)
  router/           the routes
  controller/       reads the request, sends the answer
  services/         the rules and checks
  data/, models/    database access and schemas
  middleware/       login check, errors, limits
  realtime/         Socket.IO
/frontend           React + Vite client (port 5174)
  src/component/    the screens and their parts
/docs/screenshots   the pictures in this file
```

## Running the backend

```bash
pnpm install
cp backend/.env.example backend/.env   # then fill in values
pnpm dev
```

### Auth API

| Method | Route         | Auth   |
|--------|---------------|--------|
| POST   | /api/signup   | —      |
| POST   | /api/login    | —      |
| POST   | /api/logout   | Bearer |
| GET    | /api/me       | Bearer |

### Notes API

All routes need `Authorization: Bearer <token>`.

| Method | Route             | What it does                                        |
|--------|-------------------|-----------------------------------------------------|
| POST   | /api/notes        | Create a note                                       |
| GET    | /api/notes        | List your notes                                     |
| GET    | /api/notes/:id    | Read one note                                       |
| PUT    | /api/notes/:id    | Edit a note                                         |
| DELETE | /api/notes/:id    | Delete a note                                       |
| POST   | /api/notes/import | Add the notes of an exported file (up to 1000)      |

Labels, colors, archive and important notes have their own routes in `backend/router/index.js`.

## Running the frontend

```bash
cd frontend
pnpm --ignore-workspace install
npm run dev   # http://localhost:5174
```

## Tests and code quality

| Command                                | What it runs                                     |
|----------------------------------------|--------------------------------------------------|
| `cd backend && npm test`               | Mocha, Chai and Sinon                            |
| `cd frontend && npm test`              | Jest                                             |
| `pnpm lint` (root)                     | The SonarQube JavaScript/TypeScript rules, local |
| `pnpm sonar` (root)                    | Coverage, then a SonarQube analysis              |

`pnpm sonar` sends the report to SonarQube Cloud. It needs a token from My Account > Security there:

```powershell
$env:SONAR_TOKEN = "<your token>"
pnpm sonar
```

### SonarQube report

Report: **https://sonarcloud.io/project/overview?id=quick-note_quick-note** (public, no account needed)

The last analysis (22 December 2026) passed the quality gate with an **A** in every rating.

| Measure | Result |
|---|---|
| Quality gate | Passed |
| Security, Reliability, Maintainability | A, with 0 open issues |
| Bugs, vulnerabilities, code smells | 0 |
| Security hotspots | 0 |
| Coverage | 82.9% (backend 95.4%, frontend 75.5%) |
| Duplications | 0.3% |
| Size | 5.8k lines of code, 84 files |
| Tests | 118 backend, 299 frontend, all passing |

![SonarQube summary: quality gate passed, A in every rating](docs/screenshots/sonarqube-summary.png)

![SonarQube coverage: backend 95.4%, frontend 75.5%](docs/screenshots/sonarqube-coverage.png)

**[See the SonarQube report](https://sonarcloud.io/project/overview?id=quick-note_quick-note)**. It is public, so no account is needed.
