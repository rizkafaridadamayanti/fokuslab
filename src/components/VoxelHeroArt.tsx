export function VoxelBlockMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      {/* Crisp Low-Poly Sky Blue Game Cube */}
      <polygon points="16,3 28,9.5 16,16 4,9.5" fill="#A5D8FF" />
      <polygon points="16,5 25,9.5 16,14 7,9.5" fill="#2B7BF6" />
      <polygon points="4,9.5 16,16 16,28.5 4,22" fill="#4C95FA" />
      <polygon points="28,9.5 16,16 16,28.5 28,22" fill="#1D5FD1" />
      <rect x="13.5" y="7.5" width="5" height="3.5" rx="1" fill="#F8FCFF" />
    </svg>
  );
}

export function VoxelHeroArt() {
  return (
    <div className="relative w-full h-full min-h-[230px] sm:min-h-[280px] select-none overflow-hidden">
      <svg
        viewBox="0 0 640 320"
        className="absolute inset-0 block w-full h-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="arcadeCalmGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FCFDFE" />
            <stop offset="55%" stopColor="#EFF4FE" />
            <stop offset="100%" stopColor="#DCE8FD" />
          </linearGradient>
          <linearGradient id="leftFade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FCFDFE" stopOpacity="1" />
            <stop offset="22%" stopColor="#FCFDFE" stopOpacity="0.65" />
            <stop offset="46%" stopColor="#FCFDFE" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="leftFadeDark" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1D263B" stopOpacity="1" />
            <stop offset="22%" stopColor="#1D263B" stopOpacity="0.65" />
            <stop offset="46%" stopColor="#1D263B" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Soft Pastel Mist Backdrop */}
        <rect width="640" height="320" fill="url(#arcadeCalmGrad)" />

        {/* Subtle Pastel Dot Matrix */}
        <g fill="#7C9CF2" opacity="0.14">
          <circle cx="220" cy="44" r="2" />
          <circle cx="250" cy="44" r="2" />
          <circle cx="280" cy="44" r="2" />
          <circle cx="310" cy="44" r="2" />
          <circle cx="220" cy="74" r="2" />
          <circle cx="250" cy="74" r="2" />
          <circle cx="280" cy="74" r="2" />
          <circle cx="310" cy="74" r="2" />
          <circle cx="520" cy="44" r="2" />
          <circle cx="550" cy="44" r="2" />
          <circle cx="580" cy="44" r="2" />
        </g>

        {/* Minimal Floating Clouds */}
        <g fill="#FFFFFF" opacity="0.92">
          <rect x="210" y="38" width="66" height="14" rx="4" />
          <rect x="226" y="26" width="34" height="14" rx="4" />
          <rect x="514" y="34" width="74" height="14" rx="4" />
          <rect x="532" y="22" width="38" height="14" rx="4" />
        </g>

        {/* Soft Pastel Puzzle Blocks */}
        <g>
          <rect x="304" y="76" width="42" height="42" rx="10" fill="#7EA5F8" />
          <rect x="304" y="76" width="42" height="34" rx="10" fill="#9BBDFC" />
          <rect x="319" y="85" width="12" height="16" rx="3" fill="#EFF5FF" />
          <rect x="272" y="88" width="10" height="10" rx="2" fill="#B8D1FC" />
          <rect x="364" y="66" width="12" height="12" rx="3" fill="#A5DFCE" />
        </g>

        {/* Soft Pastel Handheld Console Diorama */}
        <g>
          {/* Soft Slate Background Silhouettes */}
          <rect x="182" y="218" width="128" height="82" rx="10" fill="#D4E0F2" opacity="0.65" />
          <rect x="214" y="192" width="70" height="36" rx="8" fill="#BDCCE3" opacity="0.55" />

          {/* Console Base Pedestal (Dusty Slate) */}
          <rect x="310" y="206" width="310" height="94" rx="18" fill="#647794" />
          <rect x="310" y="194" width="310" height="94" rx="18" fill="#7C8FA9" />
          <rect x="326" y="208" width="278" height="66" rx="12" fill="#647794" />

          {/* Sleek Cream-White Handheld Console */}
          <rect x="372" y="114" width="214" height="126" rx="24" fill="#D5E0F0" />
          <rect x="372" y="104" width="214" height="126" rx="24" fill="#FFFFFF" />

          {/* Console Screen (Soft Muted Slate-Blue) */}
          <rect x="424" y="122" width="110" height="72" rx="10" fill="#3B4D6B" />
          {/* Soft Pastel Screen Tiles */}
          <rect x="438" y="134" width="16" height="16" rx="3" fill="#94B6FA" />
          <rect x="458" y="134" width="16" height="16" rx="3" fill="#BBD3FC" />
          <rect x="478" y="134" width="16" height="16" rx="3" fill="#A5E0CE" />
          <rect x="498" y="134" width="16" height="16" rx="3" fill="#C4BDF9" />
          <rect x="438" y="156" width="36" height="10" rx="3" fill="#7D9CE5" />
          <rect x="478" y="156" width="36" height="10" rx="3" fill="#9FDAD0" />
          <rect x="450" y="174" width="56" height="6" rx="3" fill="#DCE6F7" />

          {/* Left D-Pad (Soft Slate) */}
          <rect x="386" y="150" width="26" height="10" rx="2" fill="#7A8CA6" />
          <rect x="394" y="142" width="10" height="26" rx="2" fill="#7A8CA6" />

          {/* Right Arcade A/B Buttons (Pastel Sky & Soft Mist) */}
          <circle cx="556" cy="146" r="8" fill="#8FB3FA" />
          <circle cx="570" cy="162" r="8" fill="#A5B4CC" />

          {/* Floating Focus Badge */}
          <rect x="546" y="62" width="48" height="48" rx="12" fill="#7B8FA8" />
          <rect x="546" y="56" width="48" height="48" rx="12" fill="#96A8C2" />
          <polygon points="573,66 560,84 570,84 567,96 581,78 571,78" fill="#DCE9FF" />
        </g>

        {/* Smooth Left Edge Fade */}
        <rect width="640" height="320" fill="url(#leftFade)" className="dark:hidden" />
        <rect width="640" height="320" fill="url(#leftFadeDark)" className="hidden dark:block" />
      </svg>

      {/* Soft Curved Bottom Divider */}
      <svg
        viewBox="0 0 640 32"
        className="absolute bottom-0 left-0 w-full h-6 text-[#FCFDFE] dark:text-[#1D263B] pointer-events-none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,32 L0,16 Q180,0 360,16 T640,12 L640,32 Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
