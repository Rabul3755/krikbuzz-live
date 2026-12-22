
import type {
  ExtraType,
  WicketType,
} from "../models/ball.model";

export interface InningsScore {
  runs: number;
  wickets: number;
  legalBalls: number;
  totalDeliveries: number;
}

export interface DeliveryInput {
  batterRuns: number;
  extraRuns: number;
  extraType: ExtraType;
  isWicket: boolean;
  wicketType?: WicketType;
}

export interface DeliveryResult {
  batterRuns: number;
  extraRuns: number;
  totalRuns: number;
  isLegalDelivery: boolean;
  isWicket: boolean;
  wicketType?: WicketType;
  sequence: number;
  overNumber: number;
  ballNumber: number;
  isInningsComplete: boolean;
  updatedScore: InningsScore;
}

export const formatOvers = (legalBalls: number): string => {
  if (!Number.isInteger(legalBalls) || legalBalls < 0) {
    throw new Error("legalBalls must be a non-negative integer");
  }

  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;

  return `${overs}.${balls}`;
};

export const calculateDelivery = (
  currentScore: InningsScore,
  delivery: DeliveryInput
): DeliveryResult => {
  const {
    batterRuns,
    extraRuns,
    extraType,
    isWicket,
    wicketType,
  } = delivery;

  if (
    typeof batterRuns !== "number" ||
    typeof extraRuns !== "number" ||
    typeof isWicket !== "boolean"
  ) {
    throw new Error("Invalid delivery value");
  }

  // Validate the current scoreboard.
  if (
    !Number.isInteger(currentScore.runs) ||
    currentScore.runs < 0 ||
    !Number.isInteger(currentScore.wickets) ||
    currentScore.wickets < 0 ||
    currentScore.wickets > 10 ||
    !Number.isInteger(currentScore.legalBalls) ||
    currentScore.legalBalls < 0 ||
    !Number.isInteger(currentScore.totalDeliveries) ||
    currentScore.totalDeliveries < currentScore.legalBalls
  ) {
    throw new Error("Invalid current innings score");
  }

  if (currentScore.wickets >= 10) {
    throw new Error("The innings has already ended");
  }

  // Validate delivery runs.
  if (
    !Number.isInteger(batterRuns) ||
    batterRuns < 0 ||
    !Number.isInteger(extraRuns) ||
    extraRuns < 0
  ) {
    throw new Error("Runs must be non-negative integers");
  }

  // Validate extra type.
  const validExtraTypes: ExtraType[] = [
    "none",
    "wide",
    "no-ball",
    "bye",
    "leg-bye",
  ];

  if (!validExtraTypes.includes(extraType)) {
    throw new Error("Invalid extra type");
  }

  if (extraType === "wide" && batterRuns !== 0) {
    throw new Error("Runs off a wide cannot be credited to the batter");
  }

  if (extraType === "wide" && extraRuns < 1) {
    throw new Error("A wide must include at least one extra run");
  }

  if (extraType === "no-ball" && extraRuns < 1) {
    throw new Error("A no-ball must include at least one extra run");
  }

  if (extraType === "none" && extraRuns !== 0) {
    throw new Error("Extra runs require an extra type");
  }

  if (
    (extraType === "bye" || extraType === "leg-bye") &&
    batterRuns !== 0
  ) {
    throw new Error("Byes and leg-byes cannot be batter runs");
  }

  // Wide and no-ball are not legal deliveries.
  const isLegalDelivery =
    extraType !== "wide" && extraType !== "no-ball";

  // Validate wicket data.
  const validWicketTypes: WicketType[] = [
    "bowled",
    "caught",
    "lbw",
    "run-out",
    "stumped",
    "hit-wicket",
    "other",
  ];

  if (wicketType !== undefined && !validWicketTypes.includes(wicketType)) {
    throw new Error("Invalid wicket type");
  }

  if (isWicket && !wicketType) {
    throw new Error("A wicket type is required for a wicket");
  }

  if (!isWicket && wicketType) {
    throw new Error("Wicket type cannot be provided without a wicket");
  }

  if (
    isWicket &&
    extraType === "wide" &&
    wicketType !== "run-out" &&
    wicketType !== "stumped" &&
    wicketType !== "other"
  ) {
    throw new Error("Invalid wicket type for a wide");
  }

  if (
    isWicket &&
    extraType === "no-ball" &&
    wicketType === "stumped"
  ) {
    throw new Error("A batter cannot be stumped off a no-ball");
  }

  const totalRuns = batterRuns + extraRuns;

  const nextLegalBalls =
    currentScore.legalBalls + (isLegalDelivery ? 1 : 0);

  const updatedScore: InningsScore = {
    runs: currentScore.runs + totalRuns,
    wickets: currentScore.wickets + (isWicket ? 1 : 0),
    legalBalls: nextLegalBalls,
    totalDeliveries: currentScore.totalDeliveries + 1,
  };

  if (updatedScore.wickets > 10) {
    throw new Error("An innings cannot have more than 10 wickets");
  }

  return {
    batterRuns,
    extraRuns,
    totalRuns,
    isLegalDelivery,
    isWicket,
    wicketType,
    sequence: currentScore.totalDeliveries + 1,
    overNumber: Math.floor(currentScore.legalBalls / 6),
    ballNumber: (currentScore.legalBalls % 6) + 1,
    isInningsComplete: updatedScore.wickets >= 10,
    updatedScore,
  };
};
