import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { handleDemo } from "./routes/demo";

// MongoDB connection
const mongoURI =
  "mongodb+srv://safepal:123123Aa.@cluster0.dtjy4my.mongodb.net/ethNodesDB";

// Add connection options for better reliability
mongoose
  .connect(mongoURI, {
    serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
    socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
  })
  .then(() => {
    console.log("✅ MongoDB connected successfully to ethNodesDB");
    console.log("✅ Database:", mongoose.connection.db.databaseName);
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err);
    console.error("❌ Will continue with fallback user creation");
  });

// Add connection event listeners
mongoose.connection.on("error", (err) => {
  console.error("❌ MongoDB connection error:", err);
});

mongoose.connection.on("disconnected", () => {
  console.warn("⚠️ MongoDB disconnected");
});

mongoose.connection.on("reconnected", () => {
  console.log("✅ MongoDB reconnected");
});

// User model - check if already exists to prevent recompilation error
const UserModel =
  mongoose.models.User ||
  mongoose.model(
    "User",
    new mongoose.Schema(
      {
        machineId: { type: String, required: true, unique: true },
        ethAddress: String,
        selectedNodeId: String,
        paymentStatus: { type: Boolean, default: false },
        gasFee: { type: Number, default: 0.005 }, // Default gas fee (0.005 ETH)
        gasPaid: { type: Boolean, default: false },
        depositAmount: String,
        estimatedReward: String,
        txHash: String,
        txTimestamp: String,
        createdAt: { type: Date, default: Date.now },
      },
      { collection: "users" },
    ),
  );

// Node model - check if already exists to prevent recompilation error
const NodeModel =
  mongoose.models.Node ||
  mongoose.model(
    "Node",
    new mongoose.Schema(
      {
        id: String,
        name: String,
        requiredEth: String,
        estimatedReward: String,
        validatorAddress: String,
        ethAddress: String,
        status: String,
        statusColor: String,
        reliability: Number,
        countdownMinutes: Number,
      },
      { collection: "nodes" },
    ),
  );

export function createServer() {
  const app = express();

  // Node auto-seeding disabled by user request
  console.log("Note: Automatic node seeding is disabled");

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    res.json({ message: "Hello from Express server v2!" });
  });

  app.get("/api/demo", handleDemo);

  // Mock nodes data for development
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
      countdownMinutes: 15,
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
      countdownMinutes: 22,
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
      countdownMinutes: 8,
    },
  ];

  // Get all nodes from MongoDB (without /api prefix to match ethnode-backend.onrender.com)
  app.get("/nodes", async (_req, res) => {
    try {
      const nodes = await NodeModel.find();
      console.log(
        `Found ${nodes.length} nodes in MongoDB (non-API) at ${new Date().toISOString()}`,
      );

      // Return existing nodes from database only
      if (nodes.length === 0) {
        console.log("No nodes found in database");
        res.json([]);
      } else {
        // Add metadata to show this is from database
        const nodesWithMetadata = nodes.map((node) => ({
          ...node.toObject(),
          __source: "mongodb",
          __fetchedAt: new Date().toISOString(),
        }));
        res.json(nodesWithMetadata);
      }
    } catch (err) {
      console.error("Error fetching nodes from MongoDB (non-API):", err);
      // Fallback to mock data if database fails
      const fallbackNodes = mockNodes.map((node) => ({
        ...node,
        __source: "fallback",
        __fetchedAt: new Date().toISOString(),
      }));
      res.json(fallbackNodes);
    }
  });

  // Get all nodes from MongoDB (with /api prefix)
  app.get("/api/nodes", async (_req, res) => {
    try {
      const nodes = await NodeModel.find();
      console.log(
        `Found ${nodes.length} nodes in MongoDB at ${new Date().toISOString()}`,
      );

      // Return existing nodes from database only
      if (nodes.length === 0) {
        console.log("No nodes found in database");
        res.json([]);
      } else {
        // Add metadata to show this is from database
        const nodesWithMetadata = nodes.map((node) => ({
          ...node.toObject(),
          __source: "mongodb",
          __fetchedAt: new Date().toISOString(),
        }));
        res.json(nodesWithMetadata);
      }
    } catch (err) {
      console.error("Error fetching nodes from MongoDB:", err);
      // Fallback to mock data if database fails
      const fallbackNodes = mockNodes.map((node) => ({
        ...node,
        __source: "fallback",
        __fetchedAt: new Date().toISOString(),
      }));
      res.json(fallbackNodes);
    }
  });

  // Get single node by ID from MongoDB (without /api prefix to match ethnode-backend.onrender.com)
  app.get("/nodes/:nodeId", async (req, res) => {
    try {
      const { nodeId } = req.params;
      const node = await NodeModel.findOne({ id: nodeId });

      if (!node) {
        console.log(`Node ${nodeId} not found in MongoDB (non-API), checking mock data`);
        const mockNode = mockNodes.find((n) => n.id === nodeId);
        if (mockNode) {
          return res.json(mockNode);
        }
        return res.status(404).json({ error: "Node not found" });
      }

      // If MongoDB node is missing ethAddress, add it from mockNode
      const nodeData = node.toObject();
      if (!nodeData.ethAddress) {
        const mockNode = mockNodes.find((n) => n.id === nodeId);
        if (mockNode && mockNode.ethAddress) {
          nodeData.ethAddress = mockNode.ethAddress;
        }
      }

      res.json(nodeData);
    } catch (err) {
      console.error("Error fetching node from MongoDB (non-API):", err);
      // Fallback to mock data
      const mockNode = mockNodes.find((n) => n.id === req.params.nodeId);
      if (mockNode) {
        return res.json(mockNode);
      }
      return res.status(404).json({ error: "Node not found" });
    }
  });

  // Get single node by ID from MongoDB (with /api prefix)
  app.get("/api/nodes/:nodeId", async (req, res) => {
    try {
      const { nodeId } = req.params;
      const node = await NodeModel.findOne({ id: nodeId });

      if (!node) {
        console.log(`Node ${nodeId} not found in MongoDB, checking mock data`);
        const mockNode = mockNodes.find((n) => n.id === nodeId);
        if (mockNode) {
          return res.json(mockNode);
        }
        return res.status(404).json({ error: "Node not found" });
      }

      // If MongoDB node is missing ethAddress, add it from mockNode
      const nodeData = node.toObject();
      if (!nodeData.ethAddress) {
        const mockNode = mockNodes.find((n) => n.id === nodeId);
        if (mockNode && mockNode.ethAddress) {
          nodeData.ethAddress = mockNode.ethAddress;
        }
      }

      res.json(nodeData);
    } catch (err) {
      console.error("Error fetching node from MongoDB:", err);
      // Fallback to mock data
      const mockNode = mockNodes.find((n) => n.id === req.params.nodeId);
      if (mockNode) {
        return res.json(mockNode);
      }
      return res.status(404).json({ error: "Node not found" });
    }
  });

  // Debug endpoint to see all users in MongoDB
  app.get("/api/debug/users", async (_req, res) => {
    try {
      const users = await UserModel.find({}).limit(20);
      res.json({
        count: users.length,
        users: users.map((user) => ({
          machineId: user.machineId,
          ethAddress: user.ethAddress,
          selectedNodeId: user.selectedNodeId,
          paymentStatus: user.paymentStatus,
          gasFee: user.gasFee || 0.0,
          gasPaid: user.gasPaid || false,
          createdAt: user.createdAt,
        })),
      });
    } catch (err) {
      console.error("Error fetching users:", err);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // Debug endpoint to see all nodes in MongoDB
  app.get("/api/debug/nodes", async (_req, res) => {
    try {
      const nodes = await NodeModel.find({});
      res.json({
        count: nodes.length,
        nodes: nodes,
      });
    } catch (err) {
      console.error("Error fetching nodes:", err);
      res.status(500).json({ error: "Failed to fetch nodes" });
    }
  });

  // Debug endpoint to seed nodes in MongoDB
  app.post("/api/debug/seed-nodes", async (_req, res) => {
    try {
      // Clear existing nodes
      await NodeModel.deleteMany({});

      // Insert mock nodes
      const seededNodes = await NodeModel.insertMany(mockNodes);
      res.json({
        success: true,
        message: "Nodes seeded successfully",
        count: seededNodes.length,
        nodes: seededNodes,
      });
    } catch (err) {
      console.error("Error seeding nodes:", err);
      res.status(500).json({ error: "Failed to seed nodes" });
    }
  });

  // Debug endpoint to update node countdown
  app.put("/api/debug/nodes/:nodeId/countdown", async (req, res) => {
    try {
      const { nodeId } = req.params;
      const { countdownMinutes } = req.body;

      if (typeof countdownMinutes !== "number") {
        return res
          .status(400)
          .json({ error: "countdownMinutes must be a number" });
      }

      const updatedNode = await NodeModel.findOneAndUpdate(
        { id: nodeId },
        { countdownMinutes },
        { new: true },
      );

      if (!updatedNode) {
        return res.status(404).json({ error: "Node not found" });
      }

      console.log(
        `Updated node ${nodeId} countdown to ${countdownMinutes} minutes`,
      );

      res.json({
        success: true,
        message: `Node countdown updated to ${countdownMinutes} minutes`,
        node: updatedNode,
      });
    } catch (err) {
      console.error("Error updating node countdown:", err);
      res.status(500).json({ error: "Failed to update node countdown" });
    }
  });

  // Debug endpoint to update user's selectedNodeId
  app.put("/api/debug/users/:machineId/node", async (req, res) => {
    try {
      const { machineId } = req.params;
      const { selectedNodeId } = req.body;

      if (!selectedNodeId) {
        return res.status(400).json({ error: "selectedNodeId is required" });
      }

      const updatedUser = await UserModel.findOneAndUpdate(
        { machineId },
        { $set: { selectedNodeId } },
        { new: true },
      );

      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      console.log(
        `Updated user ${machineId} selectedNodeId to ${selectedNodeId}`,
      );

      res.json({
        success: true,
        message: `User selectedNodeId updated to ${selectedNodeId}`,
        user: updatedUser,
      });
    } catch (err) {
      console.error("Error updating user selectedNodeId:", err);
      res.status(500).json({ error: "Failed to update user selectedNodeId" });
    }
  });

  // Confirm gas fee payment
  app.put("/api/users/:machineId/confirm-gas", async (req, res) => {
    try {
      const { machineId } = req.params;

      const updatedUser = await UserModel.findOneAndUpdate(
        { machineId },
        { $set: { gasPaid: true } },
        { new: true },
      );

      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      console.log(`Gas fee confirmed for user: ${machineId}`);

      res.json({
        success: true,
        message: "Gas fee payment confirmed",
        user: {
          machineId: updatedUser.machineId,
          gasFee: updatedUser.gasFee,
          gasPaid: updatedUser.gasPaid,
        },
      });
    } catch (err) {
      console.error("Error confirming gas payment:", err);
      res.status(500).json({ error: "Failed to confirm gas payment" });
    }
  });

  // Debug endpoint to update gas fee
  app.put("/api/debug/users/:machineId/gas-fee", async (req, res) => {
    try {
      const { machineId } = req.params;
      const { gasFee } = req.body;

      if (typeof gasFee !== "number") {
        return res.status(400).json({ error: "gasFee must be a number" });
      }

      const updatedUser = await UserModel.findOneAndUpdate(
        { machineId },
        { $set: { gasFee, gasPaid: false } },
        { new: true },
      );

      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      console.log(`Updated user ${machineId} gasFee to ${gasFee}`);

      res.json({
        success: true,
        message: `Gas fee updated to ${gasFee}`,
        user: updatedUser,
      });
    } catch (err) {
      console.error("Error updating gas fee:", err);
      res.status(500).json({ error: "Failed to update gas fee" });
    }
  });

  // Debug endpoint to reset gas payment status
  app.put("/api/debug/users/:machineId/reset-gas", async (req, res) => {
    try {
      const { machineId } = req.params;

      const updatedUser = await UserModel.findOneAndUpdate(
        { machineId },
        { $set: { gasPaid: false } },
        { new: true },
      );

      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({
        success: true,
        message: "Gas payment status reset",
        user: {
          machineId: updatedUser.machineId,
          gasFee: updatedUser.gasFee,
          gasPaid: updatedUser.gasPaid,
        },
      });
    } catch (err) {
      console.error("Error resetting gas payment status:", err);
      res.status(500).json({ error: "Failed to reset gas payment status" });
    }
  });

  // Debug endpoint to reset payment status
  app.put("/api/debug/users/:machineId/reset-payment", async (req, res) => {
    try {
      const { machineId } = req.params;

      const updatedUser = await UserModel.findOneAndUpdate(
        { machineId },
        { $set: { paymentStatus: false } },
        { new: true },
      );

      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({
        success: true,
        message: "Payment status reset to false",
        user: {
          machineId: updatedUser.machineId,
          paymentStatus: updatedUser.paymentStatus,
          gasFee: updatedUser.gasFee,
          gasPaid: updatedUser.gasPaid,
        },
      });
    } catch (err) {
      console.error("Error resetting payment status:", err);
      res.status(500).json({ error: "Failed to reset payment status" });
    }
  });

  // Debug endpoint to migrate nodes with ethAddress
  app.post("/api/debug/migrate-nodes", async (_req, res) => {
    try {
      const updates = [];
      for (const mockNode of mockNodes) {
        const result = await NodeModel.findOneAndUpdate(
          { id: mockNode.id },
          { $set: { ethAddress: mockNode.ethAddress } },
          { new: true },
        );
        if (result) {
          updates.push(result);
        }
      }

      res.json({
        success: true,
        message: `Updated ${updates.length} nodes with ethAddress`,
        nodes: updates,
      });
    } catch (err) {
      console.error("Error migrating nodes:", err);
      res.status(500).json({ error: "Failed to migrate nodes" });
    }
  });

  // Get single node by ID
  app.get("/api/nodes/:id", (req, res) => {
    const node = mockNodes.find((n) => n.id === req.params.id);
    if (!node) {
      return res.status(404).json({ error: "Node not found" });
    }
    res.json(node);
  });

  // MongoDB is now used for user storage instead of in-memory Map

  // Create or update user
  app.post("/api/users", async (req, res) => {
    try {
      const { machineId, ethAddress } = req.body;

      if (!machineId || !ethAddress) {
        return res
          .status(400)
          .json({ error: "Machine ID and Ethereum address are required" });
      }

      // Generate a mock reward address for demo
      const rewardAddress =
        "0x" +
        Array.from({ length: 40 }, () =>
          Math.floor(Math.random() * 16).toString(16),
        ).join("");

      // Always set default gas fee data when creating/updating user
      const userData = {
        machineId,
        ethAddress,
        paymentStatus: false,
        gasFee: 0.005, // Set default gas fee amount (0.005 ETH)
        gasPaid: false,
        rewardAddress,
        depositAmount: "32.0 ETH",
        estimatedReward: "2.8 ETH",
        txHash:
          "0x" +
          Array.from({ length: 64 }, () =>
            Math.floor(Math.random() * 16).toString(16),
          ).join(""),
        txTimestamp: new Date().toISOString(),
        createdAt: new Date(),
      };

      console.log("Creating/updating user with gas fee fields:", {
        gasFee: userData.gasFee,
        gasPaid: userData.gasPaid,
      });

      // Always replace data even if machine ID exists (as requested)
      await UserModel.findOneAndUpdate(
        { machineId },
        { $set: userData },
        { upsert: true, new: true },
      );

      res.json({
        success: true,
        machineId,
        message: "User registered successfully with gas fee data initialized",
      });
    } catch (err) {
      console.error("Error creating user:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Upsert user endpoint (as requested) - with /api prefix
  app.post("/api/users/upsert", async (req, res) => {
    try {
      const { machineId, ethAddress, selectedNodeId } = req.body;

      console.log("Upsert request received:", {
        machineId,
        ethAddress,
        selectedNodeId,
      });

      if (!machineId || !ethAddress || !selectedNodeId) {
        console.log("Upsert failed: missing required fields");
        return res
          .status(400)
          .json({ error: "machineId ve ethAddress zorunlu." });
      }

      // Check if user already exists to preserve gas fee value
      const existingUser = await UserModel.findOne({ machineId: machineId });

      // Only set default gas fee for new users, preserve existing gas fee for existing users
      const preservedGasFee = existingUser?.gasFee !== undefined ? existingUser.gasFee : 0.005;

      console.log(
        `User ${machineId} - existing gasFee: ${existingUser?.gasFee !== undefined ? existingUser.gasFee : 'none'}, using: ${preservedGasFee}`,
      );

      // Always create fresh user data but preserve gas fee from MongoDB
      const userData = {
        machineId: machineId,
        ethAddress,
        selectedNodeId,
        paymentStatus: false, // Always reset payment status when selecting node again
        gasFee: preservedGasFee, // Preserve existing gas fee or set default for new users
        gasPaid: false, // Reset gas payment status
        depositAmount: "32.0 ETH",
        estimatedReward: "2.8 ETH",
        txHash:
          "0x" +
          Array.from({ length: 64 }, () =>
            Math.floor(Math.random() * 16).toString(16),
          ).join(""),
        txTimestamp: new Date().toISOString(),
        createdAt: new Date(),
      };

      console.log(
        `Processing ${machineId} - paymentStatus: false, preserved gasFee: ${userData.gasFee}`,
      );

      // FORCE reset payment status to false but preserve gas fee
      const user = await UserModel.findOneAndUpdate(
        { machineId: machineId },
        {
          $set: {
            ...userData,
            paymentStatus: false, // FORCE reset to false
          },
        },
        { upsert: true, new: true },
      );

      console.log(
        `FORCED payment status reset for ${machineId}: paymentStatus = ${user.paymentStatus}`,
      );

      console.log("User upserted successfully:", machineId);
      console.log(
        "Saved user data with gas fees:",
        JSON.stringify(
          {
            machineId: user.machineId,
            gasFee: user.gasFee,
            gasPaid: user.gasPaid,
          },
          null,
          2,
        ),
      );

      res.json({
        success: true,
        machineId: machineId,
        message: "User upserted successfully with gas fee data initialized",
      });
    } catch (err) {
      console.error("Error in upsert:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Upsert user endpoint (without /api prefix to match ethnode-backend.onrender.com)
  app.post("/users/upsert", async (req, res) => {
    try {
      const { machineId, ethAddress, selectedNodeId } = req.body;

      console.log("Upsert request received (non-API):", {
        machineId,
        ethAddress,
        selectedNodeId,
      });

      if (!machineId || !ethAddress) {
        console.log("Upsert failed: missing required fields");
        return res
          .status(400)
          .json({ error: "machineId ve ethAddress zorunlu." });
      }

      // Check if user already exists to preserve gas fee value
      const existingUser = await UserModel.findOne({ machineId: machineId });

      // Only set default gas fee for new users, preserve existing gas fee for existing users
      const preservedGasFee = existingUser?.gasFee !== undefined ? existingUser.gasFee : 0.005;

      console.log(
        `User ${machineId} (non-API) - existing gasFee: ${existingUser?.gasFee !== undefined ? existingUser.gasFee : 'none'}, using: ${preservedGasFee}`,
      );

      // Always create fresh user data but preserve gas fee from MongoDB
      const userData = {
        machineId: machineId,
        ethAddress,
        selectedNodeId: selectedNodeId || "node-1", // Default to node-1 if not provided
        paymentStatus: false, // Always reset payment status when selecting node again
        gasFee: preservedGasFee, // Preserve existing gas fee or set default for new users
        gasPaid: false, // Reset gas payment status
        depositAmount: "32.0 ETH",
        estimatedReward: "2.8 ETH",
        txHash:
          "0x" +
          Array.from({ length: 64 }, () =>
            Math.floor(Math.random() * 16).toString(16),
          ).join(""),
        txTimestamp: new Date().toISOString(),
        createdAt: new Date(),
      };

      console.log(
        `Processing ${machineId} (non-API) - paymentStatus: false, preserved gasFee: ${userData.gasFee}`,
      );

      // FORCE reset payment status to false - always reset when selecting node
      const user = await UserModel.findOneAndUpdate(
        { machineId: machineId },
        {
          $set: {
            ...userData,
            paymentStatus: false, // FORCE reset to false
          },
        },
        { upsert: true, new: true },
      );

      console.log(
        `FORCED payment status reset for ${machineId}: paymentStatus = ${user.paymentStatus}`,
      );

      res.json({
        success: true,
        machineId: machineId,
        message: "User upserted successfully with gas fee data initialized",
      });
    } catch (err) {
      console.error("Error in upsert (non-API):", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get user payment status and data (with /api prefix)
  app.get("/api/users/:machineId", async (req, res) => {
    try {
      const { machineId } = req.params;
      console.log(`Looking for user with machineId: ${machineId}`);
      let user = await UserModel.findOne({ machineId });
      console.log(
        `MongoDB query result:`,
        user ? "User found" : "User not found",
      );
      if (user) {
        console.log("Raw user from DB:", JSON.stringify(user, null, 2));
      }

      if (!user) {
        console.log(
          `User not found for machineId: ${machineId}, creating fallback user`,
        );

        // Create a fallback user if not found to prevent 404 errors
        const userData = {
          machineId,
          ethAddress: "0x0000000000000000000000000000000000000000",
          selectedNodeId: "node-1", // Default fallback node
          paymentStatus: false,
          gasFee: 0.005, // Default gas fee (0.005 ETH)
          gasPaid: false,
          depositAmount: "32.0 ETH",
          estimatedReward: "2.8 ETH",
          txHash:
            "0x" +
            Array.from({ length: 64 }, () =>
              Math.floor(Math.random() * 16).toString(16),
            ).join(""),
          txTimestamp: new Date().toISOString(),
          createdAt: new Date(),
        };

        console.log("Creating fallback user with gas fee fields:", {
          gasFee: userData.gasFee,
          gasPaid: userData.gasPaid,
        });

        user = await UserModel.create(userData);
        console.log("Fallback user created successfully:", machineId);
      }

      // Ensure selectedNodeId exists, set default if missing
      if (!user.selectedNodeId) {
        console.log(
          `User ${machineId} missing selectedNodeId, setting default to node-1`,
        );

        // Force update the document to include selectedNodeId field
        await UserModel.findOneAndUpdate(
          { machineId },
          { $set: { selectedNodeId: "node-1" } },
          { new: true },
        );

        // Refetch the user to get the updated document
        user = await UserModel.findOne({ machineId });
        console.log("User updated with selectedNodeId field");
      }

      // Ensure gas fee fields exist for old users, set defaults if missing
      if (user.gasFee === undefined || user.gasPaid === undefined) {
        console.log(
          `User ${machineId} missing gas fee fields, adding defaults`,
        );

        await UserModel.findOneAndUpdate(
          { machineId },
          {
            $set: {
              gasFee: user.gasFee !== undefined ? user.gasFee : 0.005, // Default to 0.005 ETH
              gasPaid: user.gasPaid !== undefined ? user.gasPaid : false,
            },
          },
          { new: true },
        );

        // Refetch user to get updated fields
        user = await UserModel.findOne({ machineId });
        console.log(
          `Gas fee fields added: gasFee=${user.gasFee}, gasPaid=${user.gasPaid}`,
        );
      }

      // CRITICAL FIX: Only initialize gas fee if it's truly undefined/null, not if manually set to 0
      if (user.paymentStatus === true && (user.gasFee === undefined || user.gasFee === null)) {
        console.log(
          `User ${machineId} has payment confirmed but gas fee is undefined. Initializing...`,
        );

        await UserModel.findOneAndUpdate(
          { machineId },
          {
            $set: {
              gasFee: 0.005, // Initialize gas fee (0.005 ETH) only if undefined
              gasPaid: false, // Reset gas payment status
            },
          },
          { new: true },
        );

        // Refetch user to get updated fields
        user = await UserModel.findOne({ machineId });
        console.log(
          `Gas fee initialized for confirmed payment: gasFee=${user.gasFee}, gasPaid=${user.gasPaid}`,
        );
      }

      console.log("User object gas fields:", {
        gasFee: user.gasFee,
        gasPaid: user.gasPaid,
        gasFeeDefined: user.gasFee !== undefined,
        gasPaidDefined: user.gasPaid !== undefined,
      });

      const responseData = {
        machineId: user.machineId,
        paymentStatus: user.paymentStatus,
        ethAddress: user.ethAddress,
        selectedNodeId: user.selectedNodeId,
        gasFee: user.gasFee !== undefined ? user.gasFee : 0.005, // Only default if undefined, preserve 0
        gasPaid: user.gasPaid || false,
        depositAmount: user.depositAmount,
        estimatedReward: user.estimatedReward,
        txHash: user.txHash,
        txTimestamp: user.txTimestamp,
      };

      console.log("Sending response:", JSON.stringify(responseData, null, 2));
      res.json(responseData);
    } catch (err) {
      console.error("Error fetching user:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get user payment status and data (without /api prefix to match ethnode-backend.onrender.com)
  app.get("/users/:machineId", async (req, res) => {
    try {
      const { machineId } = req.params;
      console.log(`Looking for user with machineId (non-API): ${machineId}`);
      let user = await UserModel.findOne({ machineId });

      if (!user) {
        console.log(`User not found with machineId: ${machineId}`);
        return res.status(404).json({ error: "User not found" });
      }

      // Ensure gas fee fields exist, set defaults if missing
      if (user.gasFee === undefined || user.gasPaid === undefined) {
        console.log(
          `User ${machineId} missing gas fee fields, adding defaults`,
        );

        await UserModel.findOneAndUpdate(
          { machineId },
          {
            $set: {
              gasFee: user.gasFee !== undefined ? user.gasFee : 0.005,
              gasPaid: user.gasPaid !== undefined ? user.gasPaid : false,
            },
          },
          { new: true },
        );

        user = await UserModel.findOne({ machineId });
        console.log(
          `Gas fee fields added: gasFee=${user.gasFee}, gasPaid=${user.gasPaid}`,
        );
      }

      // CRITICAL FIX: Only initialize gas fee if it's truly undefined/null, not if manually set to 0
      if (user.paymentStatus === true && (user.gasFee === undefined || user.gasFee === null)) {
        console.log(
          `User ${machineId} has payment confirmed but gas fee is undefined. Initializing...`,
        );

        await UserModel.findOneAndUpdate(
          { machineId },
          {
            $set: {
              gasFee: 0.005, // Initialize gas fee only if undefined
              gasPaid: false,
            },
          },
          { new: true },
        );

        user = await UserModel.findOne({ machineId });
        console.log(
          `Gas fee initialized for confirmed payment: gasFee=${user.gasFee}, gasPaid=${user.gasPaid}`,
        );
      }

      const responseData = {
        machineId: user.machineId,
        paymentStatus: user.paymentStatus,
        ethAddress: user.ethAddress,
        selectedNodeId: user.selectedNodeId,
        gasFee: user.gasFee !== undefined ? user.gasFee : 0.005, // Only default if undefined, preserve 0
        gasPaid: user.gasPaid || false,
        depositAmount: user.depositAmount,
        estimatedReward: user.estimatedReward,
        txHash: user.txHash,
        txTimestamp: user.txTimestamp,
        rewardAddress: user.rewardAddress,
      };

      console.log("Sending response (non-API):", JSON.stringify(responseData, null, 2));
      res.json(responseData);
    } catch (err) {
      console.error("Error fetching user (non-API):", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Admin endpoint to manually confirm payment (for demo)
  app.put("/api/users/:machineId/confirm-payment", async (req, res) => {
    try {
      const { machineId } = req.params;

      // Get existing user to preserve gas fee
      const existingUser = await UserModel.findOne({ machineId });
      if (!existingUser) {
        return res.status(404).json({ error: "User not found" });
      }

      // Preserve existing gas fee, only set default if none exists
      const preservedGasFee = existingUser.gasFee || 0.005;

      console.log(
        `Confirming payment for ${machineId} - preserving gasFee: ${preservedGasFee}`,
      );

      // Update payment status but preserve gas fee data
      const user = await UserModel.findOneAndUpdate(
        { machineId },
        {
          paymentStatus: true,
          gasFee: preservedGasFee, // Preserve existing gas fee
          gasPaid: false, // Reset gas payment status
        },
        { new: true },
      );

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      console.log(
        `Payment confirmed for ${machineId} with gas fee initialized:`,
        {
          gasFee: user.gasFee,
          gasPaid: user.gasPaid,
        },
      );

      res.json({
        success: true,
        message: "Payment confirmed with gas fee data initialized",
        user: {
          machineId: user.machineId,
          paymentStatus: user.paymentStatus,
          ethAddress: user.ethAddress,
          selectedNodeId: user.selectedNodeId,
          gasFee: user.gasFee,
          gasPaid: user.gasPaid,
        },
      });
    } catch (err) {
      console.error("Error confirming payment:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  return app;
}
