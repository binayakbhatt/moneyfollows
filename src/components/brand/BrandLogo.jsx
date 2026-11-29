/**
 * Vector brand mark and horizontal wordmark matching the official moneyfollows.com identity:
 * - Rising path of dots leading into the Rupee Gold (#F2B134) coin with Deep Forest (#0B3B34) ₹
 * - Wordmark: light "money" + bold "follows" with tagline "Every rupee, on its best path."
 */
import { cn } from '@/lib/utils';

export function BrandMark({ className = 'h-10 w-10', variant = 'tile' }) {
  if (variant === 'inline') {
    // Open rising-dots + gold coin mark used beside the wordmark on light backgrounds
    return (
      <svg
        viewBox="0 0 64 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn('shrink-0', className)}
        aria-hidden="true"
      >
        <circle cx="6" cy="36" r="2.8" fill="#8EA59F" />
        <circle cx="15" cy="31" r="4" fill="#4E6F68" />
        <circle cx="25.5" cy="24.5" r="5.2" fill="#0B3B34" />
        <circle cx="43.5" cy="19.5" r="15.5" fill="#F2B134" />
        <path
          d="M36.5 13H50.5M36.5 18.2H50.5M40.8 13C44.3 13 46.6 15 46.6 18C46.6 21.1 44.2 23 40.6 23H37.8L46.8 30.2"
          stroke="#0B3B34"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Rounded-square app icon mark (matches favicon.svg)
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#0B3B34" />
      <circle cx="11.5" cy="51" r="3.4" fill="#9EB2AC" />
      <circle cx="19" cy="44.5" r="5" fill="#E6EAE7" />
      <circle cx="38.5" cy="27.5" r="20.5" fill="#F2B134" />
      <path
        d="M29 18.5H47.5M29 25.5H47.5M34.5 18.5C39.2 18.5 42.3 21.1 42.3 25.2C42.3 29.4 39.1 32 34.2 32H30.5L42.5 41.5"
        stroke="#0B3B34"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({ showTagline = true, dark = false, className }) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <BrandMark className="h-10 w-10 shadow-xs" variant="tile" />
      <span className="flex flex-col">
        <span
          className={cn(
            'text-[19px] leading-none tracking-tight',
            dark ? 'text-[#FAF7EE]' : 'text-[#0B3B34]'
          )}
        >
          <span className="font-normal">money</span>
          <span className="font-extrabold">follows</span>
          <span className={cn('text-sm font-semibold', dark ? 'text-[#F2B134]' : 'text-[#3D5C56]')}>
            .com
          </span>
        </span>
        {showTagline && (
          <span
            className={cn(
              'mt-1 text-[11px] font-medium leading-none',
              dark ? 'text-[#B8CCC6]' : 'text-[#3D5C56]'
            )}
          >
            Every rupee, on its best path.
          </span>
        )}
      </span>
    </span>
  );
}
