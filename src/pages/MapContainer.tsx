import React, { useEffect, useState, useRef } from "react";
import { collection, onSnapshot, doc, updateDoc, increment, addDoc, query, where, orderBy, getDocs, arrayUnion, deleteDoc } from "firebase/firestore";
import { db } from "../services/firebase";
import { useAuth } from "../context/AuthContext";
import { CivicIssue, Comment, Verification } from "../types";
import { handleFirestoreError, OperationType } from "../utils/firebaseError";
import { 
  APIProvider, 
  Map, 
  AdvancedMarker, 
  InfoWindow, 
  Pin, 
  useAdvancedMarkerRef 
} from "@vis.gl/react-google-maps";
import { 
  ShieldCheck, 
  AlertTriangle, 
  MessageSquare, 
  CheckCircle, 
  Clock, 
  Send,
  User,
  Sparkles,
  Award,
  Filter,
  X,
  Plus
} from "lucide-react";

// Google Maps Javascript API Key Injection
const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  "";

const hasValidKey = Boolean(API_KEY) && API_KEY !== "YOUR_API_KEY";

export default function MapContainer() {
  const { user, profile, addPoints, isAuthority } = useAuth();
  const [issues, setIssues] = useState<CivicIssue[]>([]);
  const [loading, setLoading] = useState(true);

  // Map Filter state
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");

  // Selected Marker State
  const [selectedIssue, setSelectedIssue] = useState<CivicIssue | null>(null);
  
  // Comments state for selected issue
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  // Real-time Issues Listener
  useEffect(() => {
    const q = collection(db, "issues");
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const issuesData: CivicIssue[] = [];
      snapshot.forEach((doc) => {
        issuesData.push({ id: doc.id, ...doc.data() } as CivicIssue);
      });
      setIssues(issuesData);
      setLoading(false);

      // Keep selected issue updated with real-time counters
      if (selectedIssue) {
        const updated = issuesData.find(i => i.id === selectedIssue.id);
        if (updated) setSelectedIssue(updated);
      }
    }, (error) => {
      setLoading(false);
      handleFirestoreError(error, OperationType.LIST, "issues");
    });

    return unsubscribe;
  }, [selectedIssue?.id]);

  // Real-time Comments Listener for selected issue
  useEffect(() => {
    if (!selectedIssue?.id) {
      setComments([]);
      return;
    }

    const q = query(
      collection(db, "comments"),
      where("issueId", "==", selectedIssue.id),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const commentsData: Comment[] = [];
      snapshot.forEach((doc) => {
        commentsData.push({ id: doc.id, ...doc.data() } as Comment);
      });
      setComments(commentsData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `comments[issueId=${selectedIssue.id}]`);
    });

    return unsubscribe;
  }, [selectedIssue?.id]);

  // Real-time listener for current user's verification/flag status on selected issue
  const [userVerification, setUserVerification] = useState<Verification | null>(null);

  useEffect(() => {
    if (!selectedIssue?.id || !user?.uid) {
      setUserVerification(null);
      return;
    }

    const q = query(
      collection(db, "verifications"),
      where("issueId", "==", selectedIssue.id),
      where("userId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const docSnap = snapshot.docs[0];
        setUserVerification({ id: docSnap.id, ...docSnap.data() } as Verification);
      } else {
        setUserVerification(null);
      }
    }, (error) => {
      console.warn("Failed to listen to user verification:", error);
    });

    return unsubscribe;
  }, [selectedIssue?.id, user?.uid]);

  // Color mappings for Marker pins
  const getMarkerColor = (status: string) => {
    switch (status) {
      case "Pending":
        return "#EF4444"; // Red
      case "Verified":
        return "#F59E0B"; // Orange
      case "In Progress":
        return "#3B82F6"; // Blue
      case "Resolved":
        return "#10B981"; // Green
      default:
        return "#6B7280";
    }
  };

  // Filter Issues
  const filteredIssues = issues.filter(issue => {
    const matchesCat = selectedCategory === "All" || issue.category === selectedCategory;
    const matchesStatus = selectedStatus === "All" || issue.status === selectedStatus;
    return matchesCat && matchesStatus;
  });

  // Extract unique categories for filtering
  const categories = ["All", ...Array.from(new Set(issues.map(i => i.category)))];

  // Action: Community Verification (+10 points)
  const handleVerify = async (issueId: string) => {
    if (!user) {
      alert("Please sign in to verify issues.");
      return;
    }

    try {
      // Check if user has already verified this issue in the 'verifications' collection
      const q = query(
        collection(db, "verifications"),
        where("issueId", "==", issueId),
        where("userId", "==", user.uid)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        alert("You have already verified or flagged this issue!");
        return;
      }

      // Record a sub-collection verification log
      try {
        await addDoc(collection(db, "verifications"), {
          issueId: issueId,
          userId: user.uid,
          userName: user.displayName || "Civic Hero",
          type: "verify",
          createdAt: new Date().toISOString()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, "verifications");
      }

      const issueRef = doc(db, "issues", issueId);
      const timestamp = new Date().toISOString();
      const newEvent = {
        status: selectedIssue?.status || "Pending",
        message: `Issue verified by citizen: ${user.displayName || "Civic Hero"}`,
        timestamp,
        user: user.displayName || "Civic Hero"
      };

      try {
        await updateDoc(issueRef, {
          verificationCount: increment(1),
          updatedAt: timestamp,
          timeline: arrayUnion(newEvent)
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `issues/${issueId}`);
      }

      alert("Verification logged! You will be awarded +10 Civic Points once the authorities resolve this issue.");
    } catch (e) {
      console.error("Error verifying issue", e);
    }
  };

  // Action: Report Incorrect (-1 point risk but flags database)
  const handleReportIncorrect = async (issueId: string) => {
    if (!user) {
      alert("Please sign in first.");
      return;
    }

    try {
      // Check if user has already verified/flagged this issue
      const q = query(
        collection(db, "verifications"),
        where("issueId", "==", issueId),
        where("userId", "==", user.uid)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        alert("You have already verified or flagged this issue!");
        return;
      }

      // Record flag as verification type: incorrect
      try {
        await addDoc(collection(db, "verifications"), {
          issueId: issueId,
          userId: user.uid,
          userName: user.displayName || "Civic Hero",
          type: "incorrect",
          createdAt: new Date().toISOString()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, "verifications");
      }

      const issueRef = doc(db, "issues", issueId);
      const timestamp = new Date().toISOString();
      const newEvent = {
        status: selectedIssue?.status || "Pending",
        message: `Issue flagged as incorrect by citizen: ${user.displayName || "Civic Hero"}`,
        timestamp,
        user: user.displayName || "Civic Hero"
      };

      try {
        await updateDoc(issueRef, {
          incorrectCount: increment(1),
          updatedAt: timestamp,
          timeline: arrayUnion(newEvent)
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `issues/${issueId}`);
      }

      alert("Flag logged! Municipal authorities will review this coordinate.");
    } catch (e) {
      console.error("Error flagging issue", e);
    }
  };

  // Action: Cancel verification/flag action
  const handleCancelAction = async (issueId: string) => {
    if (!user || !userVerification) return;
    try {
      const issueRef = doc(db, "issues", issueId);
      const verId = userVerification.id;
      const prevType = userVerification.type;
      const timestamp = new Date().toISOString();
      const newEvent = {
        status: selectedIssue?.status || "Pending",
        message: `${prevType === "verify" ? "Verification" : "Flag"} cancelled by citizen: ${user.displayName || "Civic Hero"}`,
        timestamp,
        user: user.displayName || "Civic Hero"
      };

      // 1. Delete verification/flag document
      try {
        await deleteDoc(doc(db, "verifications", verId!));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `verifications/${verId}`);
      }

      // 2. Decrement appropriate count in issue
      try {
        await updateDoc(issueRef, {
          ...(prevType === "verify" 
            ? { verificationCount: increment(-1) } 
            : { incorrectCount: increment(-1) }
          ),
          updatedAt: timestamp,
          timeline: arrayUnion(newEvent)
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `issues/${issueId}`);
      }

      alert(`${prevType === "verify" ? "Verification" : "Flag"} has been cancelled successfully.`);
    } catch (e) {
      console.error("Error cancelling action", e);
    }
  };

  // Action: Update Status (Authority control)
  const handleStatusUpdate = async (issueId: string, newStatus: "Pending" | "In Progress" | "Resolved") => {
    if (!isAuthority) {
      alert("Only authorized officials can manually change issue status.");
      return;
    }
    try {
      const issueRef = doc(db, "issues", issueId);
      const isResolvedNow = newStatus === "Resolved";
      const resolvedAt = isResolvedNow ? new Date().toISOString() : null;

      try {
        await updateDoc(issueRef, {
          status: newStatus,
          resolvedAt: resolvedAt,
          updatedAt: new Date().toISOString()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `issues/${issueId}`);
      }

      // Award +30 points to the original reporter when resolved!
      if (isResolvedNow && selectedIssue?.reporterId) {
        try {
          const userRef = doc(db, "users", selectedIssue.reporterId);
          try {
            await updateDoc(userRef, {
              points: increment(30)
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, `users/${selectedIssue.reporterId}`);
          }
          // Update leaderboard
          try {
            await updateDoc(doc(db, "leaderboard", selectedIssue.reporterId), {
              points: increment(30)
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, `leaderboard/${selectedIssue.reporterId}`);
          }
          alert(`Status set to Resolved! The original reporter (${selectedIssue.reporterName}) was awarded +30 points!`);
        } catch (e) {
          console.warn("Could not award reporter points, likely mock profile ID", e);
        }
      } else {
        alert(`Status updated to: ${newStatus}`);
      }
    } catch (e) {
      console.error("Error updating status", e);
    }
  };

  // Action: Post Comment
  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedIssue?.id || !user) return;

    setSubmittingComment(true);
    try {
      try {
        await addDoc(collection(db, "comments"), {
          issueId: selectedIssue.id,
          userId: user.uid,
          userName: user.displayName || "Civic Hero",
          userPhoto: user.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${user.displayName}`,
          text: newComment.trim(),
          createdAt: new Date().toISOString()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, "comments");
      }
      setNewComment("");
    } catch (e) {
      console.error("Failed to post comment", e);
    } finally {
      setSubmittingComment(false);
    }
  };

  // Rendering Splash screen if API key is not ready (Rule 1C)
  if (!hasValidKey) {
    return (
      <div className="flex items-center justify-center min-h-[90vh] bg-slate-50 p-4 font-sans text-slate-900">
        <div className="bg-white rounded-3xl p-8 max-w-lg w-full border border-slate-200 shadow-2xl text-center space-y-6">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto shadow-inner animate-pulse">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-slate-950 tracking-tight">Google Maps Key Required</h2>
            <p className="text-sm text-slate-500">
              The Civic Map requires a valid Google Maps Platform API Key to render custom Advanced Map Markers.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl text-left border border-slate-200/80 text-xs leading-relaxed space-y-3">
            <p className="font-bold text-slate-700">Setup Instructions:</p>
            <ol className="list-decimal pl-4 space-y-2 text-slate-600 font-medium">
              <li>
                Get an API key:{" "}
                <a 
                  href="https://console.cloud.google.com/google/maps-apis/start?utm_campaign=gmp-code-assist-ais" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-700 underline"
                >
                  console.cloud.google.com
                </a>
              </li>
              <li>Open <strong>Settings</strong> (⚙️ gear icon, top-right corner).</li>
              <li>Select <strong>Secrets</strong>.</li>
              <li>Create a secret with name <code>GOOGLE_MAPS_PLATFORM_KEY</code> and paste your key.</li>
            </ol>
          </div>

          <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
            App will automatically rebuild after adding secrets
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row h-[90vh] relative animate-in fade-in duration-300">
      
      {/* MAP VIEWER */}
      <div className="flex-grow h-full relative border-r border-slate-200 bg-slate-50">
        
        {/* Real-time filters row overlapping the map */}
        <div className="absolute top-4 left-4 z-10 flex flex-wrap gap-2.5 bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200 shadow-lg max-w-[calc(100%-2rem)]">
          
          {/* Category Selector */}
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs font-bold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="border-l border-slate-200 h-4"></div>

          {/* Status Selector */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs font-bold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>

        </div>

        {/* MAP CANVAS COMPONENT */}
        <APIProvider apiKey={API_KEY} version="weekly">
          <Map
            defaultCenter={{ lat: 20.5937, lng: 78.9629 }} // India Center default
            defaultZoom={5}
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]} // Required attribution ID
            style={{ width: "100%", height: "100%" }}
          >
            {filteredIssues.map((issue) => (
              <AdvancedMarker
                key={issue.id}
                position={{ lat: issue.latitude, lng: issue.longitude }}
                onClick={() => setSelectedIssue(issue)}
                title={issue.title}
              >
                <Pin 
                  background={getMarkerColor(issue.status)} 
                  glyphColor="#fff" 
                  borderColor="#fff"
                />
              </AdvancedMarker>
            ))}
          </Map>
        </APIProvider>
      </div>

      {/* SELECTED ISSUE DETAILS DRAWER PANEL */}
      {selectedIssue && (
        <div className="w-full lg:w-[420px] bg-white h-full shrink-0 flex flex-col border-t lg:border-t-0 border-slate-200 shadow-2xl z-20 overflow-hidden animate-in slide-in-from-right-12 duration-300">
          
          {/* Drawer Header */}
          <div className="p-4.5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full text-white`} style={{ backgroundColor: getMarkerColor(selectedIssue.status) }}>
                ● {selectedIssue.status}
              </span>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                {selectedIssue.category}
              </span>
            </div>
            <button
              onClick={() => setSelectedIssue(null)}
              className="p-1.5 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-grow overflow-y-auto p-5 space-y-5">
            
            {/* Image / Video Media Element */}
            <div className="h-44 rounded-2xl overflow-hidden border border-slate-100 bg-slate-50 relative">
              {selectedIssue.videoUrl ? (
                <video 
                  src={selectedIssue.videoUrl} 
                  controls 
                  className="w-full h-full object-cover"
                  poster={selectedIssue.imageUrl}
                />
              ) : (
                <img 
                  src={selectedIssue.imageUrl} 
                  alt={selectedIssue.title} 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.src = "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=600";
                  }}
                />
              )}
            </div>

            {/* Info Title & reporter */}
            <div className="space-y-1.5">
              <h2 className="text-lg font-black text-slate-950 leading-tight">{selectedIssue.title}</h2>
              <p className="text-xs text-slate-500 leading-relaxed">{selectedIssue.description}</p>
              
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 mt-2">
                <img 
                  src={selectedIssue.reporterPhoto || `https://api.dicebear.com/7.x/initials/svg?seed=${selectedIssue.reporterName}`}
                  alt={selectedIssue.reporterName} 
                  className="w-6 h-6 rounded-full border bg-slate-50"
                  referrerPolicy="no-referrer"
                />
                <span className="text-xs text-slate-600 font-semibold">
                  Reported by {selectedIssue.reporterName}
                </span>
              </div>
            </div>

            {/* Severity Priority block */}
            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50/50 p-3.5 rounded-2xl border border-slate-100 shadow-inner">
              <div>
                <span className="text-[9px] text-slate-400 font-bold block">URGENCY SEVERITY</span>
                <span className="font-extrabold text-slate-800">{selectedIssue.severity}</span>
              </div>
              <div>
                <span className="text-[9px] text-slate-400 font-bold block">RESPONSIBLE DEPT</span>
                <span className="font-extrabold text-slate-800">{selectedIssue.department}</span>
              </div>
              <div className="col-span-2 border-t border-slate-200/60 mt-2 pt-2">
                <span className="text-[9px] text-blue-800 font-bold uppercase block tracking-wider">Priority Logic Justification</span>
                <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed italic">"{selectedIssue.priorityReason}"</p>
              </div>
            </div>

            {/* Action Counters / Verification Button */}
            <div className="space-y-3">
              <div className="flex flex-col gap-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-600">Community Verifications:</span>
                  <span className="font-black text-blue-600">{selectedIssue.verificationCount} votes</span>
                </div>
                {selectedIssue.incorrectCount > 0 && (
                  <div className="flex items-center justify-between text-[11px] text-red-600 font-bold bg-red-50 border border-red-100 px-2 py-1 rounded-md">
                    <span>Flagged as Fake Report:</span>
                    <span>{selectedIssue.incorrectCount} reports</span>
                  </div>
                )}
              </div>

              {selectedIssue.status !== "Resolved" && (
                <div className="space-y-2">
                  {userVerification ? (
                    <div className="space-y-1">
                      <p className="text-[10px] text-slate-500 font-medium text-center">
                        You have {userVerification.type === "verify" ? "verified" : "flagged"} this issue.
                      </p>
                      <button
                        onClick={() => handleCancelAction(selectedIssue.id!)}
                        className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-slate-200 shadow-sm"
                      >
                        <X className="w-4 h-4 text-slate-500" />
                        Cancel {userVerification.type === "verify" ? "Verification" : "Flag"}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleVerify(selectedIssue.id!)}
                        className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/10 transition-all cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Verify (+10 pts)
                      </button>
                      <button
                        onClick={() => handleReportIncorrect(selectedIssue.id!)}
                        className="border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        Flag Error
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>


            {/* TIMELINE TRACKER */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <span className="text-xs font-bold text-slate-800 block flex items-center gap-1.5 uppercase tracking-wider text-slate-400">
                Issue Lifetime Timeline
              </span>
              
              <div className="space-y-4 relative pl-4 border-l border-slate-100 ml-2 py-1">
                {/* Issue Sighted & Filed (Always Shown) */}
                <div className="relative">
                  <span className="absolute -left-[21px] top-0.5 w-3 h-3 rounded-full bg-blue-500 border-2 border-white"></span>
                  <div className="text-xs font-bold text-slate-800">Issue Sighted & Filed</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {new Date(selectedIssue.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} | Reported by {selectedIssue.reporterName}
                  </div>
                </div>

                {/* Issue Status Advanced to Progress */}
                {(selectedIssue.status === "In Progress" || selectedIssue.status === "Resolved" || (selectedIssue.timeline && selectedIssue.timeline.some(evt => evt.status === "In Progress"))) && (
                  <div className="relative">
                    <span className="absolute -left-[21px] top-0.5 w-3 h-3 rounded-full bg-amber-500 border-2 border-white"></span>
                    <div className="text-xs font-bold text-slate-800">Issue Status Advanced to Progress</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {(() => {
                        const progressEvt = selectedIssue.timeline?.find(evt => evt.status === "In Progress");
                        const timestamp = progressEvt?.timestamp || selectedIssue.updatedAt || selectedIssue.createdAt;
                        const user = progressEvt?.user || "Official Authority";
                        return `${new Date(timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} | Dispatched by ${user}`;
                      })()}
                    </div>
                    {(() => {
                      const progressEvt = selectedIssue.timeline?.find(evt => evt.status === "In Progress");
                      if (progressEvt?.message) {
                        return <div className="text-[11px] text-slate-500 mt-1 italic">"{progressEvt.message}"</div>;
                      }
                      if (selectedIssue.assignedTeam) {
                        return <div className="text-[11px] text-slate-500 mt-1 italic">"Maintenance team [{selectedIssue.assignedTeam}] dispatched."</div>;
                      }
                      return null;
                    })()}
                  </div>
                )}

                {/* Issue Status Advanced to Resolved */}
                {(selectedIssue.status === "Resolved" || (selectedIssue.timeline && selectedIssue.timeline.some(evt => evt.status === "Resolved"))) && (
                  <div className="relative">
                    <span className="absolute -left-[21px] top-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white"></span>
                    <div className="text-xs font-bold text-slate-800">Issue Status Advanced to Resolved</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {(() => {
                        const resolvedEvt = selectedIssue.timeline?.find(evt => evt.status === "Resolved");
                        const timestamp = resolvedEvt?.timestamp || selectedIssue.resolvedAt || selectedIssue.updatedAt || selectedIssue.createdAt;
                        const user = resolvedEvt?.user || "Gemini Vision Auditor";
                        return `${new Date(timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} | Verified by ${user}`;
                      })()}
                    </div>
                    {(() => {
                      const resolvedEvt = selectedIssue.timeline?.find(evt => evt.status === "Resolved");
                      const explanation = resolvedEvt?.message || selectedIssue.completionExplanation;
                      const image = resolvedEvt?.image || selectedIssue.completionImage;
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


            {/* Real-time comments section */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <span className="text-xs font-bold text-slate-800 block flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-slate-400" /> Community Log ({comments.length})
              </span>

              <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                {comments.map((comment) => (
                  <div key={comment.id} className="bg-slate-50/40 p-2.5 rounded-xl border border-slate-100 space-y-1">
                    <div className="flex items-center gap-2">
                      <img 
                        src={comment.userPhoto || `https://api.dicebear.com/7.x/initials/svg?seed=${comment.userName}`} 
                        alt={comment.userName} 
                        className="w-4 h-4 rounded-full border border-slate-200"
                        referrerPolicy="no-referrer"
                      />
                      <span className="text-[10px] font-bold text-slate-700">{comment.userName}</span>
                      <span className="text-[9px] text-slate-400 ml-auto">
                        {new Date(comment.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-normal pl-6">{comment.text}</p>
                  </div>
                ))}
                {comments.length === 0 && (
                  <span className="text-[11px] text-slate-400 block text-center py-4">No citizen comments logged yet.</span>
                )}
              </div>

              {/* Post Comment Input */}
              {user && (
                <form onSubmit={handlePostComment} className="flex gap-2">
                  <input
                    type="text"
                    required
                    disabled={submittingComment}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Log comments or coordinates..."
                    className="flex-grow border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 bg-white"
                  />
                  <button
                    type="submit"
                    disabled={submittingComment || !newComment.trim()}
                    className="bg-blue-600 hover:bg-blue-700 text-white p-2.5 rounded-xl shrink-0 flex items-center justify-center cursor-pointer shadow-sm shadow-blue-600/10"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
