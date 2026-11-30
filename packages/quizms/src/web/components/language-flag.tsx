import type { ReactNode } from "react";

import clsx from "clsx";

function flag(content: ReactNode) {
  return content;
}

const flags: Record<string, ReactNode> = {
  it: flag(
    <>
      <rect width="20" height="40" fill="#009246" />
      <rect x="20" width="20" height="40" fill="#fff" />
      <rect x="40" width="20" height="40" fill="#ce2b37" />
    </>,
  ),
  en: flag(
    <>
      <rect width="60" height="40" fill="#012169" />
      <path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" strokeWidth="8" />
      <path d="M0,0 L60,40 M60,0 L0,40" stroke="#c8102e" strokeWidth="4" />
      <path d="M30,0 V40 M0,20 H60" stroke="#fff" strokeWidth="12" />
      <path d="M30,0 V40 M0,20 H60" stroke="#c8102e" strokeWidth="7" />
    </>,
  ),
  de: flag(
    <>
      <rect width="60" height="13.34" fill="#000" />
      <rect y="13.33" width="60" height="13.34" fill="#d00" />
      <rect y="26.66" width="60" height="13.34" fill="#ffce00" />
    </>,
  ),
  fr: flag(
    <>
      <rect width="20" height="40" fill="#002395" />
      <rect x="20" width="20" height="40" fill="#fff" />
      <rect x="40" width="20" height="40" fill="#ed2939" />
    </>,
  ),
  es: flag(
    <>
      <rect width="60" height="40" fill="#aa151b" />
      <rect y="10" width="60" height="20" fill="#f1bf00" />
    </>,
  ),
  pt: flag(
    <>
      <rect width="24" height="40" fill="#006600" />
      <rect x="24" width="36" height="40" fill="#ff0000" />
      <circle cx="24" cy="20" r="7" fill="#ff0" />
    </>,
  ),
  ro: flag(
    <>
      <rect width="20" height="40" fill="#002b7f" />
      <rect x="20" width="20" height="40" fill="#fcd116" />
      <rect x="40" width="20" height="40" fill="#ce1126" />
    </>,
  ),
  nl: flag(
    <>
      <rect width="60" height="13.34" fill="#ae1c28" />
      <rect y="13.33" width="60" height="13.34" fill="#fff" />
      <rect y="26.66" width="60" height="13.34" fill="#21468b" />
    </>,
  ),
  pl: flag(
    <>
      <rect width="60" height="20" fill="#fff" />
      <rect y="20" width="60" height="20" fill="#dc143c" />
    </>,
  ),
  hu: flag(
    <>
      <rect width="60" height="13.34" fill="#cd2a3e" />
      <rect y="13.33" width="60" height="13.34" fill="#fff" />
      <rect y="26.66" width="60" height="13.34" fill="#436f4d" />
    </>,
  ),
  uk: flag(
    <>
      <rect width="60" height="20" fill="#0057b7" />
      <rect y="20" width="60" height="20" fill="#ffd700" />
    </>,
  ),
  sv: flag(
    <>
      <rect width="60" height="40" fill="#006aa7" />
      <path d="M22,0 V40 M0,20 H60" stroke="#fecc00" strokeWidth="8" />
    </>,
  ),
  da: flag(
    <>
      <rect width="60" height="40" fill="#c60c30" />
      <path d="M22,0 V40 M0,20 H60" stroke="#fff" strokeWidth="7" />
    </>,
  ),
  fi: flag(
    <>
      <rect width="60" height="40" fill="#fff" />
      <path d="M22,0 V40 M0,20 H60" stroke="#003580" strokeWidth="8" />
    </>,
  ),
  bg: flag(
    <>
      <rect width="60" height="13.34" fill="#fff" />
      <rect y="13.33" width="60" height="13.34" fill="#00966e" />
      <rect y="26.66" width="60" height="13.34" fill="#d62612" />
    </>,
  ),
  cs: flag(
    <>
      <rect width="60" height="20" fill="#fff" />
      <rect y="20" width="60" height="20" fill="#d7141a" />
      <polygon points="0,0 30,20 0,40" fill="#11457e" />
    </>,
  ),
};

/** Small flag icon for a two-letter language code, or `null` if no flag is defined. */
export function LanguageFlag({ language, className }: { language: string; className?: string }) {
  const content = flags[language];
  if (!content) return null;
  return (
    <svg
      viewBox="0 0 60 40"
      aria-hidden="true"
      className={clsx(
        "h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] border border-base-content/15",
        className,
      )}>
      {content}
    </svg>
  );
}
LanguageFlag.displayName = "LanguageFlag";
