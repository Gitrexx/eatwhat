// 线条图标（inline SVG，颜色跟随文字 currentColor）。界面里不用 emoji 当图标。
const svg = (size, sw, body) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const icon = {
  bowl: (s = 24) => svg(s, 1.75, '<path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M8 3.5c0 1.6 1.2 1.6 1.2 3.5"/><path d="M12 3.5c0 1.6 1.2 1.6 1.2 3.5"/><path d="M16 3.5c0 1.6 1.2 1.6 1.2 3.5"/>'),
  logout: (s = 20) => svg(s, 1.75, '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>'),
  undo: (s = 16) => svg(s, 1.75, '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
  pin: (s = 16) => svg(s, 2, '<path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>'),
  eye: (s = 16) => svg(s, 1.75, '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'),
  eyeOff: (s = 16) => svg(s, 1.75, '<path d="M10.7 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-2.2 3.2"/><path d="M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M2 2l20 20"/>'),
  plus: (s = 20) => svg(s, 2, '<path d="M12 5v14"/><path d="M5 12h14"/>'),
  shop: (s = 14) => svg(s, 1.75, '<path d="M3 9l1.6-5h14.8L21 9"/><path d="M4 9v11h16V9"/><path d="M3 9h18"/><path d="M10 20v-5h4v5"/>'),
  edit: (s = 18) => svg(s, 1.75, '<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>'),
  clock: (s = 13) => svg(s, 2, '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  check: (s = 16) => svg(s, 2.25, '<path d="M20 6 9 17l-5-5"/>'),
  thumbUp: (s = 18) => svg(s, 1.75, '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>'),
  thumbDown: (s = 18) => svg(s, 1.75, '<path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/>'),
  list: (s = 20) => svg(s, 2, '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>'),
  map: (s = 20) => svg(s, 1.75, '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3Z"/><path d="M9 3v15"/><path d="M15 6v15"/>'),
  external: (s = 15) => svg(s, 2, '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>'),
  chevron: (s = 18) => svg(s, 2, '<path d="m6 9 6 6 6-6"/>'),
  close: (s = 20) => svg(s, 2, '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
  palette: (s = 20) => svg(s, 1.75, '<path d="M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4.5-4.5 4.5H15a2 2 0 0 0-1.5 3.3c.4.5.5 1 .3 1.5-.3.5-.9.7-1.8.7Z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="6.8" r="1.2"/><circle cx="15.5" cy="7.5" r="1.2"/>'),
  lock: (s = 24) => svg(s, 1.75, '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
};
