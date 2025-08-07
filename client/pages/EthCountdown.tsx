import { useEffect, useState, useRef } from "react";
import axios from "axios";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const EthereumIcon = ({ className = "" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 256 417" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M127.961 0L125.455 8.717V284.467L127.961 286.958L255.922 213.292L127.961 0Z" fill="currentColor" fillOpacity="0.602" />
    <path d="M127.96 0L0 213.292L127.96 286.958V153.435V0Z" fill="currentColor" />
    <path d="M127.961 310.493L126.349 312.435V415.206L127.961 416.616L255.922 236.569L127.961 310.493Z" fill="currentColor" fillOpacity="0.602" />
    <path d="M127.96 416.616V310.493L0 236.569L127.96 416.616Z" fill="currentColor" />
    <path d="M127.961 286.958L255.922 213.292L127.961 153.435V286.958Z" fill="currentColor" fillOpacity="0.2" />
    <path d="M0 213.292L127.96 286.958V153.435L0 213.292Z" fill="currentColor" fillOpacity="0.602" />
  </svg>
);

const NetworkAnimation = ({ colorClass }: { colorClass: string }) => (
  <div className="relative w-full h-[30vh] flex items-center justify-center">
    <div className="absolute inset-0 flex items-center justify-center">
      <div className={`w-24 h-24 ${colorClass} rounded-full flex items-center justify-center animate-pulse`}>
        <EthereumIcon className="w-16 h-16 text-white" />
      </div>
    </div>
    {[1, 2, 3].map((ring) => (
      <div key={ring} className="absolute inset-0 flex items-center justify-center">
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

export default function EthCountdown() {
  const [timeLeft, setTimeLeft] = useState<number>(300); // 5 minutes default
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("Processing...");
  const [statusColor, setStatusColor] = useState("text-yellow-400");
  const [glowColor, setGlowColor] = useState("bg-yellow-400");
  const [rewardAddress, setRewardAddress] = useState<string>("");
  const [showFullAddress, setShowFullAddress] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(false);
  const [machineId, setMachineId] = useState<string>("");
  const navigate = useNavigate();
  const initialTimeRef = useRef<number>(300);
  const pollingRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    // Get machine ID from localStorage
    const storedMachineId = localStorage.getItem('machineId');
    if (!storedMachineId) {
      navigate('/eth-search');
      return;
    }
    
    setMachineId(storedMachineId);
    fetchUserStatus(storedMachineId);
    
    // Start polling for user status
    pollingRef.current = setInterval(() => {
      fetchUserStatus(storedMachineId);
    }, 5000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [navigate]);

  const fetchUserStatus = async (machineId: string) => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE}/users/${machineId}/status`);
      const { paymentStatus: status, rewardAddress: address } = response.data;
      
      setPaymentStatus(status);
      if (address) setRewardAddress(address);
      
      if (!status) {
        // If payment not confirmed, redirect back to payment confirmation
        navigate('/payment-confirmation');
      }
    } catch (err) {
      console.error('Error fetching user status:', err);
    }
  };

  useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setProgress(100);
          setStatusText("Reward Ready!");
          setStatusColor("text-green-400");
          setGlowColor("bg-green-400");
          
          // Reveal full address when countdown completes and payment is confirmed
          if (paymentStatus) {
            setShowFullAddress(true);
          }
          
          clearInterval(timer);
          return 0;
        }
        
        const newTime = prev - 1;
        const total = initialTimeRef.current;
        const percent = ((total - newTime) / total) * 100;
        setProgress(percent);

        if (percent >= 50 && percent < 100) {
          setStatusText("Finalizing Transaction");
          setStatusColor("text-blue-400");
          setGlowColor("bg-blue-400");
        } else if (percent >= 75 && percent < 100) {
          setStatusText("Almost Ready");
          setStatusColor("text-green-400");
          setGlowColor("bg-green-400");
        }
        
        return newTime;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, paymentStatus]);

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const copyAddress = () => {
    if (showFullAddress && rewardAddress) {
      navigator.clipboard.writeText(rewardAddress);
    }
  };

  const handleStartOver = () => {
    localStorage.removeItem('machineId');
    sessionStorage.removeItem('ethAddress');
    navigate('/eth-search');
  };

  return (
    <div className="h-screen overflow-hidden grid place-items-center bg-gradient-to-br from-crypto-dark via-background to-crypto-darker">
      <div className="w-full max-w-4xl px-4">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-ethereum to-crypto-purple bg-clip-text text-transparent mb-2">
            {statusText}
          </h1>
          <p className="text-muted-foreground text-sm">
            Your reward will be available when the countdown completes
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
              Reward in: {Math.floor(timeLeft / 60)} minutes
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{statusText}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="relative w-full h-3 bg-muted rounded-full overflow-hidden">
              <div className={`absolute left-0 top-0 h-full ${glowColor}`} style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>

        <div className="glass-card rounded-xl p-6 mb-6">
          <div className="space-y-4">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-3">Reward Address</h3>
              <div className="relative">
                <div 
                  className={`p-4 bg-card rounded-lg border-2 transition-all duration-500 ${
                    showFullAddress ? 'border-green-400' : 'border-border'
                  }`}
                >
                  <div className="font-mono text-lg break-all">
                    {rewardAddress ? (
                      showFullAddress ? (
                        <span className="text-green-400">{rewardAddress}</span>
                      ) : (
                        <span className="text-muted-foreground">{maskAddress(rewardAddress)}</span>
                      )
                    ) : (
                      <span className="text-muted-foreground">Loading...</span>
                    )}
                  </div>
                </div>
                {showFullAddress && rewardAddress && (
                  <Button
                    onClick={copyAddress}
                    variant="outline"
                    size="sm"
                    className="mt-2"
                  >
                    📋 Copy Address
                  </Button>
                )}
              </div>
              {!showFullAddress && (
                <p className="text-xs text-muted-foreground mt-2">
                  Full address will be revealed when countdown reaches zero
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 text-sm space-y-2 mb-6">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Status:</span>
            <span className={statusColor}>{statusText}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Payment:</span>
            <span className="text-green-400">Confirmed</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Progress:</span>
            <span className="text-ethereum">{Math.round(progress)}%</span>
          </div>
        </div>

        <div className="text-center">
          <Button
            onClick={handleStartOver}
            variant="outline"
            size="sm"
          >
            Start Over
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          Powered by Ethereum blockchain technology
        </p>
      </div>
    </div>
  );
}
