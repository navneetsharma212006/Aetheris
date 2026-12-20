export default function AetherisMark({ size = 20, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="7.5"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      <path
        d="M16 7.5L23.5 23.5H20.1L18.4 19.6H13.6L11.9 23.5H8.5L16 7.5ZM14.6 17H17.4L16 13.6L14.6 17Z"
        fill="currentColor"
      />
    </svg>
  );
}
