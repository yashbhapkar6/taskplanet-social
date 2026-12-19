import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Flame,
  Clock,
  Image as ImageIcon,
  UserCircle2,
  RefreshCw,
  MessageSquarePlus,
  Search,
  X,
} from 'lucide-react';
import { api } from './api/client';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import SidebarLeft from './components/SidebarLeft';
import SidebarRight from './components/SidebarRight';
import CommunityStrip from './components/CommunityStrip';
import CreatePostCard from './components/CreatePostCard';
import PostCard from './components/PostCard';
import AuthModal from './components/AuthModal';
import LikesModal from './components/LikesModal';
import ImageLightbox from './components/ImageLightbox';
import BottomNav from './components/BottomNav';
import SkeletonPost from './components/SkeletonPost';
import ToastContainer from './components/Toast';
import ActivityPanel from './components/ActivityPanel';
import { formatCompactNumber } from './utils/format';

export default function App() {
  const { user, logout } = useAuth();

  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalPosts: 0,
    totalLikes: 0,
    totalComments: 0,
    topContributors: [],
    recentActivity: [],
  });
  const [filter, setFilter] = useState('all'); // 'all' | 'trending' | 'images' | 'my'
  const [mobileView, setMobileView] = useState('feed'); // 'feed' | 'activity'
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState('');

  // Modals & UI feedback
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' });
  const [likesModalPostId, setLikesModalPostId] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [toasts, setToasts] = useState([]);

  const composerTextareaRef = useRef(null);

  const pushToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchFeed = useCallback(
    async ({ targetPage = 1, append = false, silent = false } = {}) => {
      if (filter === 'my' && !user) {
        setFilter('all');
        return;
      }

      if (append) {
        setLoadingMore(true);
      } else if (!silent) {
        setLoadingFeed(true);
      }
      setFeedError('');

      try {
        const data = await api.getPosts({
          filter,
          search: debouncedSearch,
          page: targetPage,
          limit: 15,
        });

        setPosts((prev) => (append ? [...prev, ...(data.posts || [])] : data.posts || []));
        setPage(data.page || targetPage);
        setTotalPages(data.totalPages || 1);
        if (data.stats) {
          setStats(data.stats);
        }
      } catch (err) {
        if (err.status === 401 && filter === 'my') {
          setFilter('all');
          return;
        }
        setFeedError(err.message || 'Could not load posts. Check backend connection.');
      } finally {
        setLoadingFeed(false);
        setLoadingMore(false);
      }
    },
    [filter, debouncedSearch, user]
  );

  useEffect(() => {
    fetchFeed({ targetPage: 1, append: false });
  }, [fetchFeed]);

  // Derived user profile stats from loaded feed
  const userStats = useMemo(() => {
    if (!user) return { posts: 0, likesReceived: 0, commentsMade: 0 };
    const uid = String(user.id);
    let userPosts = 0;
    let likesReceived = 0;
    let commentsMade = 0;

    for (const p of posts) {
      if (String(p.authorId) === uid) {
        userPosts += 1;
        likesReceived += p.likesCount || 0;
      }
      for (const c of p.comments || []) {
        if (String(c.userId) === uid) commentsMade += 1;
      }
    }
    return { posts: userPosts, likesReceived, commentsMade };
  }, [posts, user]);

  const likesModalPost = useMemo(
    () => posts.find((p) => p.id === likesModalPostId) || null,
    [posts, likesModalPostId]
  );

  const openAuth = useCallback((mode = 'login') => {
    setAuthModal({ open: true, mode });
  }, []);

  const handleAuthSuccess = useCallback(
    (loggedInUser, mode) => {
      pushToast(
        mode === 'signup'
          ? `Welcome to TaskPlanet Social, ${loggedInUser.username}!`
          : `Welcome back, ${loggedInUser.username}!`,
        'success'
      );
      fetchFeed({ targetPage: 1, silent: true });
    },
    [pushToast, fetchFeed]
  );

  const handleLogout = useCallback(() => {
    logout();
    if (filter === 'my') setFilter('all');
    pushToast('You have logged out.', 'info');
  }, [logout, filter, pushToast]);

  const focusComposer = useCallback(() => {
    setMobileView('feed');
    if (!user) {
      openAuth('signup');
      return;
    }
    setTimeout(() => {
      const el = document.getElementById('create-post-composer');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      composerTextareaRef.current?.focus();
    }, 60);
  }, [user, openAuth]);

  const handleCreatePost = useCallback(
    async ({ text, image }) => {
      const data = await api.createPost({ text, image });
      const created = data.post;

      // Immediately prepend new post and update counters
      if (filter === 'images' && !created.image) {
        setFilter('all');
      } else {
        setPosts((prev) => [created, ...prev]);
      }

      setStats((prev) => ({
        ...prev,
        totalPosts: (prev.totalPosts || 0) + 1,
      }));
      pushToast('Post published!', 'success');
      fetchFeed({ targetPage: 1, silent: true });
    },
    [filter, pushToast, fetchFeed]
  );

  const handleDeletePost = useCallback(
    async (postId) => {
      const snapshot = posts;
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      try {
        await api.deletePost(postId);
        pushToast('Post deleted.', 'info');
        setStats((prev) => ({
          ...prev,
          totalPosts: Math.max(0, (prev.totalPosts || 0) - 1),
        }));
        fetchFeed({ targetPage: 1, silent: true });
      } catch (err) {
        setPosts(snapshot);
        pushToast(err.message || 'Could not delete post.', 'error');
      }
    },
    [posts, pushToast, fetchFeed]
  );

  // Instant optimistic Like toggle
  const handleToggleLike = useCallback(
    async (postId) => {
      if (!user) {
        openAuth('login');
        return;
      }

      const previousPosts = posts;
      const uid = String(user.id);
      let delta = 0;

      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          const alreadyLiked = (post.likes || []).some((l) => String(l.userId) === uid);
          const nextLikes = alreadyLiked
            ? (post.likes || []).filter((l) => String(l.userId) !== uid)
            : [
                ...(post.likes || []),
                {
                  userId: uid,
                  username: user.username,
                  createdAt: new Date().toISOString(),
                },
              ];
          delta = alreadyLiked ? -1 : 1;
          return {
            ...post,
            likes: nextLikes,
            likedUsernames: nextLikes.map((l) => l.username),
            likesCount: nextLikes.length,
          };
        })
      );

      setStats((prev) => ({
        ...prev,
        totalLikes: Math.max(0, (prev.totalLikes || 0) + delta),
      }));

      try {
        const data = await api.toggleLike(postId);
        if (data?.post) {
          setPosts((prev) => prev.map((p) => (p.id === postId ? data.post : p)));
        }
      } catch (err) {
        setPosts(previousPosts);
        setStats((prev) => ({
          ...prev,
          totalLikes: Math.max(0, (prev.totalLikes || 0) - delta),
        }));
        pushToast(err.message || 'Failed to update like.', 'error');
      }
    },
    [user, posts, openAuth, pushToast]
  );

  // Instant optimistic Comment addition
  const handleAddComment = useCallback(
    async (postId, text) => {
      if (!user) {
        openAuth('login');
        return;
      }

      const previousPosts = posts;
      const tempId = `temp-${Date.now()}`;
      const optimisticComment = {
        id: tempId,
        userId: String(user.id),
        username: user.username,
        avatarColor: user.avatarColor || '#2563EB',
        text,
        createdAt: new Date().toISOString(),
      };

      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          const nextComments = [...(post.comments || []), optimisticComment];
          return {
            ...post,
            comments: nextComments,
            commentsCount: nextComments.length,
          };
        })
      );

      setStats((prev) => ({
        ...prev,
        totalComments: (prev.totalComments || 0) + 1,
      }));

      try {
        const data = await api.addComment(postId, text);
        if (data?.post) {
          setPosts((prev) => prev.map((p) => (p.id === postId ? data.post : p)));
        }
      } catch (err) {
        setPosts(previousPosts);
        setStats((prev) => ({
          ...prev,
          totalComments: Math.max(0, (prev.totalComments || 0) - 1),
        }));
        pushToast(err.message || 'Failed to add comment.', 'error');
        throw err;
      }
    },
    [user, posts, openAuth, pushToast]
  );

  const handleDeleteComment = useCallback(
    async (postId, commentId) => {
      const previousPosts = posts;
      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          const nextComments = (post.comments || []).filter((c) => c.id !== commentId);
          return {
            ...post,
            comments: nextComments,
            commentsCount: nextComments.length,
          };
        })
      );

      try {
        const data = await api.deleteComment(postId, commentId);
        if (data?.post) {
          setPosts((prev) => prev.map((p) => (p.id === postId ? data.post : p)));
        }
        setStats((prev) => ({
          ...prev,
          totalComments: Math.max(0, (prev.totalComments || 0) - 1),
        }));
        pushToast('Comment removed.', 'info');
      } catch (err) {
        setPosts(previousPosts);
        pushToast(err.message || 'Could not delete comment.', 'error');
      }
    },
    [posts, pushToast]
  );

  const handleShare = useCallback(
    async (post) => {
      const shareText = post.text
        ? `${post.username} on TaskPlanet Social: "${post.text.slice(0, 120)}"`
        : `Check out ${post.username}'s post on TaskPlanet Social!`;
      const shareUrl = `${window.location.origin}/#post-${post.id}`;

      try {
        if (navigator.share) {
          await navigator.share({ title: 'TaskPlanet Social', text: shareText, url: shareUrl });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
          pushToast('Post link copied to clipboard!', 'success');
        } else {
          pushToast('Ready to share!', 'info');
        }
      } catch (_err) {
        // Ignore user cancelling native share sheet
      }
    },
    [pushToast]
  );

  const handleSearchUser = useCallback((username) => {
    setMobileView('feed');
    setFilter('all');
    setSearchQuery(username);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleResetHome = useCallback(() => {
    setMobileView('feed');
    setFilter('all');
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="app-shell">
      <Navbar
        user={user}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenAuth={openAuth}
        onLogout={handleLogout}
        onFocusComposer={focusComposer}
        onResetHome={handleResetHome}
      />

      <main className="main-layout">
        <SidebarLeft
          user={user}
          activeFilter={filter}
          onSelectFilter={(next) => {
            setMobileView('feed');
            setFilter(next);
          }}
          onOpenAuth={openAuth}
          onLogout={handleLogout}
          userStats={userStats}
          totalPosts={stats.totalPosts || 0}
        />

        <div className="feed-column">
          {mobileView === 'activity' ? (
            <ActivityPanel
              stats={stats}
              onBackToFeed={() => setMobileView('feed')}
            />
          ) : (
            <>
              {/* Hero Social Banner */}
              <div className="feed-banner">
                <div>
                  <h1>Social Feed</h1>
                  <p>Share updates, photos, likes & comments with everyone.</p>
                </div>
                <div className="banner-stats">
                  <div className="banner-stat-pill">
                    <strong>{formatCompactNumber(stats.totalPosts)}</strong>
                    <span>Posts</span>
                  </div>
                  <div className="banner-stat-pill">
                    <strong>{formatCompactNumber(stats.totalLikes)}</strong>
                    <span>Likes</span>
                  </div>
                </div>
              </div>

              {/* Active Community Strip */}
              <CommunityStrip
                contributors={stats.topContributors || []}
                onCreateClick={focusComposer}
                onSelectUser={handleSearchUser}
              />

              {/* Create Post Composer */}
              <CreatePostCard
                user={user}
                textareaRef={composerTextareaRef}
                onCreatePost={handleCreatePost}
                onRequireAuth={openAuth}
              />

              {/* Active Search Chip */}
              {debouncedSearch && (
                <div
                  className="card"
                  style={{
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontSize: '0.86rem',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Search size={15} color="#2563EB" />
                    Showing results for <strong>&ldquo;{debouncedSearch}&rdquo;</strong>
                  </span>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => setSearchQuery('')}
                  >
                    <X size={13} /> Clear
                  </button>
                </div>
              )}

              {/* Filter Pill Tabs */}
              <div className="filter-tabs" role="tablist" aria-label="Filter feed posts">
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'all'}
                  className={`filter-pill ${filter === 'all' ? 'active' : ''}`}
                  onClick={() => setFilter('all')}
                >
                  <Clock size={15} />
                  Latest
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'trending'}
                  className={`filter-pill ${filter === 'trending' ? 'active' : ''}`}
                  onClick={() => setFilter('trending')}
                >
                  <Flame size={15} />
                  Trending
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'images'}
                  className={`filter-pill ${filter === 'images' ? 'active' : ''}`}
                  onClick={() => setFilter('images')}
                >
                  <ImageIcon size={15} />
                  Photos
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'my'}
                  className={`filter-pill ${filter === 'my' ? 'active' : ''}`}
                  onClick={() => {
                    if (!user) {
                      openAuth('login');
                      return;
                    }
                    setFilter('my');
                  }}
                >
                  <UserCircle2 size={15} />
                  My Posts
                </button>
              </div>

              {/* Feed List / States */}
              {loadingFeed ? (
                <>
                  <SkeletonPost />
                  <SkeletonPost />
                </>
              ) : feedError ? (
                <div className="card state-card">
                  <div className="state-icon">
                    <RefreshCw size={24} />
                  </div>
                  <h3>Couldn&apos;t load the feed</h3>
                  <p>{feedError}</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => fetchFeed({ targetPage: 1 })}
                  >
                    <RefreshCw size={14} />
                    Try Again
                  </button>
                </div>
              ) : posts.length === 0 ? (
                <div className="card state-card">
                  <div className="state-icon">
                    <MessageSquarePlus size={25} />
                  </div>
                  <h3>
                    {debouncedSearch
                      ? 'No matching posts found'
                      : filter === 'my'
                      ? 'You haven’t posted yet'
                      : 'The feed is waiting for its first post!'}
                  </h3>
                  <p>
                    {debouncedSearch
                      ? 'Try searching for a different keyword or clear the search filter.'
                      : 'Share a quick thought or upload a photo to get the conversation started.'}
                  </p>
                  {debouncedSearch ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSearchQuery('')}
                    >
                      Clear Search
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={focusComposer}
                    >
                      Create First Post
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      currentUser={user}
                      onToggleLike={handleToggleLike}
                      onAddComment={handleAddComment}
                      onDeleteComment={handleDeleteComment}
                      onDeletePost={handleDeletePost}
                      onOpenLikes={(p) => setLikesModalPostId(p.id)}
                      onOpenImage={(src, username) => setLightboxImage({ src, username })}
                      onRequireAuth={openAuth}
                      onShare={handleShare}
                    />
                  ))}

                  {page < totalPages && (
                    <div className="load-more-wrap">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => fetchFeed({ targetPage: page + 1, append: true })}
                        disabled={loadingMore}
                      >
                        {loadingMore ? 'Loading more...' : 'Load More Posts'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>

        <SidebarRight stats={stats} onSearchUser={handleSearchUser} />
      </main>

      {/* Mobile Bottom Nav Bar */}
      <BottomNav
        activeView={mobileView}
        activeFilter={filter}
        user={user}
        onSelectFeed={() => {
          setMobileView('feed');
          setFilter('all');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectTrending={() => {
          setMobileView('feed');
          setFilter('trending');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onCreatePost={focusComposer}
        onSelectActivity={() => {
          setMobileView('activity');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onProfileClick={() => {
          if (!user) {
            openAuth('login');
            return;
          }
          setMobileView('feed');
          setFilter('my');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Modals */}
      <AuthModal
        isOpen={authModal.open}
        initialMode={authModal.mode}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onSuccess={handleAuthSuccess}
      />

      <LikesModal
        post={likesModalPost}
        onClose={() => setLikesModalPostId(null)}
      />

      <ImageLightbox
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />

      <ToastContainer toasts={toasts} />
    </div>
  );
}
