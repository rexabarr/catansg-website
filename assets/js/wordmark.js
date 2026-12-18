// Magnetic wordmark: letters lean away from the cursor and spring back.
(function () {
  const RADIUS = 90;   // px of influence around the pointer
  const PUSH = 14;     // px a letter moves at the very centre of that circle

  document.addEventListener('DOMContentLoaded', () => {
    const mark = document.querySelector('.wordmark');
    if (!mark) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // A fine pointer is required: there is nothing to follow on a touch screen.
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const text = mark.textContent;
    mark.setAttribute('aria-label', text);

    // Letters are decoration once the label above carries the name, so hide
    // them from screen readers rather than have the name spelled out.
    const holder = document.createElement('span');
    holder.setAttribute('aria-hidden', 'true');
    const letters = [];
    for (const ch of text) {
      const span = document.createElement('span');
      span.className = 'wm-letter';
      span.textContent = ch;
      if (ch === ' ') span.style.whiteSpace = 'pre';
      holder.append(span);
      letters.push(span);
    }
    mark.textContent = '';
    mark.append(holder);

    let frame = null;
    let pointer = null;

    function settle() {
      letters.forEach((l) => {
        l.classList.add('wm-springing');
        l.style.transform = '';
      });
    }

    function apply() {
      frame = null;
      if (!pointer) return;
      letters.forEach((l) => {
        const r = l.getBoundingClientRect();
        const dx = r.left + r.width / 2 - pointer.x;
        const dy = r.top + r.height / 2 - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist > RADIUS || dist === 0) {
          l.style.transform = '';
          return;
        }
        const force = (1 - dist / RADIUS) * PUSH;
        l.style.transform =
          'translate(' + (dx / dist) * force + 'px,' + (dy / dist) * force + 'px)';
      });
    }

    mark.addEventListener('pointermove', (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      letters.forEach((l) => l.classList.remove('wm-springing'));
      if (!frame) frame = requestAnimationFrame(apply);
    });

    mark.addEventListener('pointerleave', () => {
      pointer = null;
      settle();
    });
  });
})();
