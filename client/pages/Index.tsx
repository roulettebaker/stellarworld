import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import CryptoPageLayout from "@/components/ui/crypto-page-layout";

const EthereumIcon = ({ className = "" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 256 417"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="Ethereum Logo"
  >
    <defs>
      <linearGradient id="eth-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.8" />
        <stop offset="50%" stopColor="currentColor" stopOpacity="1" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0.6" />
      </linearGradient>
    </defs>
    <g>
      {/* Main diamond shape - optimized paths */}
      <path
        d="M128 0L256 213L128 287V154V0Z"
        fill="url(#eth-gradient)"
        fillOpacity="0.6"
      />
      <path d="M128 0L0 213L128 287V154V0Z" fill="currentColor" />
      <path
        d="M128 310L256 237L128 417V310Z"
        fill="url(#eth-gradient)"
        fillOpacity="0.6"
      />
      <path d="M128 417V310L0 237L128 417Z" fill="currentColor" />
      <path
        d="M128 287L256 213L128 154V287Z"
        fill="currentColor"
        fillOpacity="0.2"
      />
      <path
        d="M0 213L128 287V154L0 213Z"
        fill="currentColor"
        fillOpacity="0.6"
      />
    </g>
  </svg>
);

const NetworkVisualization = () => (
  <div className="relative w-full aspect-square max-w-[300px] mx-auto">
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="w-20 h-20 rounded-full crypto-gradient ethereum-glow flex items-center justify-center">
        <EthereumIcon className="w-12 h-12 text-white" />
      </div>
      {[...Array(8)].map((_, i) => (
        <div
          key={i}
          className="absolute w-8 h-8 bg-card border border-border rounded-full animate-pulse"
          style={{
            transform: `rotate(${i * 45}deg) translateY(-80px) rotate(-${i * 45}deg)`,
            animationDelay: `${i * 0.2}s`,
          }}
        >
          <div className="w-full h-full rounded-full bg-ethereum/20"></div>
        </div>
      ))}
    </div>
    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 200 200">
      {[...Array(8)].map((_, i) => (
        <line
          key={i}
          x1="100"
          y1="100"
          x2={100 + 60 * Math.cos((i * 45 * Math.PI) / 180)}
          y2={100 + 60 * Math.sin((i * 45 * Math.PI) / 180)}
          stroke="hsl(var(--ethereum))"
          strokeWidth="1"
          opacity="0.3"
          className="animate-pulse"
          style={{ animationDelay: `${i * 0.1}s` }}
        />
      ))}
    </svg>
  </div>
);

export default function Index() {
  return (
    <CryptoPageLayout contentClassName="flex items-center justify-center">
      <div className="w-full max-w-6xl px-6 py-6">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-6">
            <EthereumIcon className="w-12 h-12 text-ethereum mr-4" />
            <h1 className="text-5xl font-bold bg-gradient-to-r from-ethereum to-crypto-purple bg-clip-text text-transparent">
              Ethereum Node Searcher
            </h1>
          </div>

          <h2 className="text-2xl font-semibold text-foreground mb-4">
            How It Works
          </h2>

          <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Connect to Ethereum validator nodes and participate in the network's
            consensus mechanism. Our platform helps you find available validator
            nodes, deposit the required ETH stake, and earn rewards for securing
            the blockchain network through proof-of-stake validation.
          </p>
        </div>

        <div className="flex justify-center mb-12">
          <div className="glass-card rounded-2xl p-8 max-w-md">
            <NetworkVisualization />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <div className="glass-card rounded-xl p-6 text-center">
            <div className="w-16 h-16 crypto-gradient rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-2">Find Nodes</h3>
            <p className="text-muted-foreground">
              Discover available validator nodes with optimal rewards and
              reliable performance
            </p>
          </div>

          <div className="glass-card rounded-xl p-6 text-center">
            <div className="w-16 h-16 crypto-gradient rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-2">Secure Staking</h3>
            <p className="text-muted-foreground">
              Stake your ETH securely with validated nodes and trusted validator
              addresses
            </p>
          </div>

          <div className="glass-card rounded-xl p-6 text-center">
            <div className="w-16 h-16 crypto-gradient rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-2">Earn Rewards</h3>
            <p className="text-muted-foreground">
              Receive validator rewards for participating in Ethereum's
              proof-of-stake consensus
            </p>
          </div>
        </div>

        <div className="text-center">
          <Link to="/search">
            <Button
              size="lg"
              className="crypto-button text-white text-lg px-12 py-6 rounded-xl font-semibold group"
            >
              <svg
                className="w-6 h-6 mr-3 group-hover:animate-pulse"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              🔍 Search Available Nodes
            </Button>
          </Link>
          <p className="text-sm text-muted-foreground mt-4">
            Start earning rewards by participating in Ethereum validation
          </p>
        </div>
      </div>
    </CryptoPageLayout>
  );
}
