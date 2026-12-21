import { useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Award,
  BadgeCheck,
  Banknote,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileBarChart,
  FileText,
  Filter,
  HardHat,
  HelpCircle,
  Home,
  Info,
  KeyRound,
  Laptop,
  LayoutGrid,
  LucideIcon,
  Map,
  MapPin,
  MessageSquare,
  MoreVertical,
  Newspaper,
  Pencil,
  RefreshCw,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Upload,
  User,
  Users,
  X,
  XCircle,
} from 'lucide-react';

export type AppIconName =
  // Core brand & navigation
  | 'logo'
  | 'home'
  | 'jobs'
  | 'categories'
  | 'search'
  | 'profile'
  | 'applications'
  | 'employer'
  | 'notifications'
  | 'messages'
  | 'settings'
  | 'support'
  | 'admin'
  // Admin suite
  | 'admin-users'
  | 'admin-reports'
  | 'admin-analytics'
  | 'admin-cms'
  | 'admin-security'
  | 'admin-permissions'
  // Location & work
  | 'location'
  | 'uganda-map'
  | 'kampala'
  | 'remote'
  | 'office'
  | 'job-site'
  | 'salary'
  | 'calendar'
  | 'working-hours'
  | 'experience'
  // Status & actions
  | 'verification'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'active'
  | 'inactive'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'upload'
  | 'download'
  | 'edit'
  | 'delete'
  | 'share'
  | 'refresh'
  | 'filter'
  | 'sort'
  | 'back'
  | 'forward'
  | 'close'
  | 'more';

export interface IconRegistryEntry {
  /** Served local asset path (/assets/aistudio/* or /icons/*) */
  customSrc: string;
  /** True only when a real supplied icon file exists at `customSrc` */
  customEnabled: boolean;
  /** Default Lucide vector fallback icon */
  fallback: LucideIcon;
  /** Accessible default label */
  label: string;
  /** Optional default destination page when rendered as a clickable tile */
  hasSquircleTile?: boolean;
}

/**
 * Centralized icon registry for PROMAX JOBS UGANDA.
 * Uses the user-supplied official brand logo and custom app icon suite saved
 * under /public/assets/aistudio/, with graceful Lucide vector fallbacks for
 * slots without custom artwork and automatic `onError` recovery.
 *
 * Intentionally excludes live-payment icons (MTN/Airtel/Wallet/Withdraw)
 * while the platform operates under its Free Launch Pilot.
 */
export const ICON_REGISTRY: Record<AppIconName, IconRegistryEntry> = {
  // Core brand & navigation
  logo: {
    customSrc: '/assets/aistudio/file_00000000b36c820e821f74e4f14cacf7_4257d315.png',
    customEnabled: true,
    fallback: Briefcase,
    label: 'Promax Jobs Uganda',
    hasSquircleTile: true,
  },
  home: {
    customSrc: '/icons/home.svg',
    customEnabled: false,
    fallback: Home,
    label: 'Home',
  },
  jobs: {
    customSrc: '/assets/aistudio/Location_and_Work_-_Briefcase__2__20261220_055932_0272_71a02e8b.png',
    customEnabled: true,
    fallback: Briefcase,
    label: 'Find Jobs',
    hasSquircleTile: true,
  },
  categories: {
    customSrc: '/assets/aistudio/1797735660789_dd5ac5ed.png',
    customEnabled: true,
    fallback: LayoutGrid,
    label: 'Job Categories',
    hasSquircleTile: true,
  },
  search: {
    customSrc: '/icons/search.svg',
    customEnabled: false,
    fallback: Search,
    label: 'Search Jobs',
  },
  profile: {
    customSrc: '/icons/profile.svg',
    customEnabled: false,
    fallback: User,
    label: 'My Profile',
  },
  applications: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Approved__2__20261220_055931_0240_d3464a99.png',
    customEnabled: true,
    fallback: FileText,
    label: 'Applications',
    hasSquircleTile: true,
  },
  employer: {
    customSrc: '/assets/aistudio/Location_and_Work_-_Office_Location__2__20261220_055932_0266_f5e7b514.png',
    customEnabled: true,
    fallback: Building2,
    label: 'Employer Dashboard',
    hasSquircleTile: true,
  },
  notifications: {
    customSrc: '/icons/notifications.svg',
    customEnabled: false,
    fallback: Bell,
    label: 'Notifications',
  },
  messages: {
    customSrc: '/assets/aistudio/1797735783035_c7b93a8d.png',
    customEnabled: true,
    fallback: MessageSquare,
    label: 'Messages',
    hasSquircleTile: true,
  },
  settings: {
    customSrc: '/assets/aistudio/Administrator_-_System_Settings__2__20261220_055931_0235_58546b66.png',
    customEnabled: true,
    fallback: Settings,
    label: 'Settings',
    hasSquircleTile: true,
  },
  support: {
    customSrc: '/assets/aistudio/Communication_-_Customer_Support__2__20261220_055929_0206_fc9ee088.png',
    customEnabled: true,
    fallback: HelpCircle,
    label: 'Help and Support',
    hasSquircleTile: true,
  },
  admin: {
    customSrc: '/assets/aistudio/Administrator_-_Admin_Dashboard__2__20261220_055930_0221_d1ba1895.png',
    customEnabled: true,
    fallback: ShieldCheck,
    label: 'Admin Dashboard',
    hasSquircleTile: true,
  },

  // Admin suite
  'admin-users': {
    customSrc: '/assets/aistudio/Administrator_-_Manage_Users__2__20261220_055930_0222_5d44d97e.png',
    customEnabled: true,
    fallback: Users,
    label: 'Manage Users',
    hasSquircleTile: true,
  },
  'admin-reports': {
    customSrc: '/assets/aistudio/Administrator_-_Reports__2__20261220_055930_0232_b61d2031.png',
    customEnabled: true,
    fallback: FileBarChart,
    label: 'Reports',
    hasSquircleTile: true,
  },
  'admin-analytics': {
    customSrc: '/assets/aistudio/Administrator_-_Analytics__2__20261220_055931_0233_d3e3d5ab.png',
    customEnabled: true,
    fallback: BarChart3,
    label: 'Analytics',
    hasSquircleTile: true,
  },
  'admin-cms': {
    customSrc: '/assets/aistudio/Administrator_-_CMS__2__20261220_055931_0234_c35e9343.png',
    customEnabled: true,
    fallback: Newspaper,
    label: 'Ads & Plans',
    hasSquircleTile: true,
  },
  'admin-security': {
    customSrc: '/assets/aistudio/Administrator_-_Security__2__20261220_055931_0236_b29b960f.png',
    customEnabled: true,
    fallback: Activity,
    label: 'Security & Logs',
    hasSquircleTile: true,
  },
  'admin-permissions': {
    customSrc: '/assets/aistudio/Administrator_-_User_Permissions__2__20261220_055931_0237_e87b32e8.png',
    customEnabled: true,
    fallback: KeyRound,
    label: 'User Permissions',
    hasSquircleTile: true,
  },

  // Location & work
  location: {
    customSrc: '/assets/aistudio/Location_and_Work_-_Location_Pin__2__20261220_055932_0263_ee75142e.png',
    customEnabled: true,
    fallback: MapPin,
    label: 'Location',
    hasSquircleTile: true,
  },
  'uganda-map': {
    customSrc: '/assets/aistudio/Location_and_Work_-_Uganda_Map__2__20261220_055932_0262_f0ce7d93.png',
    customEnabled: true,
    fallback: Map,
    label: 'All 135 Uganda Districts',
    hasSquircleTile: true,
  },
  kampala: {
    customSrc: '/assets/aistudio/Location_and_Work_-_Kampala__2__20261220_055932_0264_18dd4ac9.png',
    customEnabled: true,
    fallback: Building2,
    label: 'Kampala Jobs',
    hasSquircleTile: true,
  },
  remote: {
    customSrc: '/assets/aistudio/Location_and_Work_-_Work_From_Home__2__20261220_055932_0265_cc40d7b2.png',
    customEnabled: true,
    fallback: Laptop,
    label: 'Remote Jobs',
    hasSquircleTile: true,
  },
  office: {
    customSrc: '/assets/aistudio/Location_and_Work_-_Office_Location__2__20261220_055932_0266_f5e7b514.png',
    customEnabled: true,
    fallback: Building2,
    label: 'Office Jobs',
    hasSquircleTile: true,
  },
  'job-site': {
    customSrc: '/assets/aistudio/Location_and_Work_-_Job_Site__2__20261220_055932_0267_3d6ca646.png',
    customEnabled: true,
    fallback: HardHat,
    label: 'Engineering & Site Work',
    hasSquircleTile: true,
  },
  salary: {
    customSrc: '/assets/aistudio/Location_and_Work_-_Salary__2__20261220_055932_0268_c5a71beb.png',
    customEnabled: true,
    fallback: Banknote,
    label: 'UGX Salary',
    hasSquircleTile: true,
  },
  calendar: {
    customSrc: '/assets/aistudio/Location_and_Work_-_Calendar__2__20261220_055932_0269_6abb398e.png',
    customEnabled: true,
    fallback: Calendar,
    label: 'Deadline',
    hasSquircleTile: true,
  },
  'working-hours': {
    customSrc: '/assets/aistudio/Location_and_Work_-_Working_Hours__2__20261220_055932_0270_e75d46c0.png',
    customEnabled: true,
    fallback: Clock,
    label: 'Working Hours',
    hasSquircleTile: true,
  },
  experience: {
    customSrc: '/assets/aistudio/Location_and_Work_-_Experience__2__20261220_055932_0271_d900476e.png',
    customEnabled: true,
    fallback: Award,
    label: 'Career Advice',
    hasSquircleTile: true,
  },

  // Status & actions
  verification: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Verified_Badge__2__20261220_055931_0238_b7fbc0f9.png',
    customEnabled: true,
    fallback: BadgeCheck,
    label: 'Verified Employer',
    hasSquircleTile: true,
  },
  pending: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Pending__2__20261220_055931_0239_df00810f.png',
    customEnabled: true,
    fallback: Clock,
    label: 'Pending',
    hasSquircleTile: true,
  },
  approved: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Approved__2__20261220_055931_0240_d3464a99.png',
    customEnabled: true,
    fallback: CheckCircle2,
    label: 'Approved',
    hasSquircleTile: true,
  },
  rejected: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Rejected__2__20261220_055931_0241_d9257f78.png',
    customEnabled: true,
    fallback: XCircle,
    label: 'Rejected',
    hasSquircleTile: true,
  },
  active: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Active__2__20261220_055931_0242_450a752e.png',
    customEnabled: true,
    fallback: ToggleRight,
    label: 'Active',
    hasSquircleTile: true,
  },
  inactive: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Inactive__2__20261220_055931_0243_7519dada.png',
    customEnabled: true,
    fallback: ToggleLeft,
    label: 'Inactive',
    hasSquircleTile: true,
  },
  success: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Success__2__20261220_055931_0246_8fd79edf.png',
    customEnabled: true,
    fallback: CheckCircle2,
    label: 'Success',
    hasSquircleTile: true,
  },
  warning: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Warning__2__20261220_055931_0247_af6f3d1a.png',
    customEnabled: true,
    fallback: AlertTriangle,
    label: 'Warning',
    hasSquircleTile: true,
  },
  error: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Error__2__20261220_055931_0248_809e74b2.png',
    customEnabled: true,
    fallback: AlertCircle,
    label: 'Error',
    hasSquircleTile: true,
  },
  info: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Information__2__20261220_055931_0249_317d0a38.png',
    customEnabled: true,
    fallback: Info,
    label: 'Information',
    hasSquircleTile: true,
  },
  upload: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Upload__2__20261220_055931_0250_69bab26f.png',
    customEnabled: true,
    fallback: Upload,
    label: 'Upload CV',
    hasSquircleTile: true,
  },
  download: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Download__2__20261220_055931_0251_0023660b.png',
    customEnabled: true,
    fallback: Download,
    label: 'Download',
    hasSquircleTile: true,
  },
  edit: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Edit__2__20261220_055931_0252_70d23c6c.png',
    customEnabled: true,
    fallback: Pencil,
    label: 'Edit',
    hasSquircleTile: true,
  },
  delete: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Delete__2__20261220_055931_0253_0ced4621.png',
    customEnabled: true,
    fallback: Trash2,
    label: 'Delete',
    hasSquircleTile: true,
  },
  share: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Share__2__20261220_055931_0254_7766c030.png',
    customEnabled: true,
    fallback: Share2,
    label: 'Share',
    hasSquircleTile: true,
  },
  refresh: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Refresh__2__20261220_055931_0255_8f55a57a.png',
    customEnabled: true,
    fallback: RefreshCw,
    label: 'Refresh',
    hasSquircleTile: true,
  },
  filter: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Filter__2__20261220_055932_0256_68c4ac09.png',
    customEnabled: true,
    fallback: Filter,
    label: 'Filter',
    hasSquircleTile: true,
  },
  sort: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Sort__2__20261220_055932_0257_867060c1.png',
    customEnabled: true,
    fallback: ArrowUpDown,
    label: 'Sort',
    hasSquircleTile: true,
  },
  back: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Back__2__20261220_055932_0258_561c45e5.png',
    customEnabled: true,
    fallback: ArrowLeft,
    label: 'Back',
    hasSquircleTile: true,
  },
  forward: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Forward__2__20261220_055932_0259_1392cd0e.png',
    customEnabled: true,
    fallback: ArrowRight,
    label: 'Forward',
    hasSquircleTile: true,
  },
  close: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_Close__2__20261220_055932_0260_190a9f55.png',
    customEnabled: true,
    fallback: X,
    label: 'Close',
    hasSquircleTile: true,
  },
  more: {
    customSrc: '/assets/aistudio/Status_and_Actions_-_More_Options__2__20261220_055932_0261_6fbf31aa.png',
    customEnabled: true,
    fallback: MoreVertical,
    label: 'More Options',
    hasSquircleTile: true,
  },
};

interface AppIconProps {
  name: AppIconName;
  className?: string;
  alt?: string;
  decorative?: boolean;
}

/**
 * Renders a supplied custom icon from /public/assets/aistudio/ when enabled,
 * or gracefully falls back to a crisp Lucide vector icon. Preserves aspect
 * ratio and transparency with `object-contain` and subtle squircle corners.
 */
export function AppIcon({
  name,
  className = 'w-5 h-5',
  alt,
  decorative = true,
}: AppIconProps) {
  const entry = ICON_REGISTRY[name];
  const [imgFailed, setImgFailed] = useState(false);

  if (entry.customEnabled && entry.customSrc && !imgFailed) {
    return (
      <img
        src={entry.customSrc}
        alt={decorative ? '' : alt || entry.label}
        aria-hidden={decorative ? true : undefined}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`object-contain shrink-0 select-none ${
          entry.hasSquircleTile ? 'rounded-[22%]' : ''
        } ${className}`}
      />
    );
  }

  const FallbackIcon = entry.fallback;
  return (
    <FallbackIcon
      className={`shrink-0 ${className}`}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : alt || entry.label}
    />
  );
}
