// Two typographic effects: the wordmark decodes itself, and any heading
// marked data-magnetic pushes its letters away from the cursor.
(function () {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Letters become spans so each can be moved or swapped on its own. The
  // text is restated as a label and the spans hidden, so a screen reader
  // reads the name rather than spelling it out or narrating the scramble.
  function splitLetters(el) {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    const holder = document.createElement('span');
    holder.setAttribute('aria-hidden', 'true');
    const letters = Array.from(text).map((ch) => {
      const span = document.createElement('span');
      span.className = 'tfx-letter';
      span.textContent = ch;
      if (ch === ' ') span.style.whiteSpace = 'pre';
      holder.append(span);
      return span;
    });
    el.textContent = '';
    el.append(holder);
    return { text, letters };
  }

  function decode(el) {
    const { text, letters } = splitLetters(el);
    const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const SETTLE = 55;   // ms before each successive letter locks in
    const CHURN = 45;    // ms between glyph swaps while unresolved

    // Hold the finished width so the nav beside it does not shuffle
    // while the glyphs are still churning.
    el.style.minWidth = el.getBoundingClientRect().width + 'px';

    let start = null;
    let lastChurn = 0;
    let running = false;

    function frame(now) {
      if (start === null) start = now;
      const elapsed = now - start;
      const churn = elapsed - lastChurn >= CHURN;
      if (churn) lastChurn = elapsed;

      let settled = true;
      letters.forEach((span, i) => {
        const ch = text[i];
        if (ch === ' ') return;
        if (elapsed >= i * SETTLE) {
          if (span.textContent !== ch) span.textContent = ch;
          return;
        }
        settled = false;
        if (churn) span.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      });

      if (settled) running = false;
      else requestAnimationFrame(frame);
    }

    function run() {
      if (running) return;
      running = true;
      start = null;
      lastChurn = 0;
      requestAnimationFrame(frame);
    }

    run();
    // Replayable, so it is not a one-off most visitors scroll past.
    el.addEventListener('pointerenter', run);
  }

  function magnetic(el) {
    const RADIUS = 110;
    const PUSH = 16;
    const { letters } = splitLetters(el);
    let frame = null;
    let pointer = null;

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

    // The heading is short, so the pointer has to be tracked across the
    // row it sits in, not just over the glyphs themselves.
    const zone = el.closest('.section-head') || el;
    zone.addEventListener('pointermove', (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      letters.forEach((l) => l.classList.remove('tfx-springing'));
      if (!frame) frame = requestAnimationFrame(apply);
    });
    zone.addEventListener('pointerleave', () => {
      pointer = null;
      letters.forEach((l) => {
        l.classList.add('tfx-springing');
        l.style.transform = '';
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const mark = document.querySelector('.wordmark');
    const pull = document.querySelector('[data-magnetic]');

    if (mark && !reduced) {
      // Widths are measured during the decode, so wait for the real face.
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => decode(mark));
      } else {
        decode(mark);
      }
    }
    // Nothing to follow without a pointer, so leave the heading as text.
    if (pull && !reduced && finePointer) magnetic(pull);
  });
})();
