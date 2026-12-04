import { describe, expect, it } from 'vitest';
import { parseCookies } from './cookies.js';

describe('parseCookies', () => {
  it('parses a cookie header', () => {
    expect(parseCookies('a=1; access_token=abc.def; b=hello%20world')).toEqual({
      a: '1',
      access_token: 'abc.def',
      b: 'hello world',
    });
  });

  it('handles a missing header and malformed parts', () => {
    expect(parseCookies(undefined)).toEqual({});
    expect(parseCookies('broken; x=%E0%A4%A')).toEqual({ x: '%E0%A4%A' });
  });
});
