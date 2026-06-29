import { collection, getDocs, setDoc, doc } from "firebase/firestore";
import { db } from "../services/firebase";
import { CivicIssue } from "../types";

export const SAMPLE_ISSUES: CivicIssue[] = [
  {
    id: "sample_pothole_1",
    title: "Large Pothole Group near Crossing",
    description: "A cluster of deep, sharp-edged potholes in the middle lane of the road. Vehicles are swerving sharply to avoid them, causing near-misses during rush hour.",
    category: "Pothole",
    severity: "High",
    priority: "High",
    priorityReason: "Located on a main commuter route. Swerving cars create high accident risk for adjacent lanes and motorcyclists.",
    confidence: 96,
    department: "Road Department",
    status: "In Progress",
    latitude: 28.6139,
    longitude: 77.2090,
    imageUrl: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=600",
    reporterId: "admin_seed",
    reporterName: "Chief Inspector Jack",
    reporterPhoto: "https://api.dicebear.com/7.x/initials/svg?seed=Jack",
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    verificationCount: 8,
    incorrectCount: 0
  },
  {
    id: "sample_garbage_1",
    title: "Illegal Garbage Dumping Site",
    description: "Large heap of domestic plastic garbage, wet waste, and broken furniture piled up on the public sidewalk, attracting stray dogs and flies.",
    category: "Garbage Dump",
    severity: "Medium",
    priority: "Medium",
    priorityReason: "Biohazard and sidewalk blockage. Not an immediate danger to life, but causes public distress and health concerns.",
    confidence: 98,
    department: "Municipal Corporation",
    status: "Pending",
    latitude: 19.0760,
    longitude: 72.8777,
    imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&q=80&w=600",
    reporterId: "admin_seed",
    reporterName: "Eco Guardian Sarah",
    reporterPhoto: "https://api.dicebear.com/7.x/initials/svg?seed=Sarah",
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    verificationCount: 14,
    incorrectCount: 1
  },
  {
    id: "sample_leakage_1",
    title: "Major Mainline Water Leakage",
    description: "Potable water is gushing out of a cracked joint on the water supply pipeline. The entire street corner is flooded with 3 inches of standing water.",
    category: "Water Leakage",
    severity: "High",
    priority: "Critical",
    priorityReason: "Wastage of hundreds of gallons of clean drinking water, combined with localized flooding that threatens basement structures of nearby houses.",
    confidence: 92,
    department: "Water & Sanitation Department",
    status: "Resolved",
    latitude: 12.9716,
    longitude: 77.5946,
    imageUrl: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&q=80&w=600",
    reporterId: "admin_seed",
    reporterName: "Hydrology Tech Mark",
    reporterPhoto: "https://api.dicebear.com/7.x/initials/svg?seed=Mark",
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    verificationCount: 19,
    incorrectCount: 0,
    resolvedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "sample_streetlight_1",
    title: "Broken Streetlight over Crosswalk",
    description: "Streetlight fixture hanging precariously and entirely dark at night. This is a blind corner with an active school crosswalk, making nights highly dangerous.",
    category: "Broken Streetlight",
    severity: "High",
    priority: "High",
    priorityReason: "High public safety risk. Dark crosswalk adjacent to a blind corner significantly increases pedestrian strike risk.",
    confidence: 94,
    department: "Electricity Department",
    status: "Pending",
    latitude: 26.9124,
    longitude: 75.7873,
    imageUrl: "https://images.unsplash.com/photo-1508873696983-2df519f0397e?auto=format&fit=crop&q=80&w=600",
    reporterId: "admin_seed",
    reporterName: "Safety Watch Jane",
    reporterPhoto: "https://api.dicebear.com/7.x/initials/svg?seed=Jane",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    verificationCount: 2,
    incorrectCount: 0
  }
];

export async function seedDatabaseIfEmpty() {
  try {
    const issuesSnap = await getDocs(collection(db, "issues"));
    if (issuesSnap.empty) {
      console.log("Firestore is empty. Seeding community issues...");
      for (const issue of SAMPLE_ISSUES) {
        await setDoc(doc(db, "issues", issue.id!), issue);
      }

      // Also seed some sample leaderboard members
      const sampleLeaders = [
        { uid: "admin_seed", displayName: "Hydrology Tech Mark", points: 420, photoURL: "https://api.dicebear.com/7.x/initials/svg?seed=Mark" },
        { uid: "sarah_seed", displayName: "Eco Guardian Sarah", points: 310, photoURL: "https://api.dicebear.com/7.x/initials/svg?seed=Sarah" },
        { uid: "jack_seed", displayName: "Chief Inspector Jack", points: 280, photoURL: "https://api.dicebear.com/7.x/initials/svg?seed=Jack" },
        { uid: "jane_seed", displayName: "Safety Watch Jane", points: 190, photoURL: "https://api.dicebear.com/7.x/initials/svg?seed=Jane" }
      ];

      for (const leader of sampleLeaders) {
        await setDoc(doc(db, "users", leader.uid), {
          uid: leader.uid,
          email: `${leader.uid}@communityhero.org`,
          displayName: leader.displayName,
          photoURL: leader.photoURL,
          points: leader.points,
          createdAt: new Date().toISOString()
        });

        await setDoc(doc(db, "leaderboard", leader.uid), leader);
      }
      console.log("Database seeded successfully!");
    }
  } catch (error) {
    console.warn("Auto-seeding skipped or failed (likely permissions / sandbox rules):", error);
  }
}
