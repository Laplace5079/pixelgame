// Dialog overlay — DOM-based for simplicity (real pixel-font rendering can
// come later). Blocks until dismissed with Space / Enter / Esc.

let dialogEl = null;
let isOpen = false;
let onCloseCb = null;
let installed = false;

function ensureInstalled() {
  if (installed) return;
  installed = true;

  dialogEl = document.createElement('div');
  dialogEl.id = 'dialog';
  dialogEl.style.cssText = [
    'position:fixed',
    'left:50%',
    'bottom:80px',
    'transform:translateX(-50%)',
    'min-width:480px',
    'max-width:80vw',
    'padding:16px 22px',
    'background:rgba(0,0,0,0.88)',
    'color:#fff',
    'border:2px solid #fff',
    'border-radius:2px',
    'font:13px/1.5 ui-monospace, Consolas, monospace',
    'display:none',
    'z-index:200',
    'box-shadow:0 0 0 4px #111, 0 8px 32px rgba(0,0,0,0.6)',
    'user-select:none',
  ].join(';');

  const body = document.createElement('div');
  body.id = 'dialog-text';
  dialogEl.appendChild(body);

  const hint = document.createElement('div');
  hint.style.cssText = 'margin-top:8px; opacity:0.55; font-size:11px;';
  hint.textContent = '[Z / Space / Enter] continue';
  dialogEl.appendChild(hint);

  document.body.appendChild(dialogEl);

  // Capture-phase listener so we run BEFORE input.js, then stopPropagation()
  // — guarantees the same Z keypress that closes a dialog cannot also
  // trigger another interact on the next frame.
  window.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.code === 'KeyZ' || e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      hideDialog();
    }
  }, true);
}

export function showDialog(text, onClose) {
  ensureInstalled();
  // Render \n as visible line breaks (DOM textContent strips them).
  const body = document.getElementById('dialog-text');
  body.innerHTML = '';
  const lines = String(text).split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (i > 0) body.appendChild(document.createElement('br'));
    body.appendChild(document.createTextNode(lines[i]));
  }
  dialogEl.style.display = 'block';
  isOpen = true;
  onCloseCb = onClose || null;
}

export function hideDialog() {
  if (!isOpen) return;
  dialogEl.style.display = 'none';
  isOpen = false;
  const cb = onCloseCb;
  onCloseCb = null;
  if (cb) cb();
}

export function dialogOpen() {
  return isOpen;
}
