import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type TaskStatus = "pending" | "in_progress" | "completed";

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string;
  status: TaskStatus;
  priority_score: number;
  deadline: string;
  created_at: string;
  updated_at: string;
}

interface TasksState {
  items: Task[];
  loading: boolean;
}

const initialState: TasksState = { items: [], loading: false };

const tasksSlice = createSlice({
  name: "tasks",
  initialState,
  reducers: {
    setLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },
    setTasks(state, action: PayloadAction<Task[]>) {
      state.items = action.payload;
      state.loading = false;
    },
    upsertTask(state, action: PayloadAction<Task>) {
      const idx = state.items.findIndex((t) => t.id === action.payload.id);
      if (idx >= 0) state.items[idx] = action.payload;
      else state.items.push(action.payload);
    },
    removeTask(state, action: PayloadAction<string>) {
      state.items = state.items.filter((t) => t.id !== action.payload);
    },
  },
});

export const { setLoading, setTasks, upsertTask, removeTask } = tasksSlice.actions;
export default tasksSlice.reducer;

/**
 * Dynamic priority calculator (Module 2 — Smart Prioritization Engine)
 * Rules:
 *  - Overdue tasks → highest score (1000+)
 *  - Score increases as deadline approaches
 *  - Earlier created task wins ties (handled in sort)
 *  - Completed tasks → lowest
 */
export function computePriority(task: Pick<Task, "deadline" | "status">): number {
  if (task.status === "completed") return -1;
  const now = Date.now();
  const due = new Date(task.deadline).getTime();
  const hoursLeft = (due - now) / 36e5;
  if (hoursLeft <= 0) return 1000 + Math.min(-hoursLeft, 500); // overdue
  if (hoursLeft < 1) return 900;
  if (hoursLeft < 6) return 800;
  if (hoursLeft < 24) return 700;
  if (hoursLeft < 72) return 500;
  if (hoursLeft < 168) return 300;
  return Math.max(50, 200 - Math.floor(hoursLeft / 24));
}

export function sortTasksByPriority(tasks: Task[]): Task[] {
  return [...tasks]
    .map((t) => ({ ...t, priority_score: computePriority(t) }))
    .sort((a, b) => {
      if (b.priority_score !== a.priority_score) return b.priority_score - a.priority_score;
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });
}
