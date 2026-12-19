import { getInitials } from '../utils/format';

export default function Avatar({ name = '?', color = '#2563EB', size = 40, className = '' }) {
  return (
    <div
      className={`avatar ${className}`.trim()}
      style={{
        width: size,
        height: size,
        backgroundColor: color || '#2563EB',
        fontSize: Math.max(11, Math.round(size * 0.36)),
      }}
      title={name}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
}
