import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import GrandOpeningOverlay from "./GrandOpeningOverlay";
import MaintenanceMode from "./MaintenanceMode";

const publicApi = axios.create({ baseURL: import.meta.env.VITE_API_URL });

const PUBLIC_PATHS = ["/", "/events", "/gallery", "/exam/report-card"];

function isPublicPath(pathname) {
  if (pathname === "/") return true;
  return PUBLIC_PATHS.some((p) => p !== "/" && (pathname === p || pathname.startsWith(p + "/")));
}

export default function SiteGate({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState({ loading: true, websiteEnabled: true, grandOpeningLaunchedAt: null });
  const [showCeremony, setShowCeremony] = useState(false);
  const launchState = location.state?.grandOpeningLaunch === true;

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await publicApi.get("/settings/public-status");
        if (!mounted) return;
        const next = {
          loading: false,
          websiteEnabled: res.data?.websiteEnabled !== false,
          grandOpeningLaunchedAt: res.data?.grandOpeningLaunchedAt || null,
        };
        setStatus(next);
        if (next.websiteEnabled && next.grandOpeningLaunchedAt) {
          const seenKey = `grand_opening_seen_${next.grandOpeningLaunchedAt}`;
          const forced = launchState && isPublicPath(window.location.pathname);
          if ((forced || !localStorage.getItem(seenKey)) && isPublicPath(window.location.pathname)) {
            setShowCeremony(true);
          }
        } else {
          setShowCeremony(false);
        }
      } catch {
        if (mounted) setStatus({ loading: false, websiteEnabled: true, grandOpeningLaunchedAt: null });
      }
    };
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      mounted = false;
      window.removeEventListener("focus", onFocus);
    };
  }, [location.pathname, launchState]);

  const handleCeremonyComplete = () => {
    if (status.grandOpeningLaunchedAt) {
      localStorage.setItem(`grand_opening_seen_${status.grandOpeningLaunchedAt}`, "1");
    }
    setShowCeremony(false);
    if (launchState) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  };

  const publicPath = isPublicPath(location.pathname);

  if (status.loading && publicPath) {
    return (
      <div className="min-h-screen bg-[#070b16] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!status.websiteEnabled && publicPath) {
    return <MaintenanceMode />;
  }

  return (
    <>
      {children}
      {showCeremony && status.websiteEnabled && publicPath && (
        <GrandOpeningOverlay onComplete={handleCeremonyComplete} />
      )}
    </>
  );
}
