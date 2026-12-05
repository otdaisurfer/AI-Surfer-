import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import RouterApp from "./RouterApp";
import { AuthProvider } from "./context/AuthContext";
import "./index.css";
import "./pages/home/SitesLandingFunnel.css";

import { trackFunnelLink } from "./lib/funnelAnalytics";

document.addEventListener("click", trackFunnelLink);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <RouterApp />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
