import { Wrench, Lock, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import logo from "../assets/logo.png";

export default function MaintenanceMode() {
  return (
    <div className="min-h-screen bg-[#070b16] text-white relative overflow-hidden flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.28),transparent_35%),radial-gradient(circle_at_20%_80%,rgba(236,72,153,0.18),transparent_30%),radial-gradient(circle_at_80%_70%,rgba(16,185,129,0.14),transparent_28%)]" />
      <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl animate-pulse" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-fuchsia-500/10 blur-3xl animate-pulse" />
      <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.15) 1px, transparent 1px)", backgroundSize: "48px 48px" }} />

      <div className="relative z-10 w-full max-w-2xl">
        <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[2rem] p-8 md:p-12 shadow-2xl shadow-black/40 text-center">
          <div className="mx-auto w-20 h-20 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center mb-6 shadow-lg">
            <img src={logo} alt="Ruhama United School" className="w-14 h-14 object-contain" />
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-400/10 border border-amber-300/20 text-amber-200 text-xs font-semibold tracking-[0.2em] uppercase mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            Ruhama United School
          </div>

          <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight">
            <span className="bg-gradient-to-r from-white via-indigo-100 to-amber-200 bg-clip-text text-transparent">
              Under Maintenance
            </span>
          </h1>

          <p className="mt-5 text-base md:text-lg text-slate-300 leading-relaxed max-w-xl mx-auto">
            We are crafting a more refined experience for our community. Our website will be back online very soon.
          </p>

          <div className="mt-8 flex items-center justify-center gap-3 text-sm text-slate-400">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10">
              <Wrench className="w-4 h-4 text-amber-300" />
              Scheduled improvements in progress
            </span>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <p className="text-xs text-slate-500">Staff member?</p>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-sm font-semibold text-white transition"
            >
              <Lock className="w-4 h-4" />
              Staff Login
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500 tracking-wide">
          &copy; {new Date().getFullYear()} Ruhama United School. Excellence in care and learning.
        </p>
      </div>
    </div>
  );
}
