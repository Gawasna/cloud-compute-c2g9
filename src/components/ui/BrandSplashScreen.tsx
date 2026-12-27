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
      className="splash-container min-h-screen bg-[#F0F4F5] text-[#13262A]"
      role="status"
      aria-live="polite"
    >
      <div className="splash-card">
        <div className="splash-logo-wrap">
          <div
            className="splash-logo-icon bg-[#114B54] text-[#F4F8F9] border border-[#185E69] shadow-[0_2px_6px_rgba(17,75,84,0.18)]"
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
        <h1 className="splash-title text-[#13262A]">
          {title === 'CloudStock' ? (
            <>
              Cloud<span className="text-[#0F6A73]">Stock</span>
            </>
          ) : (
            title
          )}
        </h1>
        <p className="splash-message text-[#5E747A]">{message}</p>
        <div className="splash-progress-track bg-[#CDD9DC]" aria-hidden="true">
          <div className="splash-progress-bar bg-[#0F6A73]" />
        </div>
      </div>
    </div>
  );
}
