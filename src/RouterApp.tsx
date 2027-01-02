import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/auth/Login";
import ResetPassword from "./pages/auth/ResetPassword";
import MembersPricing from "./pages/members/MembersPricing";
import SitesLanding from "./pages/home/SitesLanding";
import NotFound from "./pages/not-found/NotFound";
import Pricing from "./pages/pricing/Pricing";
import ProductDetail from "./pages/products/ProductDetail";
import Products from "./pages/products/Products";
import About from "./pages/about/About";
import AeoWaveAudit from "./pages/aeo-wave-audit/AeoWaveAudit";
import WaveStarterSuccess from "./pages/pricing/WaveStarterSuccess";
import Privacy from "./pages/legal/Privacy";
import Terms from "./pages/legal/Terms";
import AuditCheckout from "./pages/audit/AuditCheckout";
import AuditSuccess from "./pages/audit/AuditSuccess";
import Toolkit from "./pages/toolkit/Toolkit";
import ToolkitAccess from "./pages/toolkit/ToolkitAccess";
import ToolkitDownload from "./pages/toolkit/ToolkitDownload";
import Contact from "./pages/contact/Contact";
import Support from "./pages/support/Support";
import WaveAudit from "./pages/wave-audit/WaveAudit";
import SiteLogoHeader from "./components/SiteLogoHeader";
import AiFinChat from "./features/ai-fin/AiFinChat";
import GaTracker from "./components/GaTracker";
import PublicDiscoverFooter from "./components/PublicDiscoverFooter";

const MembersLayout = lazy(() => import("./components/members/MembersLayout"));
const MembersDashboard = lazy(() => import("./pages/members/MembersDashboard"));
const MemberProduct = lazy(() => import("./pages/members/MemberProduct"));
const PromptArchitect = lazy(() => import("./pages/members/PromptArchitect"));
const AuditIntake = lazy(() => import("./pages/audit/AuditIntake"));
const AuditReport = lazy(() => import("./pages/audit/AuditReport"));
const LaunchDesk = lazy(() => import("./launch-desk/LaunchDesk"));

function SiteChrome() {
  const { pathname } = useLocation();
  if (pathname === "/") return null;

  return <SiteLogoHeader />;
}

function PublicAiFinLauncher() {
  const { pathname } = useLocation();
  return pathname === "/" ? <AiFinChat mode="public" /> : null;
}

export default function RouterApp() {
  return (
    <>
      <SiteChrome />
      <div data-site-route-content="true">
        <Suspense fallback={<p role="status" className="p-6 text-center">Loading page…</p>}>
          <Routes>
            <Route path="/" element={<SitesLanding />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/wave-check-toolkit-complete" element={<Navigate to="/toolkit" replace />} />
            <Route path="/products/:slug" element={<ProductDetail />} />
            <Route path="/lead-leak-finder" element={<ProductDetail slug="ai-lead-leak-finder" />} />
            <Route path="/about" element={<About />} />
            <Route path="/aeo-wave-audit" element={<AeoWaveAudit />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/support" element={<Support />} />
            <Route path="/services" element={<MembersPricing publicView />} />
            <Route path="/wave-starter/checkout" element={<AuditCheckout product="starter" />} />
            <Route path="/wave-starter/success" element={<WaveStarterSuccess />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/reviews" element={<Navigate to="/pricing" replace />} />
            <Route path="/wave-audit" element={<WaveAudit />} />
            <Route path="/wave-check" element={<WaveAudit />} />
            <Route path="/toolkit" element={<Toolkit />} />
            <Route path="/toolkit-access" element={<ToolkitAccess />} />
            <Route path="/toolkit-download" element={<ToolkitDownload />} />
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/audit/success" element={<AuditSuccess />} />
            <Route path="/toolkit/checkout" element={<AuditCheckout product="toolkit" />} />
            <Route path="/audit/checkout" element={<AuditCheckout />} />
            <Route path="/audit/intake" element={<ProtectedRoute><AuditIntake /></ProtectedRoute>} />
            <Route path="/audit/report/:orderId" element={<ProtectedRoute><AuditReport /></ProtectedRoute>} />

            <Route path="/launch-desk" element={<ProtectedRoute><LaunchDesk /></ProtectedRoute>} />
            <Route path="/ai-fin/owner" element={<ProtectedRoute><AiFinChat mode="owner" embedded /></ProtectedRoute>} />
            <Route path="/members" element={<ProtectedRoute><MembersLayout /></ProtectedRoute>}>
              <Route index element={<MembersDashboard />} />
              <Route path="pricing" element={<MembersPricing />} />
              <Route path="products/:slug" element={<MemberProduct />} />
              <Route path="prompt-architect" element={<PromptArchitect />} />
            </Route>

            <Route path="/dashboard" element={<Navigate to="/members" replace />} />
            <Route path="/ai-dashboard" element={<Navigate to="/members" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
      <PublicAiFinLauncher />
      <PublicDiscoverFooter />
      <GaTracker />
    </>
  );
}

