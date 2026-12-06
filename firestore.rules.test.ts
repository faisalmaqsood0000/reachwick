/**
 * Phase 0 Security Specification Test Suite for ReachWick Firestore Rules.
 * Verifies all "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenSecurityCases: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Project Creation',
    collectionPath: '/projects/hack-1',
    operation: 'create',
    auth: null,
    payload: { title: 'Injected', status: 'published' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoofing',
    collectionPath: '/projects/spoof-1',
    operation: 'create',
    auth: { uid: 'spoof-uid', email: 'faisalmaqsood0000@gmail.com', email_verified: false },
    payload: { title: 'Spoofed Project', status: 'published' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Non-Allowlisted Google User Blog Write',
    collectionPath: '/blogPosts/outsider-post',
    operation: 'create',
    auth: { uid: 'outsider-uid', email: 'outsider@example.com', email_verified: true },
    payload: { title: 'Unauthorized Post', status: 'published' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Draft Project Leak via Public Read',
    collectionPath: '/projects/draft-case-study',
    operation: 'get',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Field Injection on Project Create',
    collectionPath: '/projects/proj-shadow',
    operation: 'create',
    auth: { uid: 'owner-uid', email: 'faisalmaqsood0000@gmail.com', email_verified: true },
    payload: { title: 'Shadow Test', isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Author UID Spoofing on Blog Create',
    collectionPath: '/blogPosts/blog-spoof',
    operation: 'create',
    auth: { uid: 'owner-uid', email: 'faisalmaqsood0000@gmail.com', email_verified: true },
    payload: { title: 'UID Spoof', authorUid: 'different-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Backdated Client Timestamp Forgery on Enquiry',
    collectionPath: '/enquiries/enq-backdate',
    operation: 'create',
    auth: null,
    payload: { name: 'Jane Doe', email: 'jane@example.com', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Enquiry Status Pre-Qualification on Public Create',
    collectionPath: '/enquiries/enq-qual',
    operation: 'create',
    auth: null,
    payload: {
      name: 'Jane Doe',
      email: 'jane@example.com',
      status: 'qualified',
      adminNotes: 'Bypassed triage',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Enquiry PII Scraping by Non-Admin',
    collectionPath: '/enquiries',
    operation: 'list',
    auth: { uid: 'outsider-uid', email: 'outsider@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Self-Privilege Escalation into allowedAdmins',
    collectionPath: '/allowedAdmins/outsider_example_com',
    operation: 'create',
    auth: { uid: 'outsider-uid', email: 'outsider@example.com', email_verified: true },
    payload: { email: 'outsider@example.com', name: 'Outsider', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Path ID Poisoning with Oversized ID',
    collectionPath: `/projects/${'a'.repeat(160)}`,
    operation: 'create',
    auth: { uid: 'owner-uid', email: 'faisalmaqsood0000@gmail.com', email_verified: true },
    payload: { title: 'Oversized Doc ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Immutable Field Tampering & Array Overflow on Project Update',
    collectionPath: '/projects/proj-1',
    operation: 'update',
    auth: { uid: 'owner-uid', email: 'faisalmaqsood0000@gmail.com', email_verified: true },
    payload: { authorUid: 'tampered', results: Array.from({ length: 20 }, (_, i) => `Metric ${i}`) },
    expected: 'PERMISSION_DENIED',
  },
];
