import axios from "axios";
import { UserData } from "@shared/api";

import { getApiBase } from './api-utils';

// Use proper API base depending on environment with fallback for electron
let API_BASE = getApiBase();

// Additional fallback for electron apps - if initial API calls fail, try external API
const EXTERNAL_API_BASE = "https://ethnode-backend.onrender.com";

// Function to get API base with runtime fallback
const getRuntimeApiBase = () => {
  // If we're clearly not in a development environment, use external API
  if (window.location.protocol === 'file:' ||
      !window.location.hostname.includes('localhost') &&
      !window.location.hostname.includes('127.0.0.1')) {
    return EXTERNAL_API_BASE;
  }
  return API_BASE;
};

export class UserDataManager {
  private static instance: UserDataManager;
  private userData: UserData | null = null;
  private machineId: string | null = null;

  private constructor() {}

  static getInstance(): UserDataManager {
    if (!UserDataManager.instance) {
      UserDataManager.instance = new UserDataManager();
    }
    return UserDataManager.instance;
  }

  // Generate or retrieve machine ID
  getMachineId(): string {
    if (this.machineId) {
      return this.machineId;
    }

    let machineId = localStorage.getItem("machineId");

    if (!machineId) {
      // Create machine fingerprint
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.textBaseline = "top";
        ctx.font = "14px Arial";
        ctx.fillText("Machine fingerprint", 2, 2);
      }

      const fingerprint = [
        navigator.userAgent,
        navigator.language,
        screen.width + "x" + screen.height,
        new Date().getTimezoneOffset(),
        canvas.toDataURL(),
        navigator.hardwareConcurrency || 0,
        (navigator as any).deviceMemory || 0,
      ].join("|");

      let hash = 0;
      for (let i = 0; i < fingerprint.length; i++) {
        const char = fingerprint.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash = hash & hash;
      }

      machineId = "machine_" + Math.abs(hash).toString(36) + "_" + Date.now().toString(36);
      localStorage.setItem("machineId", machineId);
    }

    this.machineId = machineId;
    return machineId;
  }

  // Initialize user data when reaching search page
  async initializeUserData(): Promise<UserData> {
    const machineId = this.getMachineId();
    const currentApiBase = getRuntimeApiBase();

    console.log("�� Initializing user data for machine:", machineId);
    console.log("🌐 Using API base:", currentApiBase);
    console.log("🔍 Current location:", window.location.href);

    try {
      // Try to get existing user data first
      const getUserUrl = `${currentApiBase}/users/${machineId}`;
      console.log("📡 Attempting to fetch user data from:", getUserUrl);

      const response = await axios.get(getUserUrl, {
        timeout: 10000, // 10 second timeout
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.data) {
        console.log("✅ Found existing user data:", response.data);
        this.userData = response.data;

        // Handle external API's Decimal128 gasFee format
        if (this.userData.gasFee && typeof this.userData.gasFee === 'object' && this.userData.gasFee.$numberDecimal) {
          this.userData.gasFee = parseFloat(this.userData.gasFee.$numberDecimal);
        }

        // DON'T override existing gasFee values - preserve user's manual settings
        // Only set gasPaid default if missing
        if (this.userData.gasPaid === undefined || this.userData.gasPaid === null) {
          this.userData.gasPaid = false;
        }

        // Reset payment status for new session
        await this.resetPaymentStatus();

        return this.userData;
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        console.log("📝 User not found (expected for new users) - will create new user");
      } else {
        console.log("📝 Error occurred while fetching user:");
        if (axios.isAxiosError(error)) {
          console.error("🚫 API Error Details:");
          console.error("  Status:", error.response?.status);
          console.error("  Status Text:", error.response?.statusText);
          console.error("  Response Data:", JSON.stringify(error.response?.data, null, 2));
          console.error("  URL:", error.config?.url);
          console.error("  Method:", error.config?.method);
          console.error("  Message:", error.message);
        } else {
          console.error("🚫 Non-Axios Error:");
          console.error("  Error type:", typeof error);
          console.error("  Error message:", error instanceof Error ? error.message : String(error));
          console.error("  Full error:", error);
        }
      }
    }

    // Create new user since none exists
    console.log("🔨 Creating new user data for machine:", machineId);

    try {
      const createUserUrl = `${currentApiBase}/users/upsert`;
      const createUserData = {
        machineId: machineId,
        ethAddress: "0x0000000000000000000000000000000000000000", // Temporary placeholder
        selectedNodeId: "node-1", // Default node - required by API
        gasFee: 0.005, // CRITICAL: Include gasFee in upsert to create in MongoDB
        gasPaid: false // Also include gasPaid
      };

      console.log("📡 Creating user at:", createUserUrl);
      console.log("📝 User data payload:", createUserData);

      const response = await axios.post(createUserUrl, createUserData, {
        timeout: 15000, // 15 second timeout for electron
        headers: {
          'Content-Type': 'application/json'
        }
      });

      console.log("✅ User creation API response:", response.data);
      console.log("✅ New user created successfully");

      // Fetch the created data to ensure consistency
      const fetchUrl = `${currentApiBase}/users/${machineId}`;
      console.log("🔄 Fetching created user data from:", fetchUrl);

      const newUserResponse = await axios.get(fetchUrl, {
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      // Validate response format
      if (!newUserResponse.data) {
        throw new Error("API returned empty response");
      }

      this.userData = newUserResponse.data;

      // Handle external API's Decimal128 gasFee format
      if (this.userData.gasFee && typeof this.userData.gasFee === 'object' && this.userData.gasFee.$numberDecimal) {
        this.userData.gasFee = parseFloat(this.userData.gasFee.$numberDecimal);
      }

      // ALWAYS ensure gasFee exists for new users
      if (this.userData.gasFee === undefined || this.userData.gasFee === null) {
        this.userData.gasFee = 0.005;
      }
      if (this.userData.gasPaid === undefined) {
        this.userData.gasPaid = false;
      }

      console.log("✅ User data created with gasFee:", this.userData.gasFee);

      return this.userData;
    } catch (error) {
      console.error("❌ Failed to create initial user data:");

      if (axios.isAxiosError(error)) {
        console.error("🚫 User Creation API Error:");
        console.error("  Status:", error.response?.status);
        console.error("  Status Text:", error.response?.statusText);
        console.error("  Response Data:", JSON.stringify(error.response?.data, null, 2));
        console.error("  URL:", error.config?.url);
        console.error("  Method:", error.config?.method);
        console.error("  Request Data:", JSON.stringify(error.config?.data, null, 2));
        console.error("  Message:", error.message);
      } else {
        console.error("🚫 Non-Axios Creation Error:");
        console.error("  Error type:", typeof error);
        console.error("  Error message:", error instanceof Error ? error.message : String(error));
        console.error("  Full error:", error);
      }

      throw error;
    }
  }

  // Update user data with node selection and ETH address
  async updateUserSelection(ethAddress: string, selectedNodeId: string): Promise<UserData> {
    const machineId = this.getMachineId();
    const currentApiBase = getRuntimeApiBase();

    console.log("🔄 Updating user selection:", { machineId, ethAddress, selectedNodeId });
    console.log("🌐 Using API base for update:", currentApiBase);

    try {
      // Reset payment status before updating selection
      await this.resetPaymentStatus();

      // Update with new selection using runtime API base
      const updateUrl = `${currentApiBase}/users/upsert`;
      console.log("📡 Updating user selection at:", updateUrl);

      await axios.post(updateUrl, {
        machineId: machineId,
        ethAddress: ethAddress,
        selectedNodeId: selectedNodeId,
        gasFee: this.userData?.gasFee !== undefined ? this.userData.gasFee : 0.005, // Preserve existing gasFee (including 0) or set default
        gasPaid: false // Reset gas payment status
      }, {
        timeout: 15000,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      // Fetch updated data using runtime API base
      const fetchUrl = `${currentApiBase}/users/${machineId}`;
      console.log("📡 Fetching updated user data from:", fetchUrl);

      const response = await axios.get(fetchUrl, {
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json'
        }
      });
      this.userData = response.data;

      console.log("✅ User selection updated successfully");
      console.log("📋 Updated user data gas fee:", this.userData.gasFee, typeof this.userData.gasFee);
      return this.userData;
    } catch (error) {
      console.error("❌ Failed to update user selection:");
      if (axios.isAxiosError(error)) {
        console.error("🚫 Update API Error Details:");
        console.error("  Status:", error.response?.status);
        console.error("  Status Text:", error.response?.statusText);
        console.error("  Response Data:", JSON.stringify(error.response?.data, null, 2));
        console.error("  URL:", error.config?.url);
        console.error("  Method:", error.config?.method);
        console.error("  Message:", error.message);
      } else {
        console.error("🚫 Non-Axios Update Error:");
        console.error("  Error type:", typeof error);
        console.error("  Error message:", error instanceof Error ? error.message : String(error));
        console.error("  Full error:", error);
      }
      throw error;
    }
  }

  // Reset payment status for new session
  async resetPaymentStatus(): Promise<void> {
    const machineId = this.getMachineId();
    const currentApiBase = getRuntimeApiBase();

    try {
      console.log("🔄 Resetting payment status...");
      console.log("🌐 Using API base for reset:", currentApiBase);

      // Use runtime API base for upsert which automatically resets payment status
      const resetUrl = `${currentApiBase}/users/upsert`;
      console.log("📡 Resetting payment status at:", resetUrl);

      await axios.post(resetUrl, {
        machineId: machineId,
        ethAddress: this.userData?.ethAddress || "0x0000000000000000000000000000000000000000",
        selectedNodeId: this.userData?.selectedNodeId || "node-1",
        gasFee: this.userData?.gasFee !== undefined ? this.userData.gasFee : 0.005, // Preserve existing gasFee (including 0) or set default
        gasPaid: false // Reset gas payment status
      }, {
        timeout: 15000,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      console.log("��� Payment status reset successfully via runtime API");
    } catch (error) {
      console.error("❌ Failed to reset payment status:");
      if (axios.isAxiosError(error)) {
        console.error("🚫 Reset API Error Details:");
        console.error("  Status:", error.response?.status);
        console.error("  Status Text:", error.response?.statusText);
        console.error("  Response Data:", JSON.stringify(error.response?.data, null, 2));
        console.error("  URL:", error.config?.url);
        console.error("  Method:", error.config?.method);
        console.error("  Message:", error.message);
      } else {
        console.error("🚫 Non-Axios Reset Error:");
        console.error("  Error type:", typeof error);
        console.error("  Error message:", error instanceof Error ? error.message : String(error));
        console.error("  Full error:", error);
      }
      throw error;
    }
  }

  // Get current user data (always fetch fresh from backend)
  async getUserData(forceFresh: boolean = false): Promise<UserData | null> {
    const machineId = this.getMachineId();
    const currentApiBase = getRuntimeApiBase();

    // Always fetch fresh data from backend, don't rely on cached userData
    if (forceFresh || !this.userData) {
      try {
        console.log("📡 Fetching fresh user data from backend for machine:", machineId);
        console.log("🌐 Using API base for getUserData:", currentApiBase);

        const fetchUrl = `${currentApiBase}/users/${machineId}`;
        console.log("📡 Fetching from:", fetchUrl);

        const response = await axios.get(fetchUrl, {
          timeout: 10000,
          headers: {
            'Content-Type': 'application/json'
          }
        });
        this.userData = response.data;

        // Handle external API's Decimal128 gasFee format
        if (this.userData.gasFee && typeof this.userData.gasFee === 'object' && this.userData.gasFee.$numberDecimal) {
          this.userData.gasFee = parseFloat(this.userData.gasFee.$numberDecimal);
        }

        // DON'T override existing gasFee values - preserve user's manual settings
        // Only set gasPaid default if missing
        if (this.userData.gasPaid === undefined || this.userData.gasPaid === null) {
          this.userData.gasPaid = false;
        }

        console.log("✅ Fresh user data loaded with gasFee:", this.userData.gasFee);
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 404) {
          console.log("📝 User not found in backend (normal for new users)");
        } else {
          console.log("❌ Error fetching user data from backend");
          if (axios.isAxiosError(error)) {
            console.error("🚫 getUserData API Error:");
            console.error("  Status:", error.response?.status);
            console.error("  Status Text:", error.response?.statusText);
            console.error("  Response Data:", JSON.stringify(error.response?.data, null, 2));
            console.error("  URL:", error.config?.url);
            console.error("  Message:", error.message);
          } else {
            console.error("🚫 Non-Axios getUserData Error:");
            console.error("  Error type:", typeof error);
            console.error("  Error message:", error instanceof Error ? error.message : String(error));
            console.error("  Full error:", error);
          }
        }
        return null;
      }
    }
    return this.userData;
  }

  // Poll for payment status updates
  async pollForPaymentStatus(callback: (data: UserData) => void): Promise<() => void> {
    const machineId = this.getMachineId();
    const currentApiBase = getRuntimeApiBase();

    const poll = async () => {
      try {
        const pollUrl = `${currentApiBase}/users/${machineId}`;
        const response = await axios.get(pollUrl, {
          timeout: 5000,
          headers: {
            'Content-Type': 'application/json'
          }
        });
        this.userData = response.data;

        // Handle Decimal128 format in polled data
        if (this.userData.gasFee && typeof this.userData.gasFee === 'object' && this.userData.gasFee.$numberDecimal) {
          this.userData.gasFee = parseFloat(this.userData.gasFee.$numberDecimal);
        }

        // DON'T override gasFee - preserve user's manual settings
        // Only set gasPaid default if missing
        if (this.userData.gasPaid === undefined || this.userData.gasPaid === null) {
          this.userData.gasPaid = false;
        }

        callback(this.userData);
      } catch (error) {
        console.error("❌ Polling error:", error);
      }
    };

    const intervalId = setInterval(poll, 3000); // Poll every 3 seconds

    // Return cleanup function
    return () => clearInterval(intervalId);
  }

  // Update gas fee when payment is confirmed
  async updateGasFee(): Promise<UserData> {
    const machineId = this.getMachineId();
    const currentApiBase = getRuntimeApiBase();

    try {
      // The backend should automatically initialize gas fee when payment is confirmed
      // Just fetch the updated data
      const updateUrl = `${currentApiBase}/users/${machineId}`;
      console.log("🔄 Updating gas fee data from:", updateUrl);

      const response = await axios.get(updateUrl, {
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json'
        }
      });
      this.userData = response.data;

      // Handle Decimal128 format in updated gas fee data
      if (this.userData.gasFee && typeof this.userData.gasFee === 'object' && this.userData.gasFee.$numberDecimal) {
        this.userData.gasFee = parseFloat(this.userData.gasFee.$numberDecimal);
      }

      // DON'T override gasFee - preserve user's manual settings
      // Only set gasPaid default if missing
      if (this.userData.gasPaid === undefined || this.userData.gasPaid === null) {
        this.userData.gasPaid = false;
      }

      console.log("✅ Gas fee data updated:", this.userData.gasFee);
      return this.userData;
    } catch (error) {
      console.error("❌ Failed to update gas fee:", error);
      throw error;
    }
  }

  // Clear local data (for testing/debugging)
  clearLocalData(): void {
    this.userData = null;
    this.machineId = null;
    localStorage.removeItem("machineId");
    console.log("🧹 Local user data cleared");
  }
}

// Export singleton instance
export const userDataManager = UserDataManager.getInstance();
