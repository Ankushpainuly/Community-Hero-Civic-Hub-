import React from "react";
import { Link } from "react-router-dom";
import { 
  Sparkles, 
  MapPin, 
  ShieldAlert, 
  CheckCircle, 
  ChevronRight, 
  Users, 
  Zap,
  Building2
} from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden flex flex-col justify-between w-full">
      {/* Top Header */}
      <header className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between w-full border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-600/20">
            <Sparkles className="w-5.5 h-5.5" />
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight text-slate-900 block leading-tight">HeroHub</span>
            <span className="block text-[10px] text-blue-600 font-bold uppercase tracking-wider">Community Hero Portal</span>
          </div>
        </div>

        <Link 
          to="/login"
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-5 py-2.5 rounded-full transition-all shadow-md shadow-blue-600/15"
        >
          Access Portal
        </Link>
      </header>

      {/* Hero Section */}
      <main className="flex-grow max-w-7xl mx-auto px-6 py-12 md:py-20 flex flex-col lg:flex-row items-center gap-16 w-full">
        <div className="flex-1 space-y-8 max-w-xl text-left">
          <div className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200/50 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider text-blue-700">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 animate-pulse" /> Empowering Hyperlocal Civic Action
          </div>
          
          <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight text-slate-900">
            Be the <span className="text-blue-600">Hero</span> Your Neighborhood Needs
          </h1>
          
          <p className="text-slate-600 text-base md:text-lg leading-relaxed font-light">
            Revolutionizing municipal repairs with advanced AI. Snap a picture of a pothole, leak, or fallen tree. Google Gemini analyzes, categorizes, and automatically routes the dispatch to the correct city department instantly.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Link
              to="/login"
              className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-base px-8 py-4 rounded-2xl transition-all shadow-xl shadow-blue-600/20 flex items-center justify-center gap-2 group"
            >
              Get Started Now
              <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <a
              href="#features"
              className="border border-slate-200 hover:bg-slate-50 text-slate-700 font-extrabold text-base px-8 py-4 rounded-2xl transition-all flex items-center justify-center"
            >
              Learn More
            </a>
          </div>
        </div>

        <div className="flex-1 w-full max-w-lg relative lg:max-w-none">
          {/* Decorative visual card stack representing mobile apps */}
          <div className="absolute inset-0 bg-gradient-to-tr from-blue-100 to-emerald-100 rounded-3xl -rotate-3 transform scale-95 blur-md opacity-70"></div>
          
          <div className="bg-slate-950 rounded-3xl p-6 text-white shadow-2xl relative border border-slate-800 rotate-1 transition-transform hover:rotate-0 duration-500">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-500"></span>
                <span className="w-3 h-3 rounded-full bg-yellow-500"></span>
                <span className="w-3 h-3 rounded-full bg-green-500"></span>
              </div>
              <span className="text-slate-500 font-mono text-[10px]">GEMINI_DISPATCH_AGENT_v3.5</span>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 flex gap-4">
                <div className="w-12 h-12 bg-blue-500/10 text-blue-400 rounded-xl flex items-center justify-center shrink-0">
                  <MapPin className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-200">Issue Spotted & Uploaded</h4>
                  <p className="text-xs text-slate-400 leading-relaxed mt-1">Image received. Base64 vision matrix parsed successfully.</p>
                </div>
              </div>

              <div className="bg-blue-950/40 rounded-2xl p-4 border border-blue-800/40 flex gap-4 animate-pulse">
                <div className="w-12 h-12 bg-blue-500/20 text-blue-300 rounded-xl flex items-center justify-center shrink-0">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-blue-300">Gemini AI Directing</h4>
                  <p className="text-xs text-blue-200/80 leading-relaxed mt-1">"Identified Category: Pothole (95% confidence). Routed to Road Department. Priority: High."</p>
                </div>
              </div>

              <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 flex gap-4">
                <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center shrink-0">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-200">Authority Dispatched</h4>
                  <p className="text-xs text-slate-400 leading-relaxed mt-1">Road Team B is assigned and moving to location.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Feature section */}
      <section id="features" className="bg-slate-50 border-t border-slate-100 py-16 w-full">
        <div className="max-w-7xl mx-auto px-6 space-y-12 w-full">
          <div className="text-center max-w-xl mx-auto space-y-3">
            <h2 className="text-3xl font-black tracking-tight text-slate-900">How Community Hero Works</h2>
            <p className="text-slate-500 text-sm leading-relaxed">
              We leverage community eyes and high-accuracy AI pipelines to dramatically cut down bureaucratic resolution timelines.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">1. Citizen Sightings</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Log reports with a simple photo. No tedious forms. The community verifies reports, and earners rank up on local leaderboards.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
              <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">2. Instant AI Directing</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Google Gemini instantly analyzes uploaded photos, routes reports to correct departments, drafts priorities, and flags duplicates.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">3. Official Agency Fixes</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Municipal departments access filtered dashboards, get AI dispatch suggestions, post official updates, and upload visual proof of completion.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-100 py-8 text-center text-slate-400 text-xs w-full">
        <p>© 2026 HeroHub Initiative. Bridging citizens and municipal departments with advanced AI coordination.</p>
      </footer>
    </div>
  );
}
