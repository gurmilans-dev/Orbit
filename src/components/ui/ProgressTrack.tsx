/** Decorative bar that mirrors a ratio already stated in nearby text. */
export function ProgressTrack({ ratio }: { ratio: number | undefined }) {
  if (ratio === undefined) return null;
  return (
    <span className="progress-track" aria-hidden="true">
      <span style={{ width: `${Math.round(ratio * 100)}%` }} />
    </span>
  );
}
