import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export const alt = 'CloudStock - Hệ Thống Quản Lý Kho Đám Mây';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          backgroundColor: '#F1F6FD',
          backgroundImage:
            'linear-gradient(to right, rgba(37, 99, 235, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(37, 99, 235, 0.06) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'sans-serif',
          color: '#1E293B',
          padding: '60px',
          border: '12px solid #FFFFFF',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            marginBottom: '28px',
          }}
        >
          <div
            style={{
              width: '84px',
              height: '84px',
              borderRadius: '20px',
              backgroundColor: '#EFF6FF',
              border: '2px solid #BFDBFE',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.12)',
            }}
          >
            <svg
              width="46"
              height="46"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
              <path d="m11 12 2 2 4-4" />
            </svg>
          </div>
          <div
            style={{
              fontSize: '68px',
              fontWeight: 800,
              letterSpacing: '-2px',
              display: 'flex',
            }}
          >
            <span style={{ color: '#1E293B' }}>Cloud</span>
            <span style={{ color: '#2563EB' }}>Stock</span>
          </div>
        </div>

        <div
          style={{
            fontSize: '30px',
            fontWeight: 600,
            color: '#475569',
            textAlign: 'center',
            maxWidth: '900px',
            lineHeight: 1.4,
            marginBottom: '36px',
          }}
        >
          Hệ Thống Quản Lý Kho Đám Mây Đa Chi Nhánh & Kiểm Kê Tự Động
        </div>

        <div
          style={{
            display: 'flex',
            gap: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #DBEAFE',
              borderRadius: '999px',
              padding: '10px 24px',
              fontSize: '20px',
              fontWeight: 500,
              color: '#1E293B',
            }}
          >
            Role-Based Access Control
          </div>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #DBEAFE',
              borderRadius: '999px',
              padding: '10px 24px',
              fontSize: '20px',
              fontWeight: 500,
              color: '#1E293B',
            }}
          >
            Real-Time Audit & Tracking
          </div>
          <div
            style={{
              backgroundColor: '#EFF6FF',
              border: '1px solid #BFDBFE',
              borderRadius: '999px',
              padding: '10px 24px',
              fontSize: '20px',
              fontWeight: 600,
              color: '#2563EB',
            }}
          >
            Serverless & Edge Ready
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
