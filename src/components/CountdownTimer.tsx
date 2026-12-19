interface CountdownTimerProps {
  remainingSec: number;
  totalSec: number;
  label?: string;
  size?: number;
}

export function CountdownTimer({
  remainingSec,
  totalSec,
  label = 'sec',
  size = 96,
}: CountdownTimerProps) {
  const strokeWidth = 6;
  const r = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * r;
  const ratio = totalSec > 0 ? Math.max(0, Math.min(1, remainingSec / totalSec)) : 0;
  const dashOffset = circumference * (1 - ratio);
  const urgent = remainingSec <= 5 && totalSec >= 10;

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(148, 163, 184, 0.16)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={urgent ? '#FFB020' : '#00FFD5'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 320ms linear, stroke 200ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span
          className={`font-telemetry text-2xl font-bold ${
            urgent ? 'text-[#FFB020]' : 'text-[#ECF6FA]'
          }`}
        >
          {remainingSec}
        </span>
        <span className="mt-0.5 text-[10px] text-[#98ACC0]">{label}</span>
      </div>
    </div>
  );
}
