import { Bell, Heart, MessageCircle, ArrowLeft } from 'lucide-react';
import { formatRelativeTime } from '../utils/format';

export default function ActivityPanel({ stats, onBackToFeed }) {
  const activity = stats?.recentActivity || [];

  return (
    <section className="card widget-card" aria-label="Recent community activity">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
      >
        <h2 className="widget-title" style={{ marginBottom: 0 }}>
          <Bell size={18} />
          Community Activity
        </h2>
        <button type="button" className="btn btn-soft btn-sm" onClick={onBackToFeed}>
          <ArrowLeft size={14} />
          Back to Feed
        </button>
      </div>

      {activity.length > 0 ? (
        <div className="activity-list">
          {activity.map((item) => (
            <div key={item.id} className="activity-item" style={{ padding: '6px 0' }}>
              <span className={`activity-icon ${item.type}`}>
                {item.type === 'like' ? (
                  <Heart size={13} fill="currentColor" />
                ) : (
                  <MessageCircle size={13} />
                )}
              </span>
              <div>
                <strong>{item.username}</strong>{' '}
                {item.type === 'like'
                  ? `liked ${item.targetUsername}'s post`
                  : `commented "${item.snippet}" on ${item.targetUsername}'s post`}
                <span className="activity-time">{formatRelativeTime(item.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="comments-empty">
          No likes or comments yet. Start interacting with the feed!
        </p>
      )}
    </section>
  );
}
