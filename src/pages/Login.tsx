import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { 
  Sparkles, 
  User, 
  Building2, 
  ArrowRight, 
  Lock, 
  ArrowLeft,
  CheckCircle2,
  Hammer,
  Droplet,
  Zap,
  Trash2,
  TreePine,
  ShieldAlert
} from "lucide-react";

export default function Login() {
  const { user, loginWithGoogle, loginAsGuest, loginAsAuthority } = useAuth();
  const navigate = useNavigate();
  const [activePortal, setActivePortal] = useState<"none" | "citizen" | "authority">("none");
  const [guestName, setGuestName] = useState("");
  const [authorityName, setAuthorityName] = useState("");
  const [selectedDept, setSelectedDept] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // If already logged in, let them redirect
  React.useEffect(() => {
    if (user) {
      navigate("/");
    }
  }, [user, navigate]);

  const handleCitizenGuestLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setErrorMsg("");
      await loginAsGuest(guestName.trim() || "Civic Hero");
      navigate("/");
    } catch (e: any) {
      setErrorMsg(e.message || "Failed to log in as guest");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      await loginWithGoogle();
      navigate("/");
    } catch (e: any) {
      setErrorMsg(e.message || "Google authentication failed. Please try guest mode.");
    } finally {
      setLoading(false);
    }
  };

  const handleAuthorityLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDept) {
      setErrorMsg("Please select a department to proceed.");
      return;
    }
    try {
      setLoading(true);
      setErrorMsg("");
      const officerName = authorityName.trim() || `Officer (${selectedDept})`;
      await loginAsAuthority(selectedDept, officerName);
      navigate("/");
    } catch (e: any) {
      setErrorMsg(e.message || "Failed to log in as authority");
    } finally {
      setLoading(false);
    }
  };

  const departments = [
    { name: "Road Department", desc: "Manages potholes, road signs, and street assets", icon: Hammer, color: "text-blue-600 bg-blue-50 border-blue-100" },
    { name: "Water Department", desc: "Handles water leakage, pipe breaks, and hydrant issues", icon: Droplet, color: "text-sky-600 bg-sky-50 border-sky-100" },
    { name: "Electricity Department", desc: "Manages streetlights, power lines, and electrical hazards", icon: Zap, color: "text-amber-600 bg-amber-50 border-amber-100" },
    { name: "Municipal Sanitation", desc: "Resolves garbage heaps, waste, and sanitation failures", icon: Trash2, color: "text-emerald-600 bg-emerald-50 border-emerald-100" },
    { name: "Parks & Environment", desc: "Handles fallen trees, park damage, and weeds", icon: TreePine, color: "text-teal-600 bg-teal-50 border-teal-100" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-12 select-none w-full">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200/60 p-8 shadow-xl space-y-6 relative overflow-hidden">
        
        {/* Background glow decorator */}
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-500/5 blur-3xl rounded-full pointer-events-none"></div>

        {/* Top Logo and Tagline */}
        <div className="text-center">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-3.5 shadow-md shadow-blue-600/10">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 leading-none">HeroHub Login</h2>
          <p className="text-xs text-slate-500 mt-2 font-medium">Empowering neighborhood change makers</p>
        </div>

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-xs font-medium flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 1. SELECT PORTAL STEP */}
        {activePortal === "none" && (
          <div className="space-y-4 pt-2">
            <p className="text-center text-xs font-bold text-slate-400 uppercase tracking-wider pb-1">
              Select Your Portal
            </p>

            <button
              onClick={() => setActivePortal("citizen")}
              className="w-full flex items-center justify-between p-5 bg-white hover:bg-slate-50/80 border border-slate-200 rounded-2xl transition-all shadow-sm cursor-pointer group"
            >
              <div className="flex items-center gap-4 text-left">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">🏠 Citizen Portal</h4>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">Report civic issues, verify complaints, view map, earn rewards</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-400 transition-transform group-hover:translate-x-1" />
            </button>

            <button
              onClick={() => setActivePortal("authority")}
              className="w-full flex items-center justify-between p-5 bg-white hover:bg-slate-50/80 border border-slate-200 rounded-2xl transition-all shadow-sm cursor-pointer group"
            >
              <div className="flex items-center gap-4 text-left">
                <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">🏛️ Authority Portal</h4>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">Dispatch repair crews, check telemetry, resolve issues, use Gemini</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-400 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        )}

        {/* 2. CITIZEN LOGIN FORM */}
        {activePortal === "citizen" && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <button
              onClick={() => setActivePortal("none")}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-colors font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to choices
            </button>

            <div className="border border-slate-100 rounded-2xl p-1 bg-slate-50 flex">
              <span className="w-full text-center text-xs py-1.5 rounded-xl bg-white text-blue-600 font-bold shadow-sm">
                Citizen Portal Mode
              </span>
            </div>

            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm py-3 rounded-2xl transition-all shadow-sm cursor-pointer disabled:opacity-55"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5.04c1.64 0 3.12.56 4.28 1.67l3.2-3.2C17.52 1.58 14.94 1 12 1 7.35 1 3.39 3.65 1.5 7.5l3.6 2.8C6.01 7.15 8.78 5.04 12 5.04z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.46h6.44c-.28 1.47-1.11 2.71-2.36 3.55l3.65 2.84c2.14-1.97 3.36-4.88 3.36-8.49z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.1 14.7c-.24-.71-.38-1.47-.38-2.25s.14-1.54.38-2.25l-3.6-2.8C.54 9.12 0 10.5 0 12s.54 2.88 1.5 4.6l3.6-2.9z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c3.24 0 5.97-1.08 7.96-2.91l-3.65-2.84c-1.1.74-2.51 1.18-4.31 1.18-3.22 0-5.99-2.11-6.9-5.26l-3.6 2.8C3.39 20.35 7.35 23 12 23z"
                />
              </svg>
              Sign In with Google
            </button>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-100"></div>
              <span className="flex-shrink mx-3 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                OR GUEST VOLUNTEER
              </span>
              <div className="flex-grow border-t border-slate-100"></div>
            </div>

            <form onSubmit={handleCitizenGuestLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Volunteer Screen Name</label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g. Inspector Gadget"
                  className="w-full border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white text-slate-800"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm py-3 rounded-2xl transition-all shadow-md shadow-blue-600/10 cursor-pointer disabled:opacity-55"
              >
                {loading ? "Launching Guest Session..." : "Access as Guest Volunteer"}
              </button>
            </form>
          </div>
        )}

        {/* 3. AUTHORITY DEPARTMENT LOGIN FORM */}
        {activePortal === "authority" && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <button
              onClick={() => setActivePortal("none")}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-colors font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to choices
            </button>

            <div className="border border-slate-100 rounded-2xl p-1 bg-slate-50 flex">
              <span className="w-full text-center text-xs py-1.5 rounded-xl bg-purple-600 text-white font-bold shadow-sm">
                🏛️ Authority Portal Mode
              </span>
            </div>

            <form onSubmit={handleAuthorityLoginSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wide">
                  Select Department
                </label>
                <div className="space-y-2 max-h-[190px] overflow-y-auto pr-1 border border-slate-150 rounded-2xl p-2 bg-slate-50/50">
                  {departments.map((dept) => {
                    const Icon = dept.icon;
                    const selected = selectedDept === dept.name;
                    return (
                      <button
                        type="button"
                        key={dept.name}
                        onClick={() => {
                          setSelectedDept(dept.name);
                          if (!authorityName) {
                            setAuthorityName(`Officer (${dept.name.split(" ")[0]})`);
                          }
                        }}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                          selected
                            ? "bg-purple-50/80 border-purple-400 text-purple-900 shadow-sm"
                            : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${dept.color}`}>
                            <Icon className="w-4.5 h-4.5" />
                          </div>
                          <div>
                            <span className="font-extrabold text-xs block">{dept.name}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5 leading-none">{dept.desc}</span>
                          </div>
                        </div>
                        {selected && <CheckCircle2 className="w-4 h-4 text-purple-600 fill-purple-100" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Authority Screen Name</label>
                <input
                  type="text"
                  required
                  value={authorityName}
                  onChange={(e) => setAuthorityName(e.target.value)}
                  placeholder="e.g. Supervisor Davis"
                  className="w-full border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 bg-white text-slate-800"
                />
              </div>

              <div className="bg-amber-50 border border-amber-100 rounded-2xl p-3 text-[10px] text-amber-800 leading-relaxed font-medium">
                🔒 Demo Bypass Mode: Standard security authentication checks are waived. Select department & officer name to gain authority permissions.
              </div>

              <button
                type="submit"
                disabled={loading || !selectedDept}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-sm py-3 rounded-2xl transition-all shadow-md shadow-purple-600/10 cursor-pointer disabled:opacity-55"
              >
                {loading ? "Launching Authority Hub..." : "Sign In to Department Portal"}
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}
