// Simple scroll enhancement for electron builds
export const enhanceScrollForElectron = () => {
  // Detect if we're in electron
  const isElectron = !!(window as any).electronAPI || 
                     !!(window as any).require || 
                     navigator.userAgent.toLowerCase().includes('electron');
  
  if (!isElectron) return;
  
  console.log('🔄 Enhancing scroll for electron environment');
  
  // Add custom scrollbar styles for electron
  const style = document.createElement('style');
  style.textContent = `
    /* Custom scrollbar for electron */
    ::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }
    
    ::-webkit-scrollbar-track {
      background: linear-gradient(
        to bottom,
        hsla(var(--border), 0.1) 0%,
        hsla(var(--border), 0.3) 50%,
        hsla(var(--border), 0.1) 100%
      );
      border-radius: 4px;
    }
    
    ::-webkit-scrollbar-thumb {
      background: linear-gradient(
        to bottom,
        hsla(var(--ethereum), 0.6) 0%,
        hsla(var(--crypto-purple), 0.6) 100%
      );
      border-radius: 4px;
      box-shadow: 
        0 0 4px hsla(var(--ethereum), 0.3),
        inset 0 1px 0 hsla(255, 255%, 100%, 0.2);
    }
    
    ::-webkit-scrollbar-thumb:hover {
      background: linear-gradient(
        to bottom,
        hsla(var(--ethereum), 0.8) 0%,
        hsla(var(--crypto-purple), 0.8) 100%
      );
      box-shadow: 
        0 0 8px hsla(var(--ethereum), 0.4),
        inset 0 1px 0 hsla(255, 255%, 100%, 0.3);
    }
    
    ::-webkit-scrollbar-thumb:active {
      background: linear-gradient(
        to bottom,
        hsl(var(--ethereum)) 0%,
        hsl(var(--crypto-purple)) 100%
      );
      box-shadow: 
        0 0 12px hsla(var(--ethereum), 0.6),
        inset 0 1px 0 hsla(255, 255%, 100%, 0.4);
    }
    
    /* Make sure overflow areas show the custom scrollbar */
    .electron-scroll {
      scrollbar-width: thin;
      scrollbar-color: hsla(var(--ethereum), 0.6) hsla(var(--border), 0.2);
    }
  `;
  
  document.head.appendChild(style);
  
  // Add electron-scroll class to scrollable elements
  const scrollableElements = document.querySelectorAll('[class*="overflow-"]');
  scrollableElements.forEach(element => {
    element.classList.add('electron-scroll');
  });
  
  // Observer to add the class to new scrollable elements
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const element = node as Element;
          if (element.className && element.className.includes('overflow-')) {
            element.classList.add('electron-scroll');
          }
          // Also check children
          const children = element.querySelectorAll('[class*="overflow-"]');
          children.forEach(child => child.classList.add('electron-scroll'));
        }
      });
    });
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  
  console.log('✅ Electron scroll enhancement applied');
};
