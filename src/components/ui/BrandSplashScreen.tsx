export interface BrandSplashScreenProps {
  title?: string;
  message?: string;
}

export default function BrandSplashScreen({
  title = 'CloudStock',
  message = 'Verifying session and access permissions…',
}: BrandSplashScreenProps) {
  return (
    <div
      className="splash-container min-h-screen bg-[#F6F8FB] text-[#1E293B]"
      role="status"
      aria-live="polite"
    >
      <div className="splash-card">
        <div className="splash-logo-wrap">
          <div
            className="splash-logo-icon bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE] shadow-[0_1px_2px_rgba(37,99,235,0.08)]"
            aria-hidden="true"
          >
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
              <path d="m11 12 2 2 4-4" />
            </svg>
          </div>
        </div>
        <h1 className="splash-title text-[#1E293B]">
          {title === 'CloudStock' ? (
            <>
              Cloud<span className="text-[#2563EB]">Stock</span>
            </>
          ) : (
            title
          )}
        </h1>
        <p className="splash-message text-[#64748B]">{message}</p>
        <div className="splash-progress-track bg-[#E6EBF2]" aria-hidden="true">
          <div className="splash-progress-bar bg-[#2563EB]" />
        </div>
      </div>
    </div>
  );
}
