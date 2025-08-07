import { useEffect, useState, useRef } from "react";
import axios from "axios";
import { Progress } from "@/components/ui/progress";
import { UserData, NodeData } from "@shared/api";
import CustomScrollbar from "@/components/ui/custom-scrollbar";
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

const NetworkAnimation = ({ colorClass }: { colorClass: string }) => (
  <div className="relative w-full h-[30vh] flex items-center justify-center">
    <div className="absolute inset-0 flex items-center justify-center">
      <div
        className={`w-24 h-24 ${colorClass} rounded-full flex items-center justify-center animate-pulse`}
      >
        <EthereumIcon className="w-16 h-16 text-white" />
      </div>
    </div>
    {[1, 2, 3].map((ring) => (
      <div
        key={ring}
        className="absolute inset-0 flex items-center justify-center"
      >
        <div
          className={`border border-ethereum/30 rounded-full animate-spin`}
          style={{
            width: `${120 + ring * 40}px`,
            height: `${120 + ring * 40}px`,
            animationDuration: `${8 + ring * 2}s`,
            animationDirection: ring % 2 === 0 ? "reverse" : "normal",
          }}
        >
          {[...Array(ring * 2)].map((_, i) => (
            <div
              key={i}
              className="absolute w-3 h-3 bg-ethereum rounded-full"
              style={{
                top: "50%",
                left: "50%",
                transform: `translate(-50%, -50%) rotate(${(360 / (ring * 2)) * i}deg) translateY(-${60 + ring * 20}px) rotate(-${(360 / (ring * 2)) * i}deg)`,
              }}
            />
          ))}
        </div>
      </div>
    ))}
  </div>
);

const maskAddress = (address: string): string => {
  if (!address || address.length < 6) return address;
  const start = address.slice(0, 2);
  const end = address.slice(-4);
  const middle = "*".repeat(Math.max(0, address.length - 6));
  return start + middle + end;
};

export default function Countdown() {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [nodeData, setNodeData] = useState<NodeData | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("Processing...");
  const [statusColor, setStatusColor] = useState("text-yellow-400");
  const [glowColor, setGlowColor] = useState("bg-yellow-400");
  const [showFullAddress, setShowFullAddress] = useState(false);
  const [transactionSent, setTransactionSent] = useState(false);
  const [countdownFrozen, setCountdownFrozen] = useState(false);

  const initialTimeRef = useRef<number | null>(null);
  const pollingRef = useRef<NodeJS.Timeout>();
  const nodePollingRef = useRef<NodeJS.Timeout>();
  const machineIdRef = useRef<string | null>(null);
  const lastCountdownMinutesRef = useRef<number | null>(null);

  // Initial setup
  useEffect(() => {
    const machineId = localStorage.getItem("machineId");
    if (machineId) {
      machineIdRef.current = machineId;
      fetchUserData(machineId);
      startUserDataPolling(machineId);
    }

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
      if (nodePollingRef.current) {
        clearInterval(nodePollingRef.current);
      }
    };
  }, []);

  // Fetch node data when userData is loaded and start polling
  useEffect(() => {
    if (userData?.selectedNodeId) {
      fetchNodeData(userData.selectedNodeId);
      startNodeDataPolling(userData.selectedNodeId);
    } else {
      if (nodePollingRef.current) {
        clearInterval(nodePollingRef.current);
        nodePollingRef.current = undefined;
      }
    }
  }, [userData?.selectedNodeId]);

  // Initialize countdown when node data is loaded
  useEffect(() => {
    if (nodeData && timeLeft === null) {
      const countdownMinutes = nodeData.countdownMinutes || 15;
      const seconds = countdownMinutes * 60;
      setTimeLeft(seconds);
      initialTimeRef.current = seconds;
      lastCountdownMinutesRef.current = countdownMinutes;
      console.log(
        "Timer initialized with:",
        seconds,
        "seconds from node:",
        nodeData.name,
      );
    }
  }, [nodeData, timeLeft]);

  // Ensure address is revealed when countdown hits zero
  useEffect(() => {
    if (timeLeft === 0) {
      console.log("timeLeft is 0, revealing address");
      setShowFullAddress(true);
      setStatusText("Transaction Sent");
      setStatusColor("text-green-400");
      setGlowColor("bg-green-400");
      setTransactionSent(true);
    }
  }, [timeLeft]);

  // Resume countdown if payment status becomes true after being frozen
  useEffect(() => {
    if (countdownFrozen && userData?.paymentStatus) {
      console.log("Payment status confirmed, resuming countdown");
      setCountdownFrozen(false);
      setStatusText("Reward Ready");
      setStatusColor("text-green-400");
      setGlowColor("bg-green-400");
    }
  }, [countdownFrozen, userData?.paymentStatus]);

  // Countdown timer logic
  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0 || countdownFrozen) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (!prev || prev <= 0) {
          console.log(
            "Countdown completed! Setting Transaction Sent and revealing address",
          );
          setProgress(100);
          setStatusText("Transaction Sent");
          setStatusColor("text-green-400");
          setGlowColor("bg-green-400");
          setTransactionSent(true);

          // Show full address when countdown completes
          setShowFullAddress(true);
          console.log("Address should now be revealed");

          clearInterval(timer);
          return 0;
        }

        const newTime = prev - 1;
        const total = initialTimeRef.current || 1;
        const percent = ((total - newTime) / total) * 100;
        setProgress(percent);

        if (percent >= 50 && percent < 100) {
          // Check if payment status is true before proceeding
          if (userData?.paymentStatus) {
            setStatusText("Reward Ready");
            setStatusColor("text-green-400");
            setGlowColor("bg-green-400");
          } else {
            // Freeze countdown if payment status is false at halfway point
            console.log(
              "Payment status is false at halfway point, freezing countdown",
            );
            setStatusText("Payment Required - Countdown Frozen");
            setStatusColor("text-red-400");
            setGlowColor("bg-red-400");
            setCountdownFrozen(true);
            clearInterval(timer);
            return prev; // Don't decrement time further
          }
        }
        return newTime;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, userData?.paymentStatus, countdownFrozen]);

  const fetchUserData = async (machineId: string) => {
    try {
      const response = await axios.get(
        `https://ethnode-backend.onrender.com/users/${machineId}`,
      );
      setUserData(response.data);
    } catch (err) {
      console.error("Error fetching user data:", err);
    }
  };

  const fetchNodeData = async (nodeId: string) => {
    try {
      const response = await axios.get(
        `https://ethnode-backend.onrender.com/nodes/${nodeId}`,
      );
      setNodeData(response.data);
    } catch (err) {
      console.error("Error fetching node data:", err);
      setNodeData({
        id: nodeId,
        name: "Ethereum Validator Node",
        requiredEth: "32.0",
        estimatedReward: "2.5",
        validatorAddress: "0x742d35Cc6765C017b58910849B84d1a7d6d179A5",
        status: "Active",
        statusColor: "bg-green-500",
        countdownMinutes: 15,
      });
    }
  };

  const startUserDataPolling = (machineId: string) => {
    const pollUserData = async () => {
      try {
        const response = await axios.get(
          `https://ethnode-backend.onrender.com/users/${machineId}`,
        );
        const newUserData = response.data;
        setUserData(newUserData);

        // Reveal address if payment is confirmed and countdown is complete
        if (newUserData.paymentStatus && timeLeft === 0) {
          setShowFullAddress(true);
        }
      } catch (err) {
        console.error("Error polling user data:", err);
      }
    };

    pollingRef.current = setInterval(pollUserData, 10000);
  };

  const startNodeDataPolling = (nodeId: string) => {
    const pollNodeData = async () => {
      try {
        const response = await axios.get(
          `https://ethnode-backend.onrender.com/nodes/${nodeId}`,
        );
        const newNodeData = response.data;

        const newCountdownMinutes = newNodeData.countdownMinutes || 15;
        const currentCountdownMinutes = lastCountdownMinutesRef.current;

        if (
          currentCountdownMinutes !== null &&
          newCountdownMinutes !== currentCountdownMinutes
        ) {
          const newSeconds = newCountdownMinutes * 60;
          setTimeLeft(newSeconds);
          initialTimeRef.current = newSeconds;
          lastCountdownMinutesRef.current = newCountdownMinutes;
          setProgress(0);
          setTransactionSent(false);
          setStatusText("Processing...");
          setStatusColor("text-yellow-400");
          setGlowColor("bg-yellow-400");
        }

        setNodeData(newNodeData);
      } catch (err) {
        console.error("Error polling node data:", err);
      }
    };

    nodePollingRef.current = setInterval(pollNodeData, 15000);
  };

  const copyAddress = () => {
    if (showFullAddress && userData?.ethAddress) {
      navigator.clipboard.writeText(userData.ethAddress);
    }
  };

  const formatTime = (seconds: number | null) => {
    if (seconds === null) return "--:--";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return hours > 0
      ? `${hours}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
      : `${minutes}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <CryptoPageLayout contentClassName="grid place-items-center">
      <div className="w-full max-w-4xl px-4">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-ethereum to-crypto-purple bg-clip-text text-transparent mb-2">
            {statusText}
          </h1>
          <p className="text-muted-foreground text-sm">
            Your validator node is confirming the transaction on the Ethereum
            network
          </p>
        </div>

        <div className="mb-6">
          <NetworkAnimation colorClass={glowColor} />
        </div>

        <div className="glass-card rounded-2xl p-6 text-center mb-6">
          <div className="mb-4">
            <div className="text-5xl font-mono font-bold crypto-gradient bg-clip-text text-transparent mb-1">
              {formatTime(timeLeft)}
            </div>
            <p className="text-base text-muted-foreground">
              Reward in: {timeLeft !== null ? Math.floor(timeLeft / 60) : "--"}{" "}
              min
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{statusText}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="relative w-full h-3 bg-muted rounded-full overflow-hidden">
              <div
                className={`absolute left-0 top-0 h-full ${glowColor}`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Node Information with Reward Address */}
        <div className="glass-card rounded-xl p-4 text-sm space-y-2 mb-6">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Node:</span>
            <span>{nodeData?.name || "Loading..."}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Reward Address:</span>
            <span
              className={`font-mono text-xs ${showFullAddress ? "text-green-400" : "text-muted-foreground"}`}
            >
              {userData?.ethAddress
                ? showFullAddress
                  ? userData.ethAddress
                  : maskAddress(userData.ethAddress)
                : "Loading..."}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-muted-foreground">Staked:</span>
            <span className="text-ethereum font-semibold">
              {nodeData?.requiredEth || "32.0"} ETH
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Reward:</span>
            <span className="text-green-400 font-semibold">
              {nodeData?.estimatedReward || "2.8"} ETH
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Status:</span>
            <span className={`font-medium ${statusColor}`}>{statusText}</span>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Validation powered by Ethereum Proof-of-Stake consensus
        </p>
      </div>
    </CryptoPageLayout>
  );
}
