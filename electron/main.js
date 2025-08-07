const { app, BrowserWindow, screen, dialog, Menu, shell } = require("electron");
const path = require("path");

let mainWindow;

// CRITICAL: Disable web security to allow Render API calls in packaged exe
app.commandLine.appendSwitch("--disable-web-security");
app.commandLine.appendSwitch("--disable-features=VizDisplayCompositor");
app.commandLine.appendSwitch("--allow-running-insecure-content");
app.commandLine.appendSwitch("--disable-background-timer-throttling");
app.commandLine.appendSwitch("--disable-backgrounding-occluded-windows");
app.commandLine.appendSwitch("--disable-renderer-backgrounding");

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    show: false,
    width: Math.min(1280, width),
    height: Math.min(800, height),
    autoHideMenuBar: true,
    frame: true,
    resizable: true,
    minimizable: true,
    maximizable: true,
    webPreferences: {
      // CRITICAL: These settings allow Render API to work in packaged exe
      contextIsolation: false, // Set to false for API compatibility
      nodeIntegration: true, // Enable for full API access
      nodeIntegrationInWorker: false,
      nodeIntegrationInSubFrames: false,

      // CRITICAL: Disable sandboxing to allow external API calls
      sandbox: false,

      // CRITICAL: Disable webSecurity to allow Render backend calls
      webSecurity: false,

      // Allow all external resources
      experimentalFeatures: false,
      plugins: false,

      // Allow dev tools in development only
      devTools: !app.isPackaged,

      // Remove preload script to avoid conflicts
      // preload: path.join(__dirname, 'preload.js')
    },
  });

  // Remove menu in production
  if (app.isPackaged) {
    Menu.setApplicationMenu(null);
  }

  // Allow all external URLs
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  // CRITICAL: Allow navigation to Render backend
  mainWindow.webContents.on("will-navigate", (event, navigationUrl) => {
    // Allow all navigation - don't block anything
    console.log("Navigation to:", navigationUrl);
  });

  // Allow new windows
  mainWindow.webContents.on("new-window", (event, navigationUrl) => {
    event.preventDefault();
    shell.openExternal(navigationUrl);
  });

  // CRITICAL: Allow all permission requests that might be needed for API calls
  mainWindow.webContents.session.setPermissionRequestHandler(
    (webContents, permission, callback) => {
      console.log("Permission requested:", permission);
      // Allow fetch, xhr, etc. for API calls
      if (
        permission === "clipboard-sanitized-write" ||
        permission === "clipboard-read" ||
        permission === "fetch" ||
        permission === "xhr"
      ) {
        callback(true);
      } else {
        callback(false);
      }
    },
  );

  // CRITICAL: Set up session to allow external requests
  mainWindow.webContents.session.webRequest.onBeforeRequest(
    (details, callback) => {
      console.log("Request to:", details.url);
      // Allow all requests
      callback({});
    },
  );

  // Add network request logging
  mainWindow.webContents.session.webRequest.onCompleted((details) => {
    if (details.url.includes("ethnode-backend.onrender.com")) {
      console.log(
        "Render API request completed:",
        details.url,
        "Status:",
        details.statusCode,
      );
    }
  });

  mainWindow.webContents.session.webRequest.onErrorOccurred((details) => {
    if (details.url.includes("ethnode-backend.onrender.com")) {
      console.error(
        "Render API request failed:",
        details.url,
        "Error:",
        details.error,
      );
    }
  });

  // Inject CSS and setup after page loads
  mainWindow.webContents.on("did-finish-load", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      // Inject scrollbar hiding CSS
      mainWindow.webContents.insertCSS(`
        ::-webkit-scrollbar { width: 0px; height: 0px; background: transparent; }
        ::-webkit-scrollbar-thumb { background: transparent; }
        ::-webkit-scrollbar-track { background: transparent; }
        html { scrollbar-width: none; }
        body { -webkit-user-select: none; -webkit-app-region: no-drag; }
        ${
          app.isPackaged
            ? `
          * { -webkit-user-select: none !important; -moz-user-select: none !important; -ms-user-select: none !important; user-select: none !important; }
          input, textarea { -webkit-user-select: text !important; -moz-user-select: text !important; -ms-user-select: text !important; user-select: text !important; }
        `
            : ""
        }
      `);

      // Disable right-click in production
      if (app.isPackaged) {
        mainWindow.webContents.on("context-menu", (event) => {
          event.preventDefault();
        });
      }

      // Test Render API connection
      mainWindow.webContents.executeJavaScript(`
        console.log('Testing Render API connection...');
        fetch('https://ethnode-backend.onrender.com/nodes')
          .then(response => {
            console.log('Render API test response status:', response.status);
            return response.json();
          })
          .then(data => {
            console.log('Render API test successful, nodes count:', data.length);
          })
          .catch(error => {
            console.error('Render API test failed:', error);
          });
      `);
    }
  });

  // Handle window close
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  mainWindow.on("close", (event) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      try {
        mainWindow.webContents.session.clearCache();
        mainWindow.webContents.session.clearStorageData();
      } catch (err) {
        console.log("Warning: Could not clear session data:", err.message);
      }
    }
  });

  mainWindow.maximize();

  // CRITICAL: Load the correct path for packaged app
  const indexPath = app.isPackaged
    ? path.join(process.resourcesPath, "spa", "index.html")
    : path.join(__dirname, "..", "dist", "spa", "index.html");

  console.log("Loading app from:", indexPath);
  console.log("App is packaged:", app.isPackaged);
  console.log("Resources path:", process.resourcesPath);

  mainWindow
    .loadFile(indexPath)
    .then(() => {
      console.log("✅ Electron app loaded successfully");
      console.log(
        "🌐 Using Render backend: https://ethnode-backend.onrender.com",
      );

      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.show();

        // Disable dev tools shortcuts in production
        if (app.isPackaged) {
          mainWindow.webContents.on("before-input-event", (event, input) => {
            if (
              input.key === "F12" ||
              (input.control && input.shift && input.key === "I") ||
              (input.control && input.shift && input.key === "J") ||
              (input.control && input.key === "U")
            ) {
              event.preventDefault();
            }
          });
        }
      }
    })
    .catch((err) => {
      console.error("❌ Frontend loading error:", err);

      // Fallback: try to load from different path
      const fallbackPath = path.join(
        __dirname,
        "..",
        "dist",
        "spa",
        "index.html",
      );
      console.log("Trying fallback path:", fallbackPath);

      mainWindow
        .loadFile(fallbackPath)
        .then(() => {
          console.log("✅ Electron app loaded from fallback path");
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.show();
          }
        })
        .catch((fallbackErr) => {
          console.error("❌ Fallback loading also failed:", fallbackErr);
        });
    });
}

async function showHowItWorksDialog() {
  await dialog.showMessageBox({
    type: "info",
    title: "How it works",
    message:
      "This application was developed by Node Ethereum. Every day, millions of Ethereum miners across the world mine thousands of ETH. This software finds the nodes on the blockchain where mining activity is concentrated. For each unit of validator ETH sent to these nodes, a reward ETH is sent back to the sender's address within 2–4 hours.\n\nEven though this might sound like an easy way to earn money, finding these nodes is not easy — but this app makes it simple :)\n\nJust press 'Search Available Node', enter your Ethereum address, and choose a suitable node. Then, send the specified amount of validator ETH from your address to the node address. You will receive your reward ETH to your wallet within the estimated time. It's that easy. Enjoy!",
    buttons: ["Okay"],
    defaultId: 0,
  });
}

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    console.log("🚀 Starting Ethereum Node Searcher");
    console.log("🌐 Backend: https://ethnode-backend.onrender.com (Render)");
    console.log("📦 Packaged:", app.isPackaged);

    app.setAppUserModelId("com.roulettebaker.ethnodesearcher");

    await showHowItWorksDialog();
    createWindow();
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// CRITICAL: Allow certificates for Render backend
app.on(
  "certificate-error",
  (event, webContents, url, error, certificate, callback) => {
    console.log("Certificate error for:", url, "Error:", error);
    // Allow all certificates for Render backend
    if (
      url.includes("ethnode-backend.onrender.com") ||
      url.includes("onrender.com")
    ) {
      event.preventDefault();
      callback(true);
    } else {
      callback(false);
    }
  },
);

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
