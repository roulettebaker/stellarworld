// Utility to determine which API to use based on environment
export const getApiBase = () => {
  // Multiple ways to detect electron environment
  const isElectron = !!(window as any).electronAPI ||
                     !!(window as any).require ||
                     !!(window as any).process?.type ||
                     navigator.userAgent.toLowerCase().includes('electron') ||
                     !!(window as any).__dirname;

  // Check if we're in production build
  const isProduction = process.env.NODE_ENV === 'production';

  // Check if we're running on localhost (development)
  const isDevelopment = window.location.hostname === 'localhost' ||
                       window.location.hostname === '127.0.0.1';

  // Use external API for electron, production, or when not on localhost
  if (isElectron || isProduction || !isDevelopment) {
    return "https://ethnode-backend.onrender.com";
  }

  return "/api";
};

export const getExternalApiBase = () => "https://ethnode-backend.onrender.com";
