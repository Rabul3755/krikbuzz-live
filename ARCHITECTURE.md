# KrikBuzz Live — Architecture

## 1. System overview

KrikBuzz Live uses a React/TypeScript browser client, an Express/TypeScript API server, MongoDB persistence, realtime connections for match events, and a backend AI provider integration.

```mermaid
flowchart TD
    FanAdmin["Fan / Admin browser"]
    UI["React + TypeScript + Vite UI"]
    REST["Express REST API"]
    Auth["JWT authentication + role authorization"]
    Services["Backend services<br/>match engine · predictions · chat · AI"]
    DB[("MongoDB Atlas<br/>users · matches · balls · predictions · chat")]
    Simulator["Demo ball simulator<br/>~1 delivery / 3 seconds"]
    Realtime["WebSocket / Socket.IO hub"]
    AI["Groq API<br/>commentary and Ask Match"]
    UI --> REST
    UI <-->|"live events / reconnect replay"| Realtime
    REST --> Auth --> Services
    Services <--> DB
    Simulator --> Services
    Services --> Realtime
    Services <--> AI
```

### Main responsibilities

- **Frontend (`client/`)**: renders the match centre, handles forms and user interactions, calls REST APIs, and consumes realtime updates.
- **Backend (`server/`)**: validates requests, enforces auth/roles, applies scoring and prediction rules, persists data, moderates chat, calls the AI provider, and emits realtime events.
- **MongoDB**: stores durable application state. The browser is not the source of truth for score calculation.
- **Realtime hub**: fans out ball and score events to clients watching the corresponding match.
- **Simulator**: creates the continuous demo stream to make the deployed experience testable.

## 2. Live delivery lifecycle

```mermaid
sequenceDiagram
    participant Sim as Ball simulator
    participant Svc as Match/scoring service
    participant DB as MongoDB
    participant Hub as Realtime hub
    participant Client as Browser client

    Sim->>Svc: Generate next delivery input
    Svc->>Svc: Acquire per-match in-process lock
    Svc->>DB: Start transaction; read match and calculate delivery
    Svc->>DB: Persist ball and updated match state
    DB-->>Svc: Transaction committed
    Svc->>Hub: Publish delivery/score event with sequence
    Hub-->>Client: Broadcast to match subscribers
    Client->>Client: Update scoreboard and ball feed
```

The implementation uses legal-ball count for over progression. Extras such as wides and no-balls are handled as non-legal deliveries according to the scoring engine rules. The delivery sequence is kept cumulative across innings to support event ordering and replay.

A reconnecting client can provide its last observed sequence to recover missed events, subject to the server's replay implementation and retained database records.

## 3. Data model

The following summarizes the principal model responsibilities. Use the model source files as the exact field-level authority.

### User

- Username and email identity
- Hashed password (excluded from ordinary query selection where configured)
- Role such as `user` or `admin`
- Points used for prediction/leaderboard scoring

### Match

- Match title and team names
- Status: `upcoming`, `live`, or `completed`
- Current innings
- Current runs, wickets, and legal-ball count
- Cumulative delivery count/sequence
- Innings context such as first-innings runs, target, maximum overs, and result

### Ball

- Match reference and innings
- Sequence and over/ball identifiers
- Batter and bowler labels
- Batter runs, extras, extra type, total runs
- Wicket flag/type
- Legal-delivery flag

### Prediction

- User reference and match reference
- Prediction category/selection and submitted context
- Settlement status/result and points awarded (specific schema fields are defined in the model)
- Settlement logic uses match/ball state and should avoid awarding the same prediction twice

### Chat

- Match/user association where applicable
- Message body and metadata
- Moderation outcome and timestamps (as implemented in the schema)

Relationships are represented through MongoDB ObjectId references where appropriate. A match has many ball documents; users can submit predictions and chat messages associated with matches.

## 4. API and realtime contract

The project exposes API route families for:

- Signup, login, and profile/authenticated user data
- Match listing and match details
- Admin match create, start, and complete operations
- Predictions and prediction settlement
- Leaderboard
- Fan chat
- Ask Match

Required endpoint paths, HTTP methods, and tool/event names from the evaluation brief are a compatibility contract. Preserve their spelling and casing exactly. Before final submission, complete the route/event inventory directly from the task brief and server route files; do not derive or rename names from this summary.

Realtime event families include match join/leave, score/status/ball updates, and replay/reconnect messaging. Exact event names and payload fields are defined in the server socket/WebSocket implementation.

## 5. Authentication and authorization

1. A user signs up or logs in through the auth API.
2. The server validates credentials and issues a JWT.
3. The frontend sends the token to protected endpoints using the configured authorization mechanism.
4. Authentication middleware verifies token validity and resolves the user.
5. Authorization middleware checks the user's role for admin-only operations.

Authentication answers “who is the user?”; authorization answers “is this user permitted to perform this operation?”. Admin permissions are enforced server-side, not only by hiding UI controls.

## 6. AI integration

AI capabilities include generated ball commentary and contextual Ask Match responses. The backend constructs requests using match context and calls the configured AI provider (Groq, according to the project environment setup). Provider credentials are held in server environment variables.

The app should gracefully handle provider failures, timeouts, or rate limits through the implemented error/fallback behavior. AI output is probabilistic and should be presented as generated commentary/assistance, not as authoritative official match data. Match score data remains based on persisted server-side scoring state.

## 7. Trade-offs and design decisions

| Decision | Rationale | Trade-off / limitation |
|---|---|---|
| React component-based UI | Reusable match centre sections and manageable UI state | Requires careful state/effect cleanup to avoid stale data or layout shifts |
| TypeScript | Better type checking across frontend/backend | Adds type definitions and build configuration |
| MongoDB + Mongoose | Flexible match, delivery, prediction, and chat records with schema validation | Relational reporting and complex joins may require aggregation or denormalization |
| REST for commands/queries | Familiar API contract and straightforward auth/validation | Repeated polling alone would add latency and request overhead |
| WebSockets for live events | Server pushes score updates to connected viewers | Connection lifecycle, replay, and scaling need additional operational handling |
| Persist delivery before broadcast | Database remains the durable source of truth | Update latency includes persistence time |
| Transactional score/delivery update | Helps keep a ball record and match totals consistent | Transactions require a MongoDB deployment that supports them and have extra overhead |
| In-process per-match lock | Serializes simulator operations within one server process | Does not coordinate multiple server instances; distributed coordination would be needed at scale |
| Continuous demo simulator | Keeps the public demo visibly active | Synthetic outcomes are for demonstration, not real-world match data |
| AI commentary and Q&A | Adds natural-language engagement | Provider latency, cost, rate limits, and hallucinations; fallback and context controls are needed |
| Vercel + Render + Atlas | Fast deployment and managed services | Cold starts/hosting limits and external service dependency can affect availability |

## 8. Testing and validation

- Scoring engine unit tests are run with Vitest.
- Backend TypeScript production build and frontend TypeScript/Vite production build are part of final checks.
- Manual validation covers signup/login, admin match lifecycle, live scoreboard updates, predictions/leaderboard, fan chat, AI Q&A, and mobile layout.

Latest recorded project check: 16 backend tests passed; both production builds passed. Re-run after any final documentation or code change and record the actual result.

## 9. Scaling and future improvements

- Use a distributed lock or queue/leader election for simulator coordination across multiple backend instances.
- Scale realtime fanout with a shared adapter/pub-sub layer.
- Add metrics, structured logs, tracing, and alerting.
- Add more integration/load tests and stronger API contract tests.
- Improve AI cost/latency controls, prompt evaluation, and output moderation.
- Add operational recovery and backup/retention policies.
