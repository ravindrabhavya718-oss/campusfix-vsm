export { default as heroCampusBg } from './backgrounds/hero-campus-bg.png';
export { default as studentPortalBg } from './backgrounds/student-portal-bg.png';
export { default as facultyPortalBg } from './backgrounds/faculty-portal-bg.png';
export { default as lostFoundBg } from './backgrounds/lost-found-bg.png';
export { default as authMeshBg } from './backgrounds/auth-mesh-bg.png';

import heroCampusBg from './backgrounds/hero-campus-bg.png';
import studentPortalBg from './backgrounds/student-portal-bg.png';
import facultyPortalBg from './backgrounds/faculty-portal-bg.png';
import lostFoundBg from './backgrounds/lost-found-bg.png';
import authMeshBg from './backgrounds/auth-mesh-bg.png';

export type BackgroundVariant = 'hero' | 'student' | 'faculty' | 'lost-found' | 'auth';

export const BACKGROUND_ASSETS: Record<BackgroundVariant, string> = {
  hero: heroCampusBg,
  student: studentPortalBg,
  faculty: facultyPortalBg,
  'lost-found': lostFoundBg,
  auth: authMeshBg,
};
