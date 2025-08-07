import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { UserData, NodeData } from "@shared/api";
import { userDataManager } from "@/lib/user-data-manager";
import CryptoPageLayout from "@/components/ui/crypto-page-layout";

const EthereumIcon = ({ className = "" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 256 417"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M127.961 0L125.455 8.717V284.467L127.961 286.958L255.922 213.292L127.961 0Z"
      fill="currentColor"
      fillOpacity="0.602"
    />
    <path
      d="M127.96 0L0 213.292L127.96 286.958V153.435V0Z"
      fill="currentColor"
    />
    <path
      d="M127.961 310.493L126.349 312.435V415.206L127.961 416.616L255.922 236.569L127.961 310.493Z"
      fill="currentColor"
      fillOpacity="0.602"
    />
    <path
      d="M127.96 416.616V310.493L0 236.569L127.96 416.616Z"
      fill="currentColor"
    />
    <path
      d="M127.961 286.958L255.922 213.292L127.961 153.435V286.958Z"
      fill="currentColor"
      fillOpacity="0.2"
    />
    <path
      d="M0 213.292L127.96 286.958V153.435L0 213.292Z"
      fill="currentColor"
      fillOpacity="0.602"
    />
  </svg>
);

const LoadingAnimation = () => (
  <div className="relative w-16 h-16 mx-auto mb-4">
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="w-12 h-12 crypto-gradient rounded-full flex items-center justify-center animate-pulse">
        <EthereumIcon className="w-6 h-6 text-white" />
      </div>
    </div>
    {[1, 2].map((ring) => (
      <div
        key={ring}
        className="absolute inset-0 flex items-center justify-center"
      >
        <div
          className="border-2 border-ethereum/30 rounded-full animate-spin"
          style={{
            width: `${36 + ring * 12}px`,
            height: `${36 + ring * 12}px`,
            animationDuration: `${2 + ring}s`,
            animationDirection: ring % 2 === 0 ? "reverse" : "normal",
          }}
        />
      </div>
    ))}
  </div>
);

export default function GasFee() {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [nodeData, setNodeData] = useState<NodeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("Initializing gas fee verification...");
  const [gasPaid, setGasPaid] = useState(false);
  const navigate = useNavigate();
  const progressRef = useRef<NodeJS.Timeout>();
  const cleanupPolling = useRef<(() => void) | null>(null);

  useEffect(() => {
    initializeGasFeeTracking();

    return () => {
      if (progressRef.current) clearInterval(progressRef.current);
      if (cleanupPolling.current) cleanupPolling.current();
    };
  }, []);

  const initializeGasFeeTracking = async () => {
    try {
      console.log("🚀 Initializing gas fee tracking...");

      // Always get fresh user data from backend
      const userData = await userDataManager.getUserData(true);
      if (!userData) {
        console.log("No user data found, redirecting to search");
        navigate("/search");
        return;
      }

      // Check if user has confirmed payment
      if (!userData.paymentStatus) {
        console.log("Payment not confirmed, redirecting to payment confirmation");
        navigate("/payment-confirmation");
        return;
      }

      setUserData(userData);
      console.log("✅ User data loaded from backend:", userData);

      // Check if gas fee is 0 - if so, redirect to countdown (shouldn't reach here but safety check)
      if (userData.gasFee === 0) {
        console.log("🔄 Gas fee is 0, redirecting to countdown instead");
        if (userData.selectedNodeId) {
          navigate(`/countdown?node=${userData.selectedNodeId}`);
        } else {
          navigate("/countdown");
        }
        return;
      }

      // The gas fee should already be set by the backend when payment was confirmed
      if (!userData.gasFee) {
        console.warn("⚠️ Gas fee not set in backend data, this might be an issue");
      }

      // Fetch node data
      if (userData.selectedNodeId) {
        await fetchNodeData(userData.selectedNodeId);
      }

      // Start polling for gas payment status
      startPolling();
      startProgressAnimation();

      setLoading(false);
    } catch (error) {
      console.error("❌ Failed to initialize gas fee tracking:", error);
      setError("Failed to load gas fee information");
      setLoading(false);
    }
  };

  const startPolling = () => {
    console.log("🔄 Starting gas payment status polling...");

    const handleGasPaymentUpdate = (userData: UserData) => {
      console.log("📡 Gas payment status update:", userData);
      setUserData(userData);
      
      if (userData.gasPaid) {
        setGasPaid(true);
        setStatusText("Gas fee payment confirmed! Redirecting to countdown...");
        setProgress(100);

        console.log("⛽ Gas fee confirmed - proceeding to countdown");

        // Navigate to countdown page after a short delay
        setTimeout(() => {
          if (userData.selectedNodeId) {
            navigate(`/countdown?node=${userData.selectedNodeId}`);
          } else {
            navigate("/countdown");
          }
        }, 2000);

        // Cleanup polling
        if (cleanupPolling.current) cleanupPolling.current();
      } else {
        setGasPaid(false);
        if (userData.paymentStatus) {
          setStatusText("Gas fee payment required");
        }
      }
    };

    // Start polling using the user data manager
    userDataManager.pollForPaymentStatus(handleGasPaymentUpdate)
      .then((cleanup) => {
        cleanupPolling.current = cleanup;
      })
      .catch((error) => {
        console.error("❌ Failed to start gas payment polling:", error);
        setError("Failed to check gas payment status");
      });
  };

  const fetchNodeData = async (nodeId: string) => {
    try {
      console.log("📊 Fetching node data for:", nodeId);
      const response = await fetch(`https://ethnode-backend.onrender.com/nodes/${nodeId}`);
      if (response.ok) {
        const data = await response.json();
        setNodeData(data);
      }
    } catch (err) {
      console.error("❌ Error fetching node data:", err);
    }
  };

  const startProgressAnimation = () => {
    let currentProgress = 25;
    setProgress(25);
    
    progressRef.current = setInterval(() => {
      if (currentProgress < 85) {
        currentProgress += Math.random() * 3;
        setProgress(Math.min(currentProgress, 85));

        if (currentProgress > 40 && currentProgress < 60) {
          setStatusText("Waiting for gas fee payment...");
        } else if (currentProgress > 60) {
          setStatusText("Verifying gas payment on blockchain...");
        }
      }
    }, 3000);
  };

  const handleGoBack = () => {
    navigate("/search");
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  if (error) {
    return (
      <div className="w-screen h-screen bg-gradient-to-br from-crypto-dark via-background to-crypto-darker flex flex-col">
        <div className="flex-1 overflow-y-auto p-4">
          <div className="min-h-full flex items-center justify-center">
            <div className="glass-card rounded-xl p-6 max-w-md w-full text-center">
              <div className="text-red-400 text-3xl mb-3">⚠️</div>
              <h2 className="text-lg font-bold mb-3">Error</h2>
              <p className="text-muted-foreground mb-4 text-sm">{error}</p>
              <Button onClick={handleGoBack} variant="outline" size="sm">
                Go Back
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="w-screen h-screen bg-gradient-to-br from-crypto-dark via-background to-crypto-darker flex items-center justify-center">
        <div className="glass-card rounded-xl p-8 text-center">
          <LoadingAnimation />
          <h2 className="text-xl font-semibold mb-2">Loading Gas Fee Information</h2>
          <p className="text-muted-foreground">Please wait...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen bg-gradient-to-br from-crypto-dark via-background to-crypto-darker flex flex-col">
      <div className="flex-1 overflow-y-auto p-4">
        <div className="min-h-full flex items-start justify-center pt-8">
          <div className="w-full max-w-md">
            <div className="text-center mb-4">
              <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-ethereum to-crypto-purple bg-clip-text text-transparent mb-2">
                Gas Fee Payment
              </h1>
              <p className="text-muted-foreground text-sm">
                Complete the gas fee payment to proceed
              </p>
            </div>

            <div className="glass-card rounded-xl p-4 text-center">
              <LoadingAnimation />

              <div className="space-y-3 mb-4">
                <h3 className="text-base font-semibold">{statusText}</h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Progress</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-1.5" />
                </div>
              </div>

              {userData && userData.gasFee && (
                <div className="space-y-4 mb-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-ethereum mb-2">
                      {userData.gasFee} ETH
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Gas fee required for transaction processing
                    </p>
                  </div>

                  <div className="glass-card bg-card/30 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">
                        Gas Fee Amount:
                      </span>
                      <span className="font-bold text-ethereum ml-2">
                        {userData.gasFee} ETH
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        Status:
                      </span>
                      <span
                        className={
                          gasPaid ? "text-green-400" : "text-yellow-400"
                        }
                      >
                        {gasPaid ? "Confirmed" : "Pending"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2 text-xs mb-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment Status:</span>
                  <span className="text-green-400">Confirmed</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Gas Payment:</span>
                  <span className={gasPaid ? "text-green-400" : "text-yellow-400"}>
                    {gasPaid ? "Confirmed" : "Pending"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Machine ID:</span>
                  <span className="font-mono text-xs">
                    {userData?.machineId?.slice(-8) || "..."}
                  </span>
                </div>
              </div>

              {nodeData && (
                <div className="mb-4 pt-3 border-t border-border">
                  <h4 className="font-semibold text-ethereum mb-2 text-sm">
                    Node Information
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Node:</span>
                      <span className="text-right text-xs">{nodeData.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Required:</span>
                      <span className="text-ethereum font-semibold">
                        {nodeData.requiredEth} ETH
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Reward:</span>
                      <span className="text-green-400 font-semibold">
                        {nodeData.estimatedReward} ETH
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-border">
                <p className="text-xs text-muted-foreground">
                  Complete the gas fee payment to proceed to the countdown.
                  This page updates automatically.
                </p>
              </div>
            </div>

            <div className="text-center mt-4">
              <Button
                variant="outline"
                onClick={handleGoBack}
                size="sm"
              >
                Back to Find Nodes
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
