export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface Bank {
  id: string;
  name: string;
  description: string;
  totalCount: number;
}

export interface Problem {
  bankId: string;
  slug: string;
  number: string;
  title: string;
  url: string;
  difficulty: Difficulty;
  stars: number;
  heat: number;
  hint: string;
  categoryId: string;
  order: number;
  hasSolution: boolean;
}

export interface Category {
  id: string;
  bankId: string;
  name: string;
  order: number;
  intro: string;
  interviewTips: string[];
}

export interface DayPlan {
  day: number;
  task: string;
  count: string;
}

export interface BankFile {
  bank: Bank;
  categories: Category[];
  problems: Problem[];
  dayPlan: DayPlan[];
  generatedAt: string;
}

export interface BanksIndex {
  banks: Bank[];
}

export interface ProgressFile {
  version: 1;
  updatedAt: string;
  problems: Record<string, ProblemProgress>;
}

export interface ProblemProgress {
  rounds: [boolean, boolean, boolean];
  note?: string;
  updatedAt: string;
}

export function progressKey(bankId: string, slug: string): string {
  return `${bankId}/${slug}`;
}

/** CLRS（算法导论）学习模块 */
export interface ClrsPart {
  id: string;
  roman: string;
  name: string;
  order: number;
}

export interface ClrsChapter {
  slug: string;
  number: string;
  title: string;
  partId: string;
  hasContent: boolean;
  reviewed?: boolean;
}

export interface ClrsIndex {
  title: string;
  subtitle: string;
  parts: ClrsPart[];
  chapters: ClrsChapter[];
}

/** 专门的算法解析（非主流解法 / 大算法里的小分支） */
export interface EssayEntry {
  slug: string;
  title: string;
  hint: string;
  order: number;
  hasContent: boolean;
}

export interface EssayIndex {
  title: string;
  subtitle: string;
  articles: EssayEntry[];
}
