// ══════════════════════════════════════════
//  TUMAKURU TOURISM — Static Frontend App (app.js)
//  Uses local data from data.js
// ══════════════════════════════════════════

let activeCategory = "all";

// ── DATA SHIM ──────────────────────────────
// Replaces the old apiFetch and apiPost to work with local data
async function apiFetch(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error("Fetch error:", error);
    throw error;
  }
}

async function apiPost(url, body) {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error("Post error:", error);
    throw error;
  }
}

// ── UTILS ──────────────────────────────────
function stars(rating) {
  const full = Math.round(rating);
  return Array.from({ length: 5 }, (_, i) =>
    `<i class="fa${i < full ? 's' : 'r'} fa-star" style="color:${i < full ? 'var(--gold)' : '#ccc'};font-size:.7rem;"></i>`
  ).join("") + ` <span style="font-size:.72rem;color:var(--muted);margin-left:.2rem;">${Number(rating).toFixed(1)}</span>`;
}

function showToast(msg, ok = true) {
  const el = document.getElementById("appToast");
  const body = document.getElementById("toastMsg");
  body.innerHTML = (ok ? "✅ " : "❌ ") + msg;
  el.style.background = ok ? "var(--deep)" : "#3a0a0a";
  new bootstrap.Toast(el, { delay: 3000 }).show();
}

function formatDate(str) {
  if (!str) return "";
  const d = new Date(str);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

// ── STATS (HERO) ───────────────────────────
async function loadStats() {
  try {
    const s = await apiFetch("/api/stats");
    const pEl = document.getElementById("statPlaces");
    const rEl = document.getElementById("statReviews");
    if (pEl) animateNum(pEl, s.places);
    if (rEl) animateNum(rEl, s.reviews);
    const fEl = document.getElementById("footerStats");
    if (fEl) fEl.textContent = `${s.places} places · ${s.reviews} reviews · ${s.foods} dishes · ${s.hotels} hotels · ${s.events} events`;
  } catch (_) {}
}

function animateNum(el, target) {
  let start = 0;
  if (target === 0) { el.textContent = 0; return; }
  const step = Math.ceil(target / 40) || 1;
  const t = setInterval(() => {
    start = Math.min(start + step, target);
    el.textContent = start;
    if (start >= target) clearInterval(t);
  }, 35);
}

// ── PLACES ─────────────────────────────────
async function loadPlaces() {
  const search = document.getElementById("placeSearch")?.value || "";
  const sort = document.getElementById("sortSelect")?.value || "id";
  const grid = document.getElementById("placesGrid");
  grid.innerHTML = `<div class="col-12 text-center py-5"><div class="spinner-border" style="color:var(--gold)"></div></div>`;

  try {
    const places = await apiFetch(`/api/places?category=${activeCategory}&search=${encodeURIComponent(search)}&sort=${sort}`);
    document.getElementById("noResults").style.display = places.length ? "none" : "block";
    if (!places.length) { grid.innerHTML = ""; return; }

    grid.innerHTML = places.map((p, i) => `
      <div class="col-md-6 col-lg-4" style="animation:fadeUp .45s ${i * 0.05}s ease both;">
        <div class="place-card" onclick="openPlace(${p.id})">
          <div class="place-img" style="background:${p.bg_gradient || 'linear-gradient(135deg,#2d5016,#4a7c29)'}">
            <span>${p.emoji || "📍"}</span>
            <span class="place-badge">${p.badge || ""}</span>
          </div>
          <div class="place-body">
            <div class="place-category">${p.category}</div>
            <h3 class="place-name">${p.name}</h3>
            <p class="place-desc">${p.description}</p>
            <div class="place-meta mb-2">
              <span><i class="fas fa-map-marker-alt"></i>${p.distance}</span>
              <span><i class="fas fa-ticket-alt"></i>${p.entry_fee}</span>
            </div>
            <div>${stars(p.rating)} <span style="font-size:.7rem;color:var(--muted);">(${p.review_count} reviews)</span></div>
          </div>
        </div>
      </div>
    `).join("");
  } catch (e) {
    grid.innerHTML = `<div class="col-12 text-center py-4" style="color:var(--muted);">Failed to load places.</div>`;
  }
}

function setCategory(cat, btn) {
  activeCategory = cat;
  document.querySelectorAll(".filter-btn[data-cat]").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  loadPlaces();
}

// ── PLACE MODAL ────────────────────────────
async function openPlace(id) {
  const modal = new bootstrap.Modal(document.getElementById("placeModal"));
  document.getElementById("modalTitle").textContent = "Loading…";
  document.getElementById("modalBody").innerHTML = `<div class="text-center py-5"><div class="spinner-border" style="color:var(--gold)"></div></div>`;
  modal.show();

  try {
    const p = await apiFetch(`/api/places/${id}`);
    const tags = p.tags || [];
    document.getElementById("modalTitle").textContent = p.name;

    const reviewsHtml = p.reviews.length
      ? p.reviews.map(r => `
          <div class="review-item">
            <div class="review-meta">
              <strong style="color:var(--deep);">${r.reviewer_name}</strong> &nbsp;
              ${stars(r.rating)} &nbsp;
              <span>${r.created_at ? r.created_at.slice(0, 10) : ""}</span>
            </div>
            <div class="review-text">${r.comment}</div>
          </div>`).join("")
      : `<p style="color:var(--muted);font-size:.85rem;">No reviews yet. Be the first!</p>`;

    document.getElementById("modalBody").innerHTML = `
      <div style="background:${p.bg_gradient};height:180px;display:flex;align-items:center;justify-content:center;font-size:5rem;position:relative;">
        ${p.emoji}
        <span class="place-badge">${p.badge}</span>
      </div>
      <div class="p-4">
        <p style="font-size:.92rem;line-height:1.8;color:#555;margin-bottom:1.3rem;">${p.full_desc}</p>
        <div class="row g-2 mb-3">
          <div class="col-6"><small style="color:var(--muted);">📍 Distance</small><div style="font-size:.88rem;color:var(--deep);font-weight:500;">${p.distance}</div></div>
          <div class="col-6"><small style="color:var(--muted);">🕐 Timing</small><div style="font-size:.88rem;color:var(--deep);font-weight:500;">${p.timing}</div></div>
          <div class="col-6"><small style="color:var(--muted);">🎟️ Entry</small><div style="font-size:.88rem;color:var(--deep);font-weight:500;">${p.entry_fee}</div></div>
          <div class="col-6"><small style="color:var(--muted);">⭐ Rating</small><div>${stars(p.rating)} (${p.review_count})</div></div>
        </div>
        <div style="background:rgba(200,150,62,.08);border-left:3px solid var(--gold);padding:.8rem 1rem;border-radius:0 3px 3px 0;margin-bottom:1.2rem;">
          <small style="color:var(--gold);font-weight:600;letter-spacing:.08em;text-transform:uppercase;font-size:.65rem;">Pro Tip</small>
          <p style="margin:0;font-size:.83rem;color:var(--deep);">${p.tips}</p>
        </div>
        <div style="display:flex;gap:.4rem;flex-wrap:wrap;margin-bottom:1.5rem;">
          ${tags.map(t => `<span style="background:rgba(200,150,62,.12);color:var(--gold);font-size:.65rem;padding:.2rem .65rem;border-radius:2px;text-transform:uppercase;letter-spacing:.08em;font-weight:600;">${t}</span>`).join("")}
        </div>

        <!-- REVIEWS -->
        <h6 style="font-family:'Cormorant Garamond',serif;font-size:1.15rem;color:var(--deep);margin-bottom:1rem;">Visitor Reviews</h6>
        <div id="reviewsList">${reviewsHtml}</div>

        <!-- REVIEW FORM -->
        <div class="review-form mt-3">
          <h6 style="font-size:.85rem;font-weight:600;color:var(--deep);margin-bottom:1rem;">Leave a Review</h6>
          <input class="review-input mb-2" id="rvName" placeholder="Your name" maxlength="60"/>
          <div class="star-rating mb-2" id="starPicker">
            ${[5,4,3,2,1].map(n => `
              <input type="radio" name="rv_stars" id="s${n}" value="${n}"/>
              <label for="s${n}" title="${n} stars">★</label>`).join("")}
          </div>
          <textarea class="review-input mb-2" id="rvComment" rows="3" placeholder="Share your experience…" maxlength="500"></textarea>
          <button class="btn-gold btn btn-sm" onclick="submitReview(${id})">Submit Review</button>
        </div>
      </div>`;
  } catch (e) {
    document.getElementById("modalBody").innerHTML = `<div class="p-4" style="color:var(--muted);">Failed to load details.</div>`;
  }
}

async function submitReview(placeId) {
  const name = document.getElementById("rvName")?.value.trim();
  const comment = document.getElementById("rvComment")?.value.trim();
  const ratingEl = document.querySelector("input[name='rv_stars']:checked");

  if (!name || !comment || !ratingEl) { showToast("Please fill all fields and select a rating.", false); return; }

  try {
    const res = await apiPost("/api/reviews", {
      place_id: placeId,
      reviewer_name: name,
      rating: parseInt(ratingEl.value),
      comment
    });
    if (res.success) {
      showToast(res.message);
      // Re-render modal to show new review
      await openPlace(placeId);
      loadStats();
    } else {
      showToast(res.error || "Error submitting review.", false);
    }
  } catch (e) {
    showToast("Error. Try again.", false);
  }
}

// ── SACRED SPACES ──────────────────────────
async function loadSacred() {
  const grid = document.getElementById("sacredGrid");
  try {
    const places = await apiFetch(`/api/places?category=all`);
    const sacred = places.filter(p => p.category === "mosque" || p.category === "church");
    
    if (!sacred.length) {
      grid.innerHTML = `<div class="col-12 text-center" style="color:var(--muted);">No sacred spaces listed yet.</div>`;
      return;
    }

    grid.innerHTML = sacred.map((p, i) => `
      <div class="col-md-6" style="animation:fadeUp .45s ${i * 0.05}s ease both;">
        <div class="place-card" onclick="openPlace(${p.id})">
          <div class="place-img" style="background:${p.bg_gradient}">
            <span>${p.emoji}</span>
            <span class="place-badge">${p.badge}</span>
          </div>
          <div class="place-body">
            <div class="place-category">${p.category}</div>
            <h3 class="place-name">${p.name}</h3>
            <p class="place-desc">${p.description}</p>
            <div class="place-meta mb-2">
              <span><i class="fas fa-map-marker-alt"></i>${p.distance}</span>
              <span><i class="fas fa-clock"></i>${p.timing}</span>
            </div>
            <div>${stars(p.rating)}</div>
          </div>
        </div>
      </div>
    `).join("");
  } catch (_) {
    grid.innerHTML = `<div class="col-12 text-center" style="color:var(--muted);">Could not load sacred spaces.</div>`;
  }
}

// ── FOOD ───────────────────────────────────
async function loadFood() {
  try {
    const foods = await apiFetch("/api/foods");
    document.getElementById("foodGrid").innerHTML = foods.map((f, i) => `
      <div class="col-md-6 col-lg-3" style="animation:fadeUp .4s ${i * 0.05}s ease both;">
        <div class="food-card">
          <span class="food-emoji">${f.emoji}</span>
          <h4 class="food-name">${f.name}${f.is_veg ? '<span class="veg-dot" title="Vegetarian"></span>' : ''}</h4>
          <p class="food-desc">${f.description}</p>
          <span class="food-tag">${f.tag}</span>
        </div>
      </div>`).join("");
  } catch (_) {
    document.getElementById("foodGrid").innerHTML = `<div class="col-12 text-center" style="color:rgba(253,246,227,.4);">Could not load food data.</div>`;
  }
}

// ── HOTELS ─────────────────────────────────
async function loadHotels(cat = "all", btn = null) {
  if (btn) {
    document.querySelectorAll("#hotels .filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  }
  const grid = document.getElementById("hotelsGrid");
  grid.innerHTML = `<div class="col-12 text-center py-4"><div class="spinner-border" style="color:var(--gold)"></div></div>`;
  try {
    const hotels = await apiFetch(`/api/hotels?category=${encodeURIComponent(cat)}`);
    grid.innerHTML = hotels.map((h, i) => {
      const amenities = h.amenities || [];
      return `
        <div class="col-md-6 col-lg-4" style="animation:fadeUp .4s ${i * 0.07}s ease both;">
          <div class="hotel-card">
            <span class="hotel-badge">${h.category}</span>
            <h4 class="hotel-name">${h.name}</h4>
            <div class="hotel-price">${h.price_range} <small style="font-weight:400;color:var(--muted);font-size:.75rem;">per night</small></div>
            <div class="mb-2">${stars(h.rating)}</div>
            <p class="hotel-desc">${h.description}</p>
            <div style="margin-bottom:.6rem;">
              ${amenities.map(a => `<span class="amenity-tag">${a}</span>`).join("")}
            </div>
            <div style="font-size:.78rem;color:var(--muted);">
              <i class="fas fa-map-marker-alt" style="color:var(--gold);margin-right:.3rem;"></i>${h.address}<br>
              <i class="fas fa-phone" style="color:var(--gold);margin-right:.3rem;margin-top:.3rem;"></i>${h.phone}
            </div>
          </div>
        </div>`;
    }).join("");
  } catch (_) {
    grid.innerHTML = `<div class="col-12 text-center" style="color:var(--muted);">Could not load hotels.</div>`;
  }
}

// ── EVENTS ─────────────────────────────────
async function loadEvents() {
  try {
    const events = await apiFetch("/api/events");
    document.getElementById("eventsGrid").innerHTML = events.map((e, i) => `
      <div class="col-md-6 col-lg-4" style="animation:fadeUp .4s ${i * 0.07}s ease both;">
        <div class="event-card">
          <div class="event-date"><i class="fas fa-calendar-alt" style="margin-right:.4rem;"></i>${formatDate(e.date)}</div>
          <h4 class="event-name">${e.name}</h4>
          <div class="event-location"><i class="fas fa-map-marker-alt" style="margin-right:.3rem;color:var(--gold);"></i>${e.location}</div>
          <p class="event-desc">${e.description}</p>
          <span class="event-cat">${e.category}</span>
        </div>
      </div>`).join("");
  } catch (_) {
    document.getElementById("eventsGrid").innerHTML = `<div class="col-12 text-center" style="color:rgba(253,246,227,.4);">Could not load events.</div>`;
  }
}

// ── ITINERARIES ────────────────────────────
async function loadItineraries() {
  try {
    const list = await apiFetch("/api/itineraries");
    document.getElementById("itinGrid").innerHTML = list.map((it, i) => {
      const daysHtml = it.days.map(d => `
        <div class="day-block">
          <div class="day-label">Day ${d.day} — ${d.title}</div>
          <ul class="stop-list">
            ${d.stops.map(s => `<li class="stop-item">${s}</li>`).join("")}
          </ul>
        </div>`).join("");
      return `
        <div class="col-md-6 col-lg-4" style="animation:fadeUp .4s ${i * 0.08}s ease both;">
          <div class="itin-card">
            <div class="itin-header">
              <div class="itin-duration">⏱ ${it.duration}</div>
              <h4 class="itin-name">${it.name}</h4>
            </div>
            <div class="itin-body">
              <p class="itin-desc">${it.description}</p>
              ${daysHtml}
            </div>
          </div>
        </div>`;
    }).join("");
  } catch (_) {
    document.getElementById("itinGrid").innerHTML = `<div class="col-12 text-center" style="color:var(--muted);">Could not load itineraries.</div>`;
  }
}

// ── CONTACTS ───────────────────────────────
async function loadContacts() {
  try {
    const contacts = await apiFetch("/api/contacts");
    document.getElementById("contactGrid").innerHTML = contacts.map((c, i) => `
      <div class="col-md-6 col-lg-3" style="animation:fadeUp .4s ${i * 0.05}s ease both;">
        <div class="contact-card">
          <div class="contact-type">${c.type}</div>
          <div class="contact-name">${c.name}</div>
          <div class="contact-num">📞 ${c.number}</div>
          <div class="contact-note">${c.note}</div>
        </div>
      </div>`).join("");
  } catch (_) {
    document.getElementById("contactGrid").innerHTML = `<div class="col-12 text-center" style="color:var(--muted);">Could not load contacts.</div>`;
  }
}

// ── NEWSLETTER ─────────────────────────────
async function subscribe() {
  const email = document.getElementById("nlEmail")?.value.trim();
  const msg = document.getElementById("nlMsg");
  if (!email) { msg.innerHTML = `<span style="color:var(--saffron);">Please enter your email.</span>`; return; }
  try {
    const res = await apiPost("/api/subscribe", { email });
    if (res.success) {
      msg.innerHTML = `<span style="color:var(--gold);">✅ ${res.message}</span>`;
      document.getElementById("nlEmail").value = "";
    } else {
      msg.innerHTML = `<span style="color:var(--saffron);">❌ ${res.error}</span>`;
    }
  } catch (_) {
    msg.innerHTML = `<span style="color:var(--saffron);">❌ Error.</span>`;
  }
}

// ── SCROLL ANIMATIONS ──────────────────────
function initScrollAnimations() {
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.opacity = "1";
        e.target.style.transform = "translateY(0)";
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll(".about-card, .reach-card, .season-card").forEach(el => {
    el.style.opacity = "0";
    el.style.transform = "translateY(20px)";
    el.style.transition = "opacity .5s ease, transform .5s ease";
    obs.observe(el);
  });
}

// ── NAVBAR ACTIVE LINK ─────────────────────
function initNavHighlight() {
  const sections = document.querySelectorAll("section[id]");
  const links = document.querySelectorAll(".nav-link[href^='#']");
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        links.forEach(l => l.classList.remove("active"));
        const match = document.querySelector(`.nav-link[href="#${e.target.id}"]`);
        if (match) match.classList.add("active");
      }
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  sections.forEach(s => obs.observe(s));
}

// ── BACK TO TOP ────────────────────────────
function initBackToTop() {
  const btn = document.createElement("button");
  btn.innerHTML = `<i class="fas fa-chevron-up"></i>`;
  btn.style.cssText = `
    position:fixed;bottom:2rem;right:2rem;z-index:999;
    width:44px;height:44px;border-radius:50%;
    background:var(--gold);color:var(--deep);
    border:none;cursor:pointer;
    display:none;align-items:center;justify-content:center;
    font-size:1rem;box-shadow:0 4px 16px rgba(200,150,62,.4);
    transition:all .3s;
  `;
  btn.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
  document.body.appendChild(btn);
  window.addEventListener("scroll", () => {
    btn.style.display = window.scrollY > 500 ? "flex" : "none";
  });
}

// ── INIT ───────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  loadStats();
  loadPlaces();
  loadSacred();
  loadFood();
  loadHotels();
  loadEvents();
  loadItineraries();
  loadContacts();
  initScrollAnimations();
  initNavHighlight();
  initBackToTop();

  // Register Service Worker for PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then(reg => console.log('SW Registered'))
        .catch(err => console.log('SW Registration failed', err));
    });
  }

  // Handle Install Button
  let deferredPrompt;
  const installBtn = document.getElementById('installBtn');

  window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent the mini-infobar from appearing on mobile
    e.preventDefault();
    // Stash the event so it can be triggered later.
    deferredPrompt = e;
    // Update UI notify the user they can install the PWA
    if (installBtn) installBtn.style.display = 'block';
  });

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      // Show the install prompt
      deferredPrompt.prompt();
      // Wait for the user to respond to the prompt
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`User response to the install prompt: ${outcome}`);
      // We've used the prompt, and can't use it again, throw it away
      deferredPrompt = null;
      // Hide the app-provided install promotion
      installBtn.style.display = 'none';
    });
  }

  window.addEventListener('appinstalled', (event) => {
    console.log('👍', 'appinstalled', event);
    // Clear the deferredPrompt so it can be garbage collected
    deferredPrompt = null;
    if (installBtn) installBtn.style.display = 'none';
  });
});
