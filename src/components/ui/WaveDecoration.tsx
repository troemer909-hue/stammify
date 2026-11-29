interface WaveDecorationProps { className?: string }

export function WaveDecoration({ className }: WaveDecorationProps) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 240 120" fill="none" preserveAspectRatio="xMidYMid slice">
      <path d="M4 87C43 38 76 40 111 77s66 40 125-17" stroke="var(--brand-coral)" strokeWidth="18" strokeLinecap="round" />
      <path d="M20 117c40-48 73-47 108-10s67 39 126-18" stroke="var(--brand-green)" strokeWidth="18" strokeLinecap="round" />
    </svg>
  );
}
