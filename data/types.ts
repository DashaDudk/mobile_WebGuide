export type Block =
  | { type: 'text' | 'code' | 'heading'; content: string }
  | { type: 'practice'; content: string; task: string; startCode?: string };

// ── Переформульоване питання (показується при невірній відповіді) ──
export type RephrasedQuestion = {
  question: string;
  options: string[];
};

export type QuizQuestion = {
  question: string;
  options: string[];
  correct: number;
  sectionTitle?: string;
  // Якщо заповнені — використовуються замість AI-генерації
  rephrased_uk?: RephrasedQuestion | null;
  rephrased_en?: RephrasedQuestion | null;
};

export type LessonSection = {
  sectionTitle: string;
  blocks: Block[];
  practice?: {
    task: string;
    startCode?: string;
  };
};

export type SectionedLesson = {
  sections: LessonSection[];
  quiz?: QuizQuestion[];
};
