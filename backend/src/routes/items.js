const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const express = require("express");
const multer = require("multer");
const Item = require("../models/Item");
const { CATEGORIES } = require("../models/Item");
const { requireAuth, requireStaff } = require("../middleware/auth");
const { getEmbedding, cosineSimilarity } = require("../services/embedding");

const router = express.Router();

const uploadDir = path.join(__dirname, "..", "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) =>
      cb(null, `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    /^image\/(jpeg|png|webp)$/.test(file.mimetype)
      ? cb(null, true)
      : cb(Object.assign(new Error("Upload a JPG, PNG or WebP image"), { status: 400 })),
});

const MIN_SCORE = 0.5; // below this a "match" is mostly noise
const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const populate = (q) => q.populate("reportedBy", "name role").populate("claim.claimedBy", "name email");

// GET /api/items?type=found&category=Bags&location=library&q=black&status=open
router.get("/", async (req, res, next) => {
  try {
    const { type, category, location, q, status } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (location) filter.location = new RegExp(escapeRx(location), "i");
    if (q) {
      const rx = new RegExp(escapeRx(q), "i");
      filter.$or = [{ title: rx }, { description: rx }];
    }
    res.json({ items: await populate(Item.find(filter).sort({ createdAt: -1 }).limit(100)), categories: CATEGORIES });
  } catch (e) {
    next(e);
  }
});

// Items reported by the signed-in user
router.get("/mine/list", requireAuth, async (req, res, next) => {
  try {
    res.json({ items: await populate(Item.find({ reportedBy: req.user._id }).sort({ createdAt: -1 })) });
  } catch (e) {
    next(e);
  }
});

// Staff review queue
router.get("/claims/pending", requireAuth, requireStaff, async (_req, res, next) => {
  try {
    res.json({ items: await populate(Item.find({ status: "claim_pending" }).sort({ "claim.requestedAt": 1 })) });
  } catch (e) {
    next(e);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const item = await populate(Item.findById(req.params.id));
    if (!item) return res.status(404).json({ error: "Item not found" });
    res.json({ item });
  } catch (e) {
    next(e);
  }
});

// Students report lost items; staff log found items.
router.post("/", requireAuth, upload.single("image"), async (req, res, next) => {
  try {
    const { type, title, description, category, location, date } = req.body;
    if (!req.file) return res.status(400).json({ error: "Add a photo of the item" });
    const discard = () => fs.promises.unlink(req.file.path).catch(() => {});
    if (!["lost", "found"].includes(type)) { await discard(); return res.status(400).json({ error: "Type must be lost or found" }); }
    if (type === "found" && req.user.role !== "staff") { await discard(); return res.status(403).json({ error: "Only staff can log found items" }); }
    if (!title || !location) { await discard(); return res.status(400).json({ error: "Title and location are required" }); }

    const embedding = await getEmbedding(req.file.path);
    const item = await Item.create({
      type, title, description, location,
      category: CATEGORIES.includes(category) ? category : "Other",
      date: date || undefined,
      imagePath: `/uploads/${req.file.filename}`,
      embedding: embedding || undefined,
      reportedBy: req.user._id,
    });
    res.status(201).json({ item: await populate(Item.findById(item._id)), embedded: Boolean(embedding) });
  } catch (e) {
    next(e);
  }
});

// Rank open items of the opposite type by image similarity.
router.get("/:id/matches", requireAuth, async (req, res, next) => {
  try {
    const source = await Item.findById(req.params.id).select("+embedding");
    if (!source) return res.status(404).json({ error: "Item not found" });
    if (!source.embedding?.length)
      return res.json({ matches: [], note: "This item has no image embedding (the ML service was offline when it was reported)." });

    const candidates = await Item.find({
      type: source.type === "lost" ? "found" : "lost",
      status: "open",
      embedding: { $exists: true, $ne: [] },
    }).select("+embedding");

    const ranked = candidates
      .map((c) => ({ id: c._id, score: cosineSimilarity(source.embedding, c.embedding) }))
      .filter((m) => m.score >= MIN_SCORE)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    const items = await populate(Item.find({ _id: { $in: ranked.map((m) => m.id) } }));
    const byId = Object.fromEntries(items.map((i) => [String(i._id), i]));
    res.json({ matches: ranked.map((m) => ({ score: Number(m.score.toFixed(4)), item: byId[String(m.id)] })) });
  } catch (e) {
    next(e);
  }
});

// Student requests to claim a found item
router.post("/:id/claim", requireAuth, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ error: "Item not found" });
    if (item.type !== "found") return res.status(400).json({ error: "Only found items can be claimed" });
    if (item.status !== "open") return res.status(409).json({ error: "This item already has a claim in progress" });
    if (!req.body.note || req.body.note.trim().length < 5)
      return res.status(400).json({ error: "Describe something only the owner would know (colour, contents, marks)" });

    item.status = "claim_pending";
    item.claim = { claimedBy: req.user._id, note: req.body.note.trim(), requestedAt: new Date() };
    await item.save();
    res.json({ item: await populate(Item.findById(item._id)) });
  } catch (e) {
    next(e);
  }
});

// Staff approves (item returned) or rejects (item reopened) a claim
router.post("/:id/resolve", requireAuth, requireStaff, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item || item.status !== "claim_pending") return res.status(400).json({ error: "No pending claim on this item" });
    if (req.body.approve) {
      item.status = "returned";
      item.claim.resolvedAt = new Date();
    } else {
      item.status = "open";
      item.claim = undefined;
    }
    await item.save();
    res.json({ item: await populate(Item.findById(item._id)) });
  } catch (e) {
    next(e);
  }
});

// Owner (or staff) closes a lost report once the item is recovered
router.post("/:id/close", requireAuth, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ error: "Item not found" });
    if (String(item.reportedBy) !== String(req.user._id) && req.user.role !== "staff")
      return res.status(403).json({ error: "You can only close your own reports" });
    item.status = "returned";
    await item.save();
    res.json({ item: await populate(Item.findById(item._id)) });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
