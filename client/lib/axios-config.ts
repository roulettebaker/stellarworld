import axios from 'axios';

// Configure axios for Electron compatibility
const setupAxios = () => {
  // Check if running in Electron
  const isElectron = window.location.protocol === 'file:';
  
  if (isElectron) {
    // Set base URL for Electron
    axios.defaults.baseURL = 'http://localhost:5000';
  }

  // Add request interceptor to handle API calls in Electron
  axios.interceptors.request.use((config) => {
    if (isElectron && config.url && config.url.startsWith('/api/')) {
      config.url = 'http://localhost:5000' + config.url;
    }
    return config;
  });
};

// Auto-setup when imported
setupAxios();

export default axios;
