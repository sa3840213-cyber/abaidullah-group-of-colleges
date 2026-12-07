/**
 * Phase 0 Payload-First Security TDD specification for AbaidUllah Group of Colleges.
 * Documents the 12 adversarial payloads verified against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'anonymous' | 'non-admin' | 'unverified-admin-email';
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    collection: 'settings/college',
    operation: 'update',
    actor: 'anonymous',
    payload: { phone: '+92 300 0000000' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    collection: 'notices/n1',
    operation: 'create',
    actor: 'non-admin',
    payload: { title: 'Fake Notice', date: '2026-12-01', category: 'General', summary: 'x', content: 'y', isPinned: false },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    collection: 'programs/p1',
    operation: 'create',
    actor: 'unverified-admin-email',
    payload: { title: 'Fake Program', code: 'FP', duration: '2 Years', eligibility: 'Matric', description: 'Desc', order: 1 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    collection: 'inquiries',
    operation: 'list',
    actor: 'anonymous',
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    collection: 'inquiries/inq1',
    operation: 'get',
    actor: 'non-admin',
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    collection: 'inquiries/inq2',
    operation: 'create',
    actor: 'anonymous',
    payload: { type: 'admission', studentName: 'Test', phone: '+923001234567', status: 'read' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    collection: 'inquiries/inq3',
    operation: 'create',
    actor: 'anonymous',
    payload: { type: 'admission', studentName: 'Test', phone: '+923001234567', status: 'unread', createdAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    collection: 'inquiries/inq4',
    operation: 'create',
    actor: 'anonymous',
    payload: { type: 'contact', studentName: 'Test', phone: '+923001234567', status: 'unread', isAdmin: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    collection: `notices/${'a'.repeat(130)}`,
    operation: 'create',
    actor: 'non-admin',
    payload: { title: 'Long ID' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    collection: 'notices/n2',
    operation: 'create',
    actor: 'non-admin',
    payload: { title: 'Oversized', content: 'x'.repeat(5000) },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    collection: 'settings/college',
    operation: 'update',
    actor: 'non-admin',
    payload: { facilities: Array.from({ length: 15 }, (_, i) => ({ title: `F${i}`, description: 'D' })) },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    collection: 'admins/attackerUid',
    operation: 'create',
    actor: 'non-admin',
    payload: { email: 'attacker@example.com', role: 'admin' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
