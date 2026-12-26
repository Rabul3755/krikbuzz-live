
export interface ScoreUpdate {
  matchId: string;
  title: string;
  teamA: string;
  teamB: string;
  status: "upcoming" | "live" | "completed";
  currentInnings: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  totalDeliveries: number;
}

export interface StatusUpdate {
  matchId: string;
  status: "upcoming" | "live" | "completed";
}

export interface BallUpdate {
  _id: string;
  matchId: string;
  sequence: number;
  innings: number;
  overNumber: number;
  ballNumber: number;
  batter: string;
  bowler: string;
  batterRuns: number;
  extraRuns: number;
  extraType: "none" | "wide" | "no-ball" | "bye" | "leg-bye";
  totalRuns: number;
  isWicket: boolean;
  wicketType?: string;
  isLegalDelivery: boolean;
}

export interface ChatMessageUpdate {
  _id: string;
  matchId: string;
  userId: string;
  username: string;
  message: string;
  createdAt: string;
}

export interface CommentaryUpdate {
  matchId: string;
  sequence: number;
  innings: number;
  overNumber: number;
  ballNumber: number;
  commentary: string;
}

export interface ServerToClientEvents {
  "match:joined": (payload: { matchId: string; message: string }) => void;
  "match:error": (payload: { message: string }) => void;
  "match:scoreUpdate": (payload: ScoreUpdate) => void;
  "match:statusUpdate": (payload: StatusUpdate) => void;
  "match:ballUpdate": (payload: BallUpdate) => void;
  "match:commentaryUpdate": (payload: CommentaryUpdate) => void;
  "chat:newMessage": (payload: ChatMessageUpdate) => void;
}

export interface ClientToServerEvents {
  "match:join": (matchId: string) => void;
  "match:leave": (matchId: string) => void;
}
