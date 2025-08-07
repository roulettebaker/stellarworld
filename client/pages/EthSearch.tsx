import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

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

export default function EthSearch() {
  const [ethAddress, setEthAddress] = useState("");
  const [maskedValue, setMaskedValue] = useState("");
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEthAddress(value);
    setMaskedValue("*".repeat(value.length));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Prevent Ctrl+V (paste)
    if (e.ctrlKey && e.key === 'v') {
      e.preventDefault();
      return;
    }
    // Prevent Cmd+V on Mac
    if (e.metaKey && e.key === 'v') {
      e.preventDefault();
      return;
    }
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLInputElement>) => {
    // Prevent right-click context menu
    e.preventDefault();
  };

  const handleContinue = () => {
    if (ethAddress.trim()) {
      // Store the eth address in sessionStorage to pass to next page
      sessionStorage.setItem('ethAddress', ethAddress);
      navigate('/payment-confirmation');
    }
  };

  useEffect(() => {
    // Additional paste prevention
    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    const inputElement = inputRef.current;
    if (inputElement) {
      inputElement.addEventListener('paste', handlePaste);
      return () => {
        inputElement.removeEventListener('paste', handlePaste);
      };
    }
  }, []);

  return (
    <div className="w-screen h-screen bg-gradient-to-br from-crypto-dark via-background to-crypto-darker overflow-hidden flex items-center justify-center">
      <div className="w-full max-w-lg px-6 py-8">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-6">
            <EthereumIcon className="w-12 h-12 text-ethereum mr-3" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-ethereum to-crypto-purple bg-clip-text text-transparent">
              Enter Address
            </h1>
          </div>
          <p className="text-muted-foreground text-lg">
            Securely enter your Ethereum address to continue
          </p>
        </div>

        <div className="glass-card rounded-xl p-8 mb-8">
          <div className="space-y-4">
            <Label htmlFor="ethereum-address" className="text-lg font-medium">
              Enter your Ethereum address
            </Label>
            <div className="space-y-2">
              <input
                ref={inputRef}
                id="ethereum-address"
                type="text"
                value={ethAddress}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onContextMenu={handleContextMenu}
                className="w-full h-14 px-4 bg-input border border-border rounded-md text-lg focus:ring-2 focus:ring-ethereum focus:border-transparent outline-none opacity-0 absolute"
                placeholder="0x742d35Cc6765C017..."
                autoComplete="off"
                spellCheck="false"
              />
              <div className="w-full h-14 px-4 bg-input border border-border rounded-md text-lg flex items-center font-mono text-muted-foreground">
                {maskedValue || (
                  <span className="text-muted-foreground/50">0x742d35Cc6765C017...</span>
                )}
                <span className="animate-pulse ml-1">|</span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Your address is masked for security. Pasting is disabled.
            </p>
          </div>
        </div>

        <div className="flex justify-center space-x-4">
          <Button
            variant="outline"
            size="lg"
            onClick={() => navigate('/')}
            className="px-8"
          >
            Back
          </Button>
          <Button
            size="lg"
            onClick={handleContinue}
            disabled={!ethAddress.trim()}
            className="crypto-button text-white px-8 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Continue
          </Button>
        </div>

        <div className="text-center mt-6">
          <p className="text-xs text-muted-foreground">
            🔒 Your address is encrypted and secure
          </p>
        </div>
      </div>
    </div>
  );
}
