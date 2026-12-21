import { ALL_UGANDA_DISTRICTS } from './data/ugandaDistricts';

export type UserRole = 'job_seeker' | 'employer' | 'admin';

export type EmployerVerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type JobStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'closed' | 'removed';

export type WorkMode = 'On-site' | 'Remote' | 'Hybrid';

export type EmploymentType =
  | 'Full-time'
  | 'Part-time'
  | 'Contract'
  | 'Temporary'
  | 'Internship';

export type SalaryCurrency = 'UGX' | 'USD';

export type ApplicationStatus =
  | 'submitted'
  | 'under_review'
  | 'shortlisted'
  | 'interview'
  | 'rejected'
  | 'hired'
  | 'withdrawn';

export type AvailabilityStatus = 'immediate' | 'two_weeks' | 'one_month' | 'not_looking';

export type NotificationType = 'application' | 'verification' | 'job_status' | 'message' | 'system';

export type AdPlacement = 'home_banner' | 'browse_sidebar' | 'career_banner';

export type ReportReason =
  | 'payment_request'
  | 'fake_company'
  | 'misleading_details'
  | 'expired_vacancy'
  | 'harassment'
  | 'other';

export type ReportStatus = 'open' | 'investigating' | 'resolved' | 'dismissed';

export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'waived';

export type PlanTier = 'free_pilot' | 'standard' | 'enterprise';

export type SubscriptionStatus = 'active' | 'expired' | 'cancelled';

export type ActivityTargetType =
  | 'employer'
  | 'job'
  | 'user'
  | 'settings'
  | 'category'
  | 'campaign'
  | 'report'
  | 'ad'
  | 'system';

export type AppPage =
  | 'home'
  | 'browse'
  | 'job-detail'
  | 'auth-seeker'
  | 'auth-employer'
  | 'invite-employer'
  | 'seeker-dashboard'
  | 'employer-dashboard'
  | 'post-job'
  | 'applications'
  | 'saved-jobs'
  | 'notifications'
  | 'messages'
  | 'settings'
  | 'support'
  | 'career-advice'
  | 'admin-dashboard';

export interface DirectMessage {
  id: string;
  applicationId: string | null;
  jobId: string | null;
  jobTitle: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  body: string;
  isRead: boolean;
  createdAt: string | null;
}

export interface MessageThreadTarget {
  applicationId?: string | null;
  jobId?: string | null;
  jobTitle?: string;
  recipientId: string;
  recipientName: string;
}

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  phone?: string;
  location?: string;
  photoUrl?: string;
  isSuspended: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface SeekerProfile {
  userId: string;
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
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Employer {
  requestId?: string;
  ownerId: string;
  companyName: string;
  industry: string;
  contactName?: string;
  location: string;
  address: string;
  website: string;
  businessRegNumber: string;
  contactEmail: string;
  contactPhone: string;
  description: string;
  referralCode?: string;
  verificationStatus: EmployerVerificationStatus;
  rejectionReason: string;
  isDemo: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface PlatformSettings {
  appName: string;
  slogan: string;
  homepageAnnouncement: string;
  maintenanceAnnouncement: string;
  contactEmail: string;
  contactPhone: string;
  aboutText: string;
  termsUrl: string;
  privacyUrl: string;
  updatedAt: string | null;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  appName: 'PROMAX JOBS UGANDA',
  slogan: 'Connecting Uganda to Jobs.',
  homepageAnnouncement: '',
  maintenanceAnnouncement: '',
  contactEmail: 'amuzahpromax@gmail.com',
  contactPhone: '+256 743 938 194',
  aboutText:
    'Promax Jobs Uganda connects genuine employers with job seekers across all districts of Uganda. Job applications are always free for candidates, and employer registration starts free.',
  termsUrl: '',
  privacyUrl: '',
  updatedAt: null,
};

export interface AdminActivityLog {
  id: string;
  actorId: string | null;
  actorEmail: string;
  action: string;
  targetType: ActivityTargetType;
  targetId: string;
  details: string;
  createdAt: string | null;
}

export interface EmployerInvitation {
  id: string;
  title: string;
  targetSector: string;
  message: string;
  referralCode: string;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Job {
  id: string;
  employerId: string;
  companyName: string;
  companyVerified: boolean;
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
  status: JobStatus;
  isFeatured: boolean;
  isDemo: boolean;
  demoLabel: string;
  rejectionReason: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  applicantId: string;
  employerId: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  applicantLocation: string;
  coverMessage: string;
  cvFileName: string;
  cvPath: string;
  status: ApplicationStatus;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface SavedJob {
  id: string;
  userId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  location: string;
  category: string;
  employmentType: string;
  isDemo: boolean;
  createdAt: string | null;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  linkPage: string;
  isRead: boolean;
  createdAt: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  order: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  planName: string;
  amount: number;
  currency: SalaryCurrency;
  status: PaymentStatus;
  reference: string;
  notes: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface SubscriptionRecord {
  id: string;
  employerId: string;
  planTier: PlanTier;
  status: SubscriptionStatus;
  maxActiveJobs: number;
  expiresAt: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Advertisement {
  id: string;
  title: string;
  sponsorName: string;
  description: string;
  ctaLabel: string;
  targetUrl: string;
  placement: AdPlacement;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  jobId: string;
  jobTitle: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  resolutionNote: string;
  createdAt: string | null;
  updatedAt: string | null;
}

// Synchronized with supabase/schema.sql constraints
export const BLUEPRINT_LIMITS = {
  idMaxLen: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  emailMaxLen: 200,
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  slugPattern: /^[a-z0-9-]+$/,
  displayNameMaxLen: 120,
  phoneMaxLen: 40,
  locationMaxLen: 80,
  headlineMaxLen: 160,
  educationMaxLen: 300,
  summaryMaxLen: 2000,
  skillsMaxCount: 20,
  skillMaxLen: 60,
  companyNameMaxLen: 150,
  industryMaxLen: 100,
  addressMaxLen: 240,
  websiteMaxLen: 300,
  regNumberMaxLen: 80,
  descriptionMaxLen: 5000,
  requirementsMaxLen: 3000,
  responsibilitiesMaxLen: 3000,
  jobTitleMaxLen: 150,
  coverLetterMaxLen: 4000,
  cvFileNameMaxLen: 180,
  cvUrlMaxLen: 600,
  cvExternalMaxLen: 500,
  employerNotesMaxLen: 1000,
  reportDetailsMaxLen: 1500,
  rejectionReasonMaxLen: 500,
  adTitleMaxLen: 120,
  adDescMaxLen: 300,
} as const;


export const DEFAULT_CATEGORIES: Array<{ name: string; slug: string; description: string; order: number }> = [
  { name: 'Government', slug: 'government', description: 'Ministries, local governments, and public agencies across Uganda.', order: 1 },
  { name: 'NGOs', slug: 'ngos', description: 'Non-governmental, humanitarian, and development sector roles.', order: 2 },
  { name: 'Education', slug: 'education', description: 'Schools, universities, lecturing, and training opportunities.', order: 3 },
  { name: 'Healthcare', slug: 'healthcare', description: 'Doctors, nurses, pharmacists, lab staff, and public health.', order: 4 },
  { name: 'Engineering', slug: 'engineering', description: 'Civil, electrical, mechanical, and telecom engineering.', order: 5 },
  { name: 'Construction', slug: 'construction', description: 'Site supervisors, architects, quantity surveyors, and trades.', order: 6 },
  { name: 'IT', slug: 'it', description: 'Software development, systems administration, data, and support.', order: 7 },
  { name: 'Banking', slug: 'banking', description: 'Commercial banking, microfinance, risk, and branch operations.', order: 8 },
  { name: 'Accounting', slug: 'accounting', description: 'Finance officers, auditors, tax specialists, and bookkeepers.', order: 9 },
  { name: 'Sales', slug: 'sales', description: 'Business development, retail, telecom, and FMCG sales.', order: 10 },
  { name: 'Hospitality', slug: 'hospitality', description: 'Hotels, tourism, food & beverage, and customer service.', order: 11 },
  { name: 'Agriculture', slug: 'agriculture', description: 'Agronomy, agribusiness, extension services, and value chains.', order: 12 },
  { name: 'Transport', slug: 'transport', description: 'Logistics, fleet management, supply chain, and drivers.', order: 13 },
  { name: 'Security', slug: 'security', description: 'Corporate security, guarding operations, and safety officers.', order: 14 },
  { name: 'Internships', slug: 'internships', description: 'Graduate traineeships and university internship placements.', order: 15 },
  { name: 'Remote Jobs', slug: 'remote-jobs', description: 'Flexible remote roles open to candidates anywhere in Uganda.', order: 16 },
  { name: 'Part-Time Jobs', slug: 'part-time-jobs', description: 'Evening, weekend, shift-based, and short-term positions.', order: 17 },
];

export const UGANDA_LOCATIONS: readonly string[] = ALL_UGANDA_DISTRICTS;

export const GENERATED_IMAGES = {
  heroKampala: '/src/assets/images/hero_kampala_careers_1797694754901.jpg',
  interviewPrep: '/src/assets/images/career_interview_prep_1797694755122.jpg',
  cvWriting: '/src/assets/images/career_cv_writing_1797694755967.jpg',
  employerTeam: '/src/assets/images/employer_hiring_team_1797694755731.jpg',
  workplaceGrowth: '/src/assets/images/career_workplace_growth_1797694756761.jpg',
} as const;

export const DEMO_VACANCY_LABEL = 'DEMONSTRATION VACANCY — SAMPLE DATA ONLY (NOT A REAL JOB OFFER)';

export interface DemoJobSeed {
  id: string;
  companyName: string;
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
  isFeatured: boolean;
}

export const DEMO_JOBS_SEED: DemoJobSeed[] = [
  {
    id: 'demo-job-01',
    companyName: 'Sample Tech Co. (Demo Employer)',
    title: '[DEMO] Full-Stack Web Developer',
    category: 'IT',
    location: 'Kampala',
    workMode: 'Hybrid',
    employmentType: 'Full-time',
    salaryMin: 3500000,
    salaryMax: 5500000,
    salaryCurrency: 'UGX',
    showSalary: true,
    description:
      'DEMONSTRATION VACANCY: This sample listing demonstrates how IT roles appear on PROMAX JOBS UGANDA. It is not an active employment offer. Imagine joining a product team building reliable web applications for Ugandan small businesses.',
    requirements:
      'Bachelor’s degree in Computer Science, Software Engineering, or related experience. Familiarity with TypeScript, React, REST APIs, and relational or document databases. Strong problem-solving and team communication skills.',
    responsibilities:
      'Design and maintain responsive web interfaces. Write clean, well-tested server-side API endpoints. Collaborate with product designers on mobile-first features suited for Android devices.',
    deadline: '2027-03-31',
    isFeatured: true,
  },
  {
    id: 'demo-job-02',
    companyName: 'Sample Community Health Initiative (Demo NGO)',
    title: '[DEMO] Project Monitoring & Evaluation Officer',
    category: 'NGOs',
    location: 'Gulu',
    workMode: 'On-site',
    employmentType: 'Contract',
    salaryMin: 2800000,
    salaryMax: 4000000,
    salaryCurrency: 'UGX',
    showSalary: true,
    description:
      'DEMONSTRATION VACANCY: Sample NGO listing created strictly for previewing search, filtering, and application tracking on PROMAX JOBS UGANDA. No real employment contract is offered.',
    requirements:
      'Degree in Statistics, Development Studies, Public Health, or Economics. Minimum 2 years monitoring and evaluation experience. Proficiency in Excel, mobile data collection tools, and clear report writing.',
    responsibilities:
      'Track project indicators across participating sub-counties. Train field enumerators on accurate data collection. Prepare quarterly summary reports and learning briefs.',
    deadline: '2027-03-20',
    isFeatured: true,
  },
  {
    id: 'demo-job-03',
    companyName: 'Sample Nile Civil Works (Demo Employer)',
    title: '[DEMO] Site Civil Engineer',
    category: 'Engineering',
    location: 'Jinja',
    workMode: 'On-site',
    employmentType: 'Full-time',
    salaryMin: 3000000,
    salaryMax: 4800000,
    salaryCurrency: 'UGX',
    showSalary: true,
    description:
      'DEMONSTRATION VACANCY: Illustrative engineering vacancy showing salary disclosure, site requirements, and district filtering for Jinja.',
    requirements:
      'BSc in Civil Engineering. Working knowledge of structural drawings, AutoCAD, and site safety standards. Experience supervising road or commercial building projects.',
    responsibilities:
      'Oversee daily site execution and material quality checks. Coordinate subcontractors and weekly progress updates. Ensure strict occupational health and safety compliance.',
    deadline: '2027-04-10',
    isFeatured: true,
  },
  {
    id: 'demo-job-04',
    companyName: 'Sample Western Finance Group (Demo Employer)',
    title: '[DEMO] Branch Accountant',
    category: 'Accounting',
    location: 'Mbarara',
    workMode: 'On-site',
    employmentType: 'Full-time',
    salaryMin: 2200000,
    salaryMax: 3200000,
    salaryCurrency: 'UGX',
    showSalary: true,
    description:
      'DEMONSTRATION VACANCY: Sample accounting vacancy for testing the Mbarara regional filter and application workflow. Do not treat as a genuine vacancy.',
    requirements:
      'Degree in Commerce, Accounting, or Finance. CPA (U) or ACCA part-qualification is an advantage. Hands-on familiarity with accounting software and URA statutory filings.',
    responsibilities:
      'Reconcile daily branch ledgers and cash registers. Prepare monthly financial statements and variance notes. Support annual internal and external audits.',
    deadline: '2027-03-25',
    isFeatured: false,
  },
  {
    id: 'demo-job-05',
    companyName: 'Sample Lake Victoria Clinic (Demo Employer)',
    title: '[DEMO] Registered Nurse — Outpatient',
    category: 'Healthcare',
    location: 'Entebbe',
    workMode: 'On-site',
    employmentType: 'Full-time',
    salaryMin: 1800000,
    salaryMax: 2500000,
    salaryCurrency: 'UGX',
    showSalary: true,
    description:
      'DEMONSTRATION VACANCY: Sample healthcare listing demonstrating Entebbe district discovery and free candidate applications.',
    requirements:
      'Diploma or Bachelor of Science in Nursing. Valid practicing license with the Uganda Nurses and Midwives Council. Compassionate patient care and strong triage skills.',
    responsibilities:
      'Deliver attentive outpatient nursing care. Maintain accurate patient records and medication charts. Collaborate with physicians on patient follow-up.',
    deadline: '2027-04-05',
    isFeatured: true,
  },
  {
    id: 'demo-job-06',
    companyName: 'Sample East Crest Academy (Demo Employer)',
    title: '[DEMO] Secondary School Mathematics Teacher',
    category: 'Education',
    location: 'Mbale',
    workMode: 'On-site',
    employmentType: 'Full-time',
    salaryMin: 1500000,
    salaryMax: 2200000,
    salaryCurrency: 'UGX',
    showSalary: false,
    description:
      'DEMONSTRATION VACANCY: Sample education opportunity showcasing how vacancies without disclosed salary display cleanly across PROMAX JOBS UGANDA.',
    requirements:
      'Bachelor of Science with Education (Mathematics). Registered with the Ministry of Education and Sports. Experience teaching O-Level and A-Level curricula.',
    responsibilities:
      'Plan engaging mathematics lessons aligned to national curriculum standards. Assess student progress and offer remedial guidance. Participate in academic department reviews.',
    deadline: '2027-03-30',
    isFeatured: false,
  },
  {
    id: 'demo-job-07',
    companyName: 'Sample Central Agro Supply (Demo Employer)',
    title: '[DEMO] Graduate Sales & Agronomy Intern',
    category: 'Internships',
    location: 'Mukono',
    workMode: 'Hybrid',
    employmentType: 'Internship',
    salaryMin: 600000,
    salaryMax: 900000,
    salaryCurrency: 'UGX',
    showSalary: true,
    description:
      'DEMONSTRATION VACANCY: Sample internship vacancy demonstrating Mukono district filtering and entry-level opportunities for Ugandan graduates.',
    requirements:
      'Recent graduate or final-year student in Agriculture, Agribusiness, or Marketing. Willingness to travel within central Uganda. Clear communication in English and Luganda is helpful.',
    responsibilities:
      'Assist senior agronomists with farmer demonstration plots. Document seasonal product feedback from agro-dealers. Support digital outreach and customer follow-up.',
    deadline: '2027-04-15',
    isFeatured: false,
  },
  {
    id: 'demo-job-08',
    companyName: 'Sample Digital Support Studio (Demo Employer)',
    title: '[DEMO] Remote Customer Support Specialist',
    category: 'Remote Jobs',
    location: 'Remote (Uganda-wide)',
    workMode: 'Remote',
    employmentType: 'Part-time',
    salaryMin: 1200000,
    salaryMax: 1800000,
    salaryCurrency: 'UGX',
    showSalary: true,
    description:
      'DEMONSTRATION VACANCY: Sample remote and part-time listing showing flexible opportunities accessible from Wakiso, Kampala, or anywhere across Uganda.',
    requirements:
      'Reliable internet connection and personal laptop. Excellent written English communication. Prior customer service or helpdesk experience is an advantage.',
    responsibilities:
      'Respond promptly to email and chat inquiries. Escalate technical issues with clear reproduction notes. Update internal help documentation based on frequent questions.',
    deadline: '2027-04-20',
    isFeatured: true,
  },
];

export interface CareerArticle {
  id: string;
  title: string;
  category: string;
  readTime: string;
  image: string;
  summary: string;
  sections: Array<{ heading: string; body: string }>;
}

export const CAREER_ADVICE_ARTICLES: CareerArticle[] = [
  {
    id: 'uganda-cv-guide',
    title: 'How to Write a Clear, Job-Winning CV for Ugandan Employers',
    category: 'CV & Applications',
    readTime: '5 min read',
    image: GENERATED_IMAGES.cvWriting,
    summary:
      'Structure your education, practical experience, and measurable achievements so busy hiring managers in Kampala and regional towns can scan your strengths in under 30 seconds.',
    sections: [
      {
        heading: 'Lead with a Focused Summary',
        body: 'Start directly beneath your name, phone number, email, and district with two to three concise lines stating your field, years of experience, and the specific role you are targeting. Avoid generic phrases and focus on skills employers actively search for.',
      },
      {
        heading: 'Highlight Measurable Outcomes',
        body: 'Instead of listing only duties, describe what changed because of your work. For example: reconciled monthly branch accounts across four districts, supported field surveys reaching 650 households, or cut ticket response times by one third.',
      },
      {
        heading: 'Keep Formatting Clean and Mobile-Ready',
        body: 'Many recruiters review applications on Android phones or tablets before opening them on desktop. Use a single-column PDF, readable fonts, clear section headings, and save the file as FirstName_LastName_CV.pdf.',
      },
      {
        heading: 'Prepare Relevant Referees',
        body: 'Include two or three professional or academic referees who know your recent work well, and let them know before applying so they are prepared for a verification call.',
      },
    ],
  },
  {
    id: 'interview-preparation',
    title: 'Preparing for Structured Interviews with Corporate & NGO Panels',
    category: 'Interviews',
    readTime: '6 min read',
    image: GENERATED_IMAGES.interviewPrep,
    summary:
      'Practical tips for handling competency-based questions, demonstrating cultural fit, and asking thoughtful questions that set you apart.',
    sections: [
      {
        heading: 'Use the STAR Method for Experience Questions',
        body: 'When a panel asks you to describe a challenge you solved, break your answer into Situation, Task, Action, and Result. Keep your story under two minutes and emphasize what you personally contributed.',
      },
      {
        heading: 'Research the Organization Thoroughly',
        body: 'Review the employer’s mandate, active districts, recent projects, and mission before your interview. Mentioning how your skills support their work in Uganda shows genuine preparation.',
      },
      {
        heading: 'Arrive Prepared for Practical Checks',
        body: 'Bring printed copies of your CV, national ID, and certified academic transcripts in a neat folder. For technical roles, be ready to walk through a portfolio example or short practical exercise.',
      },
      {
        heading: 'Ask Meaningful Closing Questions',
        body: 'When invited to ask questions, inquire about how success is measured during the first 90 days, team structure, or upcoming priorities rather than jumping straight to benefits.',
      },
    ],
  },
  {
    id: 'spotting-job-scams',
    title: 'Staying Safe: How to Spot and Report Fake Vacancies in Uganda',
    category: 'Safety Guide',
    readTime: '4 min read',
    image: GENERATED_IMAGES.workplaceGrowth,
    summary:
      'Job seekers should never pay to apply for a job. Learn the most common warning signs of fraudulent recruitment and how to protect your personal details.',
    sections: [
      {
        heading: 'Never Pay Application, Interview, or Training Fees',
        body: 'Legitimate employers and PROMAX JOBS UGANDA will never ask you to send mobile money for shortlisting, medical checks before an official offer, uniforms, or processing fees.',
      },
      {
        heading: 'Check Official Verification & Email Domains',
        body: 'Verify that company names match registered organizations and be cautious of urgent offers sent exclusively from personal webmail accounts with no formal interview process.',
      },
      {
        heading: 'Protect Sensitive Documents',
        body: 'Only share copies of your National ID, passport, or financial details after confirming the identity of the employer and receiving a formal interview or written offer.',
      },
      {
        heading: 'Report Suspicious Listings Immediately',
        body: 'Every vacancy page on PROMAX JOBS UGANDA includes a Report Suspicious Vacancy action. Reporting questionable listings helps our administrators investigate and keep the community safe.',
      },
    ],
  },
  {
    id: 'employer-hiring-standards',
    title: 'Hiring Legitimate Talent Faster Across Uganda’s Regions',
    category: 'For Employers',
    readTime: '4 min read',
    image: GENERATED_IMAGES.employerTeam,
    summary:
      'How transparent job descriptions, district clarity, and structured shortlisting attract stronger applicants from Kampala, Wakiso, Gulu, Mbarara, Jinja, and Mbale.',
    sections: [
      {
        heading: 'Write Clear Role Scope & Deadlines',
        body: 'Specify exact duty station, work mode (On-site, Hybrid, or Remote), contract duration, and key qualifications so candidates can self-assess accurately before applying.',
      },
      {
        heading: 'Share Realistic Salary Ranges When Possible',
        body: 'Transparent salary bands reduce mismatch later in the hiring process and encourage qualified professionals to apply promptly.',
      },
      {
        heading: 'Update Candidate Statuses Respectfully',
        body: 'Using the built-in shortlisting and interview statuses keeps your hiring pipeline organized and strengthens your organization’s reputation among Ugandan job seekers.',
      },
    ],
  },
];
