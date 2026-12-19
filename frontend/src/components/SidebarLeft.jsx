import {
  Home,
  Flame,
  Image as ImageIcon,
  UserCircle2,
  Sparkles,
  LogOut,
} from 'lucide-react';
import Avatar from './Avatar';

export default function SidebarLeft({
  user,
  activeFilter,
  onSelectFilter,
  onOpenAuth,
  onLogout,
  userStats,
  totalPosts,
}) {
  return (
    <aside className="sidebar-left">
      {/* User / Welcome Profile Card */}
      <div className="card profile-card">
        <div className="profile-card-banner" />
        <div className="profile-card-body">
          <div className="profile-card-avatar">
            <Avatar
              name={user ? user.username : 'Guest'}
              color={user ? user.avatarColor : '#4F46E5'}
              size={58}
            />
          </div>

          {user ? (
            <>
              <h2 className="profile-card-name">{user.username}</h2>
              <p className="profile-card-email">{user.email}</p>
              <div className="profile-stats-row">
                <div className="profile-stat">
                  <span className="profile-stat-value">{userStats.posts}</span>
                  <span className="profile-stat-label">Posts</span>
                </div>
                <div className="profile-stat">
                  <span className="profile-stat-value">{userStats.likesReceived}</span>
                  <span className="profile-stat-label">Likes</span>
                </div>
                <div className="profile-stat">
                  <span className="profile-stat-value">{userStats.commentsMade}</span>
                  <span className="profile-stat-label">Comments</span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm btn-full"
                style={{ marginTop: 14 }}
                onClick={onLogout}
              >
                <LogOut size={14} />
                Log Out
              </button>
            </>
          ) : (
            <>
              <h2 className="profile-card-name">Welcome to Social</h2>
              <p className="profile-card-bio">
                Sign up in seconds to post updates, upload photos, like, and comment with the community.
              </p>
              <div className="profile-guest-cta">
                <button
                  type="button"
                  className="btn btn-primary btn-sm btn-full"
                  onClick={() => onOpenAuth('signup')}
                >
                  Create Free Account
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm btn-full"
                  onClick={() => onOpenAuth('login')}
                >
                  Log In
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Navigation Card */}
      <nav className="card nav-card" aria-label="Feed filters">
        <button
          type="button"
          className={`side-nav-item ${activeFilter === 'all' ? 'active' : ''}`}
          onClick={() => onSelectFilter('all')}
        >
          <span className="side-nav-item-left">
            <Home size={18} />
            All Posts
          </span>
          <span className="side-nav-badge">{totalPosts}</span>
        </button>

        <button
          type="button"
          className={`side-nav-item ${activeFilter === 'trending' ? 'active' : ''}`}
          onClick={() => onSelectFilter('trending')}
        >
          <span className="side-nav-item-left">
            <Flame size={18} />
            Trending
          </span>
        </button>

        <button
          type="button"
          className={`side-nav-item ${activeFilter === 'images' ? 'active' : ''}`}
          onClick={() => onSelectFilter('images')}
        >
          <span className="side-nav-item-left">
            <ImageIcon size={18} />
            Photo Posts
          </span>
        </button>

        <button
          type="button"
          className={`side-nav-item ${activeFilter === 'my' ? 'active' : ''}`}
          onClick={() => {
            if (!user) {
              onOpenAuth('login');
              return;
            }
            onSelectFilter('my');
          }}
        >
          <span className="side-nav-item-left">
            <UserCircle2 size={18} />
            My Posts
          </span>
        </button>
      </nav>

      {/* Inspiration Tip Card */}
      <div className="tip-card">
        <div className="tip-card-title">
          <Sparkles size={15} />
          Social Hub Tips
        </div>
        <p>
          Share text, an image, or both — every like and comment updates instantly across the feed and saves your username.
        </p>
      </div>
    </aside>
  );
}
