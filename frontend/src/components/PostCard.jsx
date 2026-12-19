import { useState, useRef } from 'react';
import {
  Heart,
  MessageCircle,
  Share2,
  Trash2,
  Send,
  Clock,
  Globe,
} from 'lucide-react';
import Avatar from './Avatar';
import { formatRelativeTime, formatLikedSummary } from '../utils/format';

export default function PostCard({
  post,
  currentUser,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onDeletePost,
  onOpenLikes,
  onOpenImage,
  onRequireAuth,
  onShare,
}) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const commentInputRef = useRef(null);

  const isOwner = currentUser && String(post.authorId) === String(currentUser.id);
  const hasLiked = currentUser
    ? (post.likes || []).some((l) => String(l.userId) === String(currentUser.id))
    : false;
  const likedSummary = formatLikedSummary(post.likes || [], currentUser?.id);

  function handleOpenComments() {
    setCommentsOpen((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => commentInputRef.current?.focus(), 60);
      }
      return next;
    });
  }

  async function handleCommentSubmit(e) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('login');
      return;
    }

    const trimmed = commentText.trim();
    if (!trimmed) return;

    setSendingComment(true);
    setCommentText('');
    try {
      await onAddComment(post.id, trimmed);
      setCommentsOpen(true);
    } catch (_err) {
      // Restore draft if request failed
      setCommentText(trimmed);
    } finally {
      setSendingComment(false);
    }
  }

  async function handleDeletePost() {
    if (!window.confirm('Delete this post? This action cannot be undone.')) return;
    setDeleting(true);
    try {
      await onDeletePost(post.id);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <article className="card post-card" id={`post-${post.id}`}>
      {/* Header */}
      <div className="post-header">
        <div className="post-author">
          <Avatar name={post.username} color={post.authorAvatarColor} size={42} />
          <div className="post-author-meta">
            <div className="post-author-name">
              <span>{post.username}</span>
              {isOwner && <span className="post-owner-badge">You</span>}
            </div>
            <div className="post-time">
              <Clock size={12} aria-hidden="true" />
              <span>{formatRelativeTime(post.createdAt)}</span>
              <span>·</span>
              <Globe size={11} aria-label="Public post" />
            </div>
          </div>
        </div>

        {isOwner && (
          <button
            type="button"
            className="icon-btn post-delete-btn"
            onClick={handleDeletePost}
            disabled={deleting}
            title="Delete post"
            aria-label="Delete post"
          >
            <Trash2 size={17} />
          </button>
        )}
      </div>

      {/* Text Content */}
      {post.text && <p className="post-text">{post.text}</p>}

      {/* Image Content */}
      {post.image && (
        <div
          className="post-image-wrap"
          onClick={() => onOpenImage(post.image, post.username)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenImage(post.image, post.username);
            }
          }}
          aria-label="View full image"
        >
          <img src={post.image} alt={`Shared by ${post.username}`} loading="lazy" />
        </div>
      )}

      {/* Engagement Stats */}
      {(post.likesCount > 0 || post.commentsCount > 0) && (
        <div className="post-stats">
          <div>
            {post.likesCount > 0 && (
              <button
                type="button"
                className="likes-summary-btn"
                onClick={() => onOpenLikes(post)}
              >
                <span className="heart-badge" aria-hidden="true">
                  <Heart size={11} fill="#FFFFFF" strokeWidth={2} />
                </span>
                <span className="likes-summary-text">
                  <strong>{post.likesCount}</strong>{' '}
                  {post.likesCount === 1 ? 'like' : 'likes'} · {likedSummary}
                </span>
              </button>
            )}
          </div>

          {post.commentsCount > 0 && (
            <button
              type="button"
              className="comments-count-btn"
              onClick={handleOpenComments}
            >
              {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
            </button>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="post-actions">
        <button
          type="button"
          className={`post-action-btn ${hasLiked ? 'liked' : ''}`}
          onClick={() => {
            if (!currentUser) {
              onRequireAuth('login');
              return;
            }
            onToggleLike(post.id);
          }}
          aria-pressed={hasLiked}
        >
          <Heart size={18} fill={hasLiked ? 'currentColor' : 'none'} />
          <span>{hasLiked ? 'Liked' : 'Like'}</span>
        </button>

        <button
          type="button"
          className={`post-action-btn ${commentsOpen ? 'active' : ''}`}
          onClick={handleOpenComments}
          aria-expanded={commentsOpen}
        >
          <MessageCircle size={18} />
          <span>Comment</span>
        </button>

        <button
          type="button"
          className="post-action-btn"
          onClick={() => onShare(post)}
        >
          <Share2 size={18} />
          <span>Share</span>
        </button>
      </div>

      {/* Comments Section */}
      {commentsOpen && (
        <div className="comments-section">
          <form className="comment-form" onSubmit={handleCommentSubmit}>
            <Avatar
              name={currentUser ? currentUser.username : '?'}
              color={currentUser ? currentUser.avatarColor : '#94A3B8'}
              size={32}
            />
            <input
              ref={commentInputRef}
              type="text"
              className="comment-input"
              placeholder={
                currentUser ? 'Write a comment...' : 'Log in to join the conversation...'
              }
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onFocus={() => {
                if (!currentUser) {
                  commentInputRef.current?.blur();
                  onRequireAuth('login');
                }
              }}
              maxLength={500}
            />
            <button
              type="submit"
              className="comment-send-btn"
              disabled={!commentText.trim() || sendingComment}
              aria-label="Send comment"
            >
              <Send size={15} />
            </button>
          </form>

          {(post.comments || []).length > 0 ? (
            <div className="comments-list">
              {post.comments.map((comment) => {
                const canDeleteComment =
                  currentUser &&
                  (String(comment.userId) === String(currentUser.id) || isOwner);

                return (
                  <div key={comment.id} className="comment-item">
                    <Avatar
                      name={comment.username}
                      color={comment.avatarColor}
                      size={30}
                    />
                    <div className="comment-bubble">
                      <div className="comment-bubble-top">
                        <div>
                          <span className="comment-author">{comment.username}</span>{' '}
                          <span className="comment-time">
                            {formatRelativeTime(comment.createdAt)}
                          </span>
                        </div>
                        {canDeleteComment && !String(comment.id).startsWith('temp-') && (
                          <button
                            type="button"
                            className="comment-delete-btn"
                            onClick={() => onDeleteComment(post.id, comment.id)}
                            aria-label="Delete comment"
                            title="Delete comment"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                      <p className="comment-text">{comment.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="comments-empty">No comments yet. Be the first to comment!</p>
          )}
        </div>
      )}
    </article>
  );
}
