import { Home, Flame, Plus, Bell, User } from 'lucide-react';

export default function BottomNav({
  activeView,
  activeFilter,
  user,
  onSelectFeed,
  onSelectTrending,
  onCreatePost,
  onSelectActivity,
  onProfileClick,
}) {
  return (
    <nav className="bottom-nav" aria-label="Bottom navigation">
      <button
        type="button"
        className={`bottom-nav-btn ${
          activeView === 'feed' && activeFilter === 'all' ? 'active' : ''
        }`}
        onClick={onSelectFeed}
      >
        <Home size={20} />
        <span>Social</span>
      </button>

      <button
        type="button"
        className={`bottom-nav-btn ${
          activeView === 'feed' && activeFilter === 'trending' ? 'active' : ''
        }`}
        onClick={onSelectTrending}
      >
        <Flame size={20} />
        <span>Trending</span>
      </button>

      <button
        type="button"
        className="bottom-nav-fab"
        onClick={onCreatePost}
        aria-label="Create new post"
      >
        <Plus size={26} strokeWidth={2.6} />
      </button>

      <button
        type="button"
        className={`bottom-nav-btn ${activeView === 'activity' ? 'active' : ''}`}
        onClick={onSelectActivity}
      >
        <Bell size={20} />
        <span>Activity</span>
      </button>

      <button
        type="button"
        className={`bottom-nav-btn ${
          activeView === 'feed' && activeFilter === 'my' ? 'active' : ''
        }`}
        onClick={onProfileClick}
      >
        <User size={20} />
        <span>{user ? 'My Posts' : 'Account'}</span>
      </button>
    </nav>
  );
}
