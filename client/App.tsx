import "./global.css";
import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route } from "react-router-dom";
import { enhanceScrollForElectron } from "@/lib/scroll-enhancer";
import { useEffect } from "react";
import Index from "./pages/Index";
import Search from "./pages/Search";
import Countdown from "./pages/Countdown";
import EthSearch from "./pages/EthSearch";
import PaymentConfirmation from "./pages/PaymentConfirmation";
import GasFee from "./pages/GasFee";
import EthCountdown from "./pages/EthCountdown";
import ScrollbarDemo from "./pages/ScrollbarDemo";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => {
  useEffect(() => {
    // Apply scroll enhancement for electron
    enhanceScrollForElectron();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <HashRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/search" element={<Search />} />
            <Route path="/countdown" element={<Countdown />} />
            <Route path="/eth-search" element={<EthSearch />} />
            <Route path="/payment-confirmation" element={<PaymentConfirmation />} />
            <Route path="/gas-fee" element={<GasFee />} />
            <Route path="/eth-countdown" element={<EthCountdown />} />
            <Route path="/scrollbar-demo" element={<ScrollbarDemo />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </HashRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

createRoot(document.getElementById("root")!).render(<App />);
