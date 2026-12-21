import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppPage } from '../types';
import { useAuth } from '../context/AuthContext';
import { AppIcon, ICON_REGISTRY } from './AppIcon';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
}

export function Navbar({ currentPage, onNavigate }: NavbarProps) {
  const { user, account, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigate = (page: AppPage) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    onNavigate('home');
  };

  const dashboardPage: AppPage = isAdmin
    ? 'admin-dashboard'
    : account?.role === 'employer'
    ? 'employer-dashboard'
    : 'seeker-dashboard';

  const navLinkClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors py-1 border-b-2 cursor-pointer ${
      active
        ? 'text-[#0a2240] border-[#1565d8]'
        : 'text-slate-600 border-transparent hover:text-[#0a2240] hover:border-slate-300'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6 lg:gap-8">
        {/* Zone 1: Brand wordmark (shows custom app-logo.png automatically when supplied & enabled) */}
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-2 font-display text-base sm:text-lg font-extrabold tracking-tight text-[#0a2240] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1565d8]"
        >
          {ICON_REGISTRY.logo.customEnabled && (
            <AppIcon name="logo" className="w-8 h-8 sm:w-9 sm:h-9 shadow-xs shrink-0" decorative />
          )}
          <span>
            PROMAX JOBS <span className="text-[#1565d8]">UGANDA</span>
          </span>
        </button>

        {/* Zone 2: Concise single-line navigation links (max 5) */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          <button
            type="button"
            onClick={() => navigate('browse')}
            className={navLinkClass(currentPage === 'browse' || currentPage === 'job-detail')}
          >
            Browse Jobs
          </button>
          <button
            type="button"
            onClick={() => navigate('invite-employer')}
            className={navLinkClass(currentPage === 'invite-employer')}
          >
            Invite Employer
          </button>
          {user ? (
            <>
              <button
                type="button"
                onClick={() => navigate(dashboardPage)}
                className={navLinkClass(
                  currentPage === 'seeker-dashboard' ||
                    currentPage === 'employer-dashboard' ||
                    currentPage === 'admin-dashboard' ||
                    currentPage === 'auth-employer'
                )}
              >
                {isAdmin ? 'Admin' : 'Dashboard'}
              </button>
              {account?.role === 'job_seeker' && !isAdmin ? (
                <button
                  type="button"
                  onClick={() => navigate('applications')}
                  className={navLinkClass(
                    currentPage === 'applications' || currentPage === 'saved-jobs'
                  )}
                >
                  Applications
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('career-advice')}
                  className={navLinkClass(currentPage === 'career-advice')}
                >
                  Career Advice
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="whitespace-nowrap shrink-0 text-sm font-medium text-slate-700 hover:text-red-700 transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate('career-advice')}
                className={navLinkClass(currentPage === 'career-advice')}
              >
                Career Advice
              </button>
              <button
                type="button"
                onClick={() => navigate('auth-employer')}
                className={navLinkClass(currentPage === 'auth-employer')}
              >
                Employers
              </button>
              <button
                type="button"
                onClick={() => navigate('auth-seeker')}
                className={navLinkClass(currentPage === 'auth-seeker')}
              >
                Sign In
              </button>
            </>
          )}
        </nav>

        {/* Zone 3: Single primary action button (desktop) + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          {user && (account?.role === 'employer' || isAdmin) ? (
            <button
              type="button"
              onClick={() => navigate('post-job')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              Post a Job
            </button>
          ) : user ? (
            <button
              type="button"
              onClick={() => navigate('saved-jobs')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-md bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              Saved Jobs
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('post-job')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              Post a Job
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-[#0a2240] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-lg">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="w-full text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => navigate('browse')}
            className="w-full text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Browse Jobs
          </button>
          <button
            type="button"
            onClick={() => navigate('career-advice')}
            className="w-full text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Career Advice
          </button>
          <button
            type="button"
            onClick={() => navigate('invite-employer')}
            className="w-full text-left px-3 py-3 rounded-md text-base font-medium text-[#1565d8] hover:bg-blue-50 cursor-pointer"
          >
            Invite an Employer
          </button>
          <button
            type="button"
            onClick={() => navigate('support')}
            className="w-full flex items-center gap-2.5 text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <AppIcon name="support" className="w-4 h-4 text-[#1565d8]" decorative />
            Help & Support
          </button>

          {user ? (
            <>
              <button
                type="button"
                onClick={() => navigate(dashboardPage)}
                className="w-full text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                {isAdmin ? 'Admin Control Centre' : 'My Dashboard'}
              </button>
              {account?.role === 'job_seeker' && !isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('applications')}
                    className="w-full text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    My Applications
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('saved-jobs')}
                    className="w-full text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    Saved Jobs
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('auth-employer')}
                    className="w-full text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    Register as Employer
                  </button>
                </>
              )}
              {(account?.role === 'employer' || isAdmin) && (
                <button
                  type="button"
                  onClick={() => navigate('post-job')}
                  className="w-full text-left px-3 py-3 rounded-md text-base font-semibold text-[#1565d8] hover:bg-blue-50 cursor-pointer"
                >
                  Post a Job
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('notifications')}
                className="w-full flex items-center gap-2.5 text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <AppIcon name="notifications" className="w-4 h-4 text-[#1565d8]" />
                Notifications
              </button>
              <button
                type="button"
                onClick={() => navigate('messages')}
                className="w-full flex items-center gap-2.5 text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <AppIcon name="messages" className="w-4 h-4 text-[#1565d8]" />
                Messages
              </button>
              <button
                type="button"
                onClick={() => navigate('settings')}
                className="w-full flex items-center gap-2.5 text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <AppIcon name="settings" className="w-4 h-4 text-[#1565d8]" decorative />
                Settings
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-3 rounded-md text-base font-medium text-red-700 hover:bg-red-50 cursor-pointer"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate('auth-seeker')}
                className="w-full text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Job Seeker Sign In
              </button>
              <button
                type="button"
                onClick={() => navigate('auth-employer')}
                className="w-full text-left px-3 py-3 rounded-md text-base font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Employer Sign In & Registration
              </button>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('post-job')}
                  className="w-full py-3 rounded-md bg-[#1565d8] text-white text-base font-semibold hover:bg-[#0f52b6] cursor-pointer"
                >
                  Post a Job
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </header>
  );
}
