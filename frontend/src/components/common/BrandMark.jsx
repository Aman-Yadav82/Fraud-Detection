export default function BrandMark({ className = "" }) {
  return (
    <div
      className={`brand-mark flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#111] text-[#a3e635] shadow-inner shadow-black/30 ${className}`}
    >
      <svg
        aria-hidden="true"
        className="h-8 w-8"
        fill="none"
        viewBox="0 0 48 48"
      >
        <path
          d="M24 5.5 38 11v10.5c0 9.6-5.8 16.7-14 21-8.2-4.3-14-11.4-14-21V11l14-5.5Z"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="2.2"
        />
        <path
          d="M14 24h6l3.2-6 4.2 12 3.1-6H35"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.2"
        />
      </svg>
    </div>
  );
}
