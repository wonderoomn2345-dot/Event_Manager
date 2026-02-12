/* ── CampusEvents - Client-Side JavaScript ─────────────────────────────── */

let allEvents = [];
let allRegistrations = [];

// ── Utility ────────────────────────────────────────────────────────────────

function formatDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getUrlParam(key) {
  return new URLSearchParams(window.location.search).get(key);
}

// ── Mobile Nav Toggle ──────────────────────────────────────────────────────

function toggleNav() {
  const nav = document.getElementById("navLinks");
  nav.classList.toggle("open");
}

// ── SVG Icons ──────────────────────────────────────────────────────────────

const icons = {
  calendar: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`,
  clock: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  mapPin: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  inbox: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`,
};

// ── Event List Page ────────────────────────────────────────────────────────

async function loadEvents() {
  const grid = document.getElementById("eventsGrid");
  try {
    const res = await fetch("/api/events");
    allEvents = await res.json();
    renderEvents(allEvents);
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><p>Failed to load events. Please try again.</p></div>`;
  }
}

function renderEvents(events) {
  const grid = document.getElementById("eventsGrid");

  if (events.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        ${icons.inbox}
        <p>No events found in this category.</p>
      </div>`;
    return;
  }

  grid.innerHTML = events
    .map((event) => {
      const pct = Math.round((event.registered / event.capacity) * 100);
      const spotsLeft = event.capacity - event.registered;
      const isFull = spotsLeft <= 0;
      const almostFull = pct > 80 && !isFull;
      const barClass = isFull ? "full" : almostFull ? "almost-full" : "";

      return `
      <article class="event-card" onclick="window.location.href='/register?eventId=${event.id}'">
        <div class="event-card-image">
          <img src="${event.image}" alt="${event.title}" loading="lazy" />
          <span class="badge ${isFull ? "badge-danger" : "badge-accent"}">${isFull ? "Full" : event.category}</span>
        </div>
        <div class="event-card-body">
          <h3>${event.title}</h3>
          <div class="event-card-meta">
            <span>${icons.calendar} ${formatDate(event.date)}</span>
            <span>${icons.clock} ${event.time}</span>
            <span>${icons.mapPin} ${event.venue}</span>
          </div>
          <div class="event-card-footer">
            <span class="seats-info">
              ${isFull ? "No spots left" : `<strong>${spotsLeft}</strong> spots remaining`}
            </span>
            <a href="/register?eventId=${event.id}" class="btn btn-primary btn-sm" ${isFull ? 'style="opacity:0.5;pointer-events:none"' : ""} onclick="event.stopPropagation()">
              ${isFull ? "Closed" : "Register"}
            </a>
          </div>
          <div class="progress-bar">
            <div class="progress-bar-fill ${barClass}" style="width: ${pct}%"></div>
          </div>
        </div>
      </article>`;
    })
    .join("");
}

function filterEvents(category, btn) {
  document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");

  if (category === "all") {
    renderEvents(allEvents);
  } else {
    renderEvents(allEvents.filter((e) => e.category === category));
  }
}

// ── Registration Page ──────────────────────────────────────────────────────

async function initRegisterPage() {
  const select = document.getElementById("eventSelect");
  const form = document.getElementById("registrationForm");

  // Load events into dropdown
  try {
    const res = await fetch("/api/events");
    const events = await res.json();

    events.forEach((event) => {
      const spotsLeft = event.capacity - event.registered;
      const opt = document.createElement("option");
      opt.value = event.id;
      opt.textContent = `${event.title} (${spotsLeft > 0 ? spotsLeft + " spots left" : "Full"})`;
      if (spotsLeft <= 0) opt.disabled = true;
      select.appendChild(opt);
    });

    // Pre-select event if in URL
    const eventId = getUrlParam("eventId");
    if (eventId) {
      select.value = eventId;
      showEventPreview(events.find((e) => e.id === parseInt(eventId)));
    }

    // Update preview on change
    select.addEventListener("change", () => {
      const ev = events.find((e) => e.id === parseInt(select.value));
      showEventPreview(ev);
    });
  } catch (err) {
    console.error("Failed to load events:", err);
  }

  // Handle form submission
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errorDiv = document.getElementById("formError");
    const submitBtn = document.getElementById("submitBtn");

    errorDiv.classList.remove("visible");

    const data = {
      eventId: select.value,
      name: document.getElementById("name").value.trim(),
      email: document.getElementById("email").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      department: document.getElementById("department").value,
      year: document.getElementById("year").value,
    };

    // Client-side validation
    if (!data.eventId || !data.name || !data.email || !data.phone || !data.department || !data.year) {
      errorDiv.textContent = "Please fill in all fields.";
      errorDiv.classList.add("visible");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errorDiv.textContent = "Please enter a valid email address.";
      errorDiv.classList.add("visible");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Registering...";

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!res.ok) {
        errorDiv.textContent = result.error || "Registration failed.";
        errorDiv.classList.add("visible");
        submitBtn.disabled = false;
        submitBtn.textContent = "Register Now";
        return;
      }

      // Store in sessionStorage for confirmation page
      sessionStorage.setItem("lastRegistration", JSON.stringify(result.registration));
      window.location.href = "/confirmation";
    } catch (err) {
      errorDiv.textContent = "Network error. Please try again.";
      errorDiv.classList.add("visible");
      submitBtn.disabled = false;
      submitBtn.textContent = "Register Now";
    }
  });
}

function showEventPreview(event) {
  const preview = document.getElementById("eventPreview");
  if (!event) {
    preview.style.display = "none";
    return;
  }
  document.getElementById("previewImg").src = event.image;
  document.getElementById("previewImg").alt = event.title;
  document.getElementById("previewTitle").textContent = event.title;
  document.getElementById("previewMeta").textContent = `${formatDate(event.date)} | ${event.venue}`;
  preview.style.display = "flex";
}

// ── Confirmation Page ──────────────────────────────────────────────────────

function loadConfirmation() {
  const container = document.getElementById("confirmationDetails");
  const data = sessionStorage.getItem("lastRegistration");

  if (!data) {
    container.innerHTML = `
      <div class="empty-state">
        <p>No registration data found. <a href="/register">Register for an event</a>.</p>
      </div>`;
    return;
  }

  const reg = JSON.parse(data);

  container.innerHTML = `
    <h3>Registration Details</h3>
    <div class="detail-row">
      <span class="detail-label">Registration ID</span>
      <span class="detail-value">#${String(reg.id).padStart(4, "0")}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Event</span>
      <span class="detail-value">${reg.eventTitle}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Name</span>
      <span class="detail-value">${reg.name}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Email</span>
      <span class="detail-value">${reg.email}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Phone</span>
      <span class="detail-value">${reg.phone}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Department</span>
      <span class="detail-value">${reg.department}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Year</span>
      <span class="detail-value">${reg.year}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Registered At</span>
      <span class="detail-value">${new Date(reg.registeredAt).toLocaleString()}</span>
    </div>
  `;
}

// ── Admin Page ─────────────────────────────────────────────────────────────

async function loadAdmin() {
  try {
    const [eventsRes, regsRes] = await Promise.all([fetch("/api/events"), fetch("/api/registrations")]);

    const events = await eventsRes.json();
    allRegistrations = await regsRes.json();

    // Stats
    document.getElementById("statEvents").textContent = events.length;
    document.getElementById("statRegistrations").textContent = allRegistrations.length;
    document.getElementById("statCapacity").textContent = events.reduce((sum, e) => sum + e.capacity, 0);

    renderRegistrationsTable(allRegistrations);
  } catch (err) {
    document.getElementById("tableContent").innerHTML = `
      <div class="empty-state"><p>Failed to load data. Please try again.</p></div>`;
  }
}

function renderRegistrationsTable(registrations) {
  const container = document.getElementById("tableContent");

  if (registrations.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        ${icons.inbox}
        <p>No registrations yet. <a href="/register">Create one</a>.</p>
      </div>`;
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Name</th>
          <th>Email</th>
          <th>Event</th>
          <th>Department</th>
          <th>Year</th>
          <th>Date</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        ${registrations
          .map(
            (r) => `
          <tr>
            <td>#${String(r.id).padStart(4, "0")}</td>
            <td>${r.name}</td>
            <td>${r.email}</td>
            <td>${r.eventTitle}</td>
            <td>${r.department}</td>
            <td>${r.year}</td>
            <td>${new Date(r.registeredAt).toLocaleDateString()}</td>
            <td>
              <button class="btn btn-danger btn-sm" onclick="deleteRegistration(${r.id})">Delete</button>
            </td>
          </tr>`,
          )
          .join("")}
      </tbody>
    </table>`;
}

function filterRegistrations() {
  const query = document.getElementById("searchInput").value.toLowerCase();
  const filtered = allRegistrations.filter(
    (r) =>
      r.name.toLowerCase().includes(query) ||
      r.email.toLowerCase().includes(query) ||
      r.eventTitle.toLowerCase().includes(query) ||
      r.department.toLowerCase().includes(query),
  );
  renderRegistrationsTable(filtered);
}

async function deleteRegistration(id) {
  if (!confirm("Are you sure you want to delete this registration?")) return;

  try {
    const res = await fetch(`/api/registrations/${id}`, { method: "DELETE" });
    if (res.ok) {
      loadAdmin();
    } else {
      alert("Failed to delete registration.");
    }
  } catch (err) {
    alert("Network error. Please try again.");
  }
}

function refreshAdmin() {
  loadAdmin();
}
