"use client";

import { useEffect } from "react";
import { captureLooseError } from "@/lib/observability";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureLooseError(error, {
      digest: error.digest,
      source: "app/error",
    });
  }, [error]);

  return (
    <div className="min-h-[60vh] bg-[#F6F8FB] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[#E6EBF2] rounded-[10px] p-8 shadow-sm text-center space-y-5">
        <div
          className="w-12 h-12 rounded-full bg-[#FEF2F2] border border-[#FEE2E2] text-[#DC2626] mx-auto flex items-center justify-center"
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
          <h2 className="text-lg font-semibold text-[#1E293B]">
            Không thể tải dữ liệu trang
          </h2>
          <p className="text-sm text-[#475569] leading-relaxed">
            Đã xảy ra lỗi trong quá trình hiển thị giao diện.
          </p>
        </div>
        {error.digest && (
          <p className="text-xs font-mono tabular-nums text-[#475569] bg-[#F8FAFC] border border-[#E6EBF2] px-3 py-2 rounded-lg break-all">
            Mã định danh: {error.digest}
          </p>
        )}
        <div className="flex gap-2 justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg text-sm font-medium transition-colors duration-150 focus:outline-none focus:ring-[3px] focus:ring-[#60A5FA]/40 cursor-pointer"
          >
            Tải lại phần này
          </button>
        </div>
      </div>
    </div>
  );
}
