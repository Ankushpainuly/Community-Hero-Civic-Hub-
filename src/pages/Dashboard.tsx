import React, { useEffect, useState } from "react";
import { collection, onSnapshot, query, orderBy, limit, doc, updateDoc } from "firebase/firestore";
import { db } from "../services/firebase";
import { seedDatabaseIfEmpty } from "../utils/seedData";
import { CivicIssue, LeaderboardEntry } from "../types";
import { handleFirestoreError, OperationType } from "../utils/firebaseError";
import { useAuth } from "../context/AuthContext";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend 
} from "recharts";
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  TrendingUp, 
  Users, 
  Sparkles, 
  Hammer,
  ShieldAlert,
  Calendar,
  Bell,
  Check,
  ChevronRight
} from "lucide-react";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const { user } = useAuth();
  const [issues, setIssues] = useState<CivicIssue[]>([]);
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Load user notifications
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    const q = query(
      collection(db, "notifications"),
      orderBy("createdAt", "desc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: any[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.userId === user.uid) {
          list.push({ id: doc.id, ...data });
        }
      });
      setNotifications(list);
    }, (error) => {
      console.warn("Error listening to notifications:", error);
    });

    return unsubscribe;
  }, [user]);

  const handleMarkNotificationRead = async (notifId: string) => {
    try {
      await updateDoc(doc(db, "notifications", notifId), {
        read: true
      });
    } catch (e) {
      console.warn("Failed to mark notification read:", e);
    }
  };

  useEffect(() => {
    // Initial Seed check
    seedDatabaseIfEmpty().then(() => {
      // Connect real-time listener to Firestore issues
      const q = query(collection(db, "issues"), orderBy("createdAt", "desc"));
      const unsubscribeIssues = onSnapshot(q, (snapshot) => {
        const issuesData: CivicIssue[] = [];
        snapshot.forEach((doc) => {
          issuesData.push({ id: doc.id, ...doc.data() } as CivicIssue);
        });
        setIssues(issuesData);
        setLoading(false);
      }, (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, "issues");
      });

      // Connect real-time listener to Leaderboard
      const qLeader = query(collection(db, "leaderboard"), orderBy("points", "desc"), limit(4));
      const unsubscribeLeaders = onSnapshot(qLeader, (snapshot) => {
        const leadersData: LeaderboardEntry[] = [];
        snapshot.forEach((doc) => {
          leadersData.push({ uid: doc.id, ...doc.data() } as LeaderboardEntry);
        });
        setLeaders(leadersData);
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, "leaderboard");
      });

      return () => {
        unsubscribeIssues();
        unsubscribeLeaders();
      };
    });
  }, []);

  // Compute Metrics
  const totalIssues = issues.length;
  const pendingCount = issues.filter(i => i.status === "Pending").length;
  const inProgressCount = issues.filter(i => i.status === "In Progress").length;
  const resolvedCount = issues.filter(i => i.status === "Resolved").length;

  // Average Resolution Time (mocked elegantly if 0 resolved, otherwise calculated)
  const resolvedIssues = issues.filter(i => i.status === "Resolved" && i.resolvedAt);
  let avgResolutionTimeText = "36 hrs";
  if (resolvedIssues.length > 0) {
    const totalMs = resolvedIssues.reduce((sum, issue) => {
      const created = new Date(issue.createdAt).getTime();
      const resolved = new Date(issue.resolvedAt!).getTime();
      return sum + (resolved - created);
    }, 0);
    const avgHrs = Math.round(totalMs / (1000 * 60 * 60) / resolvedIssues.length);
    avgResolutionTimeText = `${avgHrs} hrs`;
  }

  // Most Common Issue Category
  const categoryCounts: Record<string, number> = {};
  issues.forEach(i => {
    categoryCounts[i.category] = (categoryCounts[i.category] || 0) + 1;
  });
  let mostCommonCategory = "N/A";
  let maxCount = 0;
  Object.entries(categoryCounts).forEach(([cat, count]) => {
    if (count > maxCount) {
      maxCount = count;
      mostCommonCategory = cat;
    }
  });

  // Prepare Chart Data: Category Distribution
  const categoryChartData = Object.entries(categoryCounts).map(([name, value]) => ({
    name,
    count: value
  }));

  // Prepare Chart Data: Priority Distribution
  const priorityCounts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
  issues.forEach(i => {
    if (i.priority in priorityCounts) {
      priorityCounts[i.priority as keyof typeof priorityCounts]++;
    }
  });
  const priorityChartData = Object.entries(priorityCounts).map(([name, value]) => ({
    name,
    value
  }));

  const COLORS = {
    Low: "#10B981",       // emerald
    Medium: "#F59E0B",    // amber
    High: "#EF4444",      // red
    Critical: "#7F1D1D"   // dark red
  };

  const PRIORITY_COLORS = ["#10B981", "#F59E0B", "#EF4444", "#7F1D1D"];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh] gap-3">
        <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-500 font-medium text-sm">Hydrating Civic Intel Hub...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-300">
      
      {/* Hero Welcome banner */}
      <div className="bg-slate-900 rounded-3xl p-6 md:p-10 text-white relative overflow-hidden shadow-lg border border-slate-800">
        <div className="absolute -right-12 -bottom-12 w-96 h-96 bg-blue-500/10 blur-3xl pointer-events-none"></div>
        <div className="absolute right-0 bottom-0 opacity-5 transform translate-x-12 translate-y-12">
          <Sparkles className="w-96 h-96" />
        </div>
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 bg-blue-500/10 border border-blue-500/20 backdrop-blur-md px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-blue-300">
            <Sparkles className="w-3 h-3" /> Live Civic Hub
          </div>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-none text-white">
            Community Hero
          </h1>
          <p className="text-slate-300 text-sm md:text-base font-light leading-relaxed">
            Revolutionizing hyperlocal civic engagement with Google Gemini Vision. Citizens log reports, Gemini instantly parses damage and routes departments, and the community coordinates live verification on real-time maps.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link 
              to="/report" 
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-xl transition-all text-sm shadow-md shadow-blue-600/20"
            >
              Report New Issue
            </Link>
            <Link 
              to="/map" 
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold px-5 py-2.5 rounded-xl transition-all text-sm border border-slate-700"
            >
              View Civic Map
            </Link>
          </div>
        </div>
      </div>

      {/* Real-time Citizen Notification Center */}
      {notifications.filter(n => !n.read).length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200/60 rounded-3xl p-5 space-y-3.5 shadow-sm animate-in fade-in duration-300">
          <div className="flex items-center gap-2 text-amber-950 font-bold text-sm">
            <Bell className="w-5 h-5 text-amber-600 animate-bounce" />
            <span>Civic Alert Notification Center</span>
            <span className="bg-amber-100 text-amber-800 text-[10px] px-2 py-0.5 rounded-full font-black ml-1.5">
              {notifications.filter(n => !n.read).length} UNREAD
            </span>
          </div>
          
          <div className="space-y-2">
            {notifications.filter(n => !n.read).slice(0, 3).map((notif) => (
              <div key={notif.id} className="bg-white rounded-2xl border border-slate-100 p-3.5 flex items-start justify-between gap-4 shadow-sm text-xs">
                <div className="flex gap-3 items-start">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="space-y-1">
                    <div className="font-extrabold text-slate-900 flex items-center gap-1.5 flex-wrap">
                      <span>{notif.issueTitle}</span>
                      <ChevronRight className="w-3 h-3 text-slate-300" />
                      <span className="bg-slate-50 border border-slate-200 text-slate-500 text-[9px] px-1.5 py-0.5 rounded font-bold">Alert Update</span>
                    </div>
                    <p className="text-slate-600 font-light leading-relaxed">{notif.message}</p>
                    <span className="text-[9px] text-slate-400 block pt-0.5">{new Date(notif.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
                <button
                  onClick={() => handleMarkNotificationRead(notif.id)}
                  className="p-1.5 bg-slate-50 hover:bg-emerald-50 text-slate-400 hover:text-emerald-700 border border-slate-100 hover:border-emerald-200 rounded-lg transition-colors cursor-pointer"
                  title="Dismiss notification"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Numerical Stats Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Reports */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Total Reports</span>
            <span className="text-2xl font-black text-gray-900">{totalIssues}</span>
          </div>
        </div>

        {/* Verified & Live */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Active Issues</span>
            <span className="text-2xl font-black text-gray-900">{inProgressCount + pendingCount}</span>
          </div>
        </div>

        {/* Resolved fixed */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Resolved Fixed</span>
            <span className="text-2xl font-black text-gray-900">{resolvedCount}</span>
          </div>
        </div>

        {/* Avg Resolution */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Avg Resolution</span>
            <span className="text-2xl font-black text-gray-900">{avgResolutionTimeText}</span>
          </div>
        </div>

      </div>

      {/* Status Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gray-50/50 p-4 rounded-xl border border-dashed border-gray-200 text-center">
          <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider block">Pending Analysis</span>
          <span className="text-xl font-bold text-gray-700">{pendingCount}</span>
        </div>
        <div className="bg-blue-50/30 p-4 rounded-xl border border-dashed border-blue-200 text-center">
          <span className="text-xs text-blue-700 font-semibold uppercase tracking-wider block">In Dispatch Crew</span>
          <span className="text-xl font-bold text-blue-800">{inProgressCount}</span>
        </div>
        <div className="bg-emerald-50/30 p-4 rounded-xl border border-dashed border-emerald-200 text-center">
          <span className="text-xs text-emerald-700 font-semibold uppercase tracking-wider block">Completed Resolution</span>
          <span className="text-xl font-bold text-emerald-800">{resolvedCount}</span>
        </div>
      </div>

      {/* Analytics charts bento section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Chart 1: Issue Distribution BarChart */}
        <div className="lg:col-span-8 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-lg text-gray-900">Issue Distribution</h3>
            <p className="text-xs text-gray-400">Total reported civic issues classified by category</p>
          </div>
          
          <div className="h-64 w-full">
            {categoryChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#9CA3AF" />
                  <YAxis tick={{ fontSize: 10 }} stroke="#9CA3AF" />
                  <Tooltip 
                    contentStyle={{ background: "#FFF", borderRadius: "12px", border: "1px solid #E2E8F0", fontSize: "12px" }}
                  />
                  <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm">No report data yet</div>
            )}
          </div>
        </div>

        {/* Chart 2: Priority PieChart */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-lg text-gray-900">Urgency Distribution</h3>
            <p className="text-xs text-gray-400">Reports classified by Gemini Priority Agent</p>
          </div>

          <div className="h-44 my-4 flex items-center justify-center">
            {totalIssues > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={priorityChartData}
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {priorityChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS] || "#9CA3AF"} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <span className="text-gray-400 text-sm">No reports loaded</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {Object.entries(COLORS).map(([prio, col]) => (
              <div key={prio} className="flex items-center gap-1.5 font-medium text-gray-600">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: col }}></span>
                <span>{prio}: {priorityCounts[prio as keyof typeof priorityCounts]}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Recent Activity Feed & Leaderboard list */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Recent Reports feed */}
        <div className="lg:col-span-8 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-lg text-gray-900">Recent Citizen Reports</h3>
              <p className="text-xs text-gray-400">Newly identified public grievances</p>
            </div>
            <Link to="/map" className="text-blue-600 hover:text-blue-700 text-xs font-semibold">
              View all on map →
            </Link>
          </div>

          <div className="space-y-3.5 max-h-[400px] overflow-y-auto pr-1">
            {issues.slice(0, 5).map((issue) => {
              const dateText = new Date(issue.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
              return (
                <div key={issue.id} className="p-3.5 rounded-2xl border border-gray-50 hover:bg-gray-50/50 transition-all flex gap-3 items-start">
                  <div className="relative shrink-0 w-16 h-16 rounded-xl overflow-hidden border border-gray-100 bg-gray-50 shadow-sm">
                    <img
                      src={issue.imageUrl}
                      alt={issue.title}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=600";
                      }}
                    />
                    {issue.videoUrl && (
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <div className="w-5 h-5 bg-white/95 rounded-full flex items-center justify-center shadow-md animate-pulse">
                          <span className="text-[8px] text-slate-800 ml-0.5">▶</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex-grow min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md">
                        {issue.category}
                      </span>
                      <span className="text-[10px] text-gray-400 font-medium">{dateText}</span>
                    </div>
                    <h4 className="font-bold text-sm text-gray-900 truncate">{issue.title}</h4>
                    <p className="text-xs text-gray-500 line-clamp-1">{issue.description}</p>
                    <div className="flex items-center gap-2 pt-1.5">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        issue.status === "Resolved" ? "bg-emerald-100 text-emerald-800" :
                        issue.status === "In Progress" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-800"
                      }`}>
                        ● {issue.status}
                      </span>
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                        Route: {issue.department}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
            {issues.length === 0 && (
              <div className="py-8 text-center text-gray-400 text-sm">No recent reports found</div>
            )}
          </div>
        </div>

        {/* Right Side: Mini Leaderboard ranking */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-lg text-gray-900">Active Citizens</h3>
              <p className="text-xs text-gray-400">Top-performing neighborhood problem solvers</p>
            </div>

            <div className="space-y-4 pt-2">
              {leaders.map((leader, i) => (
                <div key={leader.uid} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="font-black text-gray-300 text-sm w-4 shrink-0 text-center">
                      #{i + 1}
                    </div>
                    <img
                      src={leader.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${leader.displayName}`}
                      alt={leader.displayName}
                      className="w-8 h-8 rounded-full border bg-gray-50 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <span className="font-semibold text-sm text-gray-800 truncate">{leader.displayName}</span>
                  </div>
                  <div className="bg-amber-50 text-amber-700 px-2.5 py-1 rounded-lg text-xs font-bold border border-amber-100">
                    {leader.points} pts
                  </div>
                </div>
              ))}
              {leaders.length === 0 && (
                <div className="py-8 text-center text-gray-400 text-sm">No leaderboard data found</div>
              )}
            </div>
          </div>

          <Link
            to="/leaderboard"
            className="w-full text-center py-2.5 mt-6 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-sm rounded-xl transition-all"
          >
            View Full Scoreboard
          </Link>
        </div>

      </div>

    </div>
  );
}
