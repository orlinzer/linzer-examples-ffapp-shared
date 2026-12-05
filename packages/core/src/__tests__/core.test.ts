import { describe, expect, it } from 'vitest';
import {
  createConsentStore,
  createFfappI18n,
  enMessages,
  formatCurrency,
  formatDistance,
  getDirection,
  heMessages,
} from '../index';

describe('@ffapp/core', () => {
  it('defaults non-essential consent switches to false (NFR-PRV-001)', () => {
    const store = createConsentStore();
    const state = store.getState();
    expect(state.essential).toBe(true);
    expect(state.analytics).toBe(false);
    expect(state.replay).toBe(false);
    expect(state.advertising).toBe(false);

    state.acceptAll();
    expect(store.getState().analytics).toBe(true);
    state.rejectNonEssential();
    expect(store.getState().analytics).toBe(false);
    expect(store.getState().essential).toBe(true);
  });

  it('maintains 100% key parity between en (LTR) and he (RTL) bundles', () => {
    expect(Object.keys(enMessages)).toEqual(Object.keys(heMessages));
    expect(Object.keys(enMessages.common)).toEqual(Object.keys(heMessages.common));
    expect(Object.keys(enMessages.status)).toEqual(Object.keys(heMessages.status));
    expect(getDirection('en')).toBe('ltr');
    expect(getDirection('he')).toBe('rtl');

    const i18n = createFfappI18n('he');
    expect(i18n.t('common.brand')).toBe(heMessages.common.brand);
  });

  it('formats currency and distance independently of UI locale', () => {
    expect(
      formatDistance(5000, {
        locale: 'en',
        timezone: 'UTC',
        clock: '24h',
        unit_system: 'metric',
        currency: 'USD',
      }),
    ).toBe('5 km');

    expect(
      formatDistance(1609.344, {
        locale: 'en',
        timezone: 'UTC',
        clock: '12h',
        unit_system: 'imperial',
        currency: 'USD',
      }),
    ).toBe('1 mi');

    expect(
      formatCurrency(29, {
        locale: 'en',
        timezone: 'UTC',
        clock: '24h',
        unit_system: 'metric',
        currency: 'USD',
      }),
    ).toContain('29');
  });
});
