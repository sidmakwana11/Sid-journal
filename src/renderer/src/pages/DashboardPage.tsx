import React from 'react';

interface DashboardPageProps {
  onNavigateTab?: (tab: string) => void;
}

const BG_IMAGE_URL = 'https://images.prismic.io/elite-exped/51666403-ce42-4475-bcf9-1515fac48fc3_manaslu-summit-EE.jpg?auto=compress,format&rect=631,0,2124,2832&w=1200&h=1600';

export const DashboardPage: React.FC<DashboardPageProps> = () => {
  return (
    <div
      className="page-body"
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-end',
        height: '100%',
        minHeight: '100vh',
        padding: '40px 32px 56px 32px',
        textAlign: 'center',
        backgroundImage: `linear-gradient(180deg, rgba(0, 0, 0, 0.08) 0%, rgba(0, 0, 0, 0.2) 35%, rgba(5, 7, 12, 0.75) 75%, rgba(5, 7, 12, 0.92) 100%), url("${BG_IMAGE_URL}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundRepeat: 'no-repeat',
        overflow: 'hidden'
      }}
    >
      {/* Inspirational Quote Overlay positioned to keep top-to-chest completely unobstructed */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          maxWidth: '860px',
          width: '100%',
          padding: '28px 36px',
          background: 'rgba(10, 14, 24, 0.55)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), 0 0 30px rgba(59, 130, 246, 0.15)',
          animation: 'fadeIn 0.35s ease-out'
        }}
      >
        <blockquote
          style={{
            fontSize: '26px',
            fontWeight: 800,
            lineHeight: 1.55,
            color: '#ffffff',
            letterSpacing: '-0.02em',
            fontStyle: 'italic',
            textShadow: '0 2px 20px rgba(0, 0, 0, 0.8), 0 4px 12px rgba(0, 0, 0, 0.5)',
            margin: 0
          }}
        >
          " Giving up is not in the blood sir , it's not in the blood"- Nimsdai 🕊️
        </blockquote>
      </div>
    </div>
  );
};
