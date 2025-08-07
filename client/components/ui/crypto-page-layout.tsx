import React from 'react';
import { cn } from '@/lib/utils';
import CustomScrollbar from '@/components/ui/custom-scrollbar';

interface CryptoPageLayoutProps {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  showScrollbar?: boolean;
  maxHeight?: string;
}

export function CryptoPageLayout({
  children,
  className,
  contentClassName,
  showScrollbar = true,
  maxHeight = "100vh"
}: CryptoPageLayoutProps) {
  const defaultBg = "bg-gradient-to-br from-crypto-dark via-background to-crypto-darker";
  
  if (!showScrollbar) {
    return (
      <div className={cn("w-screen h-screen", defaultBg, className)}>
        <div className={cn("w-full h-full", contentClassName)}>
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("w-screen h-screen", defaultBg, className)}>
      <CustomScrollbar 
        className="w-full h-full"
        height={maxHeight}
      >
        <div className={cn("w-full min-h-full", contentClassName)}>
          {children}
        </div>
      </CustomScrollbar>
    </div>
  );
}

export default CryptoPageLayout;
