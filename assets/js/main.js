const MAKE_WEBHOOK_URL = 'https://hook.us1.make.com/w7i4j382d7eg2rnvi4brdfghxqdkvhso';

// The publishable key is public by design; RLS limits it to reading this row.
const STATUS_URL = 'https://vuixqisulynzefymwykw.supabase.co/rest/v1/practice_status?id=eq.1&select=seats_occupied,seats_total,next_review,standing';
const SUPABASE_KEY = 'sb_publishable_839RmDSKmdI8HFWVq8n1yw_v3IlgmeB';

document.addEventListener('DOMContentLoaded', () => {
  setUpGateReveal();
  setUpProofAutoScroll();
  setUpMandateCards();
  hydrateHeroFigures();
  setUpSentenceForm();
  wireWaitlistForm();
});

const SF_STAGGER = 70;

function setUpSentenceForm() {
  const form = document.querySelector('[data-sentence-form]');
  if (!form) return;
  const steps = Array.from(form.querySelectorAll('.sf-step'));
  if (!steps.length) return;

  steps.forEach((step) => {
    const words = step.querySelector('.sf-words');
    if (!words) return;
    const parts = words.textContent.trim().split(/\s+/);
    words.textContent = '';
    parts.forEach((part, i) => {
      const w = document.createElement('span');
      w.className = 'sf-w';
      w.textContent = part;
      words.append(w);
      if (i < parts.length - 1) words.append(document.createTextNode(' '));
    });
  });

  // Hiding happens here rather than in the markup so that if this script
  // never runs, the form is still a complete, usable form.
  form.classList.add('sf-ready');

  const mirror = document.createElement('span');
  mirror.className = 'sf-mirror';
  mirror.setAttribute('aria-hidden', 'true');
  form.append(mirror);

  function sizeField(el) {
    if (el.tagName === 'TEXTAREA') return;
    const cs = getComputedStyle(el);
    mirror.style.fontFamily = cs.fontFamily;
    mirror.style.fontSize = cs.fontSize;
    mirror.style.fontWeight = cs.fontWeight;
    mirror.style.fontStyle = el.value ? 'normal' : 'italic';
    mirror.style.letterSpacing = cs.letterSpacing;
    const selected = el.tagName === 'SELECT' ? el.options[el.selectedIndex] : null;
    mirror.textContent = selected ? selected.text : el.value || el.placeholder || '';
    // Just enough slack for the caret; more than this leaves a visible gap
    // before the comma that follows the blank.
    const room = el.tagName === 'SELECT' ? 26 : 5;
    const max = form.clientWidth;
    el.style.width = Math.min(Math.max(mirror.offsetWidth + room, 70), max) + 'px';
  }

  const fields = Array.from(form.querySelectorAll('.sf-field'));
  fields.forEach((f) => {
    sizeField(f);
    f.addEventListener('input', () => sizeField(f));
    f.addEventListener('change', () => sizeField(f));
  });

  const area = form.querySelector('.sf-field--area');
  if (area) {
    area.addEventListener('input', () => {
      area.style.height = 'auto';
      area.style.height = Math.max(area.scrollHeight, 90) + 'px';
    });
  }

  function reveal(step, moveFocus) {
    if (step.classList.contains('sf-on')) return;
    step.classList.add('sf-on');

    const words = Array.from(step.querySelectorAll('.sf-w'));
    const rest = Array.from(step.querySelectorAll('.sf-field, .sf-tail'));
    words.concat(rest).forEach((el, i) => {
      el.style.animationDelay = i * SF_STAGGER + 'ms';
    });

    const field = step.querySelector('.sf-field');
    if (field) sizeField(field);
    // The last step holds the submit button rather than a blank, and it has
    // to be focusable the same way or Tab skips straight past it to the footer.
    const target = field || step.querySelector('button');
    // Focus moves at once rather than after the words finish arriving: the
    // step is revealed by a blur, so waiting means stealing focus back from
    // wherever the browser has already sent it.
    if (moveFocus && target) target.focus({ preventScroll: true });
  }

  function advance(step, moveFocus) {
    const next = steps[steps.indexOf(step) + 1];
    if (next) reveal(next, moveFocus);
  }

  steps.forEach((step) => {
    const field = step.querySelector('.sf-field');
    if (!field) return;

    // Tab is the one blur we should follow: the next blank does not exist
    // yet when Tab is pressed, so the browser sends focus past the form.
    let tabbingForward = false;

    field.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        tabbingForward = !e.shiftKey;
        return;
      }
      if (e.key === 'Enter' && field.tagName !== 'TEXTAREA') {
        e.preventDefault();
        advance(step, true);
      }
    });

    if (field.tagName === 'SELECT') {
      field.addEventListener('change', () => advance(step, true));
    }

    field.addEventListener('blur', () => {
      advance(step, tabbingForward);
      tabbingForward = false;
    });
  });

  reveal(steps[0], false);

  window.addEventListener('resize', () => fields.forEach(sizeField));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => fields.forEach(sizeField));
  }
}

function setUpMandateCards() {
  const track = document.querySelector('[data-carousel]');
  const cards = Array.from(document.querySelectorAll('.mandate-card'));
  if (!track || !cards.length) return;

  const MIN_SCALE = 0.82;
  const MAX_BLUR = 3.5;
  const MIN_OPACITY = 0.45;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let frame = null;

  function paintDepth() {
    frame = null;
    // Rects rather than offsetLeft: offsetLeft is measured from the nearest
    // positioned ancestor, which is not the scroll container, so the centre
    // never actually reaches zero distance.
    const box = track.getBoundingClientRect();
    const mid = box.left + box.width / 2;
    cards.forEach((card) => {
      // How far this card sits from the middle, as a fraction of the
      // distance at which it should be fully shrunk.
      const rect = card.getBoundingClientRect();
      const away = Math.min(Math.abs(rect.left + rect.width / 2 - mid) / (box.width / 2), 1);
      const lift = card.classList.contains('chosen') ? 1.04 : 1;
      card.style.transform = 'scale(' + (1 - (1 - MIN_SCALE) * away) * lift + ')';
      // Snap a hair's-breadth blur to none: the centred card should carry
      // no filter at all rather than a sub-pixel one that still composites.
      card.style.filter = away < 0.01 ? '' : 'blur(' + MAX_BLUR * away + 'px)';
      card.style.opacity = 1 - (1 - MIN_OPACITY) * away;
      card.classList.toggle('is-centre', away < 0.2);
    });
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paintDepth);
  }

  function choose(card) {
    const already = card.classList.contains('chosen');
    cards.forEach((c) => {
      c.classList.remove('chosen');
      c.setAttribute('aria-expanded', 'false');
    });
    if (already) {
      schedule();
      return;
    }
    card.classList.add('chosen');
    card.setAttribute('aria-expanded', 'true');
    card.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' });
    schedule();
  }

  cards.forEach((card, i) => {
    // A button's contents are not read out, so point at the description.
    const text = card.querySelector('.mandate-card-back p');
    text.id = 'expertise-' + i;
    card.setAttribute('aria-describedby', text.id);
    card.addEventListener('click', () => choose(card));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        choose(card);
      }
    });
    // Tabbing to a card scrolls it in; keep the depth in step.
    card.addEventListener('focus', schedule);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    cards.forEach((c) => {
      c.classList.remove('chosen');
      c.setAttribute('aria-expanded', 'false');
    });
    schedule();
  });

  const prev = document.querySelector('[data-carousel-prev]');
  const next = document.querySelector('[data-carousel-next]');

  function step() {
    const card = cards[0].getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return card + gap;
  }

  function updateArrows() {
    if (!prev || !next) return;
    const max = track.scrollWidth - track.clientWidth;
    prev.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= max - 1;
  }

  if (prev && next) {
    const behavior = reduced ? 'auto' : 'smooth';
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior }));
  }

  track.addEventListener('scroll', () => {
    schedule();
    updateArrows();
  }, { passive: true });
  window.addEventListener('resize', () => {
    schedule();
    updateArrows();
  });
  paintDepth();
  updateArrows();
}

function setUpProofAutoScroll() {
  const el = document.querySelector('[data-proof-scroll]');
  const track = el && el.querySelector('.scroll-track');
  if (!el || !track) return;

  function updateActiveItem() {
    const containerRect = el.getBoundingClientRect();
    const containerMid = containerRect.top + containerRect.height / 2;
    let closest = null;
    let closestDist = Infinity;
    el.querySelectorAll('.scroll-item').forEach((item) => {
      const r = item.getBoundingClientRect();
      const dist = Math.abs(r.top + r.height / 2 - containerMid);
      if (dist < closestDist) {
        closestDist = dist;
        closest = item;
      }
    });
    el.querySelectorAll('.scroll-item.is-active').forEach((item) => {
      if (item !== closest) item.classList.remove('is-active');
    });
    if (closest) closest.classList.add('is-active');
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // Nothing will scroll, and the list is clipped to three items, so show
    // them all instead of stranding the rest out of view.
    el.style.maxHeight = 'none';
    el.style.overflowY = 'visible';
    updateActiveItem();
    return;
  }

  // A second copy makes the loop seamless.
  const copy = track.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  el.append(copy);

  // Anything that moves on its own for more than five seconds needs a way to
  // stop it (WCAG 2.2.2). Hovering or focusing the list pauses it.
  let paused = false;
  el.tabIndex = 0;
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Recent accomplishments, scrolling. Hover or focus to pause.');
  ['mouseenter', 'focusin'].forEach((e) => el.addEventListener(e, () => { paused = true; }));
  ['mouseleave', 'focusout'].forEach((e) => el.addEventListener(e, () => { paused = false; }));

  // Runs continuously otherwise -- a ticker, not an interactive scroll area.
  // Position is tracked in `pos`, not read back from scrollTop: some browsers
  // round scrollTop to whole pixels, which silently eats a sub-pixel-per-frame
  // increment (0.2px += 0.2px rounds right back to the same integer forever).
  let pos = 0;
  let visible = false;
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !visible) requestAnimationFrame(step);
    visible = entry.isIntersecting;
  }).observe(el);

  function step() {
    if (!visible) return;
    const loopPoint = track.offsetHeight; // height of one copy of the list
    if (loopPoint > 0 && !paused) {
      pos += 0.2;
      if (pos >= loopPoint) pos -= loopPoint;
      el.scrollTop = pos;
    }
    updateActiveItem();
    requestAnimationFrame(step);
  }
}

function setUpGateReveal() {
  const groups = document.querySelectorAll('.gate');
  if (!groups.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.3 }
  );

  // Hidden from here, not the stylesheet, so the lists show without JavaScript.
  groups.forEach((g) => {
    g.classList.add('will-reveal');
    observer.observe(g);
  });
}

function rollOdometer(el, text) {
  // role="img" plus the label stops a screen reader reading the 0-9 strips.
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', text);

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = text;
    return;
  }

  el.textContent = '';
  el.classList.add('odo');
  let digitIndex = 0;

  Array.from(text).forEach((ch) => {
    if (!/\d/.test(ch)) {
      const fixed = document.createElement('span');
      fixed.textContent = ch;
      if (ch === ' ') fixed.style.whiteSpace = 'pre';
      el.append(fixed);
      return;
    }

    const slot = document.createElement('span');
    slot.className = 'odo-slot';
    const strip = document.createElement('span');
    strip.className = 'odo-strip';
    for (let d = 0; d <= 9; d++) {
      const digit = document.createElement('span');
      digit.textContent = String(d);
      strip.append(digit);
    }
    slot.append(strip);
    el.append(slot);

    const stagger = digitIndex * 110;
    digitIndex += 1;
    requestAnimationFrame(() => {
      strip.style.transitionDelay = stagger + 'ms';
      strip.style.transform = 'translateY(-' + Number(ch) * 10 + '%)';
    });
  });
}

// On any failure the figures already in the HTML stay as they are.
async function fetchPracticeStatus() {
  try {
    const res = await fetch(STATUS_URL, { headers: { apikey: SUPABASE_KEY } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return (await res.json())[0] || null;
  } catch (err) {
    console.error('practice_status fetch failed', err);
    return null;
  }
}

async function hydrateHeroFigures() {
  const occupiedEl = document.querySelector('[data-seats-occupied]');
  const reviewEl = document.querySelector('[data-next-review]');
  const standingEl = document.querySelector('[data-standing]');
  if (!occupiedEl && !standingEl) return;

  const status = await fetchPracticeStatus();
  if (!status) return;

  const occupied = status.seats_occupied;
  const total = status.seats_total;

  if (occupiedEl) {
    rollOdometer(occupiedEl, String(occupied).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'));
  }
  if (reviewEl) reviewEl.textContent = status.next_review || '—';
  // `standing` lets the status be set by hand (e.g. closed until a date);
  // without it the status follows the seat count.
  if (standingEl) {
    standingEl.textContent = status.standing || (occupied >= total ? 'Not Accepting Projects' : 'Accepting Projects');
  }
}

function wireWaitlistForm() {
  const form = document.querySelector('#waitlist-form');
  if (!form) return;

  const statusEl = form.querySelector('.form-status');
  const submitBtn = form.querySelector('button[type="submit"]');
  const RECEIVED = 'Received. Rex Barr Jr. reviews all entries, and you will get a reply by email.';
  const readyAt = Date.now();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);

    // A filled honeypot, or a form completed faster than any person could
    // type eight answers, means a bot. Show the usual confirmation so it
    // learns nothing, and send nothing on.
    const trap = String(data.get('website') || '').trim();
    if (trap || Date.now() - readyAt < 3000) {
      form.reset();
      form.querySelectorAll('.sf-field').forEach((f) => f.dispatchEvent(new Event('input')));
      if (statusEl) {
        statusEl.textContent = RECEIVED;
        statusEl.className = 'form-status success';
      }
      return;
    }
    data.delete('website');

    const payload = Object.fromEntries(data.entries());

    submitBtn.disabled = true;
    if (statusEl) {
      statusEl.textContent = 'Sending...';
      statusEl.className = 'form-status';
    }

    try {
      const res = await fetch(MAKE_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Request failed');

      form.reset();
      // Reset empties the values but leaves each blank at the width of what
      // was typed, so re-measure them.
      form.querySelectorAll('.sf-field').forEach((f) => f.dispatchEvent(new Event('input')));
      if (statusEl) {
        statusEl.textContent = RECEIVED;
        statusEl.className = 'form-status success';
      }
    } catch (err) {
      console.error(err);
      if (statusEl) {
        statusEl.textContent = 'Something went wrong sending this. Please email info@catansg.com directly.';
        statusEl.className = 'form-status error';
      }
    } finally {
      submitBtn.disabled = false;
    }
  });
}

