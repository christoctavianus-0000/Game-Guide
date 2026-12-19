export function SpawnRadar({
  x,
  y,
  label,
  size = 180,
}: {
  x: number;
  y: number;
  label?: string;
  size?: number;
}) {
  const height = Math.round((size * 100) / 180);
  const cx = x * 1.8;
  const cy = y;
  return (
    <svg
      viewBox="0 0 180 100"
      width={size}
      height={height}
      role="img"
      aria-label={label ?? `Spawn location radar at X ${x}%, Y ${y}%`}
      style={{
        display: 'block',
        width: '100%',
        maxWidth: `${size}px`,
        height: 'auto',
        borderRadius: '8px',
        background: 'var(--bg-canvas)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <line x1="60" y1="0" x2="60" y2="100" stroke="var(--border-subtle)" strokeDasharray="3 3" />
      <line x1="120" y1="0" x2="120" y2="100" stroke="var(--border-subtle)" strokeDasharray="3 3" />
      <line x1="0" y1="33" x2="180" y2="33" stroke="var(--border-subtle)" strokeDasharray="3 3" />
      <line x1="0" y1="67" x2="180" y2="67" stroke="var(--border-subtle)" strokeDasharray="3 3" />
      <circle cx={cx} cy={cy} r="14" fill="color-mix(in srgb, var(--gold) 20%, transparent)" />
      <circle
        cx={cx}
        cy={cy}
        r="5.5"
        fill="var(--gold)"
        stroke="var(--text-primary)"
        strokeWidth="1.5"
      />
    </svg>
  );
}
