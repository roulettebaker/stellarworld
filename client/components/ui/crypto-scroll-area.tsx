import React, { useEffect, useRef, useState, useCallback } from 'react';
import { cn } from '@/lib/utils';

interface CryptoScrollAreaProps {
  children: React.ReactNode;
  className?: string;
  maxHeight?: string;
  showScrollbar?: boolean;
}

export function CryptoScrollArea({
  children,
  className,
  maxHeight = "400px",
  showScrollbar = true,
}: CryptoScrollAreaProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showScrollbarState, setShowScrollbarState] = useState(false);

  const updateScrollbar = useCallback(() => {
    const scrollArea = scrollAreaRef.current;
    const thumb = thumbRef.current;
    
    if (!scrollArea || !thumb || !showScrollbar) return;

    const { scrollTop, scrollHeight, clientHeight } = scrollArea;
    const isScrollable = scrollHeight > clientHeight;
    
    setShowScrollbarState(isScrollable);
    
    if (isScrollable) {
      const scrollPercentage = scrollTop / (scrollHeight - clientHeight);
      const thumbHeight = Math.max((clientHeight / scrollHeight) * clientHeight, 16);
      const thumbTop = scrollPercentage * (clientHeight - thumbHeight);
      
      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translateY(${thumbTop}px)`;
    }
  }, [showScrollbar]);

  const handleScroll = useCallback(() => {
    updateScrollbar();
  }, [updateScrollbar]);

  const handleThumbMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    
    const thumb = thumbRef.current;
    const scrollArea = scrollAreaRef.current;
    if (!thumb || !scrollArea) return;

    const startY = e.clientY;
    const startScrollTop = scrollArea.scrollTop;
    const scrollAreaHeight = scrollArea.clientHeight;
    const scrollContentHeight = scrollArea.scrollHeight;
    const maxScrollTop = scrollContentHeight - scrollAreaHeight;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaY = e.clientY - startY;
      const thumbHeight = thumb.offsetHeight;
      const maxThumbTop = scrollAreaHeight - thumbHeight;
      
      const scrollRatio = deltaY / maxThumbTop;
      const newScrollTop = Math.max(0, Math.min(maxScrollTop, startScrollTop + (scrollRatio * maxScrollTop)));
      
      scrollArea.scrollTop = newScrollTop;
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, []);

  useEffect(() => {
    const scrollArea = scrollAreaRef.current;
    if (!scrollArea) return;

    updateScrollbar();
    scrollArea.addEventListener('scroll', handleScroll, { passive: true });
    
    const resizeObserver = new ResizeObserver(updateScrollbar);
    resizeObserver.observe(scrollArea);

    return () => {
      scrollArea.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
    };
  }, [handleScroll, updateScrollbar]);

  return (
    <div 
      className={cn("relative", className)}
      style={{ maxHeight }}
    >
      {/* Scroll Area */}
      <div
        ref={scrollAreaRef}
        className="h-full overflow-auto scrollbar-hide pr-2"
        style={{ maxHeight }}
      >
        {children}
      </div>

      {/* Custom Scrollbar */}
      {showScrollbar && showScrollbarState && (
        <div className="absolute right-0 top-0 w-1.5 h-full">
          {/* Track */}
          <div className="w-full h-full bg-border/20 rounded-full" />
          
          {/* Thumb */}
          <div
            ref={thumbRef}
            className={cn(
              "absolute right-0 w-full rounded-full cursor-grab transition-all duration-150",
              "bg-gradient-to-b from-ethereum/50 to-crypto-purple/50",
              "hover:from-ethereum/70 hover:to-crypto-purple/70",
              "border border-ethereum/20",
              isDragging && "cursor-grabbing from-ethereum/80 to-crypto-purple/80"
            )}
            onMouseDown={handleThumbMouseDown}
            style={{
              minHeight: '16px',
              boxShadow: isDragging 
                ? '0 0 8px hsla(var(--ethereum), 0.4)' 
                : '0 0 4px hsla(var(--ethereum), 0.2)'
            }}
          />
        </div>
      )}
    </div>
  );
}

export default CryptoScrollArea;
