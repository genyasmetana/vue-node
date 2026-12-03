export const POSITION_STEP = 1000;
export const MIN_POSITION_GAP = 0.0001;

export function positionAfter(last: number | null | undefined): number {
  return (last ?? 0) + POSITION_STEP;
}

export function needsRebalance(sortedPositions: number[]): boolean {
  return sortedPositions.some((position, i) => position - (sortedPositions[i - 1] ?? 0) < MIN_POSITION_GAP);
}

export function rebalancedPosition(index: number): number {
  return (index + 1) * POSITION_STEP;
}
