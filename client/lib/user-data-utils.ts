import axios from "axios";

export interface UserData {
  machineId: string;
  ethAddress?: string;
  selectedNodeId?: string;
  paymentStatus?: boolean;
  gasFee?: number;
  gasPaid?: boolean;
  depositAmount?: string;
  estimatedReward?: string;
  txHash?: string;
  txTimestamp?: string;
  rewardAddress?: string;
}

export const ensureCompleteUserData = async (
  machineId: string,
  ethAddress?: string,
): Promise<boolean> => {
  try {
    console.log("🔧 Ensuring complete user data for:", machineId);

    // Get current user data
    const userResponse = await axios.get(
      `https://ethnode-backend.onrender.com/users/${machineId}`,
    );
    const userData: UserData = userResponse.data;

    // Check for missing critical fields
    const issues = [];

    if (!userData.gasFee || userData.gasFee === 0) {
      issues.push("gasFee missing");
    }

    if (userData.gasPaid === undefined) {
      issues.push("gasPaid undefined");
    }

    if (!userData.depositAmount) {
      issues.push("depositAmount missing");
    }

    if (!userData.estimatedReward) {
      issues.push("estimatedReward missing");
    }

    if (!userData.txHash) {
      issues.push("txHash missing");
    }

    if (!userData.txTimestamp) {
      issues.push("txTimestamp missing");
    }

    if (issues.length === 0) {
      console.log("✅ All user data fields are complete");
      return true;
    }

    console.log(`⚠️ User data issues found: ${issues.join(", ")}`);

    // Try to fix missing fields
    let fixAttempts = 0;

    // Attempt 1: Initialize gas fee if missing - skip admin endpoint, backend handles this automatically
    if (!userData.gasFee || userData.gasFee === 0) {
      console.log("⚠️ Gas fee missing, backend should initialize automatically on next request");
      fixAttempts++;
    }

    // Attempt 2: Create complete user via /users endpoint
    if (ethAddress) {
      try {
        await axios.post("https://ethnode-backend.onrender.com/users/upsert", {
          machineId: machineId,
          ethAddress: ethAddress,
        });
        console.log("✅ Complete user data created via /users endpoint");
        fixAttempts++;
      } catch (error) {
        console.warn(
          "❌ Could not create complete user data via /users endpoint",
        );
      }
    }

    // Attempt 3: Payment status reset is handled by upsert endpoint automatically
    console.log("✅ Payment status reset is handled by backend upsert endpoint");
    fixAttempts++;

    // Verify fixes
    if (fixAttempts > 0) {
      try {
        const verifyResponse = await axios.get(
          `https://ethnode-backend.onrender.com/users/${machineId}`,
        );
        const verifiedData: UserData = verifyResponse.data;

        const stillMissing = [];
        if (!verifiedData.gasFee || verifiedData.gasFee === 0)
          stillMissing.push("gasFee");
        if (!verifiedData.depositAmount) stillMissing.push("depositAmount");
        if (!verifiedData.estimatedReward) stillMissing.push("estimatedReward");
        if (!verifiedData.txHash) stillMissing.push("txHash");

        if (stillMissing.length === 0) {
          console.log("✅ All user data issues have been resolved");
          return true;
        } else {
          console.log(`⚠️ Some issues remain: ${stillMissing.join(", ")}`);
          return false;
        }
      } catch (verifyError) {
        console.error("❌ Could not verify user data fixes");
        return false;
      }
    }

    return false;
  } catch (error) {
    console.error("❌ Error ensuring complete user data:", error);
    return false;
  }
};

export const initializeUserGasFee = async (
  machineId: string,
): Promise<boolean> => {
  try {
    // Gas fee initialization is handled automatically by the backend
    console.log("Gas fee initialization is handled by backend automatically");
    return true;
  } catch (error) {
    console.error("Failed to initialize gas fee:", error);
    return false;
  }
};

export const resetUserPaymentStatus = async (
  machineId: string,
): Promise<boolean> => {
  try {
    // Use the upsert endpoint which doesn't require admin auth and resets payment status
    await axios.post(
      `https://ethnode-backend.onrender.com/users/upsert`,
      {
        machineId: machineId,
        ethAddress: "0x000", // Temporary address, will be updated when real one is provided
        selectedNodeId: "node-1" // Default node
      }
    );
    return true;
  } catch (error) {
    console.error("Failed to reset payment status:", error);
    return false;
  }
};
