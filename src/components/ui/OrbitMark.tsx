/** Orbit's mark: a core, its orbit and one sun-coloured satellite. Decorative. */
export function OrbitMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        cx="14"
        cy="14"
        r="10.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="14" cy="14" r="3.6" fill="currentColor" />
      <circle cx="21.4" cy="6.6" r="2.8" fill="var(--orbit-sun)" />
    </svg>
  );
}
