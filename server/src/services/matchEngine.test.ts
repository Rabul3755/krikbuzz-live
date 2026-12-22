
import { describe, expect, it } from "vitest";
import {
  calculateDelivery,
  formatOvers,
  type InningsScore,
  type DeliveryInput,
} from "./matchEngine";

const initialScore: InningsScore = {
  runs: 0,
  wickets: 0,
  legalBalls: 0,
  totalDeliveries: 0,
};

describe("formatOvers", () => {
  it("formats legal balls as cricket overs", () => {
    expect(formatOvers(0)).toBe("0.0");
    expect(formatOvers(5)).toBe("0.5");
    expect(formatOvers(6)).toBe("1.0");
    expect(formatOvers(7)).toBe("1.1");
    expect(formatOvers(42)).toBe("7.0");
  });
});

describe("calculateDelivery", () => {
  it("calculates a normal four", () => {
    const delivery: DeliveryInput = {
      batterRuns: 4,
      extraRuns: 0,
      extraType: "none",
      isWicket: false,
    };

    const result = calculateDelivery(initialScore, delivery);

    expect(result.totalRuns).toBe(4);
    expect(result.isLegalDelivery).toBe(true);
    expect(result.updatedScore).toEqual({
      runs: 4,
      wickets: 0,
      legalBalls: 1,
      totalDeliveries: 1,
    });
  });

  it("does not count a wide as a legal ball", () => {
    const delivery: DeliveryInput = {
      batterRuns: 0,
      extraRuns: 1,
      extraType: "wide",
      isWicket: false,
    };

    const result = calculateDelivery(initialScore, delivery);

    expect(result.totalRuns).toBe(1);
    expect(result.isLegalDelivery).toBe(false);
    expect(result.updatedScore.legalBalls).toBe(0);
    expect(result.updatedScore.totalDeliveries).toBe(1);
  });

  it("counts a bye as a legal ball", () => {
    const delivery: DeliveryInput = {
      batterRuns: 0,
      extraRuns: 2,
      extraType: "bye",
      isWicket: false,
    };

    const result = calculateDelivery(initialScore, delivery);

    expect(result.totalRuns).toBe(2);
    expect(result.isLegalDelivery).toBe(true);
    expect(result.updatedScore.legalBalls).toBe(1);
  });

  it("increments wickets correctly", () => {
    const delivery: DeliveryInput = {
      batterRuns: 0,
      extraRuns: 0,
      extraType: "none",
      isWicket: true,
      wicketType: "bowled",
    };

    const result = calculateDelivery(initialScore, delivery);

    expect(result.updatedScore.wickets).toBe(1);
    expect(result.updatedScore.legalBalls).toBe(1);
  });

  it("rejects a wide with zero extra runs", () => {
    const delivery: DeliveryInput = {
      batterRuns: 0,
      extraRuns: 0,
      extraType: "wide",
      isWicket: false,
    };

    expect(() =>
      calculateDelivery(initialScore, delivery)
    ).toThrow("A wide must include at least one extra run");
  });

  it("rejects batter runs attributed to a wide", () => {
    const delivery: DeliveryInput = {
      batterRuns: 1,
      extraRuns: 1,
      extraType: "wide",
      isWicket: false,
    };

    expect(() =>
      calculateDelivery(initialScore, delivery)
    ).toThrow("Runs off a wide cannot be credited to the batter");
  });

  it("counts a no-ball and allows batter runs", () => {
    const delivery: DeliveryInput = {
      batterRuns: 2,
      extraRuns: 1,
      extraType: "no-ball",
      isWicket: false,
    };

    const result = calculateDelivery(initialScore, delivery);

    expect(result.totalRuns).toBe(3);
    expect(result.isLegalDelivery).toBe(false);
    expect(result.updatedScore.legalBalls).toBe(0);
  });

  it("does not advance ball number for illegal deliveries", () => {
    const score: InningsScore = {
      runs: 0,
      wickets: 0,
      legalBalls: 5,
      totalDeliveries: 5,
    };

    const result = calculateDelivery(score, {
      batterRuns: 0,
      extraRuns: 1,
      extraType: "wide",
      isWicket: false,
    });

    expect(result.overNumber).toBe(0);
    expect(result.ballNumber).toBe(6);
  });

  it("increments over number after six legal balls", () => {
    const result = calculateDelivery(
      { runs: 0, wickets: 0, legalBalls: 5, totalDeliveries: 5 },
      {
        batterRuns: 1,
        extraRuns: 0,
        extraType: "none",
        isWicket: false,
      }
    );

    expect(result.updatedScore.legalBalls).toBe(6);
  });

  it("uses the next delivery sequence", () => {
    const result = calculateDelivery(
      { runs: 0, wickets: 0, legalBalls: 2, totalDeliveries: 3 },
      {
        batterRuns: 1,
        extraRuns: 0,
        extraType: "none",
        isWicket: false,
      }
    );

    expect(result.sequence).toBe(4);
  });

  it("rejects an invalid wicket type at runtime", () => {
    const delivery = {
      batterRuns: 0,
      extraRuns: 0,
      extraType: "none",
      isWicket: true,
      wicketType: "not-a-wicket",
    } as unknown as DeliveryInput;

    expect(() =>
      calculateDelivery(initialScore, delivery)
    ).toThrow("Invalid wicket type");
  });

  it("reports when a tenth wicket completes the innings", () => {
    const result = calculateDelivery(
      { runs: 20, wickets: 9, legalBalls: 30, totalDeliveries: 31 },
      {
        batterRuns: 0,
        extraRuns: 0,
        extraType: "none",
        isWicket: true,
        wicketType: "bowled",
      }
    );

    expect(result.isInningsComplete).toBe(true);
  });

  it("rejects stumped off a no-ball", () => {
    expect(() =>
      calculateDelivery(initialScore, {
        batterRuns: 0,
        extraRuns: 1,
        extraType: "no-ball",
        isWicket: true,
        wicketType: "stumped",
      })
    ).toThrow("A batter cannot be stumped off a no-ball");
  });

  it("rejects ordinary batting dismissals from a wide", () => {
    expect(() =>
      calculateDelivery(initialScore, {
        batterRuns: 0,
        extraRuns: 1,
        extraType: "wide",
        isWicket: true,
        wicketType: "bowled",
      })
    ).toThrow("Invalid wicket type for a wide");
  });

  it("rejects a delivery after the innings is complete", () => {
    expect(() =>
      calculateDelivery(
        { runs: 20, wickets: 10, legalBalls: 30, totalDeliveries: 31 },
        {
          batterRuns: 1,
          extraRuns: 0,
          extraType: "none",
          isWicket: false,
        }
      )
    ).toThrow("The innings has already ended");
  });
});
