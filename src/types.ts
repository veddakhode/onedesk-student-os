export type ThemeMode = 'dark' | 'light';
export type AppearanceId = 'carbon' | 'obsidian' | 'sapphire' | 'playful';

export type ViewId =
  | 'today'
  | 'classes'
  | 'study'
  | 'doubts'
  | 'focus'
  | 'oral'
  | 'exams'
  | 'writing'
  | 'colleges'
  | 'hostels'
  | 'wallet'
  | 'community'
  | 'reels'
  | 'career'
  | 'picture'
  | 'competitors'
  | 'architecture'
  | 'money'
  | 'backend';

export type StudentStage = 'entrance_prep' | 'college_hunt' | 'in_college' | 'job_hunt';

export interface StudentProfile {
  id: number;
  name: string;
  school: string;
  major: string;
  year_label: string;
  target_role: string;
  streak_days: number;
  xp_points: number;
  daily_goal_minutes: number;
  stage: StudentStage;
  campus_token: string;
  privacy_shield: number;
  reels_unlocked: number;
  pinned_college_id?: string | null;
  pinned_hostel_id?: string | null;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  instructor: string;
  room: string;
  schedule_days: string;
  schedule_time: string;
  credits: number;
  current_pct: number;
  target_pct: number;
  color_tag: string;
}

export interface StudentTask {
  id: string;
  course_id: string | null;
  title: string;
  kind: string;
  due_date: string;
  priority: string;
  weight_pct: number;
  status: string;
}

export interface StudyNote {
  id: string;
  course_id: string;
  title: string;
  body: string;
  tags: string;
  updated_at: string;
}

export interface Flashcard {
  id: string;
  course_id: string;
  front: string;
  back: string;
  ease_level: number;
  interval_days: number;
  reviews_count: number;
  next_due_at: string;
}

export interface Habit {
  id: string;
  title: string;
  target_per_week: number;
  done_this_week: number;
  checked_today: number;
}

export interface ActivityItem {
  id: number;
  area: string;
  action: string;
  item_id: string;
  message: string;
  created_at: string;
}

export interface MarketGap {
  id: string;
  rank: number;
  title: string;
  short_name: string;
  route_key: ViewId;
  line_color: string;
  problem: string;
  why_others_fail: string;
  who_pays: string;
  pricing_idea: string;
  why_it_sticks: string;
  first_version: string;
  build_phase: string;
}

export interface MarketFact {
  id: number;
  label: string;
  value: string;
  detail: string;
  source_note: string;
}

export interface ArchMapState {
  selectedId: string;
  phaseFilter: string;
  query: string;
  zoom: number;
  panX: number;
  panY: number;
  fullscreen: boolean;
}
