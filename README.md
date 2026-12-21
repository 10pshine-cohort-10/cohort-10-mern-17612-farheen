# cohort-10-mern-17612-farheen
Cohort 10 — MERN (NodeJS+ReactJS) assignment for Farheen Imam

## Project structure

```
/backend    Express + MongoDB API (port 3600)
/frontend   React + Vite client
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

## Running the frontend

```bash
cd frontend
pnpm --ignore-workspace install
npm run dev   # http://localhost:5174
```

## Live updates, export and import

- A change made in one tab or device shows in your other open pages through Socket.IO (`backend/realtime/socket.js`, `frontend/src/realtime.ts`).
- Every note has an **Export** button: Word (`.docx`), text or JSON. The profile page exports all notes in one file.
- **Import notes**, beside Add Note, takes Word (`.docx`), text (`.txt`) and JSON files. A Word or text file becomes one note; our own exports bring back every note in them. Notes you already have are skipped.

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

The report: https://sonarcloud.io/project/overview?id=quick-note_quick-note
