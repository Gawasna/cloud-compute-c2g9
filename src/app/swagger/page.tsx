"use client";

import { useEffect, useState } from "react";
import "swagger-ui-dist/swagger-ui.css";

type HttpMethod = "GET" | "POST";
type Mode = "loose" | "strict" | "api_500" | "api_4xx" | "unhandled";

interface ModeOption {
  value: Mode;
  label: string;
  destination: string;
  description: string;
}

const MODES: ModeOption[] = [
  {
    value: "loose",
    label: "Loose Error (Level: error)",
    destination: "Bugsink (HP Node) Only",
    description: "Lỗi thường/nghiệp vụ. Chỉ gửi về Bugsink để bảo toàn quota Sentry Cloud.",
  },
  {
    value: "strict",
    label: "Strict Error (Level: fatal)",
    destination: "Sentry Cloud + Bugsink HP",
    description: "Sự cố nghiêm trọng / P0. Gửi đồng thời tới Sentry Cloud (để alert) và Bugsink.",
  },
  {
    value: "api_500",
    label: "Simulated API 500 (handleApiError)",
    destination: "Sentry Cloud + Bugsink HP",
    description: "Mô phỏng Exception 500 đi qua middleware handleApiError.",
  },
  {
    value: "api_4xx",
    label: "Simulated API 400 (Validation / ApiError)",
    destination: "Bugsink (HP Node) Only",
    description: "Mô phỏng lỗi dữ liệu đầu vào 400 (Client validation) đi qua handleApiError.",
  },
  {
    value: "unhandled",
    label: "Unhandled Server Rejection (Throw)",
    destination: "Next.js onRequestError -> Sentry/Bugsink",
    description: "Ném lỗi unhandled trực tiếp trên Server để kiểm thử Next.js instrumentation.",
  },
];

export default function SwaggerPage() {
  const [swaggerReady, setSwaggerReady] = useState(false);
  const [swaggerError, setSwaggerError] = useState<string | null>(null);

  // Quick Telemetry Diagnostics drawer state
  const [showTelemetryDrawer, setShowTelemetryDrawer] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<HttpMethod>("POST");
  const [selectedMode, setSelectedMode] = useState<Mode>("loose");
  const [customMessage, setCustomMessage] = useState("");
  const [customFingerprint, setCustomFingerprint] = useState("");
  const [forceSentry, setForceSentry] = useState(false);
  const [secretKey, setSecretKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [responseBody, setResponseBody] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function initSwagger() {
      try {
        const swaggerModule = await import("swagger-ui-dist");
        const SwaggerUIBundle = swaggerModule.SwaggerUIBundle;
        const SwaggerUIStandalonePreset = swaggerModule.SwaggerUIStandalonePreset;

        if (!isMounted) return;

        if (SwaggerUIBundle) {
          SwaggerUIBundle({
            url: "/swagger/openapi.json",
            dom_id: "#swagger-ui-container",
            deepLinking: true,
            presets: [
              SwaggerUIBundle.presets.apis,
              SwaggerUIStandalonePreset,
            ],
            layout: "BaseLayout",
            docExpansion: "list",
            defaultModelsExpandDepth: 1,
            showExtensions: true,
            showCommonExtensions: true,
          });
          setSwaggerReady(true);
        } else {
          throw new Error("SwaggerUIBundle export is not found in swagger-ui-dist.");
        }
      } catch (err: unknown) {
        if (isMounted) {
          setSwaggerError(String(err));
        }
      }
    }

    initSwagger();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleQuickExecute = async () => {
    setLoading(true);
    setResponseStatus(null);
    setResponseBody(null);

    try {
      const url = new URL("/api/debug/telemetry", window.location.origin);
      url.searchParams.set("mode", selectedMode);
      if (customMessage.trim()) {
        url.searchParams.set("message", customMessage.trim());
      }
      if (customFingerprint.trim()) {
        url.searchParams.set("fingerprint", customFingerprint.trim());
      }
      if (forceSentry) {
        url.searchParams.set("force_sentry", "true");
      }
      if (secretKey.trim()) {
        url.searchParams.set("secret", secretKey.trim());
      }

      const headers: Record<string, string> = {};
      if (secretKey.trim()) {
        headers["x-telemetry-debug-secret"] = secretKey.trim();
      }

      const res = await fetch(url.toString(), {
        method: selectedMethod,
        headers,
      });

      setResponseStatus(res.status);
      const text = await res.text();
      try {
        const json = JSON.parse(text);
        setResponseBody(JSON.stringify(json, null, 2));
      } catch {
        setResponseBody(text);
      }
    } catch (err: unknown) {
      setResponseStatus(0);
      setResponseBody(String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F8] text-[#181B2C]">
      {/* CloudStock Header Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#D9DDE9]">
        <div className="max-w-[1440px] mx-auto px-6 py-3 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-[8px] bg-[#23204A] text-[#F6F7FB] border border-[#23204A] grid place-items-center font-bold text-sm font-mono tracking-tight shrink-0">
              CS
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="m-0 text-[18px] font-bold text-[#181B2C] tracking-tight">
                  CloudStock API Reference
                </h1>
                <span className="bg-[#E8F7F0] text-[#0F6E4A] border border-[#B4E3CE] text-[11px] font-semibold font-mono px-2 py-0.5 rounded-[6px]">
                  OAS 3.0.3
                </span>
              </div>
              <p className="m-0 text-[12px] text-[#68708A]">
                Enterprise Inventory Management REST API &amp; Telemetry Multiplexing
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <a
              href="/swagger/openapi.json"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium font-mono text-[#181B2C] bg-white border border-[#D9DDE9] hover:bg-[#ECEEF5] hover:border-[#BAC1D6] px-3.5 py-2 rounded-[8px] no-underline transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#6358D4]/40"
            >
              /swagger/openapi.json
            </a>

            <button
              type="button"
              onClick={() => setShowTelemetryDrawer(!showTelemetryDrawer)}
              className={`text-[12px] font-semibold px-3.5 py-2 rounded-[8px] border cursor-pointer transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#6358D4]/40 ${
                showTelemetryDrawer
                  ? "bg-[#4C3FB8] text-white border-[#4C3FB8] hover:bg-[#3B3096] hover:border-[#3B3096]"
                  : "bg-white text-[#181B2C] border-[#D9DDE9] hover:bg-[#ECEEF5] hover:border-[#BAC1D6]"
              }`}
            >
              {showTelemetryDrawer ? "Close Diagnostics" : "Quick Telemetry Diagnostics"}
            </button>
          </div>
        </div>

        {/* Quick Telemetry Trigger Diagnostics Panel */}
        {showTelemetryDrawer && (
          <div className="bg-[#ECEEF5] border-t border-b border-[#D9DDE9] px-6 py-5 text-[#181B2C]">
            <div className="max-w-[1440px] mx-auto grid gap-4">
              <div className="flex justify-between items-start sm:items-center flex-wrap gap-3">
                <div>
                  <h3 className="m-0 text-[15px] font-semibold text-[#181B2C]">
                    Telemetry Multiplexing Error Trigger{" "}
                    <span className="font-mono text-[13px] font-medium text-[#474D66]">
                      (/api/debug/telemetry)
                    </span>
                  </h3>
                  <p className="mt-0.5 mb-0 text-[12px] text-[#474D66]">
                    Direct testing panel for Sentry Cloud &amp; Bugsink HP Node. Production requires{" "}
                    <code className="font-mono text-[11px] bg-white border border-[#D9DDE9] px-1.5 py-0.5 rounded-[4px] text-[#181B2C]">
                      TELEMETRY_DEBUG_SECRET
                    </code>{" "}
                    (Rate limit: 5 req/min per IP per event).
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedMethod("POST")}
                    className={`px-2.5 py-1 text-[11px] font-semibold font-mono rounded-[6px] border cursor-pointer transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#6358D4]/40 ${
                      selectedMethod === "POST"
                        ? "bg-[#E8F7F0] text-[#0F6E4A] border-[#B4E3CE]"
                        : "bg-white text-[#474D66] border-[#D9DDE9] hover:border-[#BAC1D6] hover:text-[#181B2C]"
                    }`}
                  >
                    POST
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMethod("GET")}
                    className={`px-2.5 py-1 text-[11px] font-semibold font-mono rounded-[6px] border cursor-pointer transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#6358D4]/40 ${
                      selectedMethod === "GET"
                        ? "bg-[#EEF0FC] text-[#4C3FB8] border-[#C7CCF4]"
                        : "bg-white text-[#474D66] border-[#D9DDE9] hover:border-[#BAC1D6] hover:text-[#181B2C]"
                    }`}
                  >
                    GET
                  </button>
                </div>
              </div>

              {/* Mode Selectors */}
              <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-2.5">
                {MODES.map((m) => {
                  const isSelected = selectedMode === m.value;
                  return (
                    <button
                      type="button"
                      key={m.value}
                      onClick={() => setSelectedMode(m.value)}
                      className={`p-3 text-left rounded-[8px] border cursor-pointer transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#6358D4]/40 ${
                        isSelected
                          ? "bg-[#EEF0FC] border-[#C7CCF4] text-[#181B2C]"
                          : "bg-white border-[#D9DDE9] text-[#181B2C] hover:border-[#BAC1D6] hover:bg-[#ECEEF5]"
                      }`}
                    >
                      <div className="text-[12px] font-semibold text-[#181B2C]">
                        {m.label}
                      </div>
                      <div
                        className={`text-[10px] font-mono mt-0.5 ${
                          isSelected ? "text-[#4C3FB8]" : "text-[#474D66]"
                        }`}
                      >
                        {m.destination}
                      </div>
                      <div className="text-[11px] text-[#68708A] mt-1 leading-snug">
                        {m.description}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Input params */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto_auto] gap-3 items-end">
                <div>
                  <label
                    htmlFor="telemetry-secret-key"
                    className="block text-[11px] font-medium text-[#474D66] mb-1"
                  >
                    Production Secret Key (TELEMETRY_DEBUG_SECRET):
                  </label>
                  <input
                    id="telemetry-secret-key"
                    type="password"
                    placeholder="Enter secret key if testing in production..."
                    value={secretKey}
                    onChange={(e) => setSecretKey(e.target.value)}
                    className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#D9DDE9] text-[#181B2C] placeholder:text-[#68708A] font-mono text-[12px] focus:outline-none focus:border-[#6358D4] focus:ring-2 focus:ring-[#6358D4]/30 transition-colors duration-150"
                  />
                </div>
                <div>
                  <label
                    htmlFor="telemetry-custom-message"
                    className="block text-[11px] font-medium text-[#474D66] mb-1"
                  >
                    Custom Error Message (Optional):
                  </label>
                  <input
                    id="telemetry-custom-message"
                    type="text"
                    placeholder="E.g. Testing Swagger UI Integration Trigger..."
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#D9DDE9] text-[#181B2C] placeholder:text-[#68708A] text-[12px] focus:outline-none focus:border-[#6358D4] focus:ring-2 focus:ring-[#6358D4]/30 transition-colors duration-150"
                  />
                </div>
                <div>
                  <label
                    htmlFor="telemetry-custom-fingerprint"
                    className="block text-[11px] font-medium text-[#474D66] mb-1"
                  >
                    Custom Fingerprint (Prevents Sentry debounce):
                  </label>
                  <input
                    id="telemetry-custom-fingerprint"
                    type="text"
                    placeholder="Auto-generated if empty..."
                    value={customFingerprint}
                    onChange={(e) => setCustomFingerprint(e.target.value)}
                    className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#D9DDE9] text-[#181B2C] placeholder:text-[#68708A] font-mono text-[12px] focus:outline-none focus:border-[#6358D4] focus:ring-2 focus:ring-[#6358D4]/30 transition-colors duration-150"
                  />
                </div>
                <div className="flex items-center gap-2 h-[34px]">
                  <label className="flex items-center gap-1.5 text-[12px] font-medium text-[#474D66] cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={forceSentry}
                      onChange={(e) => setForceSentry(e.target.checked)}
                      className="cursor-pointer accent-[#4C3FB8]"
                    />
                    Force Sentry
                  </label>
                </div>
                <button
                  type="button"
                  onClick={handleQuickExecute}
                  disabled={loading}
                  className="h-[34px] px-4 rounded-[6px] bg-[#4C3FB8] hover:bg-[#3B3096] text-white border border-[#4C3FB8] hover:border-[#3B3096] font-semibold text-[12px] whitespace-nowrap cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#6358D4]/40"
                >
                  {loading ? "Triggering..." : "Execute Trigger"}
                </button>
              </div>

              {/* Rate limit warning banner */}
              {responseStatus === 429 && (
                <div className="bg-[#FEEEEE] border border-[#F8C9C9] rounded-[6px] px-3.5 py-2.5 text-[#B91C1C] text-[12px] font-medium">
                  [Rate Limit Exceeded] Da vuot qua nguong 5 request/phut tren moi truong Production cho mode &apos;{selectedMode}&apos;. Vui long doi truoc khi thu lai.
                </div>
              )}

              {/* Response output */}
              {responseStatus !== null && (
                <div className="bg-white rounded-[8px] border border-[#D9DDE9] p-3 mt-1">
                  <div className="flex justify-between items-center flex-wrap gap-2 mb-2 text-[11px]">
                    <span
                      className={`font-semibold font-mono tabular-nums ${
                        responseStatus >= 200 && responseStatus < 300
                          ? "text-[#0F6E4A]"
                          : "text-[#B91C1C]"
                      }`}
                    >
                      HTTP Status: {responseStatus}
                    </span>
                    <span className="font-mono text-[#68708A]">
                      Target: /api/debug/telemetry?mode={selectedMode}
                    </span>
                  </div>
                  <pre className="m-0 p-2.5 bg-[#ECEEF5] border border-[#D9DDE9] rounded-[6px] text-[#181B2C] text-[11px] font-mono max-h-[180px] overflow-auto">
                    {responseBody || "(Empty response)"}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Swagger UI Container */}
      <main className="max-w-[1440px] mx-auto px-5 pt-4 pb-16">
        {!swaggerReady && !swaggerError && (
          <div className="text-center py-16 px-5 text-[#68708A]">
            <div className="inline-block w-9 h-9 border-[3px] border-[#D9DDE9] border-t-[#4C3FB8] rounded-full animate-spin mb-3" />
            <div className="text-[13px] font-medium">
              Loading CloudStock Swagger UI &amp; OpenAPI Specification...
            </div>
          </div>
        )}

        {swaggerError && (
          <div className="p-5 bg-[#FEEEEE] border border-[#F8C9C9] rounded-[10px] text-[#B91C1C] my-5">
            <h4 className="m-0 mb-1.5 text-[14px] font-semibold">
              Unable to render Swagger UI
            </h4>
            <p className="m-0 text-[12px] font-mono">{swaggerError}</p>
          </div>
        )}

        {/* Swagger UI DOM Target */}
        <div
          id="swagger-ui-container"
          className="min-h-[600px] bg-white border border-[#D9DDE9] rounded-[10px] p-4 overflow-hidden"
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-[#D9DDE9] bg-white px-4 py-4 text-center text-[12px] text-[#68708A]">
        CloudStock &copy; 2026 &bull; Serverless Inventory Architecture on Vercel &amp; Supabase
      </footer>
    </div>
  );
}
