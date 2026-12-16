export function clockRoundScore(elapsedSeconds) {
  const seconds = Math.max(0, Number(elapsedSeconds) || 0);
  const speedBonus = Math.max(0, 100 - Math.round(seconds * 10));
  return 100 + speedBonus;
}

export function clockFinalScore(roundScores) {
  return roundScores.reduce((total, score) => total + Math.max(0, Number(score) || 0), 0);
}
