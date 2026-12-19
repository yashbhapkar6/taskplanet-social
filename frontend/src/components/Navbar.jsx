import { Search, X, Plus, LogOut, Sparkles } from 'lucide-react';
import Avatar from './Avatar';

export default function Navbar({
  user,
  searchQuery,
  onSearchChange,
  onOpenAuth,
  onLogout,
  onFocusComposer,
  onResetHome,
}) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button type="button" className="brand-btn" onClick={onResetHome}>
          <div className="brand-logo" aria-hidden="true">
            <Sparkles size={20} strokeWidth={2.4} />
          </div>
          <div className="brand-text">
            <span className="brand-title">TaskPlanet Social</span>
            <span className="brand-subtitle">Community Feed</span>
          </div>
        </button>

        <div className="navbar-search" role="search">
          <Search size={16} className="navbar-search-icon" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search posts, users, or comments..."
            aria-label="Search posts"
          />
          {searchQuery && (
            <button
              type="button"
              className="navbar-search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="navbar-actions">
          {user ? (
            <>
              <button
                type="button"
                className="btn btn-primary btn-sm desktop-create-btn"
                onClick={onFocusComposer}
              >
                <Plus size={16} strokeWidth={2.5} />
                Create Post
              </button>

              <div className="user-pill" title={`Signed in as ${user.username}`}>
                <Avatar name={user.username} color={user.avatarColor} size={30} />
                <span className="user-pill-name">{user.username}</span>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={onLogout}
                title="Log out"
                aria-label="Log out"
              >
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onOpenAuth('login')}
              >
                Log In
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenAuth('signup')}
              >
                Sign Up
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
