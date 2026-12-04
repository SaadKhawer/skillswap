export interface BadgeDefinition {
  slug: string;
  name: string;
  description: string;
  icon: string;
  rule: string;
}

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    slug: 'FIRST_SWAP',
    name: 'First Skill Swap',
    description: 'Completed your first peer learning or teaching session.',
    icon: 'Sparkles',
    rule: 'Complete 1 session (teach or learn)',
  },
  {
    slug: 'CAMPUS_MENTOR',
    name: 'Campus Mentor',
    description: 'Taught 3 or more verified peer sessions on SkillSwap.',
    icon: 'GraduationCap',
    rule: 'Teach 3 completed sessions',
  },
  {
    slug: 'FIVE_STAR_PEER',
    name: 'Five-Star Peer',
    description: 'Earned a 5-star review from a peer exchange partner.',
    icon: 'Star',
    rule: 'Receive a 5.0 peer rating',
  },
  {
    slug: 'QUIZ_MASTER',
    name: 'Quiz Champion',
    description: 'Scored 80% or higher on an AI post-session study quiz.',
    icon: 'Brain',
    rule: 'Score 80%+ on an AI study quiz',
  },
  {
    slug: 'COLLABORATIVE_PEER',
    name: 'Active Contributor',
    description: 'Completed 5 or more total skill exchange sessions.',
    icon: 'Trophy',
    rule: 'Complete 5 total sessions',
  },
];
