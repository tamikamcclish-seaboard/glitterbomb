export function LandingPage() {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: 'var(--color-page-bg)',
    }}>
      <div className="card" style={{ maxWidth: 380, width: '90%', textAlign: 'center', padding: '2.5rem' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🐷</div>
        <h1 style={{ marginBottom: '0.5rem', fontSize: '1.5rem' }}>HAT Voting</h1>
        <p style={{ color: '#6b7280', marginBottom: '2rem', fontSize: '0.9rem' }}>
          Sign in with your Microsoft account to participate.
        </p>
        <a
          href="/.auth/login/aad"
          className="btn btn-primary"
          style={{ display: 'inline-flex', textDecoration: 'none', width: '100%', justifyContent: 'center' }}
        >
          Sign in with Microsoft
        </a>
      </div>
    </div>
  );
}
