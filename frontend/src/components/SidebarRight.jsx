import { TrendingUp, Trophy, Bell, Heart, MessageCircle } from 'lucide-react';
import Avatar from './Avatar';
import { formatCompactNumber, formatRelativeTime } from '../utils/format';

export default function SidebarRight({ stats, onSearchUser }) {
  const safeStats = stats || {
    totalUsers: 0,
    totalPosts: 0,
    totalLikes: 0,
    totalComments: 0,
    topContributors: [],
    recentActivity: [],
  };

  return (
    <aside className="sidebar-right">
      {/* Community Stats */}
      <div className="card widget-card">
        <h3 className="widget-title">
          <TrendingUp size={17} />
          Community Pulse
        </h3>
        <div className="community-stats-grid">
          <div className="community-stat-box">
            <strong>{formatCompactNumber(safeStats.totalUsers)}</strong>
            <span>Members</span>
          </div>
          <div className="community-stat-box">
            <strong>{formatCompactNumber(safeStats.totalPosts)}</strong>
            <span>Posts</span>
          </div>
          <div className="community-stat-box">
            <strong>{formatCompactNumber(safeStats.totalLikes)}</strong>
            <span>Total Likes</span>
          </div>
          <div className="community-stat-box">
            <strong>{formatCompactNumber(safeStats.totalComments)}</strong>
            <span>Comments</span>
          </div>
        </div>
      </div>

      {/* Top Contributors Leaderboard */}
      <div className="card widget-card">
        <h3 className="widget-title">
          <Trophy size={17} />
          Top Contributors
        </h3>
        {safeStats.topContributors.length > 0 ? (
          <div className="contributor-list">
            {safeStats.topContributors.map((member, index) => (
              <button
                type="button"
                key={member.id}
                className="contributor-row"
                onClick={() => onSearchUser(member.username)}
                title={`View posts by ${member.username}`}
                style={{ textAlign: 'left', width: '100%' }}
              >
                <div className="contributor-left">
                  <span className="contributor-rank">{index + 1}</span>
                  <Avatar name={member.username} color={member.avatarColor} size={34} />
                  <div className="contributor-info">
                    <div className="contributor-name">{member.username}</div>
                    <div className="contributor-meta">
                      {member.postsCount} post{member.postsCount === 1 ? '' : 's'} ·{' '}
                      {member.likesReceived} like{member.likesReceived === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>
                <span className="score-pill">{member.score} pts</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="comments-empty">Publish a post to top the leaderboard!</p>
        )}
      </div>

      {/* Recent Activity */}
      <div className="card widget-card">
        <h3 className="widget-title">
          <Bell size={17} />
          Recent Activity
        </h3>
        {safeStats.recentActivity.length > 0 ? (
          <div className="activity-list">
            {safeStats.recentActivity.slice(0, 6).map((item) => (
              <div key={item.id} className="activity-item">
                <span className={`activity-icon ${item.type}`}>
                  {item.type === 'like' ? (
                    <Heart size={12} fill="currentColor" />
                  ) : (
                    <MessageCircle size={12} />
                  )}
                </span>
                <div>
                  <strong>{item.username}</strong>{' '}
                  {item.type === 'like'
                    ? `liked ${item.targetUsername}'s post`
                    : `commented on ${item.targetUsername}'s post`}
                  <span className="activity-time">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="comments-empty">Likes and comments will appear here live.</p>
        )}
      </div>
    </aside>
  );
}
