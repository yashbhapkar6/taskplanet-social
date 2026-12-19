import { useEffect } from 'react';
import { X, Heart } from 'lucide-react';
import Avatar from './Avatar';
import { formatRelativeTime } from '../utils/format';

export default function LikesModal({ post, onClose }) {
  useEffect(() => {
    if (!post) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [post, onClose]);

  if (!post) return null;
  const likes = post.likes || [];

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="likes-modal-title"
    >
      <div className="modal-card" style={{ maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="likes-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="heart-badge">
              <Heart size={12} fill="#FFFFFF" />
            </span>
            Liked by ({likes.length})
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {likes.length > 0 ? (
            <div className="likes-list">
              {likes.map((like, idx) => (
                <div key={`${like.userId}-${idx}`} className="likes-list-item">
                  <div className="likes-list-user">
                    <Avatar name={like.username} color="#2563EB" size={34} />
                    <span>{like.username}</span>
                  </div>
                  <span className="comment-time">
                    {formatRelativeTime(like.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="comments-empty">No likes yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
