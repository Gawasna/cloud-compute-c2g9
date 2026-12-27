"use client";

import { useEffect } from "react";
import { captureStrictError } from "@/lib/observability";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureStrictError(error, {
      digest: error.digest,
      source: "app/global-error",
    });
  }, [error]);

  return (
    <html lang="vi">
      <body
        className="min-h-screen bg-[#F0F4F5] text-[#13262A] flex items-center justify-center p-6"
        style={{ backgroundColor: "#F0F4F5", color: "#13262A", margin: 0 }}
      >
        <div
          className="max-w-md w-full bg-white border border-[#CDD9DC] rounded-[10px] p-8 shadow-sm text-center space-y-5"
          style={{ backgroundColor: "#FFFFFF", borderColor: "#CDD9DC" }}
        >
          <div
            className="w-12 h-12 rounded-full bg-[#FEF2F2] border border-[#FEE2E2] text-[#DC2626] mx-auto flex items-center justify-center"
            style={{ backgroundColor: "#FEF2F2", borderColor: "#FEE2E2", color: "#DC2626" }}
            aria-hidden="true"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-[#13262A]">
              Đã xảy ra sự cố hệ thống nghiêm trọng
            </h2>
            <p className="text-sm text-[#3B5258] leading-relaxed">
              Hệ thống đã tự động ghi nhận báo cáo sự cố kỹ thuật. Vui lòng thử tải lại trang hoặc liên hệ quản trị viên nếu sự cố tiếp diễn.
            </p>
          </div>
          {error.digest && (
            <p className="text-xs font-mono tabular-nums text-[#3B5258] bg-[#E8EFF1] border border-[#CDD9DC] px-3 py-2 rounded-lg break-all">
              Mã lỗi: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={() => reset()}
            className="w-full py-2.5 px-4 bg-[#0F6A73] hover:bg-[#0B5259] text-white rounded-lg text-sm font-medium transition-colors duration-150 focus:outline-none focus:ring-[3px] focus:ring-[#148590]/35 cursor-pointer"
            style={{ backgroundColor: "#0F6A73", color: "#FFFFFF" }}
          >
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
