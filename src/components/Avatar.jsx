import React from 'react';

/* A round profile picture. Shows the uploaded picture when there is one, or the first two letters on a soft colour. */
export function Avatar({ name = '', src = '', color = '#13294b', size = 40, className = '' }) {
  const style = { width: size, height: size, ...(src ? null : { background: color }) };
  const cls = `av${className ? ` ${className}` : ''}`;
  if (src) return <img className={cls} src={src} alt="" style={style} loading="lazy" />;
  return <span className={cls} style={style} aria-hidden="true">{(name || 'U').trim().slice(0, 2).toUpperCase()}</span>;
}
