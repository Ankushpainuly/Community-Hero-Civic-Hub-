import React, { useEffect, useState } from "react";
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  doc, 
  updateDoc, 
  addDoc,
  increment,
  arrayUnion,
  getDocs,
  getDoc,
  setDoc,
  where
} from "firebase/firestore";
import { db } from "../services/firebase";
import { useAuth } from "../context/AuthContext";
import { CivicIssue, Comment, TimelineEvent } from "../types";
import { handleFirestoreError, OperationType } from "../utils/firebaseError";
import { 
  ShieldAlert, 
  Calendar, 
  CheckCircle, 
  Clock, 
  Filter, 
  SlidersHorizontal,
  ChevronLeft,
  User,
  MapPin,
  Sparkles,
  Hammer,
  TrendingUp,
  MessageSquare,
  AlertTriangle,
  Upload,
  UserCheck,
  Building,
  CheckCircle2,
  AlertOctagon,
  Wrench,
  CornerDownRight,
  RefreshCw,
  Image as ImageIcon
} from "lucide-react";

export default function AuthorityDashboard() {
  const { profile, authorityDepartment, logout } = useAuth();
  const [issues, setIssues] = useState<CivicIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  
  // Comments state for the selected issue
  const [comments, setComments] = useState<Comment[]>([]);
  const [newCommentText, setNewCommentText] = useState("");
  
  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [priorityFilter, setPriorityFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [dateFilter, setDateFilter] = useState<string>("All");

  // AI Dispatch states
  const [aiDispatchLoading, setAiDispatchLoading] = useState(false);
  const [aiDispatchResult, setAiDispatchResult] = useState<{
    recommendedTeam: string;
    estimatedHours: string;
    reason: string;
  } | null>(null);
  const [manualTeam, setManualTeam] = useState("");

  // AI Repair Verification states
  const [verificationImage, setVerificationImage] = useState<string | null>(null);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{
    repairCompleted: boolean;
    confidenceScore: number;
    explanation: string;
  } | null>(null);

  // Active Issue
  const activeIssue = issues.find(i => i.id === selectedIssueId);

  // Map Authority Department to Gemini Departments
  const matchesDepartment = (issueDept: string, authorityDept: string) => {
    if (!issueDept || !authorityDept) return false;
    const id = issueDept.toLowerCase();
    const ad = authorityDept.toLowerCase();
    
    if (ad.includes("road") && (id.includes("road") || id.includes("pothole") || id.includes("sidewalk"))) return true;
    if (ad.includes("water") && (id.includes("water") || id.includes("leak") || id.includes("pipe") || id.includes("hydrant"))) return true;
    if (ad.includes("electricity") && (id.includes("electric") || id.includes("light") || id.includes("lamp") || id.includes("wire") || id.includes("pole"))) return true;
    if (ad.includes("sanitation") && (id.includes("sanitation") || id.includes("garbage") || id.includes("municipal") || id.includes("trash") || id.includes("waste") || id.includes("litter") || id.includes("dump"))) return true;
    if (ad.includes("parks") && (id.includes("park") || id.includes("tree") || id.includes("forestry") || id.includes("environment") || id.includes("garden"))) return true;
    
    return id.includes(ad) || ad.includes(id);
  };

  // Real-time Firestore subscription
  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, "issues"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: CivicIssue[] = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as CivicIssue);
      });
      // Filter issues matching authority's department
      const deptIssues = data.filter(issue => 
        matchesDepartment(issue.department, authorityDepartment || "")
      );
      setIssues(deptIssues);
      setLoading(false);
    }, (error) => {
      console.error("Error listening to department issues:", error);
      handleFirestoreError(error, OperationType.LIST, "issues");
      setLoading(false);
    });

    return unsubscribe;
  }, [authorityDepartment]);

  // Real-time Comments subscription for active issue
  useEffect(() => {
    if (!selectedIssueId) {
      setComments([]);
      return;
    }
    const q = query(
      collection(db, "comments"),
      orderBy("createdAt", "asc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: Comment[] = [];
      snapshot.forEach((doc) => {
        const comment = { id: doc.id, ...doc.data() } as Comment;
        if (comment.issueId === selectedIssueId) {
          data.push(comment);
        }
      });
      setComments(data);
    }, (err) => {
      console.error("Error subscribing to comments:", err);
    });
    return unsubscribe;
  }, [selectedIssueId]);

  // Helper to send a citizen notification
  const sendNotification = async (issue: CivicIssue, message: string) => {
    if (!issue.reporterId) return;
    try {
      await addDoc(collection(db, "notifications"), {
        userId: issue.reporterId,
        issueId: issue.id || "",
        issueTitle: issue.title,
        message: message,
        createdAt: new Date().toISOString(),
        read: false
      });
    } catch (e) {
      console.warn("Notification dispatch failed:", e);
    }
  };

  // Helper to award points to reporter and all verifiers when an issue is resolved
  const awardPointsOnResolution = async (issueId: string, reporterId: string) => {
    try {
      // 1. Award reporter +50 points total on resolution (+20 for reporting, +30 for bringing change)
      if (reporterId) {
        const reporterRef = doc(db, "users", reporterId);
        try {
          const repSnap = await getDoc(reporterRef);
          if (repSnap.exists()) {
            const repData = repSnap.data();
            const currentPoints = repData.points || 0;
            const newPoints = currentPoints + 50;
            await updateDoc(reporterRef, {
              points: increment(50)
            });
            await setDoc(doc(db, "leaderboard", reporterId), {
              uid: reporterId,
              displayName: repData.displayName || "Civic Hero",
              photoURL: repData.photoURL || null,
              points: newPoints
            }, { merge: true });
          }
        } catch (err) {
          console.warn("Failed to award reporter points:", err);
        }
      }

      // 2. Award +10 points to every user who verified this issue
      const q = query(
        collection(db, "verifications"),
        where("issueId", "==", issueId),
        where("type", "==", "verify")
      );
      const querySnapshot = await getDocs(q);
      const uniqueUserIds = new Set<string>();
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.userId) {
          uniqueUserIds.add(data.userId);
        }
      });

      for (const userId of uniqueUserIds) {
        const userRef = doc(db, "users", userId);
        try {
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const userData = userSnap.data();
            const currentPoints = userData.points || 0;
            const newPoints = currentPoints + 10;
            await updateDoc(userRef, {
              points: increment(10)
            });
            await setDoc(doc(db, "leaderboard", userId), {
              uid: userId,
              displayName: userData.displayName || "Civic Hero",
              photoURL: userData.photoURL || null,
              points: newPoints
            }, { merge: true });
          }
        } catch (err) {
          console.warn(`Failed to award verification points to user ${userId}:`, err);
        }
      }
    } catch (e) {
      console.error("Error in awardPointsOnResolution:", e);
    }
  };

  // 1. UPDATE STATUS
  const handleUpdateStatus = async (newStatus: 'Pending' | 'In Progress' | 'Resolved') => {
    if (!activeIssue || !activeIssue.id) return;
    try {
      const issueRef = doc(db, "issues", activeIssue.id);
      const timestamp = new Date().toISOString();
      const message = `Issue status advanced to ${newStatus} by ${profile?.displayName || "Department head"}`;
      
      const newEvent: TimelineEvent = {
        status: newStatus,
        message,
        timestamp,
        user: profile?.displayName || "Official Authority"
      };

      await updateDoc(issueRef, {
        status: newStatus,
        updatedAt: timestamp,
        timeline: arrayUnion(newEvent),
        ...(newStatus === "Resolved" ? { resolvedAt: timestamp } : {})
      });

      // Send Notification
      await sendNotification(activeIssue, `Your reported issue "${activeIssue.title}" is now marked as "${newStatus}".`);

      // Award Points if resolved
      if (newStatus === "Resolved") {
        await awardPointsOnResolution(activeIssue.id, activeIssue.reporterId);
      }
    } catch (e) {
      console.error("Error updating status:", e);
    }
  };

  // 2. DISPATCH RECOMMENDATION
  const handleGetAiDispatch = async () => {
    if (!activeIssue) return;
    try {
      setAiDispatchLoading(true);
      setAiDispatchResult(null);
      const res = await fetch("/api/ai-dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          department: activeIssue.department,
          priority: activeIssue.priority,
          category: activeIssue.category,
          severity: activeIssue.severity
        })
      });
      const data = await res.json();
      setAiDispatchResult(data);
      if (data.recommendedTeam) {
        setManualTeam(data.recommendedTeam);
      }
    } catch (e) {
      console.error("AI Dispatch recommendation failed:", e);
    } finally {
      setAiDispatchLoading(false);
    }
  };

  // 3. SUBMIT ASSIGNED TEAM
  const handleAssignTeamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIssue || !activeIssue.id || !manualTeam) return;
    try {
      const issueRef = doc(db, "issues", activeIssue.id);
      const timestamp = new Date().toISOString();
      const message = `Maintenance team [${manualTeam}] assigned and dispatched by ${profile?.displayName}`;
      
      const newEvent: TimelineEvent = {
        status: "In Progress",
        message,
        timestamp,
        user: profile?.displayName || "Official Authority"
      };

      await updateDoc(issueRef, {
        assignedTeam: manualTeam,
        status: "In Progress",
        updatedAt: timestamp,
        timeline: arrayUnion(newEvent)
      });

      // Send Notification
      await sendNotification(activeIssue, `Department team "${manualTeam}" has been dispatched to repair your reported issue.`);
      setAiDispatchResult(null);
    } catch (e) {
      console.error("Assign team failed:", e);
    }
  };

  // 4. ADD OFFICIAL COMMENT
  const handlePostOfficialComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIssue || !activeIssue.id || !newCommentText.trim()) return;
    try {
      const text = newCommentText.trim();
      const timestamp = new Date().toISOString();
      
      // Save official update directly to collection
      await addDoc(collection(db, "comments"), {
        issueId: activeIssue.id,
        userId: profile?.uid || "authority",
        userName: `🏛️ ${profile?.displayName || "Department Official"}`,
        userPhoto: profile?.photoURL || null,
        text: `[OFFICIAL UPDATE] ${text}`,
        createdAt: timestamp,
        isOfficial: true
      });

      // Update local timeline event in issue doc
      const issueRef = doc(db, "issues", activeIssue.id);
      const newEvent: TimelineEvent = {
        status: activeIssue.status,
        message: `Official comment added: "${text.substring(0, 45)}..."`,
        timestamp,
        user: profile?.displayName || "Official Authority"
      };

      await updateDoc(issueRef, {
        authorityComment: text,
        updatedAt: timestamp,
        timeline: arrayUnion(newEvent)
      });

      setNewCommentText("");
    } catch (e) {
      console.error("Posting official comment failed:", e);
    }
  };

  // 5. FILE SELECTION & CONVERSION TO BASE64 FOR AI RESOLUTION WITH COMPRESSION
  const compressImage = (file: File, callback: (base64Str: string) => void) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 600;
        const MAX_HEIGHT = 600;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL("image/jpeg", 0.5);
          callback(compressedBase64);
        } else {
          callback(event.target?.result as string);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    compressImage(file, (base64String) => {
      setVerificationImage(base64String);
      setVerificationResult(null);
    });
  };

  // 6. RUN AI RESOLUTION COMPARISON
  const handleVerifyResolution = async () => {
    if (!activeIssue || !verificationImage) return;
    try {
      setVerificationLoading(true);
      setVerificationResult(null);

      const res = await fetch("/api/verify-resolution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalImageBase64: activeIssue.imageUrl,
          completionImageBase64: verificationImage
        })
      });

      const data = await res.json();
      setVerificationResult(data);
    } catch (e) {
      console.error("AI Resolution verification failed:", e);
    } finally {
      setVerificationLoading(false);
    }
  };

  // 7. CONFIRM REPAIR & MARK RESOLVED
  const handleAcceptResolution = async () => {
    if (!activeIssue || !activeIssue.id || !verificationImage) return;
    try {
      const issueRef = doc(db, "issues", activeIssue.id);
      const timestamp = new Date().toISOString();
      const message = `Repair verified by Gemini Vision AI (${verificationResult?.confidenceScore}% confidence). Status closed as Resolved.`;
      
      const newEvent: TimelineEvent = {
        status: "Resolved",
        message,
        timestamp,
        user: "Gemini Vision Auditor",
        image: verificationImage
      };

      await updateDoc(issueRef, {
        status: "Resolved",
        completionImage: verificationImage,
        resolvedAt: timestamp,
        updatedAt: timestamp,
        completionConfidence: verificationResult?.confidenceScore || 100,
        completionExplanation: verificationResult?.explanation || "",
        timeline: arrayUnion(newEvent)
      });

      // Send notification
      await sendNotification(activeIssue, `Great news! The department has successfully resolved and closed your reported issue "${activeIssue.title}".`);
      
      // Award points to reporter and all verifiers on resolution
      await awardPointsOnResolution(activeIssue.id, activeIssue.reporterId);

      // Reset resolution panel states
      setVerificationImage(null);
      setVerificationResult(null);
    } catch (e) {
      console.error("Resolving issue failed:", e);
    }
  };

  // Dynamic filter lists
  const uniqueCategories = Array.from(new Set(issues.map(i => i.category)));

  // Filter computation
  const filteredIssues = issues.filter(issue => {
    if (statusFilter !== "All" && issue.status !== statusFilter) return false;
    if (priorityFilter !== "All" && issue.priority !== priorityFilter) return false;
    if (categoryFilter !== "All" && issue.category !== categoryFilter) return false;
    if (dateFilter !== "All") {
      const ms = new Date().getTime() - new Date(issue.createdAt).getTime();
      const hrs = ms / (1000 * 60 * 60);
      if (dateFilter === "24h" && hrs > 24) return false;
      if (dateFilter === "7d" && hrs > 24 * 7) return false;
      if (dateFilter === "30d" && hrs > 24 * 30) return false;
    }
    return true;
  });

  // Stats computation
  const totalCount = issues.length;
  const pendingCount = issues.filter(i => i.status === "Pending").length;
  const inProgressCount = issues.filter(i => i.status === "In Progress").length;
  const resolvedCount = issues.filter(i => i.status === "Resolved").length;
  const criticalCount = issues.filter(i => i.priority === "Critical" && i.status !== "Resolved").length;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-300 w-full select-none">
      
      {/* 🏛️ HEADER DEPT BOARD */}
      <div className="bg-gradient-to-r from-purple-900 to-indigo-950 rounded-3xl p-6 md:p-8 text-white relative overflow-hidden shadow-xl border border-purple-850 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="absolute -right-10 -bottom-10 w-80 h-80 bg-purple-500/10 blur-3xl pointer-events-none"></div>
        
        <div className="space-y-3 relative z-10">
          <div className="inline-flex items-center gap-1.5 bg-purple-500/25 border border-purple-400/20 px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-purple-200">
            <Building className="w-3.5 h-3.5" /> Official Agency Dashboard
          </div>
          <h1 className="text-2xl md:text-4xl font-black tracking-tight leading-none">
            {authorityDepartment || "Municipal Management"}
          </h1>
          <p className="text-purple-200 text-xs md:text-sm font-light leading-relaxed max-w-xl">
            Coordinating municipal assets, dispatch logistics, and repairs. Use Gemini vision comparison model to audit closed reports automatically.
          </p>
        </div>

        <button
          onClick={logout}
          className="bg-white/10 hover:bg-white/15 text-white border border-white/10 font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md shrink-0 cursor-pointer"
        >
          Logout Admin Portal
        </button>
      </div>

      {/* Detail Drawer overlay */}
      {selectedIssueId && activeIssue && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 flex justify-end backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-3xl h-full shadow-2xl overflow-y-auto flex flex-col justify-between border-l border-slate-200 animate-in slide-in-from-right duration-300">
            
            {/* Drawer Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50 sticky top-0 z-10">
              <button 
                onClick={() => {
                  setSelectedIssueId(null);
                  setAiDispatchResult(null);
                  setVerificationImage(null);
                  setVerificationResult(null);
                }}
                className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 font-bold text-sm"
              >
                <ChevronLeft className="w-4 h-4" /> Return to Dashboard
              </button>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-black px-3 py-1 rounded-full border ${
                  activeIssue.status === "Resolved" ? "bg-emerald-50 border-emerald-200 text-emerald-800" :
                  activeIssue.status === "In Progress" ? "bg-blue-50 border-blue-200 text-blue-800" :
                  "bg-slate-50 border-slate-200 text-slate-600"
                }`}>
                  {activeIssue.status}
                </span>
                <span className={`text-xs font-black px-3 py-1 rounded-full border ${
                  activeIssue.priority === "Critical" ? "bg-red-50 border-red-200 text-red-800 animate-pulse" :
                  activeIssue.priority === "High" ? "bg-orange-50 border-orange-200 text-orange-800" :
                  activeIssue.priority === "Medium" ? "bg-yellow-50 border-yellow-200 text-yellow-800" :
                  "bg-green-50 border-green-200 text-green-800"
                }`}>
                  Priority: {activeIssue.priority}
                </span>
              </div>
            </div>

            {/* Drawer Body */}
            <div className="p-6 md:p-8 space-y-8 flex-grow">
              
              {/* Image & Title Info */}
              <div className="flex flex-col md:flex-row gap-6">
                {activeIssue.videoUrl ? (
                  <video
                    src={activeIssue.videoUrl}
                    controls
                    className="w-full md:w-56 h-48 rounded-2xl object-cover shrink-0 border border-slate-100 bg-slate-50 shadow-sm"
                    poster={activeIssue.imageUrl}
                  />
                ) : (
                  <img
                    src={activeIssue.imageUrl}
                    alt={activeIssue.title}
                    className="w-full md:w-56 h-48 rounded-2xl object-cover shrink-0 border border-slate-100 bg-slate-50 shadow-sm"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=600";
                    }}
                  />
                )}
                <div className="space-y-3 flex-1">
                  <span className="text-[10px] font-extrabold text-blue-700 uppercase tracking-wider bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-md">
                    {activeIssue.category}
                  </span>
                  <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                    {activeIssue.title}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" /> Reported by {activeIssue.reporterName || "Anonymous Hero"} on {new Date(activeIssue.createdAt).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}
                  </p>
                  <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-red-500" /> Coordinates: {activeIssue.latitude?.toFixed(5)}, {activeIssue.longitude?.toFixed(5)}
                  </p>
                  <div className="space-y-2 mt-2">
                    <div className="flex items-center gap-1.5 bg-blue-50/50 border border-blue-100 p-2.5 rounded-xl text-xs text-blue-800">
                      <UserCheck className="w-4 h-4 text-blue-600" />
                      <span><strong>{activeIssue.verificationCount}</strong> citizens have verified this complaint.</span>
                    </div>
                    {activeIssue.incorrectCount > 0 && (
                      <div className="flex items-center gap-1.5 bg-red-50 border border-red-100 p-2.5 rounded-xl text-xs text-red-800">
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                        <span>Flagged as <strong>Fake Issue Report ({activeIssue.incorrectCount})</strong> - Please verify location validity.</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-400">AI-Generated Description</h3>
                <p className="text-sm text-slate-600 leading-relaxed font-light bg-slate-50 border border-slate-100 p-4 rounded-2xl">
                  {activeIssue.description || "No analytical description drafted."}
                </p>
              </div>

              {/* Severity / Routing Telemetry */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-slate-100 bg-white shadow-sm space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Damage Severity</span>
                  <span className="text-sm font-extrabold text-slate-800">{activeIssue.severity}</span>
                </div>
                <div className="p-4 rounded-2xl border border-slate-100 bg-white shadow-sm space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Routed Department</span>
                  <span className="text-sm font-extrabold text-slate-800">{activeIssue.department}</span>
                </div>
              </div>

              {/* 🛠️ DISPATCH ACTIONS / WORKFLOW */}
              {activeIssue.status === "Pending" && (
                <div className="border-t border-slate-100 pt-8 space-y-6">
                  <h3 className="font-black text-base text-slate-900 tracking-tight flex items-center gap-2">
                    <Wrench className="w-5 h-5 text-purple-600" /> Operational Dispatch Logistics
                  </h3>

                  {/* AI Dispatch recommendations */}
                  <div className="bg-slate-50 border border-slate-200/60 p-5 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-purple-600 animate-pulse" /> AI Dispatch Assistant
                        </h4>
                        <p className="text-[10px] text-slate-400">Recommend ideal crew based on priority & category</p>
                      </div>
                      <button
                        onClick={handleGetAiDispatch}
                        disabled={aiDispatchLoading}
                        className="text-xs bg-purple-600 hover:bg-purple-700 text-white font-bold px-3.5 py-1.5 rounded-lg transition-all shadow-sm flex items-center gap-1 cursor-pointer"
                      >
                        {aiDispatchLoading ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                        Get Recommendation
                      </button>
                    </div>

                    {aiDispatchResult && (
                      <div className="bg-white border border-purple-100 p-4 rounded-xl space-y-3 animate-in slide-in-from-top duration-200">
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div className="p-2.5 rounded-lg bg-purple-50/40 border border-purple-100/45">
                            <span className="text-[9px] text-purple-600 uppercase font-black block">Best Maintenance Crew</span>
                            <span className="font-bold text-slate-800 block mt-0.5">{aiDispatchResult.recommendedTeam}</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-purple-50/40 border border-purple-100/45">
                            <span className="text-[9px] text-purple-600 uppercase font-black block">Estimated Repair Hours</span>
                            <span className="font-bold text-slate-800 block mt-0.5">{aiDispatchResult.estimatedHours}</span>
                          </div>
                        </div>
                        <div className="text-xs text-slate-600 leading-relaxed font-light">
                          <strong>Reason:</strong> {aiDispatchResult.reason}
                        </div>
                        <button
                          onClick={() => {
                            setManualTeam(aiDispatchResult.recommendedTeam);
                          }}
                          className="text-[10px] text-purple-700 hover:text-purple-800 font-extrabold flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Accept recommended crew selection
                        </button>
                      </div>
                    )}

                    <form onSubmit={handleAssignTeamSubmit} className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={manualTeam}
                        onChange={(e) => setManualTeam(e.target.value)}
                        placeholder="e.g. Road Crew Alpha"
                        className="flex-grow border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 bg-white text-slate-800"
                      />
                      <button
                        type="submit"
                        disabled={!manualTeam}
                        className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-sm shrink-0 cursor-pointer"
                      >
                        Assign Crew
                      </button>
                    </form>
                    {activeIssue.assignedTeam && (
                      <div className="text-xs text-slate-500 font-medium flex items-center gap-1 mt-2 pt-2 border-t border-slate-100">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>Current Assignment: <strong>{activeIssue.assignedTeam}</strong></span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 🏆 COMPLETED WORK VERIFICATION */}
              <div className="border-t border-slate-100 pt-8 space-y-6">
                <h3 className="font-black text-base text-slate-900 tracking-tight flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600" /> AI-Audited Resolution Verification
                </h3>

                <div className="bg-slate-50 border border-slate-200/60 p-5 rounded-2xl space-y-5">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-800">Upload Final Repair Image</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">We use Gemini Vision to compare damage before and after repair work</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Input selector */}
                    <div className="border-2 border-dashed border-slate-200 hover:border-purple-400 bg-white rounded-2xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-colors relative min-h-[140px]">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      <Upload className="w-8 h-8 text-slate-400 mb-2" />
                      <span className="text-xs font-bold text-slate-600 block">Select Work Photo</span>
                      <span className="text-[9px] text-slate-400 block mt-1">PNG, JPG or JPEG up to 10MB</span>
                    </div>

                    {/* Preview selector */}
                    <div className="bg-white rounded-2xl p-2 border border-slate-100 flex items-center justify-center min-h-[140px]">
                      {verificationImage ? (
                        <div className="relative w-full h-full">
                          <img
                            src={verificationImage}
                            alt="Resolution preview"
                            className="w-full h-32 rounded-xl object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <button
                            onClick={() => setVerificationImage(null)}
                            className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 text-[10px] font-bold"
                          >
                            ×
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">No completion photo selected</span>
                      )}
                    </div>
                  </div>

                  {verificationImage && (
                    <div className="pt-2">
                      <button
                        onClick={handleVerifyResolution}
                        disabled={verificationLoading}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs py-3 rounded-xl transition-all shadow-md shadow-emerald-600/10 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {verificationLoading ? <RefreshCw className="w-4.5 h-4.5 animate-spin" /> : <Sparkles className="w-4.5 h-4.5" />}
                        Run Gemini Vision Audit Comparison
                      </button>
                    </div>
                  )}

                  {verificationResult && (
                    <div className="bg-white border border-emerald-100 p-5 rounded-2xl space-y-4 animate-in zoom-in-95 duration-200">
                      <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                        <span className="text-xs font-extrabold text-slate-700">Gemini Audit Report</span>
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                            verificationResult.repairCompleted ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-red-50 text-red-700 border border-red-200"
                          }`}>
                            Resolved: {verificationResult.repairCompleted ? "YES" : "NO"}
                          </span>
                          <span className="bg-slate-50 border border-slate-100 text-slate-700 px-2 py-0.5 rounded-full text-[10px] font-bold">
                            Confidence: {verificationResult.confidenceScore}%
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed font-light">
                        {verificationResult.explanation}
                      </p>

                      {verificationResult.repairCompleted && (
                        <button
                          onClick={handleAcceptResolution}
                          className="w-full bg-slate-900 hover:bg-slate-950 text-white font-extrabold text-xs py-3 rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                        >
                          <CheckCircle className="w-4 h-4 text-emerald-400" />
                          Accept Suggestion & Close Issue as Resolved
                        </button>
                      )}

                      {!verificationResult.repairCompleted && (
                        <div className="space-y-3">
                          <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-xl">
                            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                            <div className="text-xs text-red-800 leading-normal">
                              <p className="font-bold">Verification Refused</p>
                              <p className="font-normal mt-0.5">Gemini Vision AI determined that the uploaded photo does not satisfy the resolution requirements or match the reported issue. Please upload a clear photo of the completed repair.</p>
                            </div>
                          </div>
                          
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setVerificationImage(null);
                                setVerificationResult(null);
                              }}
                              className="flex-1 bg-slate-900 hover:bg-slate-950 text-white font-extrabold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Upload className="w-4 h-4" />
                              Upload New Photo
                            </button>
                            
                            <button
                              onClick={handleAcceptResolution}
                              className="bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-red-700 font-bold text-[11px] px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer border border-slate-200"
                              title="Bypass Gemini check and resolve the issue manually"
                            >
                              Manual Override
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {activeIssue.completionImage && (
                    <div className="border border-slate-100 bg-white p-4 rounded-xl space-y-2">
                      <span className="text-[10px] text-slate-400 uppercase font-black block">Audited Repair Image</span>
                      <img
                        src={activeIssue.completionImage}
                        alt="Completed repair visual"
                        className="w-full h-36 rounded-lg object-cover"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src = "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=600";
                        }}
                      />
                      {activeIssue.completionExplanation && (
                        <p className="text-[11px] text-slate-500 italic mt-2 leading-relaxed">
                          " {activeIssue.completionExplanation} "
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* TIMELINE TRACKER */}
              <div className="border-t border-slate-100 pt-8 space-y-4">
                <h3 className="font-black text-sm uppercase tracking-wider text-slate-400">Issue Lifetime Timeline</h3>
                
                <div className="space-y-4 relative pl-4 border-l border-slate-100 ml-2">
                  {/* Issue Sighted & Filed (Always Shown) */}
                  <div className="relative">
                    <span className="absolute -left-[21px] top-0 w-3 h-3 rounded-full bg-blue-500 border-2 border-white"></span>
                    <div className="text-xs font-bold text-slate-800">Issue Sighted & Filed</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {new Date(activeIssue.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} | Reported by {activeIssue.reporterName}
                    </div>
                  </div>

                  {/* Issue Status Advanced to Progress */}
                  {(activeIssue.status === "In Progress" || activeIssue.status === "Resolved" || (activeIssue.timeline && activeIssue.timeline.some(evt => evt.status === "In Progress"))) && (
                    <div className="relative">
                      <span className="absolute -left-[21px] top-0 w-3 h-3 rounded-full bg-amber-500 border-2 border-white"></span>
                      <div className="text-xs font-bold text-slate-800">Issue Status Advanced to Progress</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {(() => {
                          const progressEvt = activeIssue.timeline?.find(evt => evt.status === "In Progress");
                          const timestamp = progressEvt?.timestamp || activeIssue.updatedAt || activeIssue.createdAt;
                          const user = progressEvt?.user || "Official Authority";
                          return `${new Date(timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} | Dispatched by ${user}`;
                        })()}
                      </div>
                      {(() => {
                        const progressEvt = activeIssue.timeline?.find(evt => evt.status === "In Progress");
                        if (progressEvt?.message) {
                          return <div className="text-[11px] text-slate-500 mt-1 italic">"{progressEvt.message}"</div>;
                        }
                        if (activeIssue.assignedTeam) {
                          return <div className="text-[11px] text-slate-500 mt-1 italic">"Maintenance team [{activeIssue.assignedTeam}] dispatched."</div>;
                        }
                        return null;
                      })()}
                    </div>
                  )}

                  {/* Issue Status Advanced to Resolved */}
                  {(activeIssue.status === "Resolved" || (activeIssue.timeline && activeIssue.timeline.some(evt => evt.status === "Resolved"))) && (
                    <div className="relative">
                      <span className="absolute -left-[21px] top-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white"></span>
                      <div className="text-xs font-bold text-slate-800">Issue Status Advanced to Resolved</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {(() => {
                          const resolvedEvt = activeIssue.timeline?.find(evt => evt.status === "Resolved");
                          const timestamp = resolvedEvt?.timestamp || activeIssue.resolvedAt || activeIssue.updatedAt || activeIssue.createdAt;
                          const user = resolvedEvt?.user || "Gemini Vision Auditor";
                          return `${new Date(timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} | Verified by ${user}`;
                        })()}
                      </div>
                      {(() => {
                        const resolvedEvt = activeIssue.timeline?.find(evt => evt.status === "Resolved");
                        const explanation = resolvedEvt?.message || activeIssue.completionExplanation;
                        const image = resolvedEvt?.image || activeIssue.completionImage;
                        return (
                          <div className="space-y-1.5 mt-1">
                            {explanation && <div className="text-[11px] text-slate-500 italic">"{explanation}"</div>}
                            {image && (
                              <img 
                                src={image} 
                                className="w-24 h-16 rounded object-cover shadow-sm border border-slate-100" 
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.src = "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=600";
                                }}
                              />
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </div>

              {/* COMMENTS LOG SECTION */}
              <div className="border-t border-slate-100 pt-8 space-y-4">
                <h3 className="font-black text-sm uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <MessageSquare className="w-4.5 h-4.5" /> Direct Message & Comments ({comments.length})
                </h3>

                {/* Send update comment form */}
                <form onSubmit={handlePostOfficialComment} className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    placeholder="Type official update or inspection notes..."
                    className="flex-grow border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 bg-white text-slate-800"
                  />
                  <button
                    type="submit"
                    disabled={!newCommentText.trim()}
                    className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm shrink-0 cursor-pointer"
                  >
                    Post Official Update
                  </button>
                </form>

                {/* Comment streams */}
                <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-1">
                  {comments.map((comment) => {
                    const isOfficial = comment.text.startsWith("[OFFICIAL UPDATE]");
                    return (
                      <div 
                        key={comment.id} 
                        className={`p-3.5 rounded-2xl border text-xs space-y-1 ${
                          isOfficial 
                            ? "bg-purple-50/55 border-purple-100 text-purple-900" 
                            : "bg-slate-50/60 border-slate-100 text-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold text-[10px] text-slate-500">
                          <span className={isOfficial ? "text-purple-700" : ""}>{comment.userName}</span>
                          <span>{new Date(comment.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="leading-relaxed font-light">{comment.text}</p>
                      </div>
                    );
                  })}
                  {comments.length === 0 && (
                    <span className="text-[11px] text-slate-400 block text-center py-6">No discussions logged on this issue yet.</span>
                  )}
                </div>
              </div>

            </div>

            {/* Drawer Footer */}
            <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                onClick={() => {
                  setSelectedIssueId(null);
                  setAiDispatchResult(null);
                  setVerificationImage(null);
                  setVerificationResult(null);
                }}
                className="bg-slate-900 hover:bg-slate-950 text-white font-bold text-xs px-6 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
              >
                Close Drawer
              </button>
            </div>

          </div>
        </div>
      )}

      {/* KPI METRICS STATISTICS HUB */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Total Issues */}
        <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center shrink-0">
            <Building className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">Total Faults</span>
            <span className="text-xl font-black text-slate-950 mt-1 block">{totalCount}</span>
          </div>
        </div>

        {/* Pending Analysis */}
        <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-50 text-slate-500 rounded-xl flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">Pending AI</span>
            <span className="text-xl font-black text-slate-950 mt-1 block">{pendingCount}</span>
          </div>
        </div>

        {/* In Progress */}
        <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">In Progress</span>
            <span className="text-xl font-black text-slate-950 mt-1 block">{inProgressCount}</span>
          </div>
        </div>

        {/* Resolved Successfully */}
        <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">Resolved</span>
            <span className="text-xl font-black text-slate-950 mt-1 block">{resolvedCount}</span>
          </div>
        </div>

        {/* Critical Alerts */}
        <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center shrink-0 animate-pulse">
            <AlertOctagon className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">Critical</span>
            <span className="text-xl font-black text-red-650 mt-1 block">{criticalCount}</span>
          </div>
        </div>

      </div>

      {/* FILTER CONTROL DECK */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-slate-800">
          <SlidersHorizontal className="w-4.5 h-4.5 text-purple-600" />
          <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Complaint Filter Deck</h3>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          
          {/* Status filter */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status Code</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-xs border border-slate-200/80 rounded-xl p-2.5 bg-white text-slate-800"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          {/* Priority filter */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Priority Level</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full text-xs border border-slate-200/80 rounded-xl p-2.5 bg-white text-slate-800"
            >
              <option value="All">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          {/* Category filter */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Issue Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full text-xs border border-slate-200/80 rounded-xl p-2.5 bg-white text-slate-800"
            >
              <option value="All">All Categories</option>
              {uniqueCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Date filter */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Time Window</label>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full text-xs border border-slate-200/80 rounded-xl p-2.5 bg-white text-slate-800"
            >
              <option value="All">All Time</option>
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>

        </div>
      </div>

      {/* RESPONSIVE ISSUES BOARD CARDS */}
      <div className="space-y-4">
        <h3 className="font-extrabold text-sm text-slate-400 uppercase tracking-wider">
          Active Municipal Grievances ({filteredIssues.length})
        </h3>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(item => (
              <div key={item} className="bg-white rounded-3xl p-5 border border-slate-100 space-y-4 animate-pulse">
                <div className="bg-slate-100 rounded-2xl h-44 w-full"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-slate-100 rounded w-2/3"></div>
                  <div className="h-3 bg-slate-100 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredIssues.map((issue) => {
              const dateString = new Date(issue.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
              return (
                <div key={issue.id} className="bg-white rounded-3xl border border-slate-200/70 p-5 shadow-sm space-y-4 flex flex-col justify-between hover:shadow-md transition-all">
                  
                  <div className="space-y-3.5">
                    {/* Visual Card Image cover */}
                    <div className="relative">
                      <img
                        src={issue.imageUrl}
                        alt={issue.title}
                        className="w-full h-44 rounded-2xl object-cover border border-slate-50 bg-slate-50"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src = "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=600";
                        }}
                      />
                      {issue.videoUrl && (
                        <span className="absolute top-2.5 left-2.5 bg-slate-900/80 backdrop-blur-sm text-white text-[9px] font-black uppercase px-2 py-1 rounded-md flex items-center gap-1 shadow-sm">
                          <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse"></span>
                          Video
                        </span>
                      )}
                      <span className={`absolute top-2.5 right-2.5 text-[9px] font-black uppercase px-2.5 py-1 rounded-full border shadow-sm ${
                        issue.status === "Resolved" ? "bg-emerald-50 border-emerald-200 text-emerald-800" :
                        issue.status === "In Progress" ? "bg-blue-50 border-blue-200 text-blue-800" :
                        "bg-slate-50 border-slate-200 text-slate-600"
                      }`}>
                        ● {issue.status}
                      </span>
                    </div>

                    {/* Metadata Header */}
                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-extrabold text-blue-700 uppercase tracking-wider bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">
                          {issue.category}
                        </span>
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-md border ${
                          issue.priority === "Critical" ? "bg-red-50 border-red-200 text-red-800" :
                          issue.priority === "High" ? "bg-orange-50 border-orange-200 text-orange-800" :
                          issue.priority === "Medium" ? "bg-yellow-50 border-yellow-200 text-yellow-800" :
                          "bg-green-50 border-green-200 text-green-800"
                        }`}>
                          {issue.priority}
                        </span>
                      </div>
                      
                      <h4 className="font-extrabold text-slate-900 leading-snug tracking-tight text-sm line-clamp-1 pt-1.5">
                        {issue.title}
                      </h4>
                      <p className="text-xs text-slate-500 font-light line-clamp-2 leading-relaxed">
                        {issue.description}
                      </p>
                    </div>

                    {/* Reporter details and validation votes */}
                    <div className="border-t border-slate-50 pt-3 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                      <span>Reporter: <strong>{issue.reporterName}</strong></span>
                      <div className="flex items-center gap-1.5">
                        <span>Votes: <strong>{issue.verificationCount}</strong></span>
                        {issue.incorrectCount > 0 && (
                          <span className="text-red-600 font-bold bg-red-50 border border-red-100 px-1 py-0.5 rounded text-[9px] uppercase tracking-wider">Fake: {issue.incorrectCount}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedIssueId(issue.id || null)}
                    className="w-full text-center py-2.5 mt-3 border border-purple-100 hover:bg-purple-50 text-purple-700 font-extrabold text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-1 cursor-pointer"
                  >
                    View Details & Dispatches
                  </button>

                </div>
              );
            })}
          </div>
        )}

        {!loading && filteredIssues.length === 0 && (
          <div className="bg-slate-50 border border-dashed border-slate-200 rounded-3xl py-16 text-center text-slate-400 text-sm">
            No complaints matching the selected filters found.
          </div>
        )}
      </div>

    </div>
  );
}
