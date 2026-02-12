import express from "express";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(join(__dirname, "public")));

// ── In-Memory Data ──────────────────────────────────────────────────────────

const events = [
  {
    id: 1,
    title: "AI & Machine Learning Workshop",
    category: "Workshop",
    date: "2026-03-15",
    time: "10:00 AM - 1:00 PM",
    venue: "Tech Lab, Block A",
    description:
      "Dive into the world of AI and machine learning. Learn to build neural networks, train models, and understand the algorithms powering the future. Hands-on coding session included.",
    image: "/images/ai-workshop.jpg",
    capacity: 60,
    registered: 42,
  },
  {
    id: 2,
    title: "Code Sprint Hackathon",
    category: "Hackathon",
    date: "2026-03-22",
    time: "9:00 AM - 9:00 PM",
    venue: "Innovation Center",
    description:
      "A 12-hour hackathon where teams of 2-4 compete to build creative solutions. Prizes worth $2,000 for the top 3 teams. Meals and refreshments provided.",
    image: "/images/hackathon.jpg",
    capacity: 120,
    registered: 98,
  },
  {
    id: 3,
    title: "Spring Cultural Fest",
    category: "Cultural",
    date: "2026-04-05",
    time: "4:00 PM - 10:00 PM",
    venue: "Central Amphitheatre",
    description:
      "The biggest cultural event of the year featuring dance, music, drama, and art performances from students across departments. Food stalls and live bands.",
    image: "/images/cultural-fest.jpg",
    capacity: 500,
    registered: 347,
  },
  {
    id: 4,
    title: "Inter-College Basketball Tournament",
    category: "Sports",
    date: "2026-04-12",
    time: "8:00 AM - 6:00 PM",
    venue: "Sports Complex, Court 1",
    description:
      "Annual inter-college basketball tournament with 8 competing teams. Come cheer for your college or register as a player. Trophies and medals for winners.",
    image: "/images/basketball.jpg",
    capacity: 200,
    registered: 156,
  },
  {
    id: 5,
    title: "Startup Ideas Seminar",
    category: "Seminar",
    date: "2026-04-18",
    time: "2:00 PM - 5:00 PM",
    venue: "Auditorium, Main Building",
    description:
      "Industry leaders share their startup journeys and lessons learned. Panel discussion, Q&A session, and networking opportunities with successful entrepreneurs.",
    image: "/images/startup-seminar.jpg",
    capacity: 150,
    registered: 89,
  },
  {
    id: 6,
    title: "Open Mic & Music Night",
    category: "Cultural",
    date: "2026-04-25",
    time: "6:00 PM - 10:00 PM",
    venue: "Campus Lawn",
    description:
      "An evening of live music, stand-up comedy, poetry, and open mic performances. Bring your talent or just enjoy the vibe. Food trucks on campus.",
    image: "/images/music-night.jpg",
    capacity: 300,
    registered: 201,
  },
];

const registrations = [];
let nextRegId = 1;

// ── API Routes ──────────────────────────────────────────────────────────────

// Get all events
app.get("/api/events", (_req, res) => {
  res.json(events);
});

// Get single event
app.get("/api/events/:id", (req, res) => {
  const event = events.find((e) => e.id === parseInt(req.params.id));
  if (!event) return res.status(404).json({ error: "Event not found" });
  res.json(event);
});

// Register for an event
app.post("/api/register", (req, res) => {
  const { eventId, name, email, phone, department, year } = req.body;

  // Validation
  if (!eventId || !name || !email || !phone || !department || !year) {
    return res.status(400).json({ error: "All fields are required" });
  }

  const event = events.find((e) => e.id === parseInt(eventId));
  if (!event) return res.status(404).json({ error: "Event not found" });

  if (event.registered >= event.capacity) {
    return res.status(400).json({ error: "Event is full" });
  }

  // Check duplicate email for same event
  const duplicate = registrations.find(
    (r) => r.email === email && r.eventId === parseInt(eventId)
  );
  if (duplicate) {
    return res
      .status(400)
      .json({ error: "You are already registered for this event" });
  }

  const registration = {
    id: nextRegId++,
    eventId: parseInt(eventId),
    eventTitle: event.title,
    name,
    email,
    phone,
    department,
    year,
    registeredAt: new Date().toISOString(),
  };

  registrations.push(registration);
  event.registered++;

  res.status(201).json({
    message: "Registration successful!",
    registration,
  });
});

// Get all registrations (admin)
app.get("/api/registrations", (_req, res) => {
  res.json(registrations);
});

// Delete a registration (admin)
app.delete("/api/registrations/:id", (req, res) => {
  const index = registrations.findIndex(
    (r) => r.id === parseInt(req.params.id)
  );
  if (index === -1)
    return res.status(404).json({ error: "Registration not found" });

  const reg = registrations[index];
  const event = events.find((e) => e.id === reg.eventId);
  if (event) event.registered--;

  registrations.splice(index, 1);
  res.json({ message: "Registration deleted" });
});

// ── Serve HTML Pages ────────────────────────────────────────────────────────

app.get("/", (_req, res) => {
  res.sendFile(join(__dirname, "public", "index.html"));
});

app.get("/register", (_req, res) => {
  res.sendFile(join(__dirname, "public", "register.html"));
});

app.get("/confirmation", (_req, res) => {
  res.sendFile(join(__dirname, "public", "confirmation.html"));
});

app.get("/admin", (_req, res) => {
  res.sendFile(join(__dirname, "public", "admin.html"));
});

// ── Start Server ────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
