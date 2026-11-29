export const SKILL_CATEGORIES = [
  { id: 'programming', label: 'Programming', slug: 'programming', icon: 'Code2' },
  { id: 'design', label: 'Design', slug: 'design', icon: 'Palette' },
  { id: 'languages', label: 'Languages', slug: 'languages', icon: 'Globe' },
  { id: 'music', label: 'Music', slug: 'music', icon: 'Music' },
  { id: 'math', label: 'Mathematics', slug: 'mathematics', icon: 'Calculator' },
  { id: 'science', label: 'Science', slug: 'science', icon: 'FlaskConical' },
  { id: 'writing', label: 'Writing', slug: 'writing', icon: 'PenTool' },
  { id: 'business', label: 'Business', slug: 'business', icon: 'Briefcase' },
  { id: 'photography', label: 'Photography', slug: 'photography', icon: 'Camera' },
  { id: 'fitness', label: 'Fitness', slug: 'fitness', icon: 'Dumbbell' },
  { id: 'cooking', label: 'Cooking', slug: 'cooking', icon: 'ChefHat' },
  { id: 'other', label: 'Other', slug: 'other', icon: 'Sparkles' },
] as const;

export const SKILL_LEVELS = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
  { value: 'EXPERT', label: 'Expert' },
] as const;

export const EXCHANGE_REQUEST_STATUS = {
  PENDING: { label: 'Pending', color: 'warning' },
  ACCEPTED: { label: 'Accepted', color: 'success' },
  REJECTED: { label: 'Rejected', color: 'destructive' },
  DECLINED: { label: 'Declined', color: 'destructive' },
  CANCELLED: { label: 'Cancelled', color: 'secondary' },
  COMPLETED: { label: 'Completed', color: 'default' },
  EXPIRED: { label: 'Expired', color: 'secondary' },
} as const;

export const SESSION_STATUS = {
  SCHEDULED: { label: 'Scheduled', color: 'default' },
  IN_PROGRESS: { label: 'In Progress', color: 'warning' },
  COMPLETED: { label: 'Completed', color: 'success' },
  CANCELLED: { label: 'Cancelled', color: 'secondary' },
  NO_SHOW: { label: 'No Show', color: 'destructive' },
} as const;

export const REPORT_REASONS = {
  INAPPROPRIATE_BEHAVIOR: 'Inappropriate Behavior',
  INAPPROPRIATE_REVIEW: 'Inappropriate Review',
  SPAM: 'Spam',
  FAKE_PROFILE: 'Fake Profile',
  NO_SHOW: 'No Show',
  HARASSMENT: 'Harassment',
  OTHER: 'Other',
} as const;
