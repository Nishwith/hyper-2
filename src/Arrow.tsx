export function Arrow({ angle = 0 }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      style={{ rotate: angle + 'deg' }}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
    >
      <path d="M4 20 19 5M5 5h14v14" />
    </svg>
  )
}
