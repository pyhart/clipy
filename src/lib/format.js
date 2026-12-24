export function formatTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = Math.floor(s % 60);
  const tenths = Math.floor((s - Math.floor(s)) * 10);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}.${tenths}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}.${tenths}`;
}

export function formatDurationShort(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = Math.round(s % 60);
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  }
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export function formatBytes(bytes) {
  const b = Number(bytes) || 0;
  if (b === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(b) / Math.log(1024)));
  const val = b / Math.pow(1024, i);
  return `${val >= 10 || i === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[i]}`;
}

export function formatDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function timeAgo(ts) {
  if (!ts) return '';
  const s = Math.max(0, Math.round((Date.now() - new Date(ts).getTime()) / 1000));
  if (s < 60) return 'just now';
  const steps = [['m', 60], ['h', 24], ['d', 7], ['w', 4.345], ['mo', 12], ['y', Infinity]];
  let n = s / 60;
  for (const [unit, size] of steps) {
    if (n < size) return `${Math.floor(n)}${unit} ago`;
    n /= size;
  }
  return '';
}

export function stateLabelText(status) {
  switch (status) {
    case 'queued': return 'Waiting';
    case 'rendering': return 'Making';
    case 'done': return 'Done';
    case 'failed': return 'Failed';
    default: return 'Draft';
  }
}

export const money = (n) => `$${(Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(Number(n) || 0) ? 0 : 2, maximumFractionDigits: 2 })}`;
export const views = (n) => (Number(n) || 0).toLocaleString('en-US');
export const shapeName = (r) => ({ original: 'Same as the video', '9:16': 'Tall', '1:1': 'Square', '4:5': 'Portrait', '16:9': 'Wide' })[r] || r;
