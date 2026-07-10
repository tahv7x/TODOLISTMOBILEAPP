import { create } from 'zustand';
import {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  toggleTaskCompletion,
  reorderTasks,
  getTasksDueToday,
  getOverdueTasks,
  getTasksForDate,
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  type TaskFilter,
  type TaskUpdate,
} from '@/src/backend/queries';
import {
  type Task,
  type TaskInput,
  type Category,
  type CategoryInput,
} from '@/src/backend/database';
import { scheduleTaskNotification, cancelTaskNotification } from '@/src/backend/notifications';

interface TaskState {
  tasks: Task[];
  categories: Category[];
  isLoading: boolean;

  fetchTasks: (filter?: TaskFilter) => Promise<void>;
  fetchTaskById: (id: number) => Promise<Task | null>;
  addTask: (input: TaskInput) => Promise<Task>;
  editTask: (id: number, updates: TaskUpdate) => Promise<void>;
  removeTask: (id: number) => Promise<void>;
  toggleCompletion: (id: number, is_completed: number) => Promise<void>;
  reorder: (orderedIds: number[]) => Promise<void>;
  fetchTasksDueToday: () => Promise<Task[]>;
  fetchOverdueTasks: () => Promise<Task[]>;
  fetchTasksForDate: (date: string) => Promise<Task[]>;

  fetchCategories: () => Promise<void>;
  addCategory: (input: CategoryInput) => Promise<Category>;
  editCategory: (id: number, updates: Partial<CategoryInput>) => Promise<void>;
  removeCategory: (id: number) => Promise<void>;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  categories: [],
  isLoading: false,

  fetchTasks: async (filter) => {
    set({ isLoading: true });
    const tasks = await getAllTasks(filter);
    set({ tasks, isLoading: false });
  },

  fetchTaskById: async (id) => {
    return getTaskById(id);
  },

  addTask: async (input) => {
    const task = await createTask(input);
    set((state) => ({ tasks: [task, ...state.tasks] }));
    if (task.due_date && !task.is_completed) {
      await scheduleTaskNotification(task.id, task.title, task.due_date);
    }
    return task;
  },

  editTask: async (id, updates) => {
    await updateTask(id, updates);
    const tasks = get().tasks.map((t) =>
      t.id === id ? { ...t, ...updates } : t
    );
    set({ tasks });

    const updatedTask = tasks.find((t) => t.id === id);
    if (updatedTask) {
      if (updatedTask.is_completed) {
        await cancelTaskNotification(id);
      } else if (updatedTask.due_date) {
        await scheduleTaskNotification(id, updatedTask.title, updatedTask.due_date);
      } else {
        await cancelTaskNotification(id);
      }
    }
  },

  removeTask: async (id) => {
    await deleteTask(id);
    set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) }));
    await cancelTaskNotification(id);
  },

  toggleCompletion: async (id, is_completed) => {
    await toggleTaskCompletion(id, is_completed);
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id ? { ...t, is_completed } : t
      ),
    }));

    if (is_completed) {
      await cancelTaskNotification(id);
    } else {
      const task = get().tasks.find((t) => t.id === id);
      if (task && task.due_date) {
        await scheduleTaskNotification(id, task.title, task.due_date);
      }
    }
  },

  reorder: async (orderedIds) => {
    await reorderTasks(orderedIds);
    set((state) => {
      const taskMap = new Map(state.tasks.map((t) => [t.id, t]));
      const reordered = orderedIds
        .map((id, index) => {
          const task = taskMap.get(id);
          return task ? { ...task, position: index } : null;
        })
        .filter(Boolean) as Task[];
      return { tasks: reordered };
    });
  },

  fetchTasksDueToday: async () => {
    return getTasksDueToday();
  },

  fetchOverdueTasks: async () => {
    return getOverdueTasks();
  },

  fetchTasksForDate: async (date) => {
    return getTasksForDate(date);
  },

  fetchCategories: async () => {
    const categories = await getAllCategories();
    set({ categories });
  },

  addCategory: async (input) => {
    const category = await createCategory(input);
    set((state) => ({ categories: [...state.categories, category] }));
    return category;
  },

  editCategory: async (id, updates) => {
    await updateCategory(id, updates);
    set((state) => ({
      categories: state.categories.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      ),
    }));
  },

  removeCategory: async (id) => {
    await deleteCategory(id);
    set((state) => ({
      categories: state.categories.filter((c) => c.id !== id),
    }));
  },
}));
