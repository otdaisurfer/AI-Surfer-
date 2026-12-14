import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import RouterApp from "./RouterApp";
import { AuthProvider } from "./context/AuthContext";
import "./index.css";
import "./pages/home/SitesLandingFunnel.css";

import { trackFunnelLink } from "./lib/funnelAnalytics";

document.addEventListener("click", trackFunnelLink);

const container = document.getElementById("root");
if (!container) throw new Error("Root element #root was not found");

const app = (
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <RouterApp />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);

if (container.hasChildNodes()) hydrateRoot(container, app);
else createRoot(container).render(app);
