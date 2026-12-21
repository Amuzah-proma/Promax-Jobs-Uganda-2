import {
  ActivityTargetType,
  AdminActivityLog,
  Advertisement,
  AdPlacement,
  AppNotification,
  Application,
  ApplicationStatus,
  AvailabilityStatus,
  BLUEPRINT_LIMITS,
  Category,
  DEFAULT_CATEGORIES,
  DEFAULT_PLATFORM_SETTINGS,
  DEMO_JOBS_SEED,
  DEMO_VACANCY_LABEL,
  DirectMessage,
  Employer,
  EmployerInvitation,
  EmployerVerificationStatus,
  EmploymentType,
  Job,
  JobStatus,
  NotificationType,
  PaymentRecord,
  PaymentStatus,
  PlanTier,
  PlatformSettings,
  ReportReason,
  ReportRecord,
  ReportStatus,
  SalaryCurrency,
  SavedJob,
  SeekerProfile,
  SubscriptionRecord,
  SubscriptionStatus,
  UserAccount,
  UserRole,
  WorkMode,
} from '../types';
import { requireSupabase, supabase } from './supabase';
import { clampString, extractFileNameFromPath, isUuid, slugifyCategory } from './validators';

// ---------- Row Mappers (snake_case PostgreSQL -> camelCase App Types) ----------

type Row = Record<string, any>;

function normalizeUserRole(raw: unknown): UserRole {
  if (raw === 'admin') return 'admin';
  if (raw === 'employer') return 'employer';
  return 'job_seeker';
}

function mapUser(r: Row): UserAccount {
  return {
    uid: r.id,
    email: r.email || '',
    displayName: r.display_name || r.full_name || r.email?.split('@')[0] || 'Member',
    role: normalizeUserRole(r.role),
    phone: r.phone || '',
    location: r.location || 'Kampala',
    photoUrl: r.photo_url || '',
    isSuspended: Boolean(r.is_suspended),
    createdAt: r.created_at ?? null,
    updatedAt: r.updated_at ?? null,
  };
}

async function assertUserNotSuspended(userId: string): Promise<void> {
  if (!supabase || !userId) return;
  const { data, error } = await supabase
    .from('profiles')
    .select('is_suspended')
    .eq('id', userId)
    .maybeSingle();
  if (error) return;
  if (data?.is_suspended) {
    throw new Error(
      'Your account is suspended. You cannot perform this action until an administrator reactivates your account.'
    );
  }
}

async function assertCurrentUserNotSuspended(): Promise<void> {
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  if (data.user?.id) {
    await assertUserNotSuspended(data.user.id);
  }
}

function mapSeekerProfile(r: Row): SeekerProfile {
  return {
    userId: r.user_id,
    fullName: r.full_name,
    headline: r.headline || '',
    phone: r.phone || '',
    location: r.location || 'Kampala',
    education: r.education || '',
    experienceYears: Number(r.experience_years) || 0,
    skills: Array.isArray(r.skills) ? r.skills : [],
    summary: r.summary || '',
    cvFileName: r.cv_file_name || '',
    cvStorageUrl: r.cv_storage_path || '',
    cvExternalLink: r.cv_external_link || '',
    availability: (r.availability || 'immediate') as AvailabilityStatus,
    createdAt: r.created_at ?? null,
    updatedAt: r.updated_at ?? null,
  };
}

function mapEmployer(r: Row): Employer {
  return {
    requestId: r.request_id || r.id || undefined,
    ownerId: r.owner_id || r.user_id,
    companyName: r.company_name || r.business_name || r.organisation_name || 'Unnamed Organization',
    industry: r.industry || r.business_category || 'Company / Corporate',
    contactName: r.contact_name || r.contact_person || '',
    location: r.location || r.district || 'Kampala',
    address: r.address || r.physical_location || '',
    website: r.website || '',
    businessRegNumber: r.business_reg_number || r.verification_info || r.registration_number || '',
    contactEmail: r.contact_email || r.email || '',
    contactPhone: r.contact_phone || r.phone || '',
    description: r.description || r.business_description || '',
    referralCode: r.referral_code || '',
    verificationStatus: (r.verification_status || r.status || 'pending') as EmployerVerificationStatus,
    rejectionReason: r.rejection_reason || r.review_notes || r.admin_notes || r.admin_note || '',
    isDemo: Boolean(r.is_demo),
    createdAt: r.created_at ?? null,
    updatedAt: r.updated_at ?? null,
  };
}

function mapPlatformSettings(r: Row): PlatformSettings {
  const rawEmail = typeof r.contact_email === 'string' ? r.contact_email.trim() : '';
  const contactEmail =
    !rawEmail || rawEmail.toLowerCase() === 'info@promaxjobsuganda.org'
      ? DEFAULT_PLATFORM_SETTINGS.contactEmail
      : rawEmail;
  const rawPhone = typeof r.contact_phone === 'string' ? r.contact_phone.trim() : '';
  const contactPhone = rawPhone || DEFAULT_PLATFORM_SETTINGS.contactPhone;

  return {
    appName: r.app_name || DEFAULT_PLATFORM_SETTINGS.appName,
    slogan: r.slogan || DEFAULT_PLATFORM_SETTINGS.slogan,
    homepageAnnouncement: r.homepage_announcement || '',
    maintenanceAnnouncement: r.maintenance_announcement || '',
    contactEmail,
    contactPhone,
    aboutText: r.about_text || DEFAULT_PLATFORM_SETTINGS.aboutText,
    termsUrl: r.terms_url || '',
    privacyUrl: r.privacy_url || '',
    updatedAt: r.updated_at ?? null,
  };
}

function mapAdminActivityLog(r: Row): AdminActivityLog {
  return {
    id: r.id,
    actorId: r.actor_id ?? null,
    actorEmail: r.actor_email || '',
    action: r.action || '',
    targetType: (r.target_type || 'system') as ActivityTargetType,
    targetId: r.target_id || '',
    details: r.details || '',
    createdAt: r.created_at ?? null,
  };
}

function mapEmployerInvitation(r: Row): EmployerInvitation {
  return {
    id: r.id,
    title: r.title || '',
    targetSector: r.target_sector || 'All Businesses',
    message: r.message || '',
    referralCode: r.referral_code || '',
    isActive: Boolean(r.is_active),
    createdAt: r.created_at ?? null,
    updatedAt: r.updated_at ?? null,
  };
}

function mapJob(r: Row): Job {
  return {
    id: r.id,
    employerId: r.employer_id,
    companyName: r.company_name,
    companyVerified: Boolean(r.company_verified),
    title: r.title,
    category: r.category,
    location: r.location,
    workMode: r.work_mode as WorkMode,
    employmentType: r.employment_type as EmploymentType,
    salaryMin: Number(r.salary_min) || 0,
    salaryMax: Number(r.salary_max) || 0,
    salaryCurrency: (r.salary_currency || 'UGX') as SalaryCurrency,
    showSalary: Boolean(r.show_salary),
    description: r.description,
    requirements: r.requirements || '',
    responsibilities: r.responsibilities || '',
    deadline: r.deadline || '',
    status: r.status as JobStatus,
    isFeatured: Boolean(r.is_featured),
    isDemo: Boolean(r.is_demo),
    demoLabel: r.demo_label || '',
    rejectionReason: r.rejection_reason || '',
    createdAt: r.created_at ?? null,
    updatedAt: r.updated_at ?? null,
  };
}

function mapApplication(
  r: Row,
  jobInfo?: { title?: string; companyName?: string; employerId?: string },
  profileInfo?: { displayName?: string; email?: string; phone?: string; location?: string }
): Application {
  const cvPath = typeof r.cv_path === 'string' ? r.cv_path : '';
  return {
    id: r.id,
    jobId: r.job_id,
    jobTitle: jobInfo?.title || 'Job Vacancy',
    companyName: jobInfo?.companyName || '',
    applicantId: r.applicant_id,
    employerId: jobInfo?.employerId || '',
    applicantName: profileInfo?.displayName || 'Applicant',
    applicantEmail: profileInfo?.email || '',
    applicantPhone: profileInfo?.phone || '',
    applicantLocation: profileInfo?.location || '',
    coverMessage: r.cover_message || '',
    cvFileName: extractFileNameFromPath(cvPath),
    cvPath,
    status: (r.status || 'submitted') as ApplicationStatus,
    createdAt: r.created_at ?? null,
    updatedAt: r.updated_at ?? null,
  };
}

async function hydrateApplications(rows: Row[]): Promise<Application[]> {
  if (!rows.length) return [];
  if (!supabase) return rows.map((r) => mapApplication(r));

  const jobIds = Array.from(new Set(rows.map((r) => r.job_id).filter(Boolean)));
  const applicantIds = Array.from(new Set(rows.map((r) => r.applicant_id).filter(Boolean)));

  const jobMap = new Map<string, { title?: string; companyName?: string; employerId?: string }>();
  const profileMap = new Map<
    string,
    { displayName?: string; email?: string; phone?: string; location?: string }
  >();

  await Promise.all([
    jobIds.length > 0
      ? Promise.resolve(
          supabase.from('jobs').select('id, title, company_name, employer_id').in('id', jobIds)
        )
          .then(({ data }) => {
            for (const j of data || []) {
              jobMap.set(j.id, {
                title: j.title,
                companyName: j.company_name,
                employerId: j.employer_id,
              });
            }
          })
          .catch(() => {})
      : Promise.resolve(),
    applicantIds.length > 0
      ? Promise.resolve(
          supabase
            .from('profiles')
            .select('id, display_name, email, phone, location')
            .in('id', applicantIds)
        )
          .then(({ data }) => {
            for (const p of data || []) {
              profileMap.set(p.id, {
                displayName: p.display_name,
                email: p.email,
                phone: p.phone,
                location: p.location,
              });
            }
          })
          .catch(() => {})
      : Promise.resolve(),
  ]);

  return rows.map((r) =>
    mapApplication(r, jobMap.get(r.job_id), profileMap.get(r.applicant_id))
  );
}

function mapSavedJob(r: Row): SavedJob {
  return {
    id: r.id,
    userId: r.user_id,
    jobId: r.job_id,
    jobTitle: r.job_title || '',
    companyName: r.company_name || '',
    location: r.location || '',
    category: r.category || '',
    employmentType: r.employment_type || '',
    isDemo: Boolean(r.is_demo),
    createdAt: r.created_at ?? null,
  };
}

function mapNotification(r: Row): AppNotification {
  return {
    id: r.id,
    userId: r.user_id,
    title: r.title,
    message: r.message,
    type: (r.type || 'system') as NotificationType,
    linkPage: r.link_page || '',
    isRead: Boolean(r.is_read),
    createdAt: r.created_at ?? null,
  };
}

function mapCategory(r: Row): Category {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description || '',
    isActive: Boolean(r.is_active),
    order: Number(r.sort_order) || 0,
    createdAt: r.created_at ?? null,
    updatedAt: r.updated_at ?? null,
  };
}

function mapAdvertisement(r: Row): Advertisement {
  return {
    id: r.id,
    title: r.title,
    sponsorName: r.sponsor_name,
    description: r.description || '',
    ctaLabel: r.cta_label || 'Learn More',
    targetUrl: r.target_url || '',
    placement: r.placement as AdPlacement,
    isActive: Boolean(r.is_active),
    createdAt: r.created_at ?? null,
    updatedAt: r.updated_at ?? null,
  };
}

function mapReport(r: Row): ReportRecord {
  return {
    id: r.id,
    reporterId: r.reporter_id,
    jobId: r.job_id,
    jobTitle: r.job_title || '',
    reason: r.reason as ReportReason,
    details: r.details,
    status: r.status as ReportStatus,
    resolutionNote: r.resolution_note || '',
    createdAt: r.created_at ?? null,
    updatedAt: r.updated_at ?? null,
  };
}

function mapPayment(r: Row): PaymentRecord {
  return {
    id: r.id,
    userId: r.user_id,
    planName: r.plan_name || '',
    amount: Number(r.amount) || 0,
    currency: (r.currency || 'UGX') as SalaryCurrency,
    status: r.status as PaymentStatus,
    reference: r.reference || '',
    notes: r.notes || '',
    createdAt: r.created_at ?? null,
    updatedAt: r.updated_at ?? null,
  };
}

function mapSubscription(r: Row): SubscriptionRecord {
  return {
    id: r.id,
    employerId: r.employer_id,
    planTier: r.plan_tier as PlanTier,
    status: r.status as SubscriptionStatus,
    maxActiveJobs: Number(r.max_active_jobs) || 0,
    expiresAt: r.expires_at || '',
    createdAt: r.created_at ?? null,
    updatedAt: r.updated_at ?? null,
  };
}

// ---------- USERS & PROFILES ----------

export async function getUserAccount(uid: string): Promise<UserAccount | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', uid)
    .maybeSingle();
  if (error) throw error;
  return data ? mapUser(data) : null;
}

/**
 * Ensures a row exists in public.profiles for a newly signed-in user in case
 * the database trigger did not run. Never overwrites an existing profile or
 * assigns employer/admin roles (always inserts role = 'job_seeker').
 */
export async function ensureUserProfile(input: {
  id: string;
  email: string;
  displayName: string;
}): Promise<void> {
  if (!supabase) return;
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', input.id)
    .maybeSingle();
  if (existing) return;

  const cleanEmail = input.email.trim().toLowerCase();
  const cleanName = clampString(
    input.displayName || cleanEmail.split('@')[0] || 'Member',
    BLUEPRINT_LIMITS.displayNameMaxLen
  );

  const { error } = await supabase.from('profiles').insert({
    id: input.id,
    email: cleanEmail,
    display_name: cleanName,
    role: 'job_seeker',
    is_suspended: false,
  });

  // Ignore duplicate conflicts (e.g. created concurrently by auth trigger)
  if (error && error.code !== '23505') {
    console.warn('Could not insert fallback profile row:', error.message);
  }
}

export async function updateOwnUserAccount(
  uid: string,
  updates: { displayName: string; phone: string; location: string }
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('profiles')
    .update({
      display_name: clampString(updates.displayName || 'Member', BLUEPRINT_LIMITS.displayNameMaxLen),
      phone: clampString(updates.phone, BLUEPRINT_LIMITS.phoneMaxLen),
      location: clampString(updates.location, BLUEPRINT_LIMITS.locationMaxLen),
    })
    .eq('id', uid);
  if (error) throw error;
}

export async function listAllUsersAdmin(): Promise<UserAccount[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(150);
  if (error) throw error;
  return (data || []).map(mapUser);
}

export async function adminUpdateUser(
  uid: string,
  updates: { role?: UserRole; isSuspended?: boolean },
  actorEmail = ''
): Promise<void> {
  const client = requireSupabase();
  if (updates.isSuspended !== undefined) {
    const { error: rpcErr } = await client.rpc('admin_set_user_suspension', {
      target_user_id: uid,
      suspend: updates.isSuspended,
    });
    if (rpcErr) {
      throw new Error(
        `admin_set_user_suspension RPC failed: ${rpcErr.message}. Confirm the RPC exists and requires administrator privileges.`
      );
    }
  }
  if (updates.role !== undefined) {
    const { error } = await client.from('profiles').update({ role: updates.role }).eq('id', uid);
    if (error) throw error;
  }
  if (updates.role === undefined) return;

  await logAdminActivity({
    actorEmail,
    action:
      updates.isSuspended !== undefined
        ? updates.isSuspended
          ? 'Suspended user account'
          : 'Reactivated user account'
        : `Updated user role to ${updates.role}`,
    targetType: 'user',
    targetId: uid,
    details: 'Administrator user management action',
  });
}

// ---------- SEEKER PROFILES ----------

export async function getSeekerProfile(uid: string): Promise<SeekerProfile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('seeker_profiles')
    .select('*')
    .eq('user_id', uid)
    .maybeSingle();
  if (error) throw error;
  return data ? mapSeekerProfile(data) : null;
}

export async function saveSeekerProfile(
  uid: string,
  input: {
    fullName: string;
    headline: string;
    phone: string;
    location: string;
    education: string;
    experienceYears: number;
    skills: string[];
    summary: string;
    cvFileName: string;
    cvStorageUrl: string;
    cvExternalLink: string;
    availability: AvailabilityStatus;
  },
  _isExisting: boolean
): Promise<void> {
  const client = requireSupabase();
  await assertUserNotSuspended(uid);
  const cleanSkills = input.skills
    .map((s) => clampString(s, BLUEPRINT_LIMITS.skillMaxLen))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.skillsMaxCount);

  const { error } = await client.from('seeker_profiles').upsert(
    {
      user_id: uid,
      full_name: clampString(input.fullName || 'Job Seeker', BLUEPRINT_LIMITS.displayNameMaxLen),
      headline: clampString(input.headline, BLUEPRINT_LIMITS.headlineMaxLen),
      phone: clampString(input.phone, BLUEPRINT_LIMITS.phoneMaxLen),
      location: clampString(input.location, BLUEPRINT_LIMITS.locationMaxLen),
      education: clampString(input.education, BLUEPRINT_LIMITS.educationMaxLen),
      experience_years: Math.max(0, Math.min(60, Number(input.experienceYears) || 0)),
      skills: cleanSkills,
      summary: clampString(input.summary, BLUEPRINT_LIMITS.summaryMaxLen),
      cv_file_name: clampString(input.cvFileName, BLUEPRINT_LIMITS.cvFileNameMaxLen),
      cv_storage_path: clampString(input.cvStorageUrl, BLUEPRINT_LIMITS.cvUrlMaxLen),
      cv_external_link: clampString(input.cvExternalLink, BLUEPRINT_LIMITS.cvExternalMaxLen),
      availability: input.availability,
    },
    { onConflict: 'user_id' }
  );
  if (error) throw error;
}

// ---------- EMPLOYER REQUESTS & EMPLOYERS ----------

function isMissingRelationError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = String((err as Row).code || '');
  const msg = String((err as Row).message || '').toLowerCase();
  return code === '42P01' || code === 'PGRST205' || msg.includes('does not exist') || msg.includes('could not find the table');
}

export async function getEmployer(uid: string): Promise<Employer | null> {
  if (!supabase) return null;
  // Prefer existing employer_requests table first
  const reqRes = await supabase
    .from('employer_requests')
    .select('*')
    .eq('user_id', uid)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!reqRes.error && reqRes.data) {
    return mapEmployer(reqRes.data);
  }

  // Fallback to legacy employers table if employer_requests is absent or empty
  const empRes = await supabase
    .from('employers')
    .select('*')
    .eq('owner_id', uid)
    .maybeSingle();

  if (!empRes.error && empRes.data) {
    return mapEmployer(empRes.data);
  }
  return null;
}

export interface EmployerRegistrationInput {
  companyName: string;
  industry: string;
  contactName: string;
  location: string;
  address: string;
  website: string;
  businessRegNumber: string;
  contactEmail: string;
  contactPhone: string;
  description: string;
  referralCode?: string;
}

export async function saveEmployerProfile(
  uid: string,
  input: EmployerRegistrationInput,
  existing: Employer | null
): Promise<void> {
  const client = requireSupabase();
  await assertUserNotSuspended(uid);

  // Duplicate check on employer_requests before inserting
  const existingReq = await client
    .from('employer_requests')
    .select('id, status')
    .eq('user_id', uid)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const requestPayload: Row = {
    company_name: clampString(input.companyName, BLUEPRINT_LIMITS.companyNameMaxLen),
    business_category: clampString(input.industry, BLUEPRINT_LIMITS.industryMaxLen),
    contact_name: clampString(input.contactName || '', BLUEPRINT_LIMITS.displayNameMaxLen),
    phone: clampString(input.contactPhone, BLUEPRINT_LIMITS.phoneMaxLen),
    email: clampString(input.contactEmail.toLowerCase(), BLUEPRINT_LIMITS.emailMaxLen),
    location: clampString(input.location, BLUEPRINT_LIMITS.locationMaxLen),
    address: clampString(input.address, BLUEPRINT_LIMITS.addressMaxLen),
    website: clampString(input.website, BLUEPRINT_LIMITS.websiteMaxLen),
    description: clampString(input.description, BLUEPRINT_LIMITS.summaryMaxLen),
    verification_info: clampString(input.businessRegNumber, BLUEPRINT_LIMITS.regNumberMaxLen),
    referral_code: clampString(input.referralCode || '', 40),
  };

  if (!existingReq.error) {
    if (existingReq.data) {
      if (existingReq.data.status === 'pending' && !existing) {
        throw new Error('You already have a pending employer registration request under review.');
      }
      if (existingReq.data.status === 'approved' && !existing) {
        throw new Error('Your employer account is already approved.');
      }
      const nextPatch: Row =
        existingReq.data.status === 'rejected'
          ? { ...requestPayload, status: 'pending', review_notes: '' }
          : requestPayload;
      const { error } = await client
        .from('employer_requests')
        .update(nextPatch)
        .eq('id', existingReq.data.id)
        .eq('user_id', uid);
      if (error) throw error;
      return;
    }

    const { error } = await client.from('employer_requests').insert({
      user_id: uid,
      ...requestPayload,
      status: 'pending',
    });
    if (error) throw error;

    await createNotification({
      userId: uid,
      title: 'Employer Registration Received',
      message: `We received your employer registration request for ${requestPayload.company_name}. Status: Pending verification.`,
      type: 'verification',
      linkPage: 'employer-dashboard',
    });
    return;
  }

  // Fallback to employers table ONLY if employer_requests table does not exist
  if (!isMissingRelationError(existingReq.error)) {
    throw existingReq.error;
  }

  const fields = {
    company_name: clampString(input.companyName, BLUEPRINT_LIMITS.companyNameMaxLen),
    industry: clampString(input.industry, BLUEPRINT_LIMITS.industryMaxLen),
    location: clampString(input.location, BLUEPRINT_LIMITS.locationMaxLen),
    address: clampString(input.address, BLUEPRINT_LIMITS.addressMaxLen),
    website: clampString(input.website, BLUEPRINT_LIMITS.websiteMaxLen),
    business_reg_number: clampString(input.businessRegNumber, BLUEPRINT_LIMITS.regNumberMaxLen),
    contact_email: clampString(input.contactEmail.toLowerCase(), BLUEPRINT_LIMITS.emailMaxLen),
    contact_phone: clampString(input.contactPhone, BLUEPRINT_LIMITS.phoneMaxLen),
    description: clampString(input.description, BLUEPRINT_LIMITS.summaryMaxLen),
  };

  if (!existing) {
    const { error } = await client.from('employers').insert({
      owner_id: uid,
      ...fields,
      verification_status: 'pending',
      rejection_reason: '',
      is_demo: false,
    });
    if (error) throw error;
  } else if (existing.verificationStatus === 'rejected') {
    const { error } = await client
      .from('employers')
      .update({
        ...fields,
        verification_status: 'pending',
        rejection_reason: '',
      })
      .eq('owner_id', uid);
    if (error) throw error;
  } else {
    const { error } = await client.from('employers').update(fields).eq('owner_id', uid);
    if (error) throw error;
  }
}

export async function listAllEmployersAdmin(): Promise<Employer[]> {
  const client = requireSupabase();
  const reqRes = await client
    .from('employer_requests')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (!reqRes.error) {
    return (reqRes.data || []).map(mapEmployer);
  }

  if (!isMissingRelationError(reqRes.error)) {
    throw reqRes.error;
  }

  const { data, error } = await client
    .from('employers')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data || []).map(mapEmployer);
}

/**
 * Approves or rejects an employer registration strictly via the existing
 * secure `review_employer_request` Supabase RPC.
 */
export async function adminUpdateEmployerVerification(
  ownerId: string,
  verificationStatus: EmployerVerificationStatus,
  rejectionReason = '',
  requestId?: string,
  actorEmail = ''
): Promise<void> {
  const client = requireSupabase();
  const cleanReason = clampString(rejectionReason, BLUEPRINT_LIMITS.rejectionReasonMaxLen);

  if (requestId && (verificationStatus === 'approved' || verificationStatus === 'rejected')) {
    const { error: rpcErr } = await client.rpc('review_employer_request', {
      p_request_id: requestId,
      p_decision: verificationStatus,
      p_admin_note: cleanReason,
    });
    if (rpcErr) {
      throw new Error(
        `review_employer_request RPC failed: ${rpcErr.message}. Confirm the RPC accepts (p_request_id, p_decision, p_admin_note) and requires administrator privileges.`
      );
    }
  } else if (requestId) {
    // Suspend or pending update via admin-only RLS policy on employer_requests
    const { error } = await client
      .from('employer_requests')
      .update({
        status: verificationStatus,
        review_notes: cleanReason,
      })
      .eq('id', requestId);
    if (error) throw error;
  } else {
    const { error } = await client
      .from('employers')
      .update({
        verification_status: verificationStatus,
        rejection_reason: cleanReason,
      })
      .eq('owner_id', ownerId);
    if (error) throw error;
  }

  await logAdminActivity({
    actorEmail,
    action: `Employer status set to ${verificationStatus}`,
    targetType: 'employer',
    targetId: requestId || ownerId,
    details: cleanReason || `Updated employer verification for ${ownerId}`,
  });

  const titleMap: Record<EmployerVerificationStatus, string> = {
    approved: 'Employer Account Approved',
    rejected: 'Employer Application Rejected',
    suspended: 'Employer Account Suspended',
    pending: 'Verification Pending Review',
  };
  const messageMap: Record<EmployerVerificationStatus, string> = {
    approved:
      'Your organization has been approved! You can now create, save drafts, and submit job vacancies.',
    rejected: cleanReason
      ? `Your employer registration request was not approved: ${cleanReason}`
      : 'Your employer registration request requires updated verification details before approval.',
    suspended: 'Your employer account has been suspended by an administrator.',
    pending: 'Your employer verification request is awaiting review.',
  };

  await createNotification({
    userId: ownerId,
    title: titleMap[verificationStatus],
    message: messageMap[verificationStatus],
    type: 'verification',
    linkPage: 'employer-dashboard',
  });
}

// ---------- JOBS ----------

export async function listApprovedJobs(maxCount = 100): Promise<Job[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('status', 'approved')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(maxCount);
  if (error) throw error;
  return (data || []).map(mapJob);
}

export async function getJobById(jobId: string): Promise<Job | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', jobId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapJob(data) : null;
}

export async function listEmployerJobs(employerId: string): Promise<Job[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('jobs')
    .select('*')
    .eq('employer_id', employerId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data || []).map(mapJob);
}

export async function listAllJobsAdmin(): Promise<Job[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('jobs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data || []).map(mapJob);
}

export interface JobInput {
  title: string;
  category: string;
  location: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  salaryMin: number;
  salaryMax: number;
  salaryCurrency: SalaryCurrency;
  showSalary: boolean;
  description: string;
  requirements: string;
  responsibilities: string;
  deadline: string;
}

export async function createJobVacancy(
  employer: Employer,
  input: JobInput,
  asAdminDemo = false,
  saveAsDraft = false
): Promise<string> {
  const client = requireSupabase();
  await assertUserNotSuspended(employer.ownerId);
  const minSal = Math.max(0, Number(input.salaryMin) || 0);
  const maxSal = Math.max(minSal, Number(input.salaryMax) || 0);
  const initialStatus: JobStatus = asAdminDemo
    ? 'approved'
    : saveAsDraft
    ? 'draft'
    : 'pending';

  const { data, error } = await client
    .from('jobs')
    .insert({
      employer_id: employer.ownerId,
      company_name: clampString(employer.companyName, BLUEPRINT_LIMITS.companyNameMaxLen),
      company_verified: !asAdminDemo,
      title: clampString(input.title, BLUEPRINT_LIMITS.jobTitleMaxLen),
      category: clampString(input.category, 80),
      location: clampString(input.location, BLUEPRINT_LIMITS.locationMaxLen),
      work_mode: input.workMode,
      employment_type: input.employmentType,
      salary_min: minSal,
      salary_max: maxSal,
      salary_currency: input.salaryCurrency,
      show_salary: Boolean(input.showSalary),
      description: clampString(input.description, BLUEPRINT_LIMITS.descriptionMaxLen),
      requirements: clampString(input.requirements, BLUEPRINT_LIMITS.requirementsMaxLen),
      responsibilities: clampString(input.responsibilities, BLUEPRINT_LIMITS.responsibilitiesMaxLen),
      deadline: clampString(input.deadline, 30),
      status: initialStatus,
      is_featured: false,
      is_demo: asAdminDemo,
      demo_label: asAdminDemo ? DEMO_VACANCY_LABEL : '',
      rejection_reason: '',
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

export async function updateJobByEmployer(
  jobId: string,
  input: JobInput,
  currentStatus: JobStatus,
  saveAsDraft = false
): Promise<void> {
  const client = requireSupabase();
  await assertCurrentUserNotSuspended();
  const minSal = Math.max(0, Number(input.salaryMin) || 0);
  const maxSal = Math.max(minSal, Number(input.salaryMax) || 0);
  const nextStatus: JobStatus = saveAsDraft
    ? 'draft'
    : currentStatus === 'closed'
    ? 'closed'
    : 'pending';

  const { error } = await client
    .from('jobs')
    .update({
      title: clampString(input.title, BLUEPRINT_LIMITS.jobTitleMaxLen),
      category: clampString(input.category, 80),
      location: clampString(input.location, BLUEPRINT_LIMITS.locationMaxLen),
      work_mode: input.workMode,
      employment_type: input.employmentType,
      salary_min: minSal,
      salary_max: maxSal,
      salary_currency: input.salaryCurrency,
      show_salary: Boolean(input.showSalary),
      description: clampString(input.description, BLUEPRINT_LIMITS.descriptionMaxLen),
      requirements: clampString(input.requirements, BLUEPRINT_LIMITS.requirementsMaxLen),
      responsibilities: clampString(input.responsibilities, BLUEPRINT_LIMITS.responsibilitiesMaxLen),
      deadline: clampString(input.deadline, 30),
      status: nextStatus,
    })
    .eq('id', jobId);
  if (error) throw error;
}

export async function submitDraftJobForReview(jobId: string): Promise<void> {
  const client = requireSupabase();
  await assertCurrentUserNotSuspended();
  const { error } = await client.from('jobs').update({ status: 'pending' }).eq('id', jobId);
  if (error) throw error;
}

export async function closeJobByEmployer(jobId: string): Promise<void> {
  const client = requireSupabase();
  await assertCurrentUserNotSuspended();
  const { error } = await client.from('jobs').update({ status: 'closed' }).eq('id', jobId);
  if (error) throw error;
}

export async function adminUpdateJob(
  job: Job,
  updates: { status?: JobStatus; isFeatured?: boolean; rejectionReason?: string },
  actorEmail = ''
): Promise<void> {
  const client = requireSupabase();
  const patch: Row = {};
  if (updates.status !== undefined) patch.status = updates.status;
  if (updates.isFeatured !== undefined) patch.is_featured = updates.isFeatured;
  if (updates.rejectionReason !== undefined) {
    patch.rejection_reason = clampString(
      updates.rejectionReason,
      BLUEPRINT_LIMITS.rejectionReasonMaxLen
    );
  }
  const { error } = await client.from('jobs').update(patch).eq('id', job.id);
  if (error) throw error;

  await logAdminActivity({
    actorEmail,
    action: updates.status
      ? `Job ${updates.status}: ${job.title}`
      : updates.isFeatured !== undefined
      ? `${updates.isFeatured ? 'Featured' : 'Unfeatured'} job: ${job.title}`
      : `Updated job: ${job.title}`,
    targetType: 'job',
    targetId: job.id,
    details: updates.rejectionReason || `Company: ${job.companyName}`,
  });

  if (updates.status && updates.status !== job.status && !job.isDemo) {
    await createNotification({
      userId: job.employerId,
      title: `Vacancy ${updates.status.charAt(0).toUpperCase() + updates.status.slice(1)}`,
      message:
        updates.status === 'rejected' && updates.rejectionReason
          ? `"${job.title}" was rejected: ${updates.rejectionReason}`
          : `Your vacancy "${job.title}" status is now ${updates.status}.`,
      type: 'job_status',
      linkPage: 'employer-dashboard',
    });
  }
}

export async function adminDeleteJob(jobId: string, jobTitle = '', actorEmail = ''): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('jobs').delete().eq('id', jobId);
  if (error) throw error;

  await logAdminActivity({
    actorEmail,
    action: `Deleted job permanently`,
    targetType: 'job',
    targetId: jobId,
    details: jobTitle || 'Vacancy deleted by administrator',
  });
}

// ---------- APPLICATIONS ----------

export async function submitJobApplication(params: {
  job: Job;
  applicantId: string;
  coverMessage: string;
  cvPath: string;
}): Promise<string> {
  const client = requireSupabase();
  await assertUserNotSuspended(params.applicantId);

  const cleanCover = clampString(params.coverMessage, BLUEPRINT_LIMITS.coverLetterMaxLen);
  const cleanCvPath = clampString(params.cvPath, BLUEPRINT_LIMITS.cvUrlMaxLen);

  const { data, error } = await client
    .from('applications')
    .insert({
      job_id: params.job.id,
      applicant_id: params.applicantId,
      cover_message: cleanCover,
      status: 'submitted',
      cv_path: cleanCvPath || null,
    })
    .select('id')
    .single();
  if (error) throw error;

  await createNotification({
    userId: params.applicantId,
    title: 'Application Submitted (Free)',
    message: `Your application for "${params.job.title}" at ${params.job.companyName} was received.`,
    type: 'application',
    linkPage: 'applications',
  });

  return data.id;
}

export async function listSeekerApplications(applicantId: string): Promise<Application[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('applications')
    .select('*')
    .eq('applicant_id', applicantId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return hydrateApplications(data || []);
}

export async function listEmployerApplications(employerId: string): Promise<Application[]> {
  const client = requireSupabase();
  // Live applications schema does not have employer_id; scope strictly via employer's own jobs.
  const { data: employerJobs, error: jobsError } = await client
    .from('jobs')
    .select('id')
    .eq('employer_id', employerId);
  if (jobsError) throw jobsError;

  const jobIds = (employerJobs || []).map((j) => j.id).filter(Boolean);
  if (jobIds.length === 0) return [];

  const { data, error } = await client
    .from('applications')
    .select('*')
    .in('job_id', jobIds)
    .order('created_at', { ascending: false })
    .limit(150);
  if (error) throw error;
  return hydrateApplications(data || []);
}

export async function listAllApplicationsAdmin(): Promise<Application[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('applications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return hydrateApplications(data || []);
}

export async function getApplicationForJob(
  jobId: string,
  applicantId: string
): Promise<Application | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('applications')
    .select('*')
    .eq('job_id', jobId)
    .eq('applicant_id', applicantId)
    .maybeSingle();
  if (error || !data) return null;
  const [hydrated] = await hydrateApplications([data]);
  return hydrated || null;
}

export async function updateApplicationByEmployer(
  applicationId: string,
  status: ApplicationStatus
): Promise<void> {
  const client = requireSupabase();
  await assertCurrentUserNotSuspended();
  const { error } = await client
    .from('applications')
    .update({ status })
    .eq('id', applicationId);
  if (error) throw error;
}

export async function withdrawApplicationBySeeker(applicationId: string): Promise<void> {
  const client = requireSupabase();
  await assertCurrentUserNotSuspended();
  const { error } = await client
    .from('applications')
    .update({ status: 'withdrawn' })
    .eq('id', applicationId);
  if (error) throw error;
}

// ---------- SAVED JOBS ----------

export async function listSavedJobs(userId: string): Promise<SavedJob[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('saved_jobs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data || []).map(mapSavedJob);
}

export async function saveJobForUser(userId: string, job: Job): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('saved_jobs').upsert(
    {
      user_id: userId,
      job_id: job.id,
      job_title: clampString(job.title, BLUEPRINT_LIMITS.jobTitleMaxLen),
      company_name: clampString(job.companyName, BLUEPRINT_LIMITS.companyNameMaxLen),
      location: clampString(job.location, BLUEPRINT_LIMITS.locationMaxLen),
      category: clampString(job.category, 80),
      employment_type: clampString(job.employmentType, 40),
      is_demo: job.isDemo,
    },
    { onConflict: 'user_id,job_id' }
  );
  if (error) throw error;
}

export async function removeSavedJob(userId: string, jobId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('saved_jobs')
    .delete()
    .eq('user_id', userId)
    .eq('job_id', jobId);
  if (error) throw error;
}

// ---------- NOTIFICATIONS ----------

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  linkPage: string;
}): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('notifications').insert({
      user_id: params.userId,
      title: clampString(params.title, 120),
      message: clampString(params.message, 500),
      type: params.type,
      link_page: clampString(params.linkPage, 60),
      is_read: false,
    });
  } catch (err) {
    console.warn('Notification insert skipped:', err);
  }
}

export async function listUserNotifications(userId: string): Promise<AppNotification[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data || []).map(mapNotification);
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);
  if (error) throw error;
}

// ---------- CATEGORIES ----------

export async function listCategories(): Promise<Category[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .limit(60);
  if (error) return [];
  return (data || []).map(mapCategory);
}

export async function adminSaveCategory(params: {
  id?: string;
  name: string;
  description: string;
  isActive: boolean;
  order: number;
}): Promise<void> {
  const client = requireSupabase();
  const slug = slugifyCategory(params.name) || 'category';
  const docId = params.id || slug;
  const { error } = await client.from('categories').upsert(
    {
      id: docId,
      name: clampString(params.name, 80),
      slug,
      description: clampString(params.description, 300),
      is_active: params.isActive,
      sort_order: Math.max(0, Math.min(500, Number(params.order) || 1)),
    },
    { onConflict: 'id' }
  );
  if (error) throw error;
}

export async function adminDeleteCategory(categoryId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('categories').delete().eq('id', categoryId);
  if (error) throw error;
}

// ---------- ADVERTISEMENTS ----------

export async function listActiveAdvertisements(): Promise<Advertisement[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('advertisements')
    .select('*')
    .eq('is_active', true)
    .limit(20);
  if (error) return [];
  return (data || []).map(mapAdvertisement);
}

export async function listAllAdvertisementsAdmin(): Promise<Advertisement[]> {
  const client = requireSupabase();
  const { data, error } = await client.from('advertisements').select('*').limit(50);
  if (error) throw error;
  return (data || []).map(mapAdvertisement);
}

export async function adminCreateAdvertisement(input: {
  title: string;
  sponsorName: string;
  description: string;
  ctaLabel: string;
  targetUrl: string;
  placement: AdPlacement;
  isActive: boolean;
}): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('advertisements').insert({
    title: clampString(input.title, BLUEPRINT_LIMITS.adTitleMaxLen),
    sponsor_name: clampString(input.sponsorName, 100),
    description: clampString(input.description, BLUEPRINT_LIMITS.adDescMaxLen),
    cta_label: clampString(input.ctaLabel || 'Learn More', 40),
    target_url: clampString(input.targetUrl, 400),
    placement: input.placement,
    is_active: input.isActive,
  });
  if (error) throw error;
}

export async function adminToggleAdvertisement(adId: string, isActive: boolean): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('advertisements')
    .update({ is_active: isActive })
    .eq('id', adId);
  if (error) throw error;
}

export async function adminDeleteAdvertisement(adId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('advertisements').delete().eq('id', adId);
  if (error) throw error;
}

// ---------- REPORTS ----------

export async function submitJobReport(params: {
  reporterId: string;
  job: Job;
  reason: ReportReason;
  details: string;
}): Promise<void> {
  const client = requireSupabase();
  await assertUserNotSuspended(params.reporterId);
  const { error } = await client.from('reports').insert({
    reporter_id: params.reporterId,
    job_id: params.job.id,
    job_title: clampString(params.job.title, BLUEPRINT_LIMITS.jobTitleMaxLen),
    reason: params.reason,
    details: clampString(params.details, BLUEPRINT_LIMITS.reportDetailsMaxLen),
    status: 'open',
    resolution_note: '',
  });
  if (error) throw error;
}

export async function listAllReportsAdmin(): Promise<ReportRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data || []).map(mapReport);
}

export async function adminUpdateReport(
  reportId: string,
  status: ReportStatus,
  resolutionNote: string
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('reports')
    .update({
      status,
      resolution_note: clampString(resolutionNote, 500),
    })
    .eq('id', reportId);
  if (error) throw error;
}

// ---------- PAYMENTS & SUBSCRIPTIONS (ADMIN-MANAGED) ----------

export async function listAllPaymentsAdmin(): Promise<PaymentRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data || []).map(mapPayment);
}

export async function adminCreatePayment(input: {
  userId: string;
  planName: string;
  amount: number;
  currency: SalaryCurrency;
  status: PaymentStatus;
  reference: string;
  notes: string;
}): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('payments').insert({
    user_id: clampString(input.userId, BLUEPRINT_LIMITS.idMaxLen),
    plan_name: clampString(input.planName, 80),
    amount: Math.max(0, Number(input.amount) || 0),
    currency: input.currency,
    status: input.status,
    reference: clampString(input.reference, 120),
    notes: clampString(input.notes, 300),
  });
  if (error) throw error;
}

export async function listAllSubscriptionsAdmin(): Promise<SubscriptionRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('subscriptions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data || []).map(mapSubscription);
}

export async function adminCreateSubscription(input: {
  employerId: string;
  planTier: PlanTier;
  status: SubscriptionStatus;
  maxActiveJobs: number;
  expiresAt: string;
}): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('subscriptions').upsert(
    {
      employer_id: clampString(input.employerId, BLUEPRINT_LIMITS.idMaxLen),
      plan_tier: input.planTier,
      status: input.status,
      max_active_jobs: Math.max(0, Math.min(500, Number(input.maxActiveJobs) || 10)),
      expires_at: clampString(input.expiresAt, 40),
    },
    { onConflict: 'employer_id' }
  );
  if (error) throw error;
}

// ---------- ADMIN-ONLY REFERENCE & DEMO SEEDING ----------

export async function seedDefaultCategoriesByAdmin(): Promise<number> {
  const client = requireSupabase();
  const rows = DEFAULT_CATEGORIES.map((cat) => ({
    id: cat.slug,
    name: cat.name,
    slug: cat.slug,
    description: cat.description,
    is_active: true,
    sort_order: cat.order,
  }));
  const { error } = await client.from('categories').upsert(rows, { onConflict: 'slug' });
  if (error) throw error;
  return rows.length;
}

export async function seedDemoVacanciesByAdmin(): Promise<number> {
  const client = requireSupabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error('Administrator sign-in required.');

  const rows = DEMO_JOBS_SEED.map((item) => ({
    id: item.id,
    employer_id: user.id,
    company_name: item.companyName,
    company_verified: false,
    title: item.title,
    category: item.category,
    location: item.location,
    work_mode: item.workMode,
    employment_type: item.employmentType,
    salary_min: item.salaryMin,
    salary_max: item.salaryMax,
    salary_currency: item.salaryCurrency,
    show_salary: item.showSalary,
    description: item.description,
    requirements: item.requirements,
    responsibilities: item.responsibilities,
    deadline: item.deadline,
    status: 'approved',
    is_featured: item.isFeatured,
    is_demo: true,
    demo_label: DEMO_VACANCY_LABEL,
    rejection_reason: '',
  }));

  const { error } = await client.from('jobs').upsert(rows, { onConflict: 'id' });
  if (error) throw error;
  return rows.length;
}

// ---------- PLATFORM SETTINGS ----------

export async function getPlatformSettings(): Promise<PlatformSettings> {
  if (!supabase) return DEFAULT_PLATFORM_SETTINGS;
  const { data, error } = await supabase
    .from('platform_settings')
    .select('*')
    .eq('id', 'global')
    .maybeSingle();
  if (error || !data) return DEFAULT_PLATFORM_SETTINGS;
  return mapPlatformSettings(data);
}

export async function savePlatformSettings(
  input: Omit<PlatformSettings, 'updatedAt'>,
  actorEmail = ''
): Promise<void> {
  const client = requireSupabase();
  const cleanEmail = clampString(input.contactEmail, 200);
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid contact email address.');
  }
  const {
    data: { user },
  } = await client.auth.getUser();
  const { error } = await client.from('platform_settings').upsert(
    {
      id: 'global',
      app_name: clampString(input.appName || 'PROMAX JOBS UGANDA', 100),
      slogan: clampString(input.slogan || 'Connecting Uganda to Jobs.', 160),
      homepage_announcement: clampString(input.homepageAnnouncement, 500),
      maintenance_announcement: clampString(input.maintenanceAnnouncement, 500),
      contact_email: cleanEmail || DEFAULT_PLATFORM_SETTINGS.contactEmail,
      contact_phone: clampString(input.contactPhone, 40) || DEFAULT_PLATFORM_SETTINGS.contactPhone,
      about_text: clampString(input.aboutText, 1200),
      terms_url: clampString(input.termsUrl, 400),
      privacy_url: clampString(input.privacyUrl, 400),
      updated_by: user?.id ?? null,
    },
    { onConflict: 'id' }
  );
  if (error) throw error;

  await logAdminActivity({
    actorEmail,
    action: 'Updated platform settings',
    targetType: 'settings',
    targetId: 'global',
    details: `App name: ${input.appName}`,
  });
}

// ---------- ADMIN ACTIVITY LOGS ----------

export async function logAdminActivity(params: {
  actorEmail?: string;
  action: string;
  targetType: ActivityTargetType;
  targetId: string;
  details: string;
}): Promise<void> {
  if (!supabase) return;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    await supabase.from('admin_activity_logs').insert({
      actor_id: user?.id ?? null,
      actor_email: clampString(params.actorEmail || user?.email || '', 200),
      action: clampString(params.action, 120),
      target_type: params.targetType,
      target_id: clampString(params.targetId, 120),
      details: clampString(params.details, 1000),
    });
  } catch {
    // Optional table if migrations_v2.sql has not been executed yet
  }
}

export async function listAdminActivityLogs(): Promise<AdminActivityLog[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('admin_activity_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) return [];
  return (data || []).map(mapAdminActivityLog);
}

// ---------- EMPLOYER INVITATION CAMPAIGNS ----------

export async function listEmployerInvitations(): Promise<EmployerInvitation[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('employer_invitations')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) return [];
  return (data || []).map(mapEmployerInvitation);
}

export async function adminSaveEmployerInvitation(
  input: {
    id?: string;
    title: string;
    targetSector: string;
    message: string;
    referralCode: string;
    isActive: boolean;
  },
  actorEmail = ''
): Promise<void> {
  const client = requireSupabase();
  const cleanCode = input.referralCode
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .slice(0, 40);
  if (cleanCode.length < 3) {
    throw new Error('Referral code must be at least 3 letters or numbers.');
  }

  const payload: Row = {
    title: clampString(input.title, 120),
    target_sector: clampString(input.targetSector, 80),
    message: clampString(input.message, 2000),
    referral_code: cleanCode,
    is_active: input.isActive,
  };

  if (input.id) {
    const { error } = await client
      .from('employer_invitations')
      .update(payload)
      .eq('id', input.id);
    if (error) throw error;
  } else {
    const { error } = await client.from('employer_invitations').insert(payload);
    if (error) throw error;
  }

  await logAdminActivity({
    actorEmail,
    action: input.id ? 'Updated invitation campaign' : 'Created invitation campaign',
    targetType: 'campaign',
    targetId: cleanCode,
    details: payload.title,
  });
}

export async function adminDeleteEmployerInvitation(
  id: string,
  title = '',
  actorEmail = ''
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('employer_invitations').delete().eq('id', id);
  if (error) throw error;

  await logAdminActivity({
    actorEmail,
    action: 'Deleted invitation campaign',
    targetType: 'campaign',
    targetId: id,
    details: title,
  });
}

// ---------- EMPLOYER DELETE OWN JOB ----------

export async function deleteJobByEmployer(jobId: string, employerId: string): Promise<void> {
  const client = requireSupabase();
  await assertUserNotSuspended(employerId);
  const { error } = await client
    .from('jobs')
    .delete()
    .eq('id', jobId)
    .eq('employer_id', employerId);
  if (error) throw error;
}

// ---------- MARK ALL NOTIFICATIONS READ ----------

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw error;
}

// ---------- DIRECT MESSAGES (EMPLOYER <-> APPLICANT) ----------

function mapDirectMessage(r: Row): DirectMessage {
  return {
    id: r.id,
    applicationId: r.application_id ?? null,
    jobId: r.job_id ?? null,
    jobTitle: r.job_title || '',
    senderId: r.sender_id,
    senderName: r.sender_name || 'Member',
    recipientId: r.recipient_id,
    recipientName: r.recipient_name || 'Member',
    body: r.body || '',
    isRead: Boolean(r.is_read),
    createdAt: r.created_at ?? null,
  };
}

export async function listUserMessages(
  userId: string
): Promise<{ messages: DirectMessage[]; tableMissing: boolean }> {
  if (!supabase || !isUuid(userId)) return { messages: [], tableMissing: false };
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order('created_at', { ascending: true })
    .limit(200);

  if (error) {
    if (error.code === '42P01' || error.code === 'PGRST205') {
      return { messages: [], tableMissing: true };
    }
    throw error;
  }
  return { messages: (data || []).map(mapDirectMessage), tableMissing: false };
}

export async function sendDirectMessage(input: {
  applicationId?: string | null;
  jobId?: string | null;
  jobTitle?: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  body: string;
}): Promise<DirectMessage> {
  const client = requireSupabase();
  await assertUserNotSuspended(input.senderId);

  const cleanBody = clampString(input.body, 2000);
  if (!cleanBody) {
    throw new Error('Please write a message before sending.');
  }
  if (!isUuid(input.senderId) || !isUuid(input.recipientId)) {
    throw new Error('Invalid message participant identifier.');
  }
  if (input.senderId === input.recipientId) {
    throw new Error('You cannot send a message to yourself.');
  }
  if (!input.applicationId || !isUuid(input.applicationId)) {
    throw new Error(
      'Direct messages must be linked to a valid job application UUID.'
    );
  }
  const safeJobId = input.jobId && isUuid(input.jobId) ? input.jobId : null;

  const { data, error } = await client
    .from('messages')
    .insert({
      application_id: input.applicationId,
      job_id: safeJobId,
      job_title: clampString(input.jobTitle || '', 150),
      sender_id: input.senderId,
      sender_name: clampString(input.senderName || 'Member', 120),
      recipient_id: input.recipientId,
      recipient_name: clampString(input.recipientName || 'Member', 120),
      body: cleanBody,
      is_read: false,
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '42P01' || error.code === 'PGRST205') {
      throw new Error(
        'Direct messaging table is not installed yet. Run supabase/migrations_v3.sql in your Supabase SQL Editor.'
      );
    }
    throw error;
  }

  // Best-effort in-app notification for recipient
  await createNotification({
    userId: input.recipientId,
    title: `New message from ${clampString(input.senderName || 'Member', 60)}`,
    message: cleanBody.slice(0, 140),
    type: 'message',
    linkPage: 'messages',
  }).catch(() => {});

  return mapDirectMessage(data);
}

export async function markMessageRead(messageId: string): Promise<void> {
  if (!supabase || !isUuid(messageId)) return;
  await supabase.from('messages').update({ is_read: true }).eq('id', messageId);
}
