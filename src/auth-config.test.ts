import { describe, expect, it } from 'vitest';
import { loginDestination } from './auth-config';

describe('login redirects', () => {
  it('preserves the originally requested activity', () => {
    expect(loginDestination({ returnTo: '/activities/average-speed?view=task#main' })).toBe('/activities/average-speed?view=task#main');
  });
  it.each([null, {}, { returnTo: '/login' }, { returnTo: '/login/?next=1' }, { returnTo: 'https://example.com' },
    { returnTo: '//example.com' }, { returnTo: '/\\example.com' }, { returnTo: '/\nexample.com' }])('returns home for invalid destinations', state => {
    expect(loginDestination(state)).toBe('/');
  });
});

