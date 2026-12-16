export function createWorkerAvatarDataUri(
  name: string,
  bgHex: string,
  shirtHex: string,
  accentHex = "#1e3a8a"
): string {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgHex}"/>
        <stop offset="100%" stop-color="${accentHex}"/>
      </linearGradient>
    </defs>
    <rect width="160" height="160" rx="28" fill="url(#bg)"/>
    <circle cx="80" cy="60" r="28" fill="#f5d0b5"/>
    <path d="M52 54c0-18 13-30 28-30s28 12 28 30c-6-8-16-12-28-12s-22 4-28 12z" fill="#1f2937"/>
    <path d="M32 152c4-32 23-48 48-48s44 16 48 48z" fill="${shirtHex}"/>
    <path d="M67 105l13 14 13-14" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>
    <circle cx="128" cy="128" r="22" fill="#ffffff" opacity="0.92"/>
    <text x="128" y="134" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" text-anchor="middle" fill="${accentHex}">${initials}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
