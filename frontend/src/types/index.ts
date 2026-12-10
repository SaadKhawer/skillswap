// ─────────────────────────────────────────────────────────────
// SkillSwap – Frontend TypeScript Types
// Mirrors the Prisma schema for use in React components.
// ─────────────────────────────────────────────────────────────

// ═══════ Enums ═══════

export type UserRole = 'STUDENT' | 'MODERATOR' | 'ADMIN';

export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';

export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';

export type ExchangeRequestStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'DECLINED'
  | 'CANCELLED'
  | 'COMPLETED'
  | 'EXPIRED';

export type SessionStatus =
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type SessionMode = 'ONLINE' | 'IN_PERSON';

export type NotificationType =
  | 'EXCHANGE_REQUEST'
  | 'EXCHANGE_ACCEPTED'
  | 'EXCHANGE_DECLINED'
  | 'SESSION_SCHEDULED'
  | 'SESSION_REMINDER'
  | 'SESSION_COMPLETED'
  | 'SESSION_CANCELLED'
  | 'NEW_REVIEW'
  | 'NEW_MESSAGE'
  | 'REPORT_UPDATE'
  | 'SYSTEM';

export type ReportStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';

export type ReportReason =
  | 'INAPPROPRIATE_BEHAVIOR'
  | 'INAPPROPRIATE_REVIEW'
  | 'SPAM'
  | 'FAKE_PROFILE'
  | 'NO_SHOW'
  | 'HARASSMENT'
  | 'OTHER';

// ═══════ Core Entities ═══════

export interface RatingStats {
  averageRating: number;
  totalReviews: number;
}

export interface User {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  emailNotifications?: boolean;
  skillCredits?: number;
  createdAt: string;
  updatedAt: string;
  profile?: Profile;
  userSkills?: UserSkill[];
  learningGoals?: LearningGoal[];
  profileCompletion?: number;
  ratingStats?: RatingStats;
  lastActiveAt?: string;
  _count?: {
    sessionsAsTeacher?: number;
    sessionsAsLearner?: number;
    reviewsReceived?: number;
    userSkills?: number;
    learningGoals?: number;
    sentRequests?: number;
    receivedRequests?: number;
    reportsReceived?: number;
  };
}

export interface WeeklyAvailabilitySlot {
  day: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
  startTime: string;
  endTime: string;
}

export interface Profile {
  id: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  bio?: string;
  university?: string;
  department?: string;
  semester?: number;
  location?: string;
  website?: string;
  linkedin?: string;
  github?: string;
  timezone: string;
  weeklyAvailability?: WeeklyAvailabilitySlot[] | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

// ═══════ Skills ═══════

export interface SkillCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  sortOrder: number;
  _count?: {
    skills: number;
  };
  createdAt: string;
}

export interface Skill {
  id: string;
  name: string;
  slug: string;
  description?: string;
  categoryId: string;
  category?: SkillCategory;
  userSkills?: UserSkill[];
  learningGoals?: LearningGoal[];
  _count?: {
    userSkills: number;
    learningGoals: number;
  };
  createdAt: string;
}

export interface UserSkill {
  id: string;
  level: SkillLevel;
  description?: string;
  yearsOfExp?: number;
  availability?: string;
  userId: string;
  skillId: string;
  user?: User;
  skill?: Skill;
  createdAt: string;
  updatedAt: string;
}

export interface LearningGoal {
  id: string;
  desiredLevel: SkillLevel;
  note?: string;
  preferences?: string;
  userId: string;
  skillId: string;
  user?: User;
  skill?: Skill;
  createdAt: string;
  updatedAt: string;
}

// ═══════ Exchange Requests ═══════

export interface ExchangeRequest {
  id: string;
  status: ExchangeRequestStatus;
  message?: string;
  senderId: string;
  receiverId: string;
  offeredSkillId: string;
  requestedSkillId: string;
  sender?: User;
  receiver?: User;
  offeredSkill?: Skill;
  requestedSkill?: Skill;
  sessions?: Session[];
  respondedAt?: string;
  completedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    sessions: number;
  };
}

// ═══════ Messaging ═══════

export interface Conversation {
  id: string;
  participants?: ConversationParticipant[];
  messages?: Message[];
  createdAt: string;
  updatedAt: string;
}

export interface ConversationParticipant {
  id: string;
  userId: string;
  conversationId: string;
  user?: User;
  lastReadAt?: string;
  joinedAt: string;
}

export interface Message {
  id: string;
  content: string;
  senderId: string;
  conversationId: string;
  sender?: User;
  conversation?: Conversation;
  editedAt?: string;
  deletedAt?: string;
  createdAt: string;
}

// ═══════ Sessions ═══════

export interface Session {
  id: string;
  status: SessionStatus;
  mode: SessionMode;
  scheduledAt: string;
  startedAt?: string;
  endedAt?: string;
  duration?: number;
  location?: string;
  meetingLink?: string;
  meetingRoom?: string;
  notes?: string;
  collaborativeNotes?: string | null;
  notesLanguage?: string;
  notesUpdatedAt?: string | null;
  whiteboardData?: WhiteboardStroke[] | null;
  teacherId: string;
  learnerId: string;
  skillId: string;
  exchangeRequestId?: string;
  teacher?: User;
  learner?: User;
  skill?: Skill;
  exchangeRequest?: ExchangeRequest;
  reviews?: Review[];
  studyGuide?: SessionStudyGuide | null;
  resources?: SessionResource[];
  createdAt: string;
  updatedAt: string;
}

// ═══════ Reviews ═══════

export interface Review {
  id: string;
  rating: number;
  comment?: string;
  authorId: string;
  targetId: string;
  sessionId: string;
  author?: User;
  target?: User;
  session?: Session;
  createdAt: string;
  updatedAt: string;
}

// ═══════ Notifications ═══════

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  content: string;
  read: boolean;
  referenceId?: string;
  referenceType?: string;
  userId: string;
  createdAt: string;
}

// ═══════ Reports ═══════

export type ReportContextType = 'PROFILE' | 'CHAT' | 'REVIEW' | 'OTHER';

export interface Report {
  id: string;
  reason: ReportReason;
  contextType: ReportContextType;
  description: string;
  status: ReportStatus;
  resolution?: string;
  filerId: string;
  targetId: string;
  reviewId?: string;
  conversationId?: string;
  messageId?: string;
  resolvedById?: string;
  filer?: User;
  target?: User;
  resolvedBy?: User;
  review?: { id: string; rating: number; comment?: string };
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
  adminId: string;
  targetUserId?: string;
  admin?: User;
  targetUser?: User;
  createdAt: string;
}

export interface AdminOverviewResponse {
  range: '7d' | '30d' | '90d';
  stats: {
    totalUsers: number;
    activeUsers: number;
    blockedUsers: number;
    totalSkills: number;
    totalCategories: number;
    totalExchangeRequests: number;
    completedExchanges: number;
    openReports: number;
  };
  charts: {
    usersGrowth: { date: string; label: string; newUsers: number; totalUsers: number }[];
    exchangesByStatus: { status: ExchangeRequestStatus; count: number }[];
    topSkillsByDemand: {
      id: string;
      name: string;
      category: string;
      demand: number;
      teachers: number;
      learners: number;
    }[];
  };
  pendingReports: Report[];
  topCategories: {
    id: string;
    name: string;
    skillsCount: number;
    percentage: number;
  }[];
  recentActivity: {
    id: string;
    kind: 'ADMIN' | 'EXCHANGE';
    title: string;
    description: string;
    actorName: string;
    createdAt: string;
  }[];
}

// ═══════ Auth ═══════

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

// ═══════ Pagination ═══════

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ═══════ Smart Matching ═══════

export interface MatchScoreBreakdown {
  theyTeachYouScore: number;
  youTeachThemScore: number;
  proficiencyScore: number;
  categoryScore: number;
  availabilityScore: number;
}

export interface MatchedTeachItem {
  skill: Skill;
  teacherLevel: SkillLevel;
  desiredLevel: SkillLevel;
  availability?: string;
  yearsOfExp?: number;
}

export interface MatchedLearnItem {
  skill: Skill;
  yourLevel: SkillLevel;
  theirDesiredLevel: SkillLevel;
  availability?: string;
}

export interface MatchRecommendation {
  student: User;
  matchScore: number;
  isReciprocal: boolean;
  scoreBreakdown: MatchScoreBreakdown;
  theyCanTeachYou: MatchedTeachItem[];
  youCanTeachThem: MatchedLearnItem[];
  reasons: string[];
}

export interface RecommendationsResponse extends PaginatedResponse<MatchRecommendation> {
  hasUserSetup: boolean;
}

// ═══════ Student Dashboard ═══════

export interface LearningGoalWithProgress extends LearningGoal {
  completedSessionsCount: number;
  scheduledSessionsCount: number;
}

export interface ProfileCompletionDetail {
  percentage: number;
  completedFields: number;
  totalFields: number;
  missingFields: { key: string; label: string }[];
}

export interface DashboardSummary {
  overview: {
    totalSkillsOffered: number;
    activeExchanges: number;
    pendingRequests: {
      total: number;
      incoming: number;
      outgoing: number;
    };
    completedSessions: number;
    completedSessionsLast30d: number;
    completedSessionsPrev30d: number;
    totalLearningGoals: number;
  };
  profileCompletion: ProfileCompletionDetail;
  learningGoals: LearningGoalWithProgress[];
  recentRequests: ExchangeRequest[];
  upcomingSessions: Session[];
  notifications: {
    items: Notification[];
    unreadCount: number;
  };
  smartMatches: {
    items: MatchRecommendation[];
    hasUserSetup: boolean;
  };
}

export interface AnalyticsPoint {
  date: string;
  label: string;
  sessionsCompleted: number;
  sessionsScheduled: number;
  exchangesCreated: number;
}

export interface DashboardAnalytics {
  range: '7d' | '30d' | '90d';
  series: AnalyticsPoint[];
  totals: {
    sessionsCompleted: number;
    sessionsScheduled: number;
    exchangesCreated: number;
  };
}

export interface MyReviewsResponse {
  ratingStats: RatingStats;
  received: Review[];
  given: Review[];
  eligibleSessions: Session[];
}

export interface UserReviewsResponse {
  ratingStats: RatingStats;
  reviews: Review[];
}

export interface ConversationListItem {
  id: string;
  createdAt: string;
  updatedAt: string;
  otherUser: User | null;
  otherLastReadAt: string | null;
  myLastReadAt: string | null;
  lastMessage: Message | null;
  unreadCount: number;
}

export interface MessagesPageResponse extends PaginatedResponse<Message> {
  otherLastReadAt: string | null;
}

export interface NotificationsPageResponse extends PaginatedResponse<Notification> {
  unreadCount: number;
}

// ═══════ AI Suggestions & Email Logs ═══════

export type AiSuggestionType = 'LEARN' | 'TEACH';

export interface AiSuggestion {
  id: string;
  userId: string;
  skillName: string;
  category?: string | null;
  type: AiSuggestionType;
  reason: string;
  source: 'GEMINI' | 'CATALOG';
  dismissed: boolean;
  createdAt: string;
}

export interface AiSuggestionsResponse {
  suggestions: AiSuggestion[];
  source: 'GEMINI' | 'CATALOG';
  configured: boolean;
  summary: string;
  generatedAt?: string | null;
}

export type EmailStatus = 'SENT' | 'FAILED' | 'SKIPPED';

export interface EmailLog {
  id: string;
  recipientEmail: string;
  subject: string;
  eventType: string;
  status: EmailStatus;
  error?: string | null;
  sentAt?: string | null;
  createdAt: string;
}

// ═══════ Credits, Badges, Study Guides & Certificates ═══════

export type CreditTxType =
  | 'STARTER_BONUS'
  | 'SESSION_TAUGHT'
  | 'SESSION_LEARNED'
  | 'BADGE_BONUS'
  | 'ADMIN_ADJUSTMENT';

export interface CreditTransaction {
  id: string;
  userId: string;
  amount: number;
  balanceAfter: number;
  type: CreditTxType;
  description: string;
  sessionId?: string | null;
  createdAt: string;
}

export interface UserBadge {
  id: string;
  userId: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  awardedAt: string;
}

export interface BadgeCatalogItem {
  slug: string;
  name: string;
  description: string;
  icon: string;
  rule: string;
  unlocked: boolean;
  awardedAt?: string | null;
}

export interface CreditsOverviewResponse {
  balance: number;
  totalEarned: number;
  totalSpent: number;
  completedTaught: number;
  completedLearned: number;
  transactions: CreditTransaction[];
  badges: UserBadge[];
  badgeCatalog: BadgeCatalogItem[];
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  avatar?: string | null;
  university?: string | null;
  department?: string | null;
  skillCredits: number;
  sessionsTaught: number;
  sessionsLearned: number;
  badgesCount: number;
  certificatesCount: number;
  averageRating: number;
  reviewsCount: number;
}

export interface StudyQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SessionStudyGuide {
  id: string;
  sessionId: string;
  summary: string;
  keyTakeaways: string[];
  quizQuestions: StudyQuizQuestion[];
  practiceTasks: string[];
  source: 'GEMINI' | 'FALLBACK';
  learnerScore?: number | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Certificate {
  id: string;
  verificationCode: string;
  userId: string;
  skillName: string;
  title: string;
  sessionsCount: number;
  hoursTaught: number;
  averageRating: number;
  issuedAt: string;
}

export interface EligibleCertificateSkill {
  skillId: string;
  skillName: string;
  sessionsTaught: number;
  totalMinutes: number;
  hoursTaught: number;
  alreadyIssued: boolean;
}

export interface CertificatesOverviewResponse {
  issued: Certificate[];
  eligibleSkills: EligibleCertificateSkill[];
  averageRating: number;
}

export interface CertificateVerificationResponse {
  valid: boolean;
  certificate: Certificate & {
    holder: {
      id: string;
      name: string;
      avatar?: string | null;
      university?: string | null;
      department?: string | null;
    };
  };
}

// ═══════ Whiteboard, Study Vault, Heatmap & AI Copilot ═══════

export interface WhiteboardStroke {
  color: string;
  width: number;
  points: Array<{ x: number; y: number }>;
}

export interface SessionResource {
  id: string;
  sessionId: string;
  uploaderId: string;
  title: string;
  type: 'FILE' | 'LINK';
  url: string;
  fileName?: string | null;
  fileSize?: number | null;
  uploader?: User;
  createdAt: string;
}

export interface CopilotMessage {
  id: string;
  userId: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  createdAt: string;
}

export interface ActivityMetricsResponse {
  xp: number;
  tier: string;
  nextTierXp: number | null;
  currentStreakWeeks: number;
  longestStreakWeeks: number;
  totalActivities: number;
  taughtCount: number;
  learnedCount: number;
  heatmap: Array<{ date: string; count: number }>;
}
