# NOVA

A full-stack team workspace for organizing projects, assigning tasks, collaborating with teammates, and tracking delivery progress in one place.

**[Explore the live demo →](https://nova-lac-five.vercel.app/)**

Built with React, TypeScript, Express, and MongoDB.

## Product preview

![NOVA dashboard in light mode showing project totals, task completion, and project progress](docs/screenshots/dashboard.png)

*Dashboard with a sample workspace.*

![NOVA task details in dark mode showing status, priority, due date, and team comments](docs/screenshots/task-details.png)

*Task collaboration and dark mode with sample data.*

## Features

- **Project management** — Create projects, view shared workspaces, and track task completion.
- **Task management** — Create and assign tasks, set priorities and deadlines, and update their status.
- **Team collaboration** — Search for teammates, manage project membership, and discuss tasks through comments.
- **Dashboard** — See project totals, completed tasks, and progress for each project.
- **Role-based permissions** — Project owners manage membership, task assignments, and deletion. Members can view shared projects and collaborate on tasks and comments.
- **Authentication** — Register, log in, restore sessions, and access protected routes with JWT-based authentication.
- **Responsive interface** — Light and dark themes, keyboard-accessible controls, loading skeletons, and responsive layouts.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (JWT), bcrypt |
| Testing | Playwright, Node.js test runner |
| Deployment | Vercel (frontend), Render (backend) |

## Architecture

The React client communicates with the Express API over HTTP. Mongoose handles MongoDB persistence, while JWT middleware verifies Bearer tokens on protected API routes.

```text
React + Vite  <-->  Express REST API  <-->  MongoDB
```

```text
nova/
├── client/       # React frontend and browser regression tests
├── server/       # Express API, data models, and controller tests
└── docs/         # Product screenshots
```

## Getting started

**Prerequisites** — Node.js 24, npm, and a MongoDB connection.

### 1. Install dependencies

```bash
git clone https://github.com/CrimsonUnicorn/nova.git
cd nova

npm ci --prefix client
npm ci --prefix server
```

### 2. Configure environment variables

Create `server/.env` using `server/.env.example` as a reference.

```dotenv
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Create `client/.env` using `client/.env.example`.

```dotenv
VITE_API_URL=
```

Leave `VITE_API_URL` empty in local development to use the Vite proxy to the backend on port 5000. For the deployed frontend, set it to the public backend origin.

Keep database connection strings and JWT secrets in environment variables.

### 3. Run locally

Start the API in one terminal.

```bash
npm --prefix server run dev
```

Start the frontend in another terminal.

```bash
npm --prefix client run dev
```

Open [http://localhost:5173](http://localhost:5173) and register an account to start using the workspace.

## Testing and code quality

The project includes **22 passing regression tests** (11 browser tests and 11 backend controller tests), covering login redirects, stale session responses, permissions, task progress, date handling, member search, input validation, and dependent-record cleanup.

Run the backend tests.

```bash
npm --prefix server test
```

Install the Chromium test browser and run the frontend tests.

```bash
cd client
npx playwright install --with-deps chromium
npm test
npm run lint
```

From the repository root, verify production builds.

```bash
npm --prefix client run build
npm --prefix server run build
```

The regression tests use mocked API responses and database models so they can run independently of production data.

## Deployment

- **Frontend (Vercel)** — Use `client` as the project root, `npm run build` as the build command, and `dist` as the output directory. Configure `VITE_API_URL` with the backend origin.
- **Backend (Render)** — Use `server` as the service root, `npm ci && npm run build` as the build command, and `npm start` as the start command. Configure `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL`.
- **Database (MongoDB)** — Supply the backend with its MongoDB connection string.

Vercel's SPA rewrite configuration supports direct navigation to client routes.

**[Launch NOVA →](https://nova-lac-five.vercel.app/)**
