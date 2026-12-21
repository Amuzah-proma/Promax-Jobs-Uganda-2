# PROMAX JOBS UGANDA — Custom Icon Integration Directory

Drop your separately exported custom icon files into this folder (`/public/icons/`).
Supports **SVG**, **PNG**, and **WebP** files with transparency preserved.

## Suggested Filenames

| Registry Key | Suggested File | Used For |
| --- | --- | --- |
| `logo` | `/public/icons/app-logo.png` | Brand logo mark in navigation and footer |
| `home` | `/public/icons/home.svg` | Home navigation & quick action |
| `jobs` | `/public/icons/jobs.svg` | Find Jobs / Browse vacancies |
| `search` | `/public/icons/search.svg` | Search bar & discovery actions |
| `profile` | `/public/icons/profile.svg` | My Profile / Job Seeker Dashboard |
| `applications` | `/public/icons/applications.svg` | Applications tracking |
| `employer` | `/public/icons/employer.svg` | Employer Dashboard & Registration |
| `notifications` | `/public/icons/notifications.svg` | Notifications & alerts |
| `messages` | `/public/icons/messages.svg` | Direct Messages inbox |
| `settings` | `/public/icons/settings.svg` | Account Settings & security |
| `support` | `/public/icons/support.svg` | Help & Support centre |
| `admin` | `/public/icons/admin.svg` | Administrator Control Centre |
| `upload` | `/public/icons/upload.svg` | CV / resume file upload |
| `location` | `/public/icons/location.svg` | Uganda district & location filter |
| `salary` | `/public/icons/salary.svg` | UGX salary filter & pay info |
| `verification` | `/public/icons/verification.svg` | Verified employer badge & safety |

## How to Activate a Custom Icon

1. Upload the file into `/public/icons/` (using the suggested filename or any `.svg` / `.png` / `.webp` filename).
2. Open `/src/components/AppIcon.tsx`.
3. Update the matching entry in `ICON_REGISTRY` with the exact file path (`customSrc: '/icons/your-file.svg'`) and set `customEnabled: true`.

Every screen using `<AppIcon name="..." />` updates automatically with proper sizing, aspect-ratio preservation (`object-contain`), and automatic fallback to crisp Lucide icons if an image fails to load. No broken-image placeholders are ever displayed.

> **Status:** No custom icon files have been supplied yet. All icons currently render crisp Lucide vector fallbacks with zero 404 console errors.
