import { Plus } from 'lucide-react';
import Avatar from './Avatar';

export default function CommunityStrip({ contributors = [], onCreateClick, onSelectUser }) {
  return (
    <div className="card community-strip" aria-label="Active community members">
      <button type="button" className="story-item" onClick={onCreateClick}>
        <div className="story-ring add-ring">
          <Plus size={22} strokeWidth={2.5} />
        </div>
        <span className="story-name">New Post</span>
      </button>

      {contributors.map((member) => (
        <button
          key={member.id}
          type="button"
          className="story-item"
          onClick={() => onSelectUser(member.username)}
          title={`Filter posts by ${member.username}`}
        >
          <div className="story-ring">
            <div className="story-ring-inner">
              <Avatar name={member.username} color={member.avatarColor} size={43} />
            </div>
          </div>
          <span className="story-name">{member.username}</span>
        </button>
      ))}
    </div>
  );
}
