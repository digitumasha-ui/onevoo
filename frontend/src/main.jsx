import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import "./components/gigs/GigApplicationFlow.css";
import { initFrontendMonitoring } from "./lib/monitoring.js";

// Initialize Sentry error and performance monitoring
initFrontendMonitoring();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
