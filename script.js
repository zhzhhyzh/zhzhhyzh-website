// Performance helpers
const prefersReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = matchMedia('(hover: none)').matches;
const root = document.documentElement;
const systemTheme = window.matchMedia('(prefers-color-scheme: light)');
let pageVisible = true;
document.addEventListener('visibilitychange', () => { pageVisible = !document.hidden; });

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

// === Ambient background themes (interval-based, zero idle rAF churn) ===
const themes = [
  "radial-gradient(ellipse 70% 45% at 18% 14%, rgba(77, 141, 255, 0.22), transparent 62%), radial-gradient(ellipse 45% 35% at 82% 22%, rgba(255, 122, 217, 0.13), transparent 60%), linear-gradient(180deg, #050914 0%, #071325 52%, #040814 100%)",
  "radial-gradient(ellipse 58% 38% at 24% 24%, rgba(114, 231, 255, 0.2), transparent 62%), radial-gradient(ellipse 50% 38% at 76% 36%, rgba(164, 140, 255, 0.16), transparent 64%), linear-gradient(180deg, #050914 0%, #06101f 54%, #040814 100%)",
  "radial-gradient(ellipse 68% 45% at 28% 18%, rgba(191, 232, 255, 0.17), transparent 64%), radial-gradient(ellipse 42% 34% at 82% 46%, rgba(95, 183, 255, 0.14), transparent 62%), linear-gradient(180deg, #050914 0%, #08172a 58%, #040815 100%)"
];

let currentTheme = 0;
const bg = document.getElementById("background");

function setBackgroundTheme() {
  if (!bg) return;
  if (root.classList.contains("light")) {
    bg.style.transition = "background 0.6s ease";
    bg.style.background = "radial-gradient(ellipse 70% 42% at 18% 10%, rgba(84, 196, 255, 0.2), transparent 62%), radial-gradient(ellipse 48% 36% at 82% 18%, rgba(255, 150, 222, 0.1), transparent 64%), radial-gradient(ellipse 55% 40% at 58% 78%, rgba(167, 150, 255, 0.08), transparent 66%), linear-gradient(180deg, #f3f7fd 0%, #f5fbff 46%, #f7f9fc 100%)";
  } else {
    bg.style.transition = "background 4s ease-in-out";
    bg.style.background = themes[currentTheme];
  }
}

if (!prefersReduce && bg) {
  setInterval(() => {
    if (!pageVisible || root.classList.contains("light")) return;
    currentTheme = (currentTheme + 1) % themes.length;
    setBackgroundTheme();
  }, 10000);
}

// Year
document.getElementById("year").textContent = new Date().getFullYear();

// Light/Dark toggle with smooth transition
const toggle = document.getElementById("themeToggle");
function applyTheme(theme, persist = false) {
  root.classList.toggle("light", theme === "light");
  setBackgroundTheme();
  if (toggle) toggle.textContent = theme === "light" ? "☀️" : "🌙";
  if (persist) localStorage.setItem("theme", theme);
}

const savedTheme = localStorage.getItem("theme");
applyTheme(savedTheme || (systemTheme.matches ? "light" : "dark"));

systemTheme.addEventListener?.("change", (event) => {
  if (localStorage.getItem("theme")) return;
  applyTheme(event.matches ? "light" : "dark");
});

toggle?.addEventListener("click", () => {
  applyTheme(root.classList.contains("light") ? "dark" : "light", true);
});

// Smooth scroll reveal (stays crisp once visible)
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, {
  threshold: [0, 0.08],
  rootMargin: "0px 0px -6% 0px"
});

document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

// iOS 27.3 Liquid Glass adaptive scroll-edge navbar, active tab pill & tint slider
(function liquidGlassChrome() {
  const nav = document.querySelector(".topnav");
  const linksWrap = nav?.querySelector(".links");
  const navLinks = linksWrap ? Array.from(linksWrap.querySelectorAll('a[href^="#"]')) : [];

  function updateNavScroll() {
    if (!nav) return;
    nav.classList.toggle("scrolled", window.scrollY > 18);
  }
  window.addEventListener("scroll", updateNavScroll, { passive: true });
  updateNavScroll();

  if (linksWrap && navLinks.length) {
    const indicator = document.createElement("span");
    indicator.className = "nav-indicator";
    indicator.setAttribute("aria-hidden", "true");
    linksWrap.prepend(indicator);

    let activeLink = null;
    function moveIndicator(link) {
      if (!link || linksWrap.offsetParent === null) {
        indicator.style.opacity = "0";
        return;
      }
      activeLink = link;
      navLinks.forEach((a) => a.classList.toggle("is-active", a === link));
      const wrapRect = linksWrap.getBoundingClientRect();
      const linkRect = link.getBoundingClientRect();
      indicator.style.width = `${linkRect.width.toFixed(1)}px`;
      indicator.style.transform = `translate3d(${(linkRect.left - wrapRect.left).toFixed(1)}px, 0, 0)`;
      indicator.style.opacity = "1";
    }

    const sections = navLinks
      .map((a) => ({ link: a, el: document.querySelector(a.getAttribute("href")) }))
      .filter((item) => item.el);

    const sectionObserver = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (!visible.length) return;
      const match = sections.find((s) => s.el === visible[0].target);
      if (match) moveIndicator(match.link);
    }, {
      rootMargin: "-22% 0px -58% 0px",
      threshold: [0.05, 0.25, 0.5]
    });

    sections.forEach(({ el }) => sectionObserver.observe(el));
    navLinks.forEach((link) => link.addEventListener("click", () => moveIndicator(link)));
    window.addEventListener("resize", debounce(() => {
      if (activeLink) moveIndicator(activeLink);
    }, 150), { passive: true });
  }

  // Liquid Glass Clear <-> Tinted slider
  const glassToggle = document.getElementById("glassToggle");
  const glassPopover = document.getElementById("glassPopover");
  const glassSlider = document.getElementById("glassSlider");
  const glassSliderMobile = document.getElementById("glassSliderMobile");
  const glassValue = document.getElementById("glassValue");

  function describeGlass(val) {
    if (val <= 18) return "Ultraclear";
    if (val <= 38) return "Clear";
    if (val <= 62) return "Default";
    if (val <= 82) return "Frosted";
    return "Tinted";
  }

  function applyGlassLevel(rawVal, persist = false) {
    const val = Math.max(0, Math.min(100, Number(rawVal)));
    root.style.setProperty("--lg-tint", (val / 100).toFixed(2));
    if (glassSlider && Number(glassSlider.value) !== val) glassSlider.value = String(val);
    if (glassSliderMobile && Number(glassSliderMobile.value) !== val) glassSliderMobile.value = String(val);
    if (glassValue) glassValue.textContent = describeGlass(val);
    if (persist) localStorage.setItem("liquidGlassTint", String(val));
  }

  const savedGlass = localStorage.getItem("liquidGlassTint");
  applyGlassLevel(savedGlass !== null ? savedGlass : 50, false);

  glassSlider?.addEventListener("input", (e) => applyGlassLevel(e.target.value, true));
  glassSliderMobile?.addEventListener("input", (e) => applyGlassLevel(e.target.value, true));

  function setPopoverOpen(open) {
    if (!glassPopover || !glassToggle) return;
    glassPopover.hidden = !open;
    glassToggle.setAttribute("aria-expanded", String(open));
  }

  glassToggle?.addEventListener("click", (e) => {
    e.stopPropagation();
    setPopoverOpen(glassPopover?.hidden);
  });

  document.addEventListener("click", (e) => {
    if (!glassPopover || glassPopover.hidden) return;
    if (!glassPopover.contains(e.target) && e.target !== glassToggle) {
      setPopoverOpen(false);
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && glassPopover && !glassPopover.hidden) {
      setPopoverOpen(false);
    }
  });
})();

// Subtle hero parallax
(function cinematicParallax() {
  if (prefersReduce) return;

  const layers = Array.from(document.querySelectorAll("[data-depth]"));
  if (!layers.length) return;

  let ticking = false;
  function update() {
    ticking = false;
    const viewportMid = window.innerHeight * 0.5;
    layers.forEach((layer) => {
      const depth = Number(layer.dataset.depth || 0);
      const rect = layer.getBoundingClientRect();
      const layerMid = rect.top + rect.height * 0.5;
      const offset = (layerMid - viewportMid) * depth;
      layer.style.setProperty("--parallax-y", `${Math.max(-70, Math.min(70, offset)).toFixed(2)}px`);
    });
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate, { passive: true });
  update();
})();

// Subtle tilt on hover (desktop only)
if (!isTouch && !prefersReduce) {
  document.querySelectorAll(".tilt").forEach((card) => {
    let rect;
    const damp = 28;

    function update(e) {
      rect = rect || card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const rx = (y - rect.height / 2) / damp;
      const ry = -((x - rect.width / 2) / damp);
      card.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) scale3d(1.015, 1.015, 1.015)`;
    }

    card.addEventListener("mouseenter", () => {
      card.style.transition = "transform 0.14s ease-out";
    }, { passive: true });

    card.addEventListener("mousemove", update, { passive: true });
    card.addEventListener("mouseleave", () => {
      rect = null;
      card.style.transition = "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)";
      card.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
    }, { passive: true });
  });
}

// Subtle magnetic buttons (desktop only)
if (!isTouch && !prefersReduce) {
  document.querySelectorAll(".magnet").forEach((el) => {
    const strength = 16;
    let rect;

    el.addEventListener("mousemove", (e) => {
      rect = rect || el.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      el.style.transition = "transform 0.15s ease-out";
      el.style.transform = `translate(${x / strength}px, ${y / strength}px)`;
    }, { passive: true });

    el.addEventListener("mouseleave", () => {
      rect = null;
      el.style.transition = "transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)";
      el.style.transform = "translate(0,0)";
    }, { passive: true });
  });
}

// Subtle sparkles on canvas
(function sparkles() {
  if (prefersReduce) return;

  const c = document.getElementById('sparkles');
  if (!c) return;
  const ctx = c.getContext('2d', { alpha: true });

  let w, h, stars, last = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = Math.floor(window.innerWidth);
    h = Math.floor(window.innerHeight);
    c.width = Math.max(1, w * dpr);
    c.height = Math.max(1, h * dpr);
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const target = Math.min(55, Math.floor((w * h) / 36000));
    stars = Array.from({ length: target }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: Math.random() * 0.6 + 0.4,
      r: Math.random() * 1.2 + 0.3,
      pulse: Math.random() * Math.PI * 2
    }));
  }

  function draw(ts) {
    if (!pageVisible) { requestAnimationFrame(draw); return; }
    if (ts - last < 50) { requestAnimationFrame(draw); return; }
    last = ts;

    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      s.pulse += 0.02;
      ctx.globalAlpha = (0.3 + 0.3 * Math.sin(s.pulse)) * s.z;
      ctx.beginPath();
      ctx.arc(s.x, (s.y + window.scrollY * 0.02 * s.z) % h, s.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(200, 215, 255, 0.8)";
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', debounce(resize, 200), { passive: true });
  resize();
  requestAnimationFrame(draw);
})();

// GPU-composited scroll progress (no idle rAF loop)
(function progress() {
  const bar = document.getElementById('scrollProgress');
  if (!bar) return;

  let max = 1;
  let ticking = false;

  function updateMax() {
    max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }

  function render() {
    ticking = false;
    const ratio = Math.max(0, Math.min(1, window.scrollY / max));
    bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }

  function requestRender() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(render);
  }

  window.addEventListener('scroll', requestRender, { passive: true });
  window.addEventListener('resize', () => { updateMax(); requestRender(); }, { passive: true });

  updateMax();
  render();
})();

// Return to top button
(function scrollToTopButton() {
  const button = document.getElementById('scrollToTop');
  if (!button) return;

  button.addEventListener('click', () => {
     const behavior = prefersReduce ? 'auto' : 'smooth';
    document.documentElement.scrollTo({ top: 0, behavior });
    document.body.scrollTo?.({ top: 0, behavior });
    window.scrollTo({ top: 0, behavior });
  });
  button.classList.add('visible');
})();

// Contact form via SMTP endpoint
(function contactForm() {
  const form = document.getElementById('contactForm');
  const status = document.getElementById('contactStatus');
  if (!form || !status) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submitButton = form.querySelector('button[type="submit"]');
    const originalText = submitButton?.textContent || 'Send';
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    status.className = 'contact-status';
    status.textContent = 'Sending...';
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Sending';
    }

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Unable to send message.');

      form.reset();
      status.className = 'contact-status success';
      status.textContent = 'Message sent. Thanks for reaching out!';
    } catch (error) {
      status.className = 'contact-status error';
      status.textContent = error.message || 'Unable to send message.';
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = originalText;
      }
    }
  });
})();

// Mobile menu drawer
(function mobileMenu() {
  const menu = document.getElementById('mobileMenu');
  const scrim = document.getElementById('scrim');
  const btnOpen = document.getElementById('menuToggle');
  const btnClose = document.getElementById('menuClose');
  if (!menu || !btnOpen || !scrim) return;

  function open() {
    menu.dataset.open = "true";
    scrim.hidden = false;
    document.body.classList.add('menu-open');
    btnOpen.setAttribute('aria-expanded', 'true');
  }

  function close() {
    delete menu.dataset.open;
    scrim.hidden = true;
    document.body.classList.remove('menu-open');
    btnOpen.setAttribute('aria-expanded', 'false');
  }

  btnOpen.addEventListener('click', open);
  btnClose?.addEventListener('click', close);
  scrim.addEventListener('click', close);
  // close when a link is tapped
  menu.querySelectorAll('a[href^="#"], a[target="_blank"]').forEach(a => {
    a.addEventListener('click', close);
  });

  // close with Escape
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
})();
  (function () {
  const mq = window.matchMedia('(min-width: 901px)');
  const menu = document.getElementById('mobileMenu');
  const scrim = document.getElementById('scrim');
  const btnOpen = document.getElementById('menuToggle');

  function closeMenu() {
    if (!menu) return;
    delete menu.dataset.open;
    if (scrim) scrim.hidden = true;
    document.body.classList.remove('menu-open');
    if (btnOpen) btnOpen.setAttribute('aria-expanded', 'false');
  }

  // If page loads already wide, ensure it's closed
  if (mq.matches) closeMenu();

  // When crossing to desktop, close it
  mq.addEventListener('change', (e) => {
    if (e.matches) closeMenu();
  });
})();

// Project links modal
const modal = document.getElementById("projectModal");
const modalTitle = document.getElementById("modalTitle");
const modalLinks = document.getElementById("modalLinks");
const closeBtn = document.getElementById("modalClose");

function openProjectModal() {
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  closeBtn?.focus();
}

function closeProjectModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
}

const projectLinks = {
  stallsync: [
    { name: "Backend Repo.", url: "https://github.com/zhzhhyzh/StallSync-api" },
    { name: "Frontend (Website, Admin) Repo.", url: "https://github.com/zhzhhyzh/stallsync-portal" },
    { name: "Frontend (Mobile, Client) Repo", url: "https://github.com/WwwWKit/Stallsync-native" },
    { name: "Testing Script", url: "https://github.com/zhzhhyzh/StallSync-testscript" }
  ],
  invento: [
    { name: "Backend Repo.", url: "https://github.com/zhzhhyzh/invento-api" },
    { name: "Frontend Repo.", url: "https://github.com/zhzhhyzh/invento-portal" }
  ],
  mltoolkit: [
    { name: "Time-series Algorithm (ARIMA)", url: "https://github.com/zhzhhyzh/Time-series-algorithm" },
    { name: "Collaborative Recommendation", url: "https://github.com/zhzhhyzh/StallSync-Recommendation" },
    { name: "Backend for Reinforcement Learning", url: "https://github.com/zhzhhyzh/PERSIS-api" },
    { name: "Chatbot", url: "https://github.com/zhzhhyzh/ChatterBot" }
  ],
  opengl: [
    { name: "Poseidon", url: "https://github.com/zhzhhyzh/opengl_poseidon" },
    { name: "London Bridge", url: "https://github.com/zhzhhyzh/opengl-bridge" }
  ],
  mobileapp: [
    { name: "Network Connection App.", url: "https://github.com/zhzhhyzh/velora-flutter" },
    { name: "Inventory App.", url: "https://github.com/zhzhhyzh/flutter-inventory-app" }
  ],
  blockchain: [
    { name: "Timelock Fund Transfer", url: "https://github.com/zhzhhyzh/Timelock-Solidity" }
  ],
  snake: [
    { name: "Play Snake Game", url: "https://zhzhhyzh.github.io/snake-game/" },
    { name: "Play Tetris", url: "https://zhzhhyzh.github.io/tetris-game" },
    { name: "Play Slot Verse", url: "https://zhzhhyzh.github.io/slot-verse" },
    { name: "Play Count Stickman Game", url: "https://zhzhhyzh.github.io/count-stickman-game" },
    { name: "Play Upgrade Supercar Game", url: "https://zhzhhyzh.github.io/upgrade-car-game" },
    { name: "Play Dress Up Game", url: "https://zhzhhyzh.github.io/dress-up-game" }
  ],
  owndev: [
    { name: "Dev. needed tools", url: "https://zhzhhyzh-dev-tools.vercel.app/" },
    { name: "PDF Tools", url: "https://zhzhhyzh-pdf-tools.vercel.app/" },
    { name: "Currency Converter", url: "https://currency-frontend-3mdz.onrender.com/" }
  ],
  agentic: [
    { name: "Agentic AI Bank", url: "https://github.com/zhzhhyzh/AI-Banking" }
  ]
};

document.querySelectorAll(".view-btn").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    const links = projectLinks[btn.dataset.project] || [];
    const parentCard = btn.closest(".project");
    modalTitle.textContent = parentCard ? parentCard.querySelector("h3").textContent : "Select a link";
    modalLinks.innerHTML = links
      .map((link) => `<a href="${link.url}" target="_blank" rel="noopener noreferrer">${link.name}</a>`)
      .join("");
    openProjectModal();
  });
});

closeBtn?.addEventListener("click", closeProjectModal);
window.addEventListener("click", (e) => { if (e.target === modal) closeProjectModal(); });
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal?.classList.contains("open")) closeProjectModal();
});

// Drag-to-scroll skills & icon banners
function initBannerDrag(bannerId, trackClass) {
  const banner = document.getElementById(bannerId);
  if (!banner) return;
  const track = banner.querySelector(trackClass);
  if (!track) return;

  let isDragging = false;
  let startX = 0;
  let scrollLeft = 0;
  let currentTranslate = 0;
  let animationPaused = false;

  function pauseAnimation() {
    if (animationPaused) return;
    currentTranslate = new DOMMatrix(window.getComputedStyle(track).transform).m41;
    track.style.animation = 'none';
    track.style.transform = `translateX(${currentTranslate}px)`;
    animationPaused = true;
  }

  function resumeAnimation() {
    if (!animationPaused || isDragging) return;
    track.style.transform = '';
    track.style.animation = '';
    animationPaused = false;
  }

  function moveBy(pageX) {
    const trackWidth = track.scrollWidth / 2;
    currentTranslate = scrollLeft + (pageX - startX) * 1.5;
    if (currentTranslate > 0) currentTranslate -= trackWidth;
    if (currentTranslate < -trackWidth) currentTranslate += trackWidth;
    track.style.transform = `translateX(${currentTranslate}px)`;
  }

  function endDrag() {
    if (!isDragging) return;
    isDragging = false;
    banner.classList.remove('dragging');
    setTimeout(resumeAnimation, 2000);
  }

  banner.addEventListener('mousedown', (e) => {
    isDragging = true;
    banner.classList.add('dragging');
    startX = e.pageX;
    pauseAnimation();
    scrollLeft = currentTranslate;
  });
  banner.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    e.preventDefault();
    moveBy(e.pageX);
  });
  banner.addEventListener('mouseup', endDrag);
  banner.addEventListener('mouseleave', endDrag);

  banner.addEventListener('touchstart', (e) => {
    isDragging = true;
    banner.classList.add('dragging');
    startX = e.touches[0].pageX;
    pauseAnimation();
    scrollLeft = currentTranslate;
  }, { passive: true });
  banner.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    moveBy(e.touches[0].pageX);
  }, { passive: true });
  banner.addEventListener('touchend', endDrag);
}

document.addEventListener('DOMContentLoaded', () => {
  initBannerDrag('skillsBanner', '.skills-track');
  initBannerDrag('iconBanner', '.icon-track');
});
