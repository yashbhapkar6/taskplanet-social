export function formatRelativeTime(dateInput) {
  if (!dateInput) return 'Just now';
  const date = new Date(dateInput);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (Number.isNaN(diffSeconds) || diffSeconds < 45) return 'Just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
  if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function getInitials(name = '?') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function formatLikedSummary(likes = [], currentUserId = null) {
  if (!likes.length) return '';

  const currentUserLiked = currentUserId
    ? likes.some((l) => String(l.userId) === String(currentUserId))
    : false;

  const others = currentUserId
    ? likes.filter((l) => String(l.userId) !== String(currentUserId))
    : likes;

  if (currentUserLiked) {
    if (others.length === 0) return 'You';
    if (others.length === 1) return `You and ${others[0].username}`;
    return `You, ${others[0].username} and ${others.length - 1} other${
      others.length - 1 === 1 ? '' : 's'
    }`;
  }

  if (likes.length === 1) return likes[0].username;
  if (likes.length === 2) return `${likes[0].username} and ${likes[1].username}`;
  return `${likes[0].username}, ${likes[1].username} and ${likes.length - 2} other${
    likes.length - 2 === 1 ? '' : 's'
  }`;
}

export function formatCompactNumber(num = 0) {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return String(num);
}
