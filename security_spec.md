# ReachWick Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Admin Allowlist**: Only users authenticated via Google with `email_verified == true` whose lowercase email is either the bootstrapped owner (`faisalmaqsood0000@gmail.com`) or exists in `/allowedAdmins/{normalizedEmailKey}` may create, update, or delete Projects, Blog Posts, Media Assets, Team Allowlist entries, or read/manage Enquiries.
2. **Draft Confidentiality**: Unauthenticated visitors and non-admin signed-in users may ONLY `get` or `list` `/projects/{projectId}` and `/blogPosts/{postId}` documents where `resource.data.status == 'published'`. Drafts are strictly unreadable to non-admins.
3. **Public Lead Submission Isolation**: Anyone may create a new `/enquiries/{enquiryId}` document ONLY when `status == 'new'`, `adminNotes == ''`, all string/size constraints hold, and `createdAt == request.time && updatedAt == request.time`. Public users can NEVER `get`, `list`, `update`, or `delete` any enquiry.
4. **Temporal & Ownership Immutability**: `createdAt`, `authorUid`, and `createdByUid` must equal `request.time` / `request.auth.uid` on create and remain strictly immutable on update. Every update requires `updatedAt == request.time`.
5. **PII Isolation**: `/users/{userId}` documents contain user email/profile PII and may only be read or written by `request.auth.uid == userId` (with `email_verified == true`) or an approved admin. No user can self-assign admin privileges or shadow fields.
6. **ID & Resource Exhaustion Guards**: Every single-document operation validates `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars). Every string enforces `.size()` bounds and every array enforces `.size() <= MAX` plus first-element type validation.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Project Creation**: Unauthenticated client attempts `create` on `/projects/hack-1`. Must return `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoofing**: Signed-in user with `email: "faisalmaqsood0000@gmail.com"` and `email_verified: false` attempts `create` on `/projects/spoof-1`. Must return `PERMISSION_DENIED`.
3. **Non-Allowlisted Google User Write**: Verified Google user (`outsider@example.com`, not in `/allowedAdmins`) attempts `create` on `/blogPosts/outsider-post`. Must return `PERMISSION_DENIED`.
4. **Draft Leak via Unfiltered List Query**: Public visitor executes `list` on `/projects` without `where('status', '==', 'published')` (attempting to read a `draft` project). Must return `PERMISSION_DENIED`.
5. **Shadow Field Injection on Project**: Admin attempts `create` on `/projects/proj-shadow` including unexpected key `isVerified: true`. Must return `PERMISSION_DENIED`.
6. **Author UID Spoofing on Blog Create**: Admin attempts `create` on `/blogPosts/blog-spoof` with `authorUid: "someone-else"`. Must return `PERMISSION_DENIED`.
7. **Backdated Timestamp Forgery**: Public visitor submits `/enquiries/enq-backdate` with client-forged `createdAt` instead of `serverTimestamp()`. Must return `PERMISSION_DENIED`.
8. **Enquiry Status Manipulation on Create**: Public visitor submits `/enquiries/enq-qual` with `status: "qualified"` and `adminNotes: "Approved"`. Must return `PERMISSION_DENIED`.
9. **Enquiry PII Scraping**: Non-admin user attempts `get` or `list` on `/enquiries`. Must return `PERMISSION_DENIED`.
10. **Self-Privilege Escalation into Allowlist**: Non-admin verified user attempts `create` on `/allowedAdmins/outsider_example_com`. Must return `PERMISSION_DENIED`.
11. **Path ID Poisoning**: Admin attempts `create` on `/projects/bad..id/../../etc` or a 200-char ID. Must return `PERMISSION_DENIED`.
12. **Immutable Field Tampering & Value Poisoning on Update**: Admin attempts `update` on `/projects/proj-1` modifying `createdAt`, `authorUid`, or setting `results` to an oversized list of 20 items. Must return `PERMISSION_DENIED`.
