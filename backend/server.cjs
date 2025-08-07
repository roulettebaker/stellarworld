// server.cjs
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ✅ MongoDB bağlantısı
mongoose.connect(
  "mongodb+srv://safepal:123123Aa.@cluster0.dtjy4my.mongodb.net/ethNodesDB"
).then(() => {
  console.log("✅ Connected to MongoDB");
}).catch((err) => {
  console.error("❌ MongoDB connection error:", err.message);
});

// ✅ Node şeması
const nodeSchema = new mongoose.Schema({
  id: String,
  name: String,
  requiredEth: String,
  estimatedReward: String,
  validatorAddress: String,
  status: String,
  statusColor: String,
  countdownMinutes: Number,
});

// ✅ Mongoose modeli
const Node = mongoose.model("Node", nodeSchema);

// GET /nodes → Tüm düğümleri getir
app.get("/nodes", async (req, res) => {
  try {
    const nodes = await Node.find();
    res.json(nodes);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// GET /nodes/:id → Belirli düğüm detayını getir
app.get("/nodes/:id", async (req, res) => {
  try {
    const node = await Node.findOne({ id: req.params.id });
    if (!node) return res.status(404).json({ message: "Node not found" });
    res.json(node);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// ✅ Sunucuyu başlat
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Backend running at http://localhost:${PORT}`);
});
