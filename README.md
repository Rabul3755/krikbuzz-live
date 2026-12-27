# KrikBuzz Live

KrikBuzz Live is a mobile-first live cricket match centre with AI-powered features. Fans can follow a live scoreboard and ball-by-ball feed, submit match predictions, view a leaderboard, chat with other fans, and ask an AI assistant questions about the match.

**Live application:** https://krikbuzz-live-three-chi.vercel.app/  
**Backend API:** https://krikbuzz-live-api-jur8.onrender.com  
**Repository:** https://github.com/Rabul3755/krikbuzz-live

## Features

- JWT-based signup/login and role-based access control (`user` / `admin`).
- Admin match creation, start, and completion.
- Live demo match simulator that generates a delivery approximately every 3 seconds.
- Ball-by-ball persistence, sequence numbers, scoring, innings progression, and live updates over WebSockets.
- Reconnect/replay support for missed ball events.
- Match predictions, prediction settlement, points, and leaderboard.
- Fan chat with moderation and rate limiting.
- AI-generated ball commentary and contextual Ask Match Q&A.
- Responsive UI for desktop and mobile.

## Technology stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Node.js, TypeScript, Express
- **Database:** MongoDB Atlas with Mongoose
- **Realtime:** WebSocket server and Socket.IO where used by the application
- **AI:** Groq API (configured on the backend)
- **Testing:** Vitest
- **Deployment:** Vercel (frontend), Render (backend), MongoDB Atlas (database)

## Repository layout

```text
krikbuzz-live/
├── client/       # React + TypeScript frontend
├── server/       # Express + TypeScript backend
├── README.md
└── ARCHITECTURE.md
```

## Local setup

### Requirements

- Node.js (LTS recommended)
- npm
- MongoDB Atlas URI or a compatible MongoDB deployment
- AI provider API key for AI features (Groq, if enabled)

### 1. Clone the repository

```bash
git clone https://github.com/Rabul3755/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create `server/.env` using `server/.env.example` as the template. Set your own values; never commit actual credentials.

Expected backend environment variables (check `.env.example` for the exact current set):

```env
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
GROQ_API_KEY=your_groq_api_key
```

Start the backend development server:

```bash
npm run dev
```

### 3. Configure the frontend

Open another terminal:

```bash
cd client
npm install
```

Create `client/.env` from `client/.env.example` and configure:

```env
VITE_SERVER_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

> Environment variable names and scripts should be kept aligned with the committed `.env.example` files and package scripts.

## Test and production builds

Backend tests:

```bash
cd server
npm test
```

Backend production build:

```bash
npm run build
```

Frontend production build:

```bash
cd client
npm run build
```

### Last recorded verification

- Backend Vitest: **16/16 tests passed** (recorded during final development checks).
- Backend TypeScript production build: **passed**.
- Frontend TypeScript/Vite production build: **passed**.
- Responsive/mobile manual test: **passed**, as reported during final validation.

Run these commands again against the latest commit before submission and update this section if results change.

## Demo / test accounts

Use only the demo accounts explicitly provisioned for the evaluation. Do not publish personal credentials or production secrets here.

| Role | Login | Password |
|---|---|---|
| Fan / user | `ADD_EVALUATOR_OR_DEMO_USERNAME_OR_EMAIL` | `ADD_DEMO_PASSWORD` |
| Admin | `ADD_EVALUATOR_ADMIN_USERNAME_OR_EMAIL` | `ADD_ADMIN_PASSWORD` |

If the evaluator creates their own account, remove these placeholder rows and state: `No shared test credentials; users can sign up through the application.`

## API and event contract

The API route paths, request/response shapes, and realtime event/tool names are part of the project contract. **Keep required endpoint paths and required tool names exactly as provided in the task brief.** Do not rename them for documentation or refactoring.

Known route families include authentication/profile, match retrieval, admin match creation/start/complete, predictions, leaderboard, fan chat, and Ask Match. Refer to the source route files for the authoritative exact paths and methods; add the exact brief-required endpoint/tool-name table here before submission.

## Feature status

| Feature | Status |
|---|---|
| Authentication and server-enforced roles | Implemented |
| Match administration (create/start/complete) | Implemented |
| Live scoreboard and ball feed | Implemented |
| Persistent delivery sequence and scoring | Implemented |
| WebSocket live fan-out and reconnect/replay | Implemented |
| Predictions and settlement | Implemented |
| Leaderboard | Implemented |
| Fan chat, moderation, rate limiting | Implemented |
| AI commentary | Implemented |
| Ask Match contextual Q&A | Implemented |
| Responsive mobile UI | Implemented |
| Automated scoring-engine tests | Implemented |

## AI usage log

AI tools were used as development assistance, not as a replacement for project validation. Usage included:

- Brainstorming architecture and implementation sequencing.
- Assistance writing, explaining, and revising React/TypeScript and Node/Express code.
- Debugging support for API, authentication, realtime, prediction, and UI issues.
- Reviewing implementation approaches and preparing documentation/walkthrough practice.
- AI features within the product: generated ball commentary and contextual match Q&A; chat moderation uses the configured moderation logic/provider as implemented.

The developer reviewed changes, ran builds/tests, and manually tested the deployed application. Confirm this description reflects your actual use before submission and update it to satisfy the brief's required AI-usage disclosure format.

## Security notes

- Never commit `.env` files, API keys, JWT secrets, database credentials, or real user passwords.
- Use `.env.example` with placeholder values only.
- Keep AI provider keys on the backend; do not expose them through `VITE_*` frontend variables.
- Use a strong unique `JWT_SECRET` in production.
- Ensure database access is restricted and CORS is configured for the deployed frontend.
- Before submission, audit repository history for secrets—not just the current working tree.

## Documentation

- [Architecture, data model, realtime flow, and trade-offs](./ARCHITECTURE.md)
