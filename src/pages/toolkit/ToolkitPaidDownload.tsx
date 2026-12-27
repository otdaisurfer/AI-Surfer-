import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { hideToolkitCheckoutSessionFromAddressBar } from "../../lib/metaPixel";

const TOOLKIT_SESSION_STORAGE_KEY = "ai-surfer:toolkit-checkout-session";

function readRememberedToolkitSession() {
  try {
    return window.sessionStorage.getItem(TOOLKIT_SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function rememberToolkitSession(sessionId: string) {
  try {
    window.sessionStorage.setItem(TOOLKIT_SESSION_STORAGE_KEY, sessionId);
  } catch {
    // The download check can still use the id already held in memory.
  }
}

type DownloadState =
  | { status: "locked" }
  | { status: "checking" }
  | { status: "ready"; href: string }
  | { status: "denied"; message: string };

export default function ToolkitPaidDownload({
  file,
  fileName,
  label,
  className,
}: {
  file: "toolkit" | "bundle";
  fileName: string;
  label: string;
  className: string;
}) {
  const [params] = useSearchParams();
  const [sessionId] = useState(() => {
    const fromUrl = params.get("session_id");
    if (fromUrl) {
      rememberToolkitSession(fromUrl);
      return fromUrl;
    }
    return readRememberedToolkitSession();
  });
  const [state, setState] = useState<DownloadState>(sessionId ? { status: "checking" } : { status: "locked" });

  useEffect(() => {
    hideToolkitCheckoutSessionFromAddressBar();
  }, []);

  useEffect(() => {
    let active = true;
    if (!sessionId) {
      setState({ status: "locked" });
      return () => {
        active = false;
      };
    }

    setState({ status: "checking" });
    void fetch(`/api/toolkit-session?session_id=${encodeURIComponent(sessionId)}`, {
      headers: { Accept: "application/json" },
    })
      .then(async (response) => {
        const body = await response.json().catch(() => ({})) as { verified?: boolean; code?: string };
        if (!active) return;
        if (response.ok && body.verified === true) {
          setState({
            status: "ready",
            href: `/api/toolkit-pdf?session_id=${encodeURIComponent(sessionId)}&file=${file}`,
          });
          return;
        }
        if (body.code === "not_configured") {
          setState({
            status: "denied",
            message: "This download stays locked until the purchase can be confirmed with Stripe. Email support and include your Stripe receipt. The PDF is not available until that check succeeds.",
          });
          return;
        }
        setState({
          status: "denied",
          message: "This checkout could not be confirmed as a paid toolkit purchase, so the PDF stays locked.",
        });
      })
      .catch(() => {
        if (!active) return;
        setState({
          status: "denied",
          message: "The purchase check could not be reached. The PDF stays locked. Try the link from your Stripe checkout again.",
        });
      });

    return () => {
      active = false;
    };
  }, [file, sessionId]);

  if (state.status === "ready") {
    return (
      <a href={state.href} download={fileName} className={className}>
        {label}
      </a>
    );
  }

  const message = state.status === "checking"
    ? "Checking your Stripe checkout before the PDF can be downloaded."
    : state.status === "denied"
      ? state.message
      : "The PDF unlocks only after Stripe sends you back here with a completed toolkit checkout.";

  return (
    <p className="mt-6 text-sm leading-6 text-slate-200" role="status">
      {message}
    </p>
  );
}
