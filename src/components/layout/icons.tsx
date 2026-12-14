/** Inline stroke icons (24px grid, currentColor) — no icon font or extra dependency. */
import type { SVGProps } from 'react'

function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      {children}
    </svg>
  )
}

export const HomeIcon = () => (
  <Icon>
    <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
  </Icon>
)

export const EntriesIcon = () => (
  <Icon>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M8 16 16 8M10 8h6v6" />
  </Icon>
)

export const LogoutIcon = () => (
  <Icon>
    <path d="M12 3v8M7.5 6.3a7 7 0 1 0 9 0" />
  </Icon>
)

export const BellIcon = () => (
  <Icon>
    <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9M10 19a2 2 0 0 0 4 0" />
  </Icon>
)

export const MenuIcon = () => (
  <Icon>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </Icon>
)

export const PinIcon = () => (
  <Icon width="16" height="16">
    <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </Icon>
)

export const CalendarIcon = () => (
  <Icon width="16" height="16">
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </Icon>
)

export const CloseIcon = () => (
  <Icon>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
)

export const EyeIcon = ({ off }: { off?: boolean }) => (
  <Icon>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="M4 4l16 16" />}
  </Icon>
)

/** Product mark: two people, used in the sidebar and login card. */
export const BrandMark = () => (
  <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden>
    <circle cx="11" cy="12" r="4" fill="currentColor" />
    <circle cx="21" cy="12" r="4" fill="currentColor" opacity=".65" />
    <path d="M5 25c1-4.5 3.5-6.5 6-6.5s5 2 6 6.5zM15 25c1-4.5 3.5-6.5 6-6.5s5 2 6 6.5z" fill="currentColor" />
  </svg>
)
