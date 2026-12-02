export function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-dracula-current">
      <div
        className="h-full rounded-full bg-dracula-cyan"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
