# PROMAX JOBS UGANDA — Security Specification (TDD)

## 1. Data Invariants
1. **No Public Admin Registration**: Clients can only self-register with `role: 'seeker'` or `role: 'employer'`. Only `amuzahpromax@gmail.com` (verified email) or UIDs present in `/admins/{uid}` hold administrator rights.
2. **Verified Employers Only**: Only employers whose `/employers/{uid}` document has `verificationStatus == 'approved'` (or an administrator) may create job vacancies. New employer vacancies are always forced to `status: 'pending'` and `isFeatured: false`.
3. **Public Job Boundary**: Public visitors can read/list only `jobs` where `status == 'approved'`. Draft, pending, rejected, closed, or removed vacancies are strictly restricted to their owning employer and administrators.
4. **Application & CV Privacy**: `/seekerProfiles/{uid}` is strictly readable by the owning seeker and administrators. `/applications/{jobId}_{seekerId}` is strictly readable by `seekerId`, `employerId` of that specific job, and administrators.
5. **No Employer Spoofing on Application**: Creating an application verifies that `jobId` exists, `status == 'approved'`, and `incoming.employerId == job.employerId`.
6. **PII Isolation**: `/users/{uid}` and `/employers/{employerId}` contain contact emails/phones/registration numbers and are strictly restricted to their owner and administrators. Only non-PII public fields (`companyName`, `companyVerified`) are denormalized onto approved `jobs`.
7. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps on create/update must equal server `request.time`.
8. **Immutable Ownership & Terminal Locks**: `uid`, `ownerId`, `seekerId`, `employerId`, `jobId`, `reporterId`, and `createdAt` are immutable. Withdrawn applications and removed jobs cannot be reopened by non-admins.
9. **Free Applications**: Job seeker applications are always free. `payments` and `subscriptions` are read-only for owners and writable exclusively by administrators.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Self-Assigned Admin**: `POST /users/{uid}` with `{ role: "admin", ... }` by non-admin.
2. **Role Escalation Update**: `PATCH /users/{uid}` changing `role` from `"seeker"` to `"admin"`.
3. **Shadow Field Injection**: `POST /jobs/{id}` adding `{ isFeatured: true, status: "approved", shadowAdmin: true }` by employer.
4. **Unverified Employer Job Post**: `POST /jobs/{id}` by employer whose `verificationStatus == "pending"`.
5. **Self-Approval of Employer**: `PATCH /employers/{uid}` changing `verificationStatus` from `"pending"` to `"approved"`.
6. **Email Spoofing Attack**: Request with `email: "amuzahpromax@gmail.com"` and `email_verified: false`.
7. **Cross-Seeker Profile / PII Read**: `GET /seekerProfiles/{otherUid}` or `GET /users/{otherUid}` by another signed-in user.
8. **Blanket Job Scraping**: `LIST /jobs` without `where("status", "==", "approved")` as anonymous user (must fail on non-approved docs).
9. **Application Employer Spoofing**: `POST /applications/{id}` setting `employerId` to attacker UID instead of the job's actual `employerId`.
10. **Applicant CV Tampering**: Employer `PATCH /applications/{id}` modifying `coverLetter` or `cvStorageUrl`.
11. **ID Poisoning / Oversized Payload**: `PUT /jobs/{1500-char-invalid-id}` or string exceeding `maxLength`.
12. **Client-Side Fake Subscription Upgrade**: `POST /subscriptions/{id}` with `{ planTier: "enterprise", status: "active" }` by employer.
