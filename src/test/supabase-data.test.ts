import { describe, expect, it } from 'vitest';
import { defaultProfileForGuest, mapProfile } from '../lib/supabase-data';
import type { ProfileRow } from '../lib/database.types';

const profile: ProfileRow = {
  id: 'auth-user-id',
  full_name: 'Maya Rao',
  email: 'maya@kietgroup.com',
  role: 'student',
  department: 'Computer Science',
  identifier: 'KIET-24CS001',
  initials: '',
  avatar_gradient: 'from-cyan-400 via-indigo-500 to-violet-600',
  created_at: '2026-12-20T00:00:00.000Z',
  updated_at: '2026-12-20T00:00:00.000Z',
};

describe('Supabase profile adapters', () => {
  it('maps database profile fields and derives missing initials', () => {
    expect(mapProfile(profile)).toMatchObject({
      id: 'auth-user-id',
      name: 'Maya Rao',
      email: 'maya@kietgroup.com',
      role: 'student',
      department: 'Computer Science',
      identifier: 'KIET-24CS001',
      initials: 'MR',
    });
  });

  it('creates a safe guest profile for anonymous Auth sessions', () => {
    expect(defaultProfileForGuest('guest-id', '')).toMatchObject({
      id: 'guest-id',
      name: 'Campus Visitor',
      email: '',
      role: 'guest',
      identifier: 'GUEST-PASS',
      initials: 'CV',
    });
  });
});
