/* Runs inside the preview of the site editor. A click tells the editor what is under the pointer instead of opening it. */
export function startPicker(refresh) {
  let editing = true;
  const style = document.createElement('style');
  style.textContent = `html.picking * { cursor: pointer !important; } html.picking [data-ed] { pointer-events: auto !important; } html.picking [data-ed]:hover { outline: 2px dashed #ff9f1c; outline-offset: 2px; } .picked { outline: 3px solid #ff9f1c !important; outline-offset: 2px; }`;
  document.head.append(style);
  const mode = (on) => { editing = on; document.documentElement.classList.toggle('picking', on); };
  mode(true);
  const send = (msg) => window.parent.postMessage({ from: 'clipy-preview', ...msg }, window.location.origin);
  const pick = (e) => {
    if (!editing) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.type !== 'click') return;
    document.querySelectorAll('.picked').forEach((x) => x.classList.remove('picked'));
    const found = document.elementsFromPoint(e.clientX, e.clientY).filter((x) => x.dataset?.ed).slice(0, 6);
    if (!found.length) return;
    found[0].classList.add('picked');
    const parts = found.map((x) => JSON.parse(x.dataset.ed));
    send({
      text: [...new Set(parts.flatMap((p) => p.t || []))],
      link: [...new Set(parts.flatMap((p) => p.l || []))],
      media: parts.filter((p) => p.m).map((p) => ({ src: p.m, video: Boolean(p.video) }))
    });
  };
  for (const type of ['click', 'pointerdown', 'mousedown', 'submit']) document.addEventListener(type, pick, true);
  window.addEventListener('message', (e) => {
    if (e.origin !== window.location.origin || e.source !== window.parent) return;
    if (e.data?.do === 'mode') mode(Boolean(e.data.edit));
    if (e.data?.do === 'refresh') refresh();
  });
  send({ ready: true });
}
