import { needsRebalance, rebalancedPosition } from './position.js';

describe('needsRebalance', () => {
  it('is false for well spaced positions', () => {
    expect(needsRebalance([1000, 1500, 2000])).toBe(false);
  });

  it('is true when two neighbours are too close', () => {
    expect(needsRebalance([1000, 1000.00001, 2000])).toBe(true);
  });

  it('is true when positions collide', () => {
    expect(needsRebalance([1000, 1000])).toBe(true);
  });

  it('is true when the first position is almost zero', () => {
    expect(needsRebalance([0.00001, 1000])).toBe(true);
  });
});

describe('rebalancedPosition', () => {
  it('spaces items one step apart starting from one step', () => {
    expect([0, 1, 2].map(rebalancedPosition)).toEqual([1000, 2000, 3000]);
  });
});
