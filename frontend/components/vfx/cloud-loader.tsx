import { cn } from "@/lib/utils";

/**
 * Waiting, in this app's own language: the cloud messenger carrying rain.
 * Decorative; keep the loading sentence next to it for screen readers.
 */
export function CloudLoader({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 56"
      fill="none"
      aria-hidden="true"
      className={cn("cloud-loader h-14 w-16 text-sky-500 dark:text-sky-300", className)}
    >
      <g className="cloud-loader__rain" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <path d="M21 38v6" />
        <path d="M32 38v6" />
        <path d="M43 38v6" />
      </g>
      <path
        className="cloud-loader__cloud"
        d="M19 34a10 10 0 0 1-1.2-19.9A15 15 0 0 1 46.4 16 9.2 9.2 0 0 1 46 34Z"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
