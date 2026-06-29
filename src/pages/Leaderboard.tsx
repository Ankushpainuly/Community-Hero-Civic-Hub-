import React, { useEffect, useState } from "react";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../services/firebase";
import { LeaderboardEntry } from "../types";
import { Trophy, Award, Medal, Sparkles, Star } from "lucide-react";
import { handleFirestoreError, OperationType } from "../utils/firebaseError";

export default function Leaderboard() {
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "leaderboard"), orderBy("points", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const leadersData: LeaderboardEntry[] = [];
      snapshot.forEach((doc) => {
        leadersData.push({ uid: doc.id, ...doc.data() } as LeaderboardEntry);
      });
      setLeaders(leadersData);
      setLoading(false);
    }, (error) => {
      setLoading(false);
      handleFirestoreError(error, OperationType.LIST, "leaderboard");
    });

    return unsubscribe;
  }, []);

  const getRankBadge = (index: number) => {
    switch (index) {
      case 0:
        return <Trophy className="w-6 h-6 text-yellow-500 fill-yellow-100" />;
      case 1:
        return <Medal className="w-6 h-6 text-gray-400 fill-gray-100" />;
      case 2:
        return <Medal className="w-6 h-6 text-amber-600 fill-amber-50" />;
      default:
        return <div className="font-bold text-gray-400 text-sm w-6 text-center">{index + 1}</div>;
    }
  };

  const getHeroTitle = (points: number) => {
    if (points >= 400) return { title: "Grand Civic Marshal", color: "text-amber-700 bg-amber-50 border-amber-200" };
    if (points >= 250) return { title: "Honorary Defender", color: "text-blue-700 bg-blue-50 border-blue-200" };
    if (points >= 150) return { title: "Active Guardian", color: "text-violet-700 bg-violet-50 border-violet-200" };
    return { title: "Civic Trainee", color: "text-gray-500 bg-gray-50 border-gray-100" };
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-300">
      
      {/* Page Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 bg-blue-50 border border-blue-100 rounded-2xl text-blue-600 mb-2">
          <Trophy className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-black text-gray-950 tracking-tight">Civic Leaderboard</h1>
        <p className="text-sm text-gray-500 max-w-md mx-auto">
          Every report (+20), verification (+10), and successful resolution (+30) awards points. Top contributors receive honors as official City Marshals.
        </p>
      </div>

      {/* Top 3 Podium Cards */}
      {leaders.length >= 3 && (
        <div className="grid grid-cols-3 gap-3 pt-4 items-end max-w-lg mx-auto">
          
          {/* Rank 2 (Silver) */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm text-center flex flex-col items-center gap-2 order-1 transform translate-y-3 h-[180px] justify-end">
            <div className="relative">
              <img
                src={leaders[1].photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${leaders[1].displayName}`}
                alt={leaders[1].displayName}
                className="w-12 h-12 rounded-full border bg-gray-50 ring-2 ring-gray-200"
                referrerPolicy="no-referrer"
              />
              <span className="absolute -bottom-1 -right-1 bg-gray-400 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold">2</span>
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-xs text-gray-900 truncate max-w-[80px]">{leaders[1].displayName}</h3>
              <p className="text-[10px] text-gray-400">Silver Defender</p>
            </div>
            <div className="bg-gray-100 text-gray-700 font-extrabold text-xs px-2 py-1 rounded-lg">
              {leaders[1].points} pts
            </div>
          </div>

          {/* Rank 1 (Gold) */}
          <div className="bg-gradient-to-b from-amber-50 to-white p-4 rounded-2xl border-2 border-amber-300 shadow-md text-center flex flex-col items-center gap-2 order-2 h-[210px] justify-end relative">
            <div className="absolute -top-4 bg-amber-400 text-white p-1 rounded-lg shadow-sm shadow-amber-400/20">
              <Star className="w-4 h-4 fill-white" />
            </div>
            <div className="relative">
              <img
                src={leaders[0].photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${leaders[0].displayName}`}
                alt={leaders[0].displayName}
                className="w-16 h-16 rounded-full border bg-gray-50 ring-4 ring-amber-200"
                referrerPolicy="no-referrer"
              />
              <span className="absolute -bottom-1 -right-1 bg-yellow-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ring-2 ring-white">1</span>
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-sm text-gray-900 truncate max-w-[100px]">{leaders[0].displayName}</h3>
              <p className="text-[10px] text-amber-600 font-bold">Grand Marshal</p>
            </div>
            <div className="bg-amber-500 text-white font-black text-sm px-3 py-1 rounded-lg shadow-sm shadow-amber-500/10">
              {leaders[0].points} pts
            </div>
          </div>

          {/* Rank 3 (Bronze) */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm text-center flex flex-col items-center gap-2 order-3 transform translate-y-6 h-[160px] justify-end">
            <div className="relative">
              <img
                src={leaders[2].photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${leaders[2].displayName}`}
                alt={leaders[2].displayName}
                className="w-11 h-11 rounded-full border bg-gray-50 ring-2 ring-amber-600/20"
                referrerPolicy="no-referrer"
              />
              <span className="absolute -bottom-1 -right-1 bg-amber-700 text-white w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold">3</span>
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-xs text-gray-900 truncate max-w-[80px]">{leaders[2].displayName}</h3>
              <p className="text-[10px] text-gray-400">Bronze Defender</p>
            </div>
            <div className="bg-amber-50 text-amber-800 font-extrabold text-xs px-2 py-1 rounded-lg">
              {leaders[2].points} pts
            </div>
          </div>

        </div>
      )}

      {/* Spacing for Podium overlap */}
      <div className="h-6"></div>

      {/* Leaderboard Rankings List */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400 text-sm">Loading ranks...</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {leaders.map((leader, index) => {
              const heroRank = getHeroTitle(leader.points);
              return (
                <div 
                  key={leader.uid} 
                  className={`flex items-center justify-between p-4 px-6 transition-all hover:bg-gray-50/50 ${
                    index < 3 ? "bg-gray-50/20" : ""
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {/* Rank Number / icon */}
                    <div className="w-8 flex items-center justify-center">
                      {getRankBadge(index)}
                    </div>

                    {/* Image */}
                    <img
                      src={leader.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${leader.displayName}`}
                      alt={leader.displayName}
                      className="w-10 h-10 rounded-full border bg-gray-50"
                      referrerPolicy="no-referrer"
                    />

                    {/* Name & Title */}
                    <div className="min-w-0">
                      <span className="font-bold text-sm text-gray-800 block truncate">
                        {leader.displayName}
                      </span>
                      <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border mt-0.5 ${heroRank.color}`}>
                        {heroRank.title}
                      </span>
                    </div>
                  </div>

                  {/* Points display */}
                  <div className="text-right">
                    <span className="text-sm font-black text-gray-900 block">
                      {leader.points}
                    </span>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                      Points
                    </span>
                  </div>
                </div>
              );
            })}

            {leaders.length === 0 && (
              <div className="p-8 text-center text-gray-400 text-sm">No leaderboard entries available yet. Be the first to report!</div>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
