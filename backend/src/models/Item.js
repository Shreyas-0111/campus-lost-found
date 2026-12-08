const mongoose = require("mongoose");

const CATEGORIES = ["Electronics", "ID & Cards", "Bags", "Books & Stationery", "Clothing", "Keys", "Water Bottles", "Other"];

const itemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["lost", "found"], required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    category: { type: String, enum: CATEGORIES, default: "Other", index: true },
    location: { type: String, required: true, trim: true, index: true },
    date: { type: Date, default: Date.now },
    imagePath: { type: String, required: true },
    // L2-normalised CNN embedding; hidden from API responses unless asked for
    embedding: { type: [Number], select: false, default: undefined },
    // open -> claim_pending -> returned. Staff can reject a claim, which reopens the item.
    status: { type: String, enum: ["open", "claim_pending", "returned"], default: "open", index: true },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    claim: {
      claimedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      note: String,
      requestedAt: Date,
      resolvedAt: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Item", itemSchema);
module.exports.CATEGORIES = CATEGORIES;
