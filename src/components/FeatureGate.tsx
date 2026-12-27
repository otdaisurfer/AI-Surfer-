import type { ReactNode } from "react";
import { useAuth } from "../hooks/useAuth";
import { tierLabels } from "../config/memberTiers";

// This controls navigation only. The destination must check its own permissions.
export default function FeatureGate({ children, fallback }: {
  children: ReactNode;
  fallback: ReactNode;
}) {
  const { user, userData, loading } = useAuth();
  if (loading) return null;
  const allowed = user && userData && userData.auth_id === user.id
    && userData.status === "active" && userData.tier !== "free"
    && Object.hasOwnProperty.call(tierLabels, userData.tier);
  return allowed ? children : fallback;
}
