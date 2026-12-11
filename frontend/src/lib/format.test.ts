import { describe, expect, it } from 'vitest';
import { formatPrice } from './format';

describe('formatPrice', () => {
  it('formats amounts as Indian rupees', () => {
    expect(formatPrice(1499)).toBe('₹1,499');
    expect(formatPrice(49.99)).toBe('₹49.99');
    expect(formatPrice(150000)).toBe('₹1,50,000');
  });

  it('shows free events as "Free"', () => {
    expect(formatPrice(0)).toBe('Free');
  });
});
