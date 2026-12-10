const MAKE_WEBHOOK_URL = 'https://hook.us1.make.com/w7i4j382d7eg2rnvi4brdfghxqdkvhso';

document.addEventListener('DOMContentLoaded', () => {
  setUpGateReveal();
  setUpProofAutoScroll();
  setUpMandateCards();
  hydrateHeroFigures();
  wireWaitlistForm();
});

function setUpMandateCards() {
  document.querySelectorAll('.mandate-card').forEach((card) => {
    const toggle = () => {
      const flipped = card.classList.toggle('flipped');
      card.setAttribute('aria-expanded', String(flipped));
    };
    card.addEventListener('click', toggle);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });
  });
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
    updateActiveItem();
    return;
  }

  // Runs continuously, never pauses -- a ticker, not an interactive scroll area.
  // Position is tracked in `pos`, not read back from scrollTop: some browsers
  // round scrollTop to whole pixels, which silently eats a sub-pixel-per-frame
  // increment (0.2px += 0.2px rounds right back to the same integer forever).
  let pos = 0;
  function step() {
    const loopPoint = track.offsetHeight; // height of one copy of the list
    if (loopPoint > 0) {
      pos += 0.2;
      if (pos >= loopPoint) pos -= loopPoint;
      el.scrollTop = pos;
    }
    updateActiveItem();
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function setUpGateReveal() {
  const groups = document.querySelectorAll('.gate');
  if (!groups.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    groups.forEach((g) => g.classList.add('revealed'));
    return;
  }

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

  groups.forEach((g) => observer.observe(g));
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

  if (occupiedEl) occupiedEl.textContent = String(occupied).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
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

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;

    const payload = Object.fromEntries(new FormData(form).entries());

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
      if (statusEl) {
        statusEl.textContent = 'Received. Rex Barr Jr. reviews all entries, and you will get a reply by email.';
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

