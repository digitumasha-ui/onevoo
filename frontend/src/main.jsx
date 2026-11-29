import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import "./components/gigs/GigApplicationFlow.css";
import { initFrontendMonitoring } from "./lib/monitoring.js";

// Initialize Sentry error and performance monitoring
initFrontendMonitoring();

// Register PWA Service Worker for offline resilience & installation
if ("serviceWorker" in navigator && !window.location.hostname.includes("localhost")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((err) => {
      console.warn("[PWA] Service worker registration notice:", err);
    });
  });
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
