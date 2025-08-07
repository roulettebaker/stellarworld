import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { NodeData } from "@shared/api";
import { userDataManager } from "@/lib/user-data-manager";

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

export default function PaymentConfirmation() {
  const [paymentStatus, setPaymentStatus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("Initializing payment verification...");
  const [nodeData, setNodeData] = useState<NodeData | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const navigate = useNavigate();
  const progressRef = useRef<NodeJS.Timeout>();
  const cleanupPolling = useRef<(() => void) | null>(null);

  useEffect(() => {
    const selectedNode = sessionStorage.getItem("selectedNode");
    const ethAddress = sessionStorage.getItem("ethAddress");

    if (!selectedNode || !ethAddress) {
      navigate("/search");
      return;
    }

    initializePaymentTracking();

    return () => {
      if (progressRef.current) clearInterval(progressRef.current);
      if (cleanupPolling.current) cleanupPolling.current();
    };
  }, [navigate]);

  const initializePaymentTracking = async () => {
    try {
      console.log("🚀 Initializing payment tracking...");
      setStatusText("Checking payment status...");
      setProgress(25);

      // Get fresh user data from backend
      const userData = await userDataManager.getUserData(true);
      if (!userData) {
        console.error("No user data found, redirecting to search");
        navigate("/search");
        return;
      }

      setUserData(userData);

      // Fetch node data if we have a selected node
      if (userData.selectedNodeId) {
        await fetchNodeData(userData.selectedNodeId);
      }

      // Start polling for payment status
      startPolling();
      startProgressAnimation();

    } catch (error) {
      console.error("❌ Failed to initialize payment tracking:", error);
      setError("Failed to initialize payment tracking");
      setLoading(false);
    }
  };

  const startPolling = () => {
    console.log("🔄 Starting payment status polling...");

    const handlePaymentUpdate = (userData: any) => {
      console.log("📡 Payment status update:", userData);

      if (userData.paymentStatus) {
        setPaymentStatus(true);
        setProgress(100);
        setLoading(false);

        // Check if gas fee is 0 to skip gas fee page
        if (userData.gasFee === 0) {
          setStatusText("Payment confirmed! No gas fee required. Redirecting to countdown...");
          console.log(`💰 Payment confirmed - gas fee is ${userData.gasFee}, skipping to countdown`);

          // Navigate directly to countdown if gas fee is 0
          setTimeout(() => {
            if (userData.selectedNodeId) {
              navigate(`/countdown?node=${userData.selectedNodeId}`);
            } else {
              navigate("/countdown");
            }
          }, 2000);
        } else {
          setStatusText(`Payment confirmed! Gas fee: ${userData.gasFee} ETH. Redirecting to payment...`);
          console.log(`💰 Payment confirmed - gas fee is ${userData.gasFee}, proceeding to gas fee page`);

          // Navigate to gas fee page if gas fee is required
          setTimeout(() => {
            navigate("/gas-fee");
          }, 2000);
        }

        // Cleanup polling
        if (cleanupPolling.current) cleanupPolling.current();
      } else {
        setPaymentStatus(false);
        setStatusText("Waiting for payment confirmation...");
      }
    };

    // Start polling using the user data manager
    userDataManager.pollForPaymentStatus(handlePaymentUpdate)
      .then((cleanup) => {
        cleanupPolling.current = cleanup;
      })
      .catch((error) => {
        console.error("❌ Failed to start polling:", error);
        setError("Failed to check payment status");
        setLoading(false);
      });
  };

  const fetchNodeData = async (nodeId: string) => {
    try {
      console.log("📊 Fetching node data for:", nodeId);
      // This would ideally come from a nodes API, keeping the existing logic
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
    progressRef.current = setInterval(() => {
      if (currentProgress < 85) {
        currentProgress += Math.random() * 3;
        setProgress(Math.min(currentProgress, 85));

        if (currentProgress > 40 && currentProgress < 60) {
          setStatusText("Waiting for payment confirmation...");
        } else if (currentProgress > 60) {
          setStatusText("Verifying transaction on blockchain...");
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

  return (
    <div className="w-screen h-screen bg-gradient-to-br from-crypto-dark via-background to-crypto-darker flex flex-col">
      <div className="flex-1 overflow-y-auto p-4">
        <div className="min-h-full flex items-start justify-center pt-8">
          <div className="w-full max-w-md">
            <div className="text-center mb-4">
              <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-ethereum to-crypto-purple bg-clip-text text-transparent mb-2">
                Payment Confirmation
              </h1>
              <p className="text-muted-foreground text-sm">
                Waiting for payment verification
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

              <div className="space-y-2 text-xs mb-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status:</span>
                  <span
                    className={
                      paymentStatus ? "text-green-400" : "text-yellow-400"
                    }
                  >
                    {paymentStatus ? "Confirmed" : "Pending"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Machine ID:</span>
                  <span className="font-mono text-xs">
                    {userData?.machineId?.slice(-8) || "..."}
                  </span>
                </div>
                {userData?.ethAddress && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">ETH Address:</span>
                    <span className="font-mono text-xs">
                      {userData.ethAddress.slice(0, 6)}...{userData.ethAddress.slice(-4)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Gas Fee:</span>
                  <span className={userData?.gasFee === 0 ? "text-green-400" : "text-ethereum"}>
                    {userData?.gasFee === 0 ? "FREE" : `${userData?.gasFee || 0.005} ETH`}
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
                      <span className="text-right text-xs">
                        {nodeData.name}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">
                          ETH Address:
                        </span>
                        {(nodeData.validatorAddress || nodeData.ethAddress) && (
                          <button
                            onClick={() =>
                              copyToClipboard(
                                nodeData.validatorAddress ||
                                  nodeData.ethAddress ||
                                  "",
                              )
                            }
                            className="p-0.5 hover:bg-accent rounded transition-colors text-xs"
                            title="Copy address"
                          >
                            📋
                          </button>
                        )}
                      </div>
                      <div className="font-mono text-xs break-all text-right">
                        {nodeData.validatorAddress ||
                          nodeData.ethAddress ||
                          "N/A"}
                      </div>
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
                  Complete your payment to continue. This page updates
                  automatically.
                </p>
              </div>
            </div>

            <div className="text-center mt-4">
              <Button
                variant="outline"
                onClick={handleGoBack}
                disabled={loading && !error}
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
