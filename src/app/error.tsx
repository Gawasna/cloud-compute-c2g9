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
    <div className="min-h-[60vh] bg-[#F4F5F8] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[#D9DDE9] rounded-[10px] p-8 shadow-sm text-center space-y-5">
        <div
          className="w-12 h-12 rounded-full bg-[#FEEEEE] border border-[#F8C9C9] text-[#B91C1C] mx-auto flex items-center justify-center"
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
          <h2 className="text-lg font-semibold text-[#181B2C]">
            Không thể tải dữ liệu trang
          </h2>
          <p className="text-sm text-[#474D66] leading-relaxed">
            Đã xảy ra lỗi trong quá trình hiển thị giao diện.
          </p>
        </div>
        {error.digest && (
          <p className="text-xs font-mono tabular-nums text-[#474D66] bg-[#ECEEF5] border border-[#D9DDE9] px-3 py-2 rounded-lg break-all">
            Mã định danh: {error.digest}
          </p>
        )}
        <div className="flex gap-2 justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 bg-[#4C3FB8] hover:bg-[#3B3096] text-white rounded-lg text-sm font-medium transition-colors duration-150 focus:outline-none focus:ring-[3px] focus:ring-[#6358D4]/35 cursor-pointer"
          >
            Tải lại phần này
          </button>
        </div>
      </div>
    </div>
  );
}
