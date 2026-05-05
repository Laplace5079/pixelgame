// Banner — short-lived top-of-screen toast for region entry, quest hints, etc.
//
// Now DOM-based so Chinese (and any non-ASCII) text renders correctly. The
// in-canvas pixel font is ASCII-only, so the previous canvas banner was
// reduced to blank rectangles for region names like "下街". The DOM overlay
// is positioned over the canvas (centered, top), fades in/out via CSS
// transition, and auto-clears after ~2.4s.
//
// tickBanner / drawBanner are kept as no-ops so callers don't have to change.

let el = null;
let installed = false;
let hideTimer = null;

function ensureInstalled() {
  if (installed) return;
  installed = true;
  el = document.createElement('div');
  el.id = 'banner';
  el.style.cssText = [
    'position:fixed',
    'top:24px', 'left:50%',
    'transform:translate(-50%, -10px)',
    'min-width:280px', 'max-width:80vw',
    'padding:8px 18px',
    'background:rgba(0,0,0,0.82)',
    'color:#ffd86b',
    'border:1px solid #ffd86b',
    'border-radius:2px',
    'font:600 14px/1.4 ui-monospace, Consolas, monospace',
    'text-align:center',
    'opacity:0',
    'transition:opacity 0.3s ease, transform 0.3s ease',
    'pointer-events:none',
    'z-index:150',
    'box-shadow:0 0 0 2px #111, 0 6px 24px rgba(0,0,0,0.6)',
    'letter-spacing:1px',
  ].join(';');

  const sub = document.createElement('div');
  sub.id = 'banner-sub';
  sub.style.cssText = 'color:#ddd;font-weight:400;font-size:11px;margin-top:3px;letter-spacing:0.5px;';
  el.appendChild(document.createElement('div')).id = 'banner-title';
  el.appendChild(sub);
  document.body.appendChild(el);
}

export function showBanner(title, subtitle = '') {
  ensureInstalled();
  document.getElementById('banner-title').textContent = title;
  const sub = document.getElementById('banner-sub');
  sub.textContent = subtitle || '';
  sub.style.display = subtitle ? 'block' : 'none';

  // Trigger fade-in
  el.style.opacity = '1';
  el.style.transform = 'translate(-50%, 0)';

  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translate(-50%, -10px)';
    hideTimer = null;
  }, 2100);
}

// Kept for compatibility — banner is fully DOM-driven now.
export function tickBanner(_dt) {}
export function drawBanner(_screen) {}
