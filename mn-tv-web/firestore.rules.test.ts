/**
 * Payload-First Security Specification Test Suite for MN TV Firestore Rules.
 * Verifies that all 12 Dirty Dozen adversarial payloads violate the ruleset invariants.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: { uid: string; emailVerified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Cross-tenant read of another user config',
    operation: 'get',
    path: '/users/userA',
    actor: { uid: 'userB', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Identity spoofing via mismatched ownerId on create',
    operation: 'create',
    path: '/users/userA',
    actor: { uid: 'userA', emailVerified: true },
    payload: { ownerId: 'userB', launcherStyle: 'MN TV Cinema' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Shadow/ghost field injection (isAdmin)',
    operation: 'create',
    path: '/users/userA',
    actor: { uid: 'userA', emailVerified: true },
    payload: { ownerId: 'userA', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Unverified email account write attempt',
    operation: 'create',
    path: '/users/userA',
    actor: { uid: 'userA', emailVerified: false },
    payload: { ownerId: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Path ID poisoning with invalid characters',
    operation: 'create',
    path: '/users/userA/profiles/bad$id..hack',
    actor: { uid: 'userA', emailVerified: true },
    payload: { ownerId: 'userA', name: 'Main' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Array size exhaustion on pinnedAppIds (> 12)',
    operation: 'update',
    path: '/users/userA',
    actor: { uid: 'userA', emailVerified: true },
    payload: { pinnedAppIds: Array.from({ length: 15 }, (_, i) => `app-${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Invalid enum injection on launcherStyle',
    operation: 'update',
    path: '/users/userA',
    actor: { uid: 'userA', emailVerified: true },
    payload: { launcherStyle: 'InjectedStyle' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Immutable ownerId / createdAt mutation on update',
    operation: 'update',
    path: '/users/userA',
    actor: { uid: 'userA', emailVerified: true },
    payload: { ownerId: 'userC', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Client-forged timestamp instead of server request.time',
    operation: 'create',
    path: '/users/userA/profiles/main',
    actor: { uid: 'userA', emailVerified: true },
    payload: { ownerId: 'userA', name: 'Alex', createdAt: '2000-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Orphaned subcollection profile write without existing parent user doc',
    operation: 'create',
    path: '/users/userNoParent/profiles/main',
    actor: { uid: 'userNoParent', emailVerified: true },
    payload: { ownerId: 'userNoParent', name: 'Orphan' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Value poisoning on profile name (> 40 chars)',
    operation: 'update',
    path: '/users/userA/profiles/main',
    actor: { uid: 'userA', emailVerified: true },
    payload: { name: 'X'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Cross-tenant collection list query on household profiles',
    operation: 'list',
    path: '/users/userA/profiles',
    actor: { uid: 'userB', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
];
