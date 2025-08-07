import path from "path";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { fileURLToPath } from "url";

// __dirname çözümü
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// MongoDB bağlantısı
const mongoURI = "mongodb+srv://safepal:123123Aa.@cluster0.dtjy4my.mongodb.net/ethNodesDB";
mongoose.connect(mongoURI)
  .then(() => {
    console.log("✅ MongoDB connected for production");
    seedNodes(); // Auto-seed for production builds
  })
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// User model
const UserModel = mongoose.models.User || mongoose.model("User", new mongoose.Schema({
  machineId: { type: String, required: true, unique: true },
  ethAddress: String,
  selectedNodeId: String,
  paymentStatus: { type: Boolean, default: false },
  gasFee: { type: Number, default: 0.0 },
  gasPaid: { type: Boolean, default: false },
  depositAmount: String,
  estimatedReward: String,
  txHash: String,
  txTimestamp: String,
  createdAt: { type: Date, default: Date.now }
}, { collection: "users" }));

// Node model
const NodeModel = mongoose.models.Node || mongoose.model("Node", new mongoose.Schema({
  id: String,
  name: String,
  requiredEth: String,
  estimatedReward: String,
  validatorAddress: String,
  ethAddress: String,
  status: String,
  statusColor: String,
  reliability: Number,
  countdownMinutes: Number
}, { collection: "nodes" }));

// Mock nodes data
const mockNodes = [
  {
    id: "node-1",
    name: "Ethereum Mainnet Validator 1",
    requiredEth: "32.0",
    estimatedReward: "2.8",
    validatorAddress: "0x742d35Cc6765C017b58910849B84d1a7d6d179A5",
    ethAddress: "0x742d35Cc6765C017b58910849B84d1a7d6d179A5",
    status: "Active",
    statusColor: "bg-green-500",
    countdownMinutes: 15
  },
  {
    id: "node-2",
    name: "Ethereum Mainnet Validator 2",
    requiredEth: "32.0",
    estimatedReward: "3.1",
    validatorAddress: "0x8BA1F109551bD432803012645Hac136c22AbC01",
    ethAddress: "0x8BA1F109551bD432803012645Hac136c22AbC01",
    status: "Active",
    statusColor: "bg-green-500",
    countdownMinutes: 22
  },
  {
    id: "node-3",
    name: "Ethereum Mainnet Validator 3",
    requiredEth: "32.0",
    estimatedReward: "2.9",
    validatorAddress: "0x9DA4F109551bD432803012645Hac136c22AbC02",
    ethAddress: "0x9DA4F109551bD432803012645Hac136c22AbC02",
    status: "Pending",
    statusColor: "bg-yellow-500",
    countdownMinutes: 8
  }
];

// Auto-seed nodes for production
const seedNodes = async () => {
  try {
    const existingNodes = await NodeModel.find();
    console.log(`Found ${existingNodes.length} existing nodes in production database`);

    if (existingNodes.length === 0) {
      console.log('Production build: Seeding database with nodes...');
      await NodeModel.insertMany(mockNodes);
      console.log('✅ Production nodes seeded successfully');
    } else {
      console.log('✅ Production database already has nodes');
    }
  } catch (err) {
    console.error('❌ Error seeding production nodes:', err);
  }
};

// Express app
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API endpoints
app.get("/api/nodes", async (_req, res) => {
  try {
    const nodes = await NodeModel.find();
    console.log(`Found ${nodes.length} nodes in production MongoDB`);
    
    if (nodes.length === 0) {
      console.log('No nodes found, seeding database with mock data');
      await NodeModel.insertMany(mockNodes);
      const seededNodes = await NodeModel.find();
      res.json(seededNodes);
    } else {
      res.json(nodes);
    }
  } catch (err) {
    console.error("Error fetching nodes from MongoDB:", err);
    // Fallback to mock data if database fails
    res.json(mockNodes);
  }
});

// Get single node by ID
app.get("/api/nodes/:nodeId", async (req, res) => {
  try {
    const { nodeId } = req.params;
    const node = await NodeModel.findOne({ id: nodeId });

    if (!node) {
      const mockNode = mockNodes.find(n => n.id === nodeId);
      if (mockNode) {
        return res.json(mockNode);
      }
      return res.status(404).json({ error: "Node not found" });
    }

    res.json(node);
  } catch (err) {
    console.error("Error fetching node from MongoDB:", err);
    const mockNode = mockNodes.find(n => n.id === req.params.nodeId);
    if (mockNode) {
      return res.json(mockNode);
    }
    return res.status(404).json({ error: "Node not found" });
  }
});

// User endpoints
app.post("/api/users/upsert", async (req, res) => {
  try {
    const { macAddress, ethAddress, selectedNodeId } = req.body;
    
    if (!macAddress || !ethAddress || !selectedNodeId) {
      return res.status(400).json({ error: "MAC address, Ethereum address, and selected node ID are required" });
    }

    const userData = {
      machineId: macAddress,
      ethAddress,
      selectedNodeId,
      paymentStatus: false,
      gasFee: 0.0,
      gasPaid: false,
      depositAmount: "32.0 ETH",
      estimatedReward: "2.8 ETH",
      txHash: "0x" + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join(''),
      txTimestamp: new Date().toISOString()
    };

    await UserModel.findOneAndUpdate(
      { machineId: macAddress },
      { $set: userData },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      macAddress,
      message: "User upserted successfully"
    });
  } catch (err) {
    console.error("Error in upsert:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/users/:machineId", async (req, res) => {
  try {
    const { machineId } = req.params;
    let user = await UserModel.findOne({ machineId });

    if (!user) {
      // Create fallback user
      const userData = {
        machineId,
        ethAddress: "0x0000000000000000000000000000000000000000",
        selectedNodeId: "node-1",
        paymentStatus: false,
        gasFee: 0.0,
        gasPaid: false,
        depositAmount: "32.0 ETH",
        estimatedReward: "2.8 ETH",
        txHash: "0x" + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join(''),
        txTimestamp: new Date().toISOString()
      };

      user = await UserModel.create(userData);
    }

    res.json({
      machineId: user.machineId,
      paymentStatus: user.paymentStatus,
      ethAddress: user.ethAddress,
      selectedNodeId: user.selectedNodeId,
      gasFee: user.gasFee || 0.0,
      gasPaid: user.gasPaid || false,
      depositAmount: user.depositAmount,
      estimatedReward: user.estimatedReward,
      txHash: user.txHash,
      txTimestamp: user.txTimestamp
    });
  } catch (err) {
    console.error("Error fetching user:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Legacy endpoint for compatibility
app.get("/nodes", async (_req, res) => {
  try {
    const nodes = await NodeModel.find();
    res.json(nodes);
  } catch (err) {
    console.error("❌ Failed to load nodes:", err);
    res.json(mockNodes);
  }
});

// SPA serve
const distPath = path.join(__dirname, "../spa");
app.use(express.static(distPath));
app.get("*", (req, res) => {
  if (req.path.startsWith("/api/") || req.path.startsWith("/nodes")) {
    return res.status(404).json({ error: "API endpoint not found" });
  }
  res.sendFile(path.join(distPath, "index.html"));
});

// Server başlat
const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`🚀 Production server listening on http://localhost:${port}`);
});
