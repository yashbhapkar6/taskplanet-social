export default function SkeletonPost() {
  return (
    <div className="card post-card" aria-hidden="true">
      <div className="post-header">
        <div className="post-author">
          <div className="skeleton-circle" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="skeleton-line" style={{ width: 130, height: 14 }} />
            <div className="skeleton-line" style={{ width: 82, height: 11 }} />
          </div>
        </div>
      </div>
      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="skeleton-line" style={{ width: '92%', height: 13 }} />
        <div className="skeleton-line" style={{ width: '68%', height: 13 }} />
      </div>
      <div className="skeleton-block" />
    </div>
  );
}
