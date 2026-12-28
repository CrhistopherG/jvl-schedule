export type Result = {
  home_points: number[];
  away_points: number[];
  forfeit: "home" | "away" | "both" | null;
};

const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0);

const differenceBonus = (difference: number) =>
  Math.min(Math.floor(difference / 5) * 0.5, 3);

export function scoreMatch({ home_points, away_points, forfeit }: Result) {
  if (forfeit === "both") {
    return {
      winner: null,
      sets: { home: 0, away: 0 },
      points: { home: 0, away: 0 },
      difference: 0,
    };
  }
  if (forfeit) {
    const homeWins = forfeit === "away";
    return {
      winner: homeWins ? "home" : "away",
      sets: { home: homeWins ? 2 : 0, away: homeWins ? 0 : 2 },
      points: { home: homeWins ? 3 : 0, away: homeWins ? 0 : 3 },
      difference: homeWins ? 20 : -20,
    };
  }

  const homeSets = home_points.filter(
    (points, index) => points > away_points[index],
  ).length;
  const sets = { home: homeSets, away: home_points.length - homeSets };
  const difference = sum(home_points) - sum(away_points);
  const winner = sets.home > sets.away ? "home" : "away";
  const winnerDifference = winner === "home" ? difference : -difference;

  const points = { home: sets.home * 0.5, away: sets.away * 0.5 };
  points[winner] += 2 + differenceBonus(Math.max(winnerDifference, 0));
  if (home_points.length === 2) points[winner] += 1;

  return { winner, sets, points, difference };
}

export function resultLabel(result: Result) {
  if (result.forfeit === "both") return "Double forfeit";
  const { sets } = scoreMatch(result);
  return `${result.forfeit ? "Forfeit" : "Final"} ${sets.home}–${sets.away}`;
}
