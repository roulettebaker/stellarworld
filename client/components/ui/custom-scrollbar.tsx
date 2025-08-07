import React, { useEffect, useRef, useState, useCallback } from 'react';
import { cn } from '@/lib/utils';

interface CustomScrollbarProps {
  children: React.ReactNode;
  className?: string;
  scrollAreaClassName?: string;
  height?: string;
  maxHeight?: string;
}

export function CustomScrollbar({
  children,
  className,
  scrollAreaClassName,
  height = "100%",
  maxHeight,
}: CustomScrollbarProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const scrollbarRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [scrollRatio, setScrollRatio] = useState(0);
  const [showScrollbar, setShowScrollbar] = useState(false);

  const updateScrollbar = useCallback(() => {
    const scrollArea = scrollAreaRef.current;
    const thumb = thumbRef.current;
    
    if (!scrollArea || !thumb) return;

    const { scrollTop, scrollHeight, clientHeight } = scrollArea;
    const isScrollable = scrollHeight > clientHeight;
    
    setShowScrollbar(isScrollable);
    
    if (isScrollable) {
      const scrollPercentage = scrollTop / (scrollHeight - clientHeight);
      const thumbHeight = Math.max((clientHeight / scrollHeight) * clientHeight, 20);
      const thumbTop = scrollPercentage * (clientHeight - thumbHeight);
      
      setScrollRatio(scrollPercentage);
      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translateY(${thumbTop}px)`;
    }
  }, []);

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
      const scrollbarHeight = scrollAreaHeight;
      const thumbHeight = thumb.offsetHeight;
      const maxThumbTop = scrollbarHeight - thumbHeight;
      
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

  const handleTrackClick = useCallback((e: React.MouseEvent) => {
    const scrollArea = scrollAreaRef.current;
    const track = e.currentTarget as HTMLDivElement;
    if (!scrollArea || !track) return;

    const rect = track.getBoundingClientRect();
    const clickY = e.clientY - rect.top;
    const trackHeight = rect.height;
    const scrollPercentage = clickY / trackHeight;
    
    const maxScrollTop = scrollArea.scrollHeight - scrollArea.clientHeight;
    scrollArea.scrollTop = scrollPercentage * maxScrollTop;
  }, []);

  useEffect(() => {
    const scrollArea = scrollAreaRef.current;
    if (!scrollArea) return;

    updateScrollbar();
    scrollArea.addEventListener('scroll', handleScroll, { passive: true });
    
    // Update scrollbar on content changes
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
      style={{ height, maxHeight }}
    >
      {/* Scroll Area */}
      <div
        ref={scrollAreaRef}
        className={cn(
          "h-full overflow-auto pr-3",
          scrollAreaClassName
        )}
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        <style jsx>{`
          div::-webkit-scrollbar {
            display: none;
          }
        `}</style>
        {children}
      </div>

      {/* Custom Scrollbar Track */}
      {showScrollbar && (
        <div
          ref={scrollbarRef}
          className="absolute right-0 top-0 w-2 h-full cursor-pointer z-10"
          onClick={handleTrackClick}
        >
          {/* Track */}
          <div className="w-full h-full bg-gradient-to-b from-border/20 to-border/40 rounded-full backdrop-blur-sm" />
          
          {/* Thumb */}
          <div
            ref={thumbRef}
            className={cn(
              "absolute right-0 w-full rounded-full cursor-grab transition-all duration-150",
              "bg-gradient-to-b from-ethereum/60 to-crypto-purple/60",
              "hover:from-ethereum/80 hover:to-crypto-purple/80",
              "border border-ethereum/30 shadow-lg",
              isDragging && "cursor-grabbing from-ethereum to-crypto-purple shadow-xl"
            )}
            onMouseDown={handleThumbMouseDown}
            style={{
              minHeight: '20px',
              boxShadow: isDragging 
                ? '0 0 20px hsla(var(--ethereum), 0.5)' 
                : '0 0 10px hsla(var(--ethereum), 0.3)'
            }}
          >
            {/* Thumb Highlight */}
            <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent rounded-full" />
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomScrollbar;
