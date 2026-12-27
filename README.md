# KrikBuzz Live 🏏

A full-stack real-time cricket match centre with AI-powered commentary, match predictions, fan chat, and interactive match insights.

## Features

- User registration and login with JWT authentication
- Live cricket scoreboard
- Real-time ball-by-ball updates using WebSockets
- Automated demo match simulator
- AI-generated ball commentary
- Ask the Match — AI-powered cricket Q&A
- Match predictions and leaderboard
- Fan chat with moderation and rate limiting
- Admin functionality to create, start, and complete matches
- Responsive mobile-first UI

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- Socket.IO Client
- WebSocket Client

### Backend

- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- JWT Authentication
- bcrypt
- Socket.IO
- WebSocket (`ws`)
- Groq LLM API

### Testing

- Vitest

## Architecture

The React frontend communicates with the Express backend through REST APIs for authentication, match management, predictions, chat, and AI questions.

The backend stores application data in MongoDB. The live match simulator generates cricket deliveries, which are validated by the match engine, persisted, and broadcast to connected clients through real-time communication.

AI-powered features use an LLM API through the backend, keeping API credentials private.

## Local Setup

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account or local MongoDB
- AI provider API key

### 1. Clone the repository

```bash
git clone https://github.com/Rabul3755/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Install backend dependencies

```bash
cd server
npm install
```

Configure the backend `.env` file using the variables and format provided in `server/.env.example`.

### 3. Start the backend

```bash
npm run dev
```

### 4. Install frontend dependencies

Open another terminal:

```bash
cd client
npm install
```

Configure `client/.env` according to `client/.env.example`.

### 5. Start the frontend

```bash
npm run dev
```

Open the frontend URL provided by Vite, typically `http://localhost:5173`.

## Production Build

Backend:

```bash
cd server
npm run build
```

Frontend:

```bash
cd client
npm run build
```

## Demo

The project includes a continuously running demo match simulator that generates deliveries for demonstrating live match functionality.

## Security

- Password hashing
- JWT-protected routes
- Role-based access control for admin features
- Backend-only AI API credentials
- Chat rate limiting and moderation

## Author

Rahul Bandgar

