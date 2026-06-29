export interface TimelineEvent {
  status: string;
  message: string;
  timestamp: string;
  user?: string;
  image?: string;
}

export interface CivicIssue {
  id?: string;
  title: string;
  description: string;
  category: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  priorityReason: string;
  confidence: number;
  department: string;
  status: 'Pending' | 'In Progress' | 'Resolved';
  latitude: number;
  longitude: number;
  imageUrl: string;
  videoUrl?: string;
  reporterId: string;
  reporterName: string;
  reporterPhoto?: string;
  createdAt: string;
  updatedAt: string;
  verificationCount: number;
  incorrectCount: number;
  resolvedAt?: string;
  // Authority department features
  assignedTeam?: string;
  authorityComment?: string;
  completionImage?: string;
  timeline?: TimelineEvent[];
  completionConfidence?: number;
  completionExplanation?: string;
}

export interface Verification {
  id?: string;
  issueId: string;
  userId: string;
  userName: string;
  type: 'verify' | 'incorrect';
  imageUrl?: string;
  createdAt: string;
}

export interface Comment {
  id?: string;
  issueId: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  text: string;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  points: number;
  createdAt: string;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  photoURL?: string;
  points: number;
  rank?: number;
}
