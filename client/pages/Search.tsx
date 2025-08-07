import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { userDataManager } from "@/lib/user-data-manager";
import CustomScrollbar from "@/components/ui/custom-scrollbar";
import { getExternalApiBase } from "@/lib/api-utils";

interface NodeData {
  id: string;
  name: string;
  requiredEth: string;
  estimatedReward: string;
  validatorAddress: string;
  status: string;
  statusColor: string;
}

export default function Search() {
  const [ethAddress, setEthAddress] = useState("");
  const [maskedValue, setMaskedValue] = useState("");
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [nodeOptions, setNodeOptions] = useState<NodeData[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const navigate = useNavigate();
  const pollingRef = useRef<NodeJS.Timeout>();
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize user data when component mounts
  useEffect(() => {
    const initializeUser = async () => {
      try {
        console.log("🚀 Search page mounted - initializing user data...");
        await userDataManager.initializeUserData();
        console.log("✅ User data initialized successfully");
      } catch (error) {
        console.error("❌ Failed to initialize user data:", error);

        // Show user-friendly error and continue anyway
        // The user can still interact with the page and try to continue
        alert("Warning: Failed to initialize user data. You may continue but some features might not work correctly.");
      } finally {
        setIsInitializing(false);
      }
    };

    initializeUser();
  }, []);

  // Fetch node data - always use external API for nodes
  useEffect(() => {
    const fetchNodes = () => {
      const apiUrl = `${getExternalApiBase()}/nodes`;
      console.log("🌐 Fetching nodes from external API:", apiUrl);
      axios
        .get(apiUrl)
        .then((res) => {
          console.log("✅ Nodes loaded successfully:", res.data);
          setNodeOptions(res.data);
        })
        .catch((err) => {
          console.error("❌ Error loading node data:", err);
          console.error("API URL attempted:", apiUrl);
          // Show user-friendly error message
          alert("Failed to load node data. Please check your internet connection and try again.");
        });
    };

    fetchNodes();
    pollingRef.current = setInterval(fetchNodes, 10000);
    return () => clearInterval(pollingRef.current!);
  }, []);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEthAddress(value);
    setMaskedValue("*".repeat(value.length));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey && e.key === "v") {
      e.preventDefault();
      return;
    }
    if (e.metaKey && e.key === "v") {
      e.preventDefault();
      return;
    }
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLInputElement>) => {
    e.preventDefault();
  };

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    const inputElement = inputRef.current;
    if (inputElement) {
      inputElement.addEventListener("paste", handlePaste);
      return () => {
        inputElement.removeEventListener("paste", handlePaste);
      };
    }
  }, []);

  const handleContinue = async () => {
    if (selectedNode && ethAddress) {
      try {
        console.log("🔄 Updating user selection...");
        
        // Validate inputs
        if (!ethAddress || ethAddress.trim() === "" || ethAddress.length < 10) {
          alert("Error: Please enter a valid Ethereum address");
          return;
        }

        // Update user data with selection
        await userDataManager.updateUserSelection(ethAddress, selectedNode);
        
        console.log("✅ User selection updated successfully");

        // Store in session storage for component navigation
        sessionStorage.setItem("selectedNode", selectedNode);
        sessionStorage.setItem("ethAddress", ethAddress);
        
        // Navigate to payment confirmation
        navigate("/payment-confirmation");
      } catch (error) {
        console.error("❌ Error updating user selection:", error);
        
        // For development purposes, still show modal on error
        setShowModal(true);
      }
    }
  };

  const confirmTransaction = () => {
    setShowModal(false);
    navigate("/countdown?node=" + selectedNode);
  };

  // Show loading state while initializing
  if (isInitializing) {
    return (
      <div className="w-screen h-screen bg-gradient-to-br from-crypto-dark via-background to-crypto-darker overflow-hidden flex items-center justify-center">
        <div className="glass-card rounded-xl p-8 text-center">
          <div className="w-12 h-12 crypto-gradient rounded-full flex items-center justify-center mx-auto mb-4 animate-spin">
            <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="32" strokeDashoffset="32">
                <animate attributeName="stroke-dasharray" dur="2s" values="0 32;16 16;0 32;0 32" repeatCount="indefinite"/>
                <animate attributeName="stroke-dashoffset" dur="2s" values="0;-16;-32;-32" repeatCount="indefinite"/>
              </circle>
            </svg>
          </div>
          <h2 className="text-xl font-semibold mb-2">Initializing User Data</h2>
          <p className="text-muted-foreground">Setting up your session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen bg-gradient-to-br from-crypto-dark via-background to-crypto-darker overflow-hidden flex items-center justify-center">
      <div className="w-full h-full px-6 py-8 grid grid-rows-[auto_1fr_auto] overflow-y-auto scrollbar-hide">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-ethereum to-crypto-purple bg-clip-text text-transparent mb-4">
            Find Your Node
          </h1>
          <p className="text-muted-foreground text-lg">
            Select a validator node and enter your Ethereum address to start
            earning rewards
          </p>
        </div>

        <div className="max-w-2xl mx-auto w-full mb-6">
          <div className="glass-card rounded-xl p-6">
            <label className="block text-sm font-medium mb-3">
              Enter your Ethereum address
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                type="text"
                value={ethAddress}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onContextMenu={handleContextMenu}
                className="w-full h-14 px-4 bg-input border border-border rounded-md text-lg focus:ring-2 focus:ring-ethereum focus:border-transparent outline-none opacity-0 absolute z-10"
                placeholder="0x742d35Cc6765C017..."
                autoComplete="off"
                spellCheck="false"
              />
              <div className="w-full h-14 px-4 bg-input border border-border rounded-md text-lg flex items-center font-mono text-muted-foreground">
                {maskedValue || (
                  <span className="text-muted-foreground/50">
                    0x742d35Cc6765C017...
                  </span>
                )}
                <span className="animate-pulse ml-1">|</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              🔒 Your address is masked for security. Pasting is disabled.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-6">
          {nodeOptions.map((node) => (
            <Card
              key={node.id}
              className={
                "glass-card cursor-pointer transition-all duration-300 hover:scale-105 border-2 " +
                (selectedNode === node.id
                  ? "border-ethereum ethereum-glow"
                  : "border-border")
              }
              onClick={() => setSelectedNode(node.id)}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center">
                    <div className="w-10 h-10 crypto-gradient rounded-full flex items-center justify-center mr-3">
                      <svg
                        className="w-6 h-6 text-white"
                        viewBox="0 0 256 417"
                        fill="none"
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
                    </div>
                    <h3 className="text-xl font-semibold">{node.name}</h3>
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded text-white ${node.statusColor || "bg-gray-500"} opacity-90`}
                  >
                    {node.status}
                  </span>
                </div>
                <div className="space-y-3 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Required ETH:</span>
                    <span className="text-ethereum font-semibold">
                      {node.requiredEth} ETH
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Estimated Reward:
                    </span>
                    <span className="text-green-400 font-semibold">
                      {node.estimatedReward} ETH
                    </span>
                  </div>
                </div>
                <div className="bg-card/50 rounded-lg p-3">
                  <div className="flex justify-between text-xs mb-1 text-muted-foreground">
                    <span>Validator Address:</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        copyToClipboard(node.validatorAddress);
                      }}
                      className="p-1 hover:bg-accent rounded"
                    >
                      📋
                    </button>
                  </div>
                  <code className="text-xs text-ethereum break-all">
                    {node.validatorAddress}
                  </code>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="text-center">
          <Button
            size="lg"
            onClick={handleContinue}
            disabled={!selectedNode || !ethAddress}
            className="crypto-button text-white text-lg px-12 py-6 rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Continue
          </Button>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass-card rounded-2xl p-8 max-w-md mx-4">
            <div className="text-center">
              <div className="w-20 h-20 crypto-gradient rounded-full flex items-center justify-center mx-auto mb-6">
                <svg
                  className="w-12 h-12 text-white"
                  viewBox="0 0 256 417"
                  fill="none"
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
              </div>
              <h2 className="text-2xl font-bold mb-4">
                Confirm Your Transaction
              </h2>
              <p className="text-muted-foreground mb-8">
                Have you definitely sent the required validator ETH?
              </p>
              <div className="flex gap-4">
                <Button
                  variant="outline"
                  onClick={() => setShowModal(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={confirmTransaction}
                  className="crypto-button text-white flex-1"
                >
                  Yes, Confirm
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
