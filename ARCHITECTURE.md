# KrikBuzz Live — Architecture

## System overview

KrikBuzz Live is a React/TypeScript client and Node.js/Express/TypeScript API backed by MongoDB. REST handles commands and data queries; a realtime hub pushes match updates to connected clients. The backend integrates Groq for AI commentary and Ask Match.

```mermaid
flowchart TD
  FanAdmin["Fan / Admin"] --> UI["React + TypeScript + Vite"]
  UI --> REST["Express REST API"]
  UI <--> WS["WebSocket / Socket.IO realtime"]
  REST --> AUTH["JWT authentication + role middleware"]
  AUTH --> SVC["Controllers and services"]
  SIM["Demo ball simulator"] --> SVC
  SVC <--> DB[("MongoDB / Mongoose")]
  SVC <--> AI["Groq API"]
  SVC --> WS
  WS --> UI
```

## Responsibilities

- **Client:** responsive match centre UI, auth forms, REST calls, realtime client, prediction/chat/AI interaction.
- **API:** request handling, validation, authentication/authorization, match lifecycle, scoring, prediction settlement, chat moderation/rate limits, AI requests.
- **MongoDB:** durable users, matches, deliveries, predictions, and chat records.
- **Realtime hub:** match event fan-out and client reconnect/replay.
- **Simulator:** continuous demo deliveries for the public demo (approximately one delivery every three seconds).

## Delivery lifecycle

```mermaid
sequenceDiagram
  participant Sim as Simulator
  participant API as Scoring service
  participant DB as MongoDB
  participant Hub as Realtime hub
  participant Client as Browser
  Sim->>API: Generate delivery
  API->>API: Per-match lock and scoring calculation
  API->>DB: Persist ball and updated match state
  DB-->>API: Transaction completes
  API->>Hub: Publish sequenced update
  Hub-->>Client: Broadcast to match subscribers
  Client->>Client: Update scoreboard and ball feed
```

Score calculation is server-side. Legal deliveries advance the over count; wides/no-balls are treated as non-legal according to scoring rules. Delivery sequence numbers help order events and support replay after a reconnect. Persisting before broadcasting makes the database the durable source of truth.

## Data model overview

| Model | Purpose / main data |
|---|---|
| User | Username/email, hashed password, role, points |
| Match | Title, teams, status, innings, runs, wickets, legal balls, delivery count and match context |
| Ball | Match reference, innings, sequence, over/ball, batter/bowler, runs/extras, wicket data, legal-delivery flag |
| Prediction | User and match references, prediction selection/context, settlement status and awarded points |
| Chat | Match/user association, message, moderation metadata and timestamps |

Exact fields are defined in the Mongoose model files under `server/src/models`. ObjectId references associate deliveries, predictions, and chat with the relevant match/user.

## API route inventory

The following paths are mounted by `server/src/app.ts`; preserve exact paths and methods.

| Method | Path | Access / purpose |
|---|---|---|
| GET | `/api/health/` | Health check |
| POST | `/api/auth/signup` | Signup |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/profile` | Authenticated profile |
| GET | `/api/matches/` | List matches |
| GET | `/api/matches/:matchId` | Match details |
| GET | `/api/matches/:matchId/scoreboard` | Scoreboard |
| GET | `/api/matches/:matchId/balls` | Ball history |
| POST | `/api/admin/matches` | Admin create match |
| PATCH | `/api/admin/matches/:matchId/start` | Admin start match |
| PATCH | `/api/admin/matches/:matchId/complete` | Admin complete match |
| POST | `/api/admin/matches/:matchId/balls` | Admin record delivery |
| DELETE | `/api/admin/matches/:matchId/balls/last` | Admin undo last delivery |
| POST | `/api/admin/matches/:matchId/simulate-ball` | Admin trigger simulator delivery |
| POST | `/api/matches/:matchId/predictions` | Authenticated prediction |
| POST | `/api/matches/:matchId/innings/:innings/overs/:overNumber/settle` | Admin settle predictions |
| GET | `/api/leaderboard` | Leaderboard |
| GET | `/api/matches/:matchId/chat` | Read chat |
| POST | `/api/matches/:matchId/chat` | Authenticated chat message (rate limited) |
| POST | `/api/matches/:matchId/ask` | Authenticated Ask Match (rate limited) |

Realtime event names and payload contracts are specified in the implementation files under `server/src/socket` and the WebSocket implementation. Keep event/tool names from the evaluation brief unchanged; this repository documentation does not redefine them.

## Authentication and authorization

Signup/login issues a JWT. Auth middleware verifies the token and attaches the authenticated user context. Role middleware restricts administrative operations to users with the admin role. Authorization is enforced on the server, not just by frontend UI visibility. Passwords are hashed; secrets are loaded from backend environment variables.

## AI integration

Groq is called from the backend for generated commentary and contextual Ask Match. The API key remains server-side. AI outputs are probabilistic and should be treated as generated assistance; score truth is based on persisted match state. Provider errors, latency, and rate limits are operational constraints.

## Design decisions and trade-offs

| Decision | Benefit | Trade-off |
|---|---|---|
| React component UI | Reusable, maintainable feature sections | State/effect management needs care |
| TypeScript | Compile-time type checks | Type/build setup overhead |
| MongoDB + Mongoose | Flexible document models and validation | Complex relational-style reporting may require aggregation |
| REST for API operations | Familiar request/response contract | REST polling alone is less immediate |
| WebSocket realtime | Server pushes events promptly | Connection lifecycle and scale-out need management |
| Persist before broadcast | Durable state is source of truth | Event latency includes database write |
| Per-match in-process lock | Serializes work within one server instance | Does not coordinate multiple instances; distributed lock/queue needed to scale |
| Continuous synthetic simulator | Demo stays active for evaluator | Simulated outcomes are not real match data |
| AI-assisted features | Natural-language commentary/Q&A | Latency, cost, rate limits, and possible hallucinations |

## Testing and validation

Recorded final-development checks: backend Vitest **16/16 passed**, backend TypeScript build passed, frontend TypeScript/Vite production build passed, and user manually tested desktop/mobile flows. Re-run tests and builds after code changes and revise these results if they change.

## Future improvements

Distributed simulator coordination and realtime pub/sub for multiple backend instances, integration/load tests, observability, robust AI output evaluation, and operational backup/retention.
