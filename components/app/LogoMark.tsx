/** The coral cross logo used in the app sidebar and on the landing page. */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <span className={`flex items-center justify-center rounded-xl bg-[#FF8A71] text-white shadow-md ${className}`}>
      <svg viewBox="0 0 24 24" className="h-[55%] w-[55%]" fill="currentColor" aria-hidden>
        <path d="M10.5 2h3v6h6v3h-6v11h-3V11h-6V8h6z" />
      </svg>
    </span>
  );
}
