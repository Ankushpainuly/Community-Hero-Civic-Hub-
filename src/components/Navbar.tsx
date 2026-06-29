import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { 
  LayoutDashboard, 
  Map, 
  PlusCircle, 
  Trophy, 
  Bot, 
  LogOut, 
  LogIn, 
  Award,
  Sparkles,
  Menu,
  X
} from "lucide-react";

export default function Navbar() {
  const { user, profile, loginWithGoogle, loginAsGuest, logout, isAuthority, authorityDepartment } = useAuth();
  const location = useLocation();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  const handleGuestLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await loginAsGuest(guestName.trim() || "Civic Hero");
    setShowAuthModal(false);
  };

  const navItems = [
    { path: "/", label: "Dashboard", icon: LayoutDashboard },
    { path: "/map", label: "Civic Map", icon: Map },
    { path: "/report", label: "Report Issue", icon: PlusCircle, citizenOnly: true },
    { path: "/leaderboard", label: "Leaderboard", icon: Trophy },
    { path: "/assistant", label: "AI Assistant", icon: Bot, citizenOnly: true },
  ].filter(item => !item.citizenOnly || !isAuthority);

  const handleLinkClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* =========================================
          DESKTOP SIDEBAR NAVIGATION (md:flex)
          ========================================= */}
      <aside className="hidden md:flex w-64 bg-white border-r border-slate-200 flex-col h-screen sticky top-0 shrink-0 select-none">
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-sm shadow-blue-600/20">
              <Sparkles className="w-4.5 h-4.5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-slate-900 block leading-tight">HeroHub</span>
              <span className="block text-[10px] text-blue-600 font-bold uppercase tracking-wider">Civic Intel Hub</span>
            </div>
          </Link>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-6 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-all ${
                  active
                    ? isAuthority 
                      ? "bg-purple-50 text-purple-700 font-bold"
                      : "bg-blue-50 text-blue-700 font-bold"
                    : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? (isAuthority ? "text-purple-600" : "text-blue-600") : "text-slate-400"}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User Information Area */}
        <div className="p-4 mt-auto border-t border-slate-100">
          {isAuthority ? (
            <div className="flex items-center gap-3 p-2 rounded-xl bg-purple-50/50 border border-purple-100/60 relative">
              <img
                src={`https://api.dicebear.com/7.x/identicon/svg?seed=${profile?.displayName || 'Authority'}`}
                alt="Authority Profile"
                className="w-10 h-10 rounded-full bg-white ring-2 ring-purple-600/10"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-purple-950 truncate">{profile?.displayName || "Officer"}</p>
                <p className="text-[9px] text-purple-700 truncate font-extrabold uppercase mt-0.5 tracking-wide">
                  {authorityDepartment?.split(" ")[0] || "Dept"} Admin
                </p>
              </div>
              <button
                onClick={logout}
                className="p-1.5 hover:bg-white rounded-lg text-slate-400 hover:text-red-500 border border-transparent hover:border-slate-100 transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : user ? (
            <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-50 border border-slate-100 relative">
              <img
                src={user.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${user.displayName || 'CH'}`}
                alt="Profile"
                className="w-10 h-10 rounded-full bg-slate-200 ring-2 ring-blue-600/10"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">{user.displayName}</p>
                <p className="text-[10px] text-slate-500 truncate flex items-center gap-1 font-medium mt-0.5">
                  <Award className="w-3.5 h-3.5 text-amber-500 fill-amber-100" />
                  <span>{profile?.points || 0} pts</span>
                </p>
              </div>
              <button
                onClick={logout}
                className="p-1.5 hover:bg-white rounded-lg text-slate-400 hover:text-red-500 border border-transparent hover:border-slate-100 transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm py-2.5 rounded-xl transition-all shadow-md shadow-blue-600/10 cursor-pointer text-center"
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </Link>
          )}
        </div>
      </aside>

      {/* =========================================
          MOBILE HEADER ROW & DRAWER (md:hidden)
         ========================================= */}
      <header className="md:hidden h-16 bg-white border-b border-slate-200 px-4 flex items-center justify-between sticky top-0 z-50 shrink-0">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
            <Sparkles className="w-4.5 h-4.5" />
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight text-slate-900 block leading-tight">HeroHub</span>
            <span className="block text-[8px] text-blue-600 font-bold uppercase tracking-wider -mt-0.5">Civic Intel</span>
          </div>
        </Link>

        <div className="flex items-center gap-2.5">
          {isAuthority ? (
            <div className="flex items-center gap-1 bg-purple-50 border border-purple-200 text-purple-800 px-2.5 py-1 rounded-full text-[10px] font-bold">
              <span>{authorityDepartment?.split(" ")[0] || "Dept"} Admin</span>
            </div>
          ) : user ? (
            <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 px-2.5 py-1 rounded-full text-[10px] font-bold">
              <Award className="w-3 h-3 text-amber-500 fill-amber-50" />
              <span>{profile?.points || 0} pts</span>
            </div>
          ) : null}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 hover:bg-slate-50 rounded-xl text-slate-600 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Menu Panel */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-16 z-40 bg-white border-b border-slate-200 p-5 space-y-6 flex flex-col animate-in slide-in-from-top duration-200">
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={handleLinkClick}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm transition-all ${
                    active
                      ? isAuthority
                        ? "bg-purple-50 text-purple-700 font-bold"
                        : "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? (isAuthority ? "text-purple-600" : "text-blue-600") : "text-slate-400"}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-slate-100 pt-5 mt-auto">
            {isAuthority ? (
              <div className="flex items-center justify-between p-3 rounded-xl bg-purple-50 border border-purple-100">
                <div className="flex items-center gap-2.5">
                  <img
                    src={`https://api.dicebear.com/7.x/identicon/svg?seed=${profile?.displayName || 'Authority'}`}
                    alt="Profile"
                    className="w-9 h-9 rounded-full bg-white ring-2 ring-purple-600/10"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <p className="text-xs font-bold text-purple-950">{profile?.displayName}</p>
                    <p className="text-[10px] text-purple-700 font-semibold">{authorityDepartment}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="p-2 hover:bg-white border border-transparent hover:border-purple-200 rounded-lg text-slate-400 hover:text-red-500 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : user ? (
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-2.5">
                  <img
                    src={user.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${user.displayName || 'CH'}`}
                    alt="Profile"
                    className="w-9 h-9 rounded-full bg-slate-200"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800">{user.displayName}</p>
                    <p className="text-[10px] text-slate-500">Points contributor</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="p-2 hover:bg-white border border-transparent hover:border-slate-100 rounded-lg text-slate-400 hover:text-red-500 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={handleLinkClick}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm py-3 rounded-xl shadow-md cursor-pointer text-center"
              >
                <LogIn className="w-4 h-4" />
                Sign In to Account
              </Link>
            )}
          </div>
        </div>
      )}

      {/* =========================================
          GLOBAL AUTHENTICATION DIALOG (MODAL)
         ========================================= */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full border border-slate-100 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-lg text-slate-900">Join Community Hero</h3>
              <p className="text-xs text-slate-500 mt-1">
                Collaborate with citizens to identify and resolve critical civic issues.
              </p>
            </div>

            <button
              onClick={async () => {
                try {
                  await loginWithGoogle();
                  setShowAuthModal(false);
                } catch (err) {
                  // Handled with toast/fallback alert
                }
              }}
              className="w-full flex items-center justify-center gap-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm py-2.5 rounded-xl transition-all mb-4 cursor-pointer"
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

            <div className="relative flex py-3 items-center">
              <div className="flex-grow border-t border-slate-100"></div>
              <span className="flex-shrink mx-4 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                OR GUEST VOLUNTEER
              </span>
              <div className="flex-grow border-t border-slate-100"></div>
            </div>

            <form onSubmit={handleGuestLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g. Inspector Gadget"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white text-slate-800"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm py-2.5 rounded-xl transition-all shadow-sm shadow-blue-600/10 cursor-pointer"
              >
                Access as Guest Volunteer
              </button>
            </form>

            <button
              onClick={() => setShowAuthModal(false)}
              className="w-full text-center text-xs text-slate-400 hover:text-slate-600 mt-4 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}
