import { hasRole } from './board-roles.js';

describe('hasRole', () => {
  it('lets a higher role do what a lower role can', () => {
    expect(hasRole('owner', 'editor')).toBe(true);
    expect(hasRole('owner', 'viewer')).toBe(true);
    expect(hasRole('editor', 'viewer')).toBe(true);
  });

  it('accepts the exact role', () => {
    expect(hasRole('viewer', 'viewer')).toBe(true);
    expect(hasRole('editor', 'editor')).toBe(true);
  });

  it('rejects a lower role', () => {
    expect(hasRole('viewer', 'editor')).toBe(false);
    expect(hasRole('editor', 'owner')).toBe(false);
  });
});
