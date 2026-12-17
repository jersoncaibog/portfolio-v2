import type { SVGProps } from "react";

export {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  AwardIcon,
  BriefcaseIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FileTextIcon,
  GraduationCapIcon,
  ImagesIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
} from "lucide-react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

// lucide-react has no brand icons, so these two stay hand-drawn in the same style.
function BrandIcon({ children, size = 24, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function GitHubIcon(props: IconProps) {
  return (
    <BrandIcon {...props}>
      <path d="M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5a3 3 0 0 0-.9-2.3c3-.3 6-1.5 6-6.7a5.2 5.2 0 0 0-1.4-3.6 4.8 4.8 0 0 0-.1-3.6s-1.1-.3-3.7 1.4a12.7 12.7 0 0 0-6.6 0C5.7 1 4.6 1.3 4.6 1.3a4.8 4.8 0 0 0-.1 3.6A5.2 5.2 0 0 0 3 8.5c0 5.2 3 6.4 6 6.7a3 3 0 0 0-.9 2.3V21" />
    </BrandIcon>
  );
}

export function LinkedInIcon(props: IconProps) {
  return (
    <BrandIcon {...props}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </BrandIcon>
  );
}
