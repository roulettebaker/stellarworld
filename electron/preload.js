// Minimal preload script - don't block any APIs for Render backend to work
console.log("Preload script loaded");

// Only expose essential info
window.electronAPI = {
  isElectron: true,
  isPackaged: process.env.NODE_ENV === "production",
};

// Don't disable anything - keep all APIs available for Render backend
