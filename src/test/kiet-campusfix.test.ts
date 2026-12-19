import { describe, expect, it } from 'vitest';
import { DEMO_USERS, SEED_LOST_FOUND, SEED_TICKETS } from '../data/seed';
import { getSlaStatus, slaHoursForPriority } from '../utils/format';
import { findMatchSuggestions } from '../utils/matching';
import { STORAGE_KEYS } from '../utils/storage';

describe('KIET CampusFix branding & storage', () => {
  it('uses KIET-specific localStorage keys', () => {
    expect(STORAGE_KEYS.STATE).toBe('kiet-campusfix-state-v1');
    expect(STORAGE_KEYS.THEME).toBe('kiet-campusfix-theme');
  });

  it('configures KIET demo personas with @kietgroup.com emails', () => {
    expect(DEMO_USERS.student.email).toMatch(/@kietgroup\.com$/);
    expect(DEMO_USERS.faculty.email).toMatch(/@kietgroup\.com$/);
    expect(DEMO_USERS.guest.email).toMatch(/@kietgroup\.com$/);
    expect(DEMO_USERS.student.identifier).toMatch(/^KIET-/);
  });
});

describe('SLA helpers', () => {
  it('returns expected SLA hours per priority', () => {
    expect(slaHoursForPriority('Critical')).toBe(4);
    expect(slaHoursForPriority('High')).toBe(12);
    expect(slaHoursForPriority('Medium')).toBe(24);
    expect(slaHoursForPriority('Low')).toBe(48);
  });

  it('flags an overdue active ticket correctly', () => {
    const base = SEED_TICKETS[0];
    if (!base) throw new Error('Seed ticket missing');
    const overdue = {
      ...base,
      status: 'Open' as const,
      resolvedAt: null,
      slaDueAt: new Date(Date.now() - 3 * 36e5).toISOString(),
    };
    const result = getSlaStatus(overdue);
    expect(result.health).toBe('overdue');
    expect(result.label).toContain('Overdue');
  });

  it('marks a ticket resolved before deadline as SLA met', () => {
    const base = SEED_TICKETS[0];
    if (!base) throw new Error('Seed ticket missing');
    const resolved = {
      ...base,
      status: 'Resolved' as const,
      slaDueAt: new Date(Date.now() + 2 * 36e5).toISOString(),
      resolvedAt: new Date(Date.now() - 1 * 36e5).toISOString(),
    };
    const result = getSlaStatus(resolved);
    expect(result.health).toBe('met');
    expect(result.label).toBe('SLA Met');
  });
});

describe('Lost & Found smart match scorer', () => {
  it('matches the seeded lost MacBook charger with the found Apple charger', () => {
    const lostCharger = SEED_LOST_FOUND.find((item) => item.id === 'LF-201');
    if (!lostCharger) throw new Error('LF-201 seed item missing');
    const matches = findMatchSuggestions(lostCharger, SEED_LOST_FOUND);
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0]?.item.id).toBe('LF-202');
    expect(matches[0]?.score).toBeGreaterThanOrEqual(70);
  });
});
