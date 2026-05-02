import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AnalyticsProvider } from "./context/AnalyticsContext.jsx";
import AppShell from "./components/AppShell.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import UserAnalytics from "./pages/UserAnalytics.jsx";
import CampaignPerformance from "./pages/CampaignPerformance.jsx";
import RecommendationPanel from "./pages/RecommendationPanel.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AnalyticsProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/users" element={<UserAnalytics />} />
            <Route path="/campaigns" element={<CampaignPerformance />} />
            <Route path="/recommendations" element={<RecommendationPanel />} />
          </Route>
        </Routes>
      </AnalyticsProvider>
    </BrowserRouter>
  </React.StrictMode>
);
