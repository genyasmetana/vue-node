const POSITION_STEP = 1000;

export function positionBetween(before?: number, after?: number): number {
  if (before === undefined && after === undefined) {
    return POSITION_STEP;
  }
  if (before === undefined) {
    return after! / 2;
  }
  if (after === undefined) {
    return before + POSITION_STEP;
  }
  return (before + after) / 2;
}

export function positionAt(items: { position: number }[], index: number): number {
  return positionBetween(items[index - 1]?.position, items[index]?.position);
}
