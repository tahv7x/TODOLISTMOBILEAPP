import { create } from 'zustand';
import type { Task, Note } from '@/src/backend/database';
import type { TaskFilter } from '@/src/backend/queries';

interface UIState {
  selectedCategoryId: number | null;
  activeFilter: TaskFilter | null;
  isSheetOpen: boolean;
  sheetContent: 'add-task' | 'edit-task' | 'categories' | null;
  editingTask: Task | null;
  searchQuery: string;

  // Detail sheet state
  isDetailOpen: boolean;
  activeTask: Task | null;

  // Note Detail sheet state
  isNoteDetailOpen: boolean;
  activeNote: Note | null;

  // Profile sheet state
  isProfileOpen: boolean;

  // Category Manager state
  isCategoryManagerOpen: boolean;

  // Note sheet state
  isNoteSheetOpen: boolean;
  noteSheetContent: 'add-note' | 'edit-note' | null;
  editingNote: Note | null;

  setSelectedCategory: (id: number | null) => void;
  setFilter: (filter: TaskFilter | null) => void;
  openSheet: (content: 'add-task' | 'edit-task' | 'categories', task?: Task) => void;
  closeSheet: () => void;
  setSearchQuery: (query: string) => void;

  openDetail: (task: Task) => void;
  closeDetail: () => void;
  openNoteDetail: (note: Note) => void;
  closeNoteDetail: () => void;
  openProfile: () => void;
  closeProfile: () => void;

  openCategoryManager: () => void;
  closeCategoryManager: () => void;

  openNoteSheet: (content: 'add-note' | 'edit-note', note?: Note) => void;
  closeNoteSheet: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  selectedCategoryId: null,
  activeFilter: null,
  isSheetOpen: false,
  sheetContent: null,
  editingTask: null,
  searchQuery: '',

  isDetailOpen: false,
  activeTask: null,

  isNoteDetailOpen: false,
  activeNote: null,

  isProfileOpen: false,

  isCategoryManagerOpen: false,

  isNoteSheetOpen: false,
  noteSheetContent: null,
  editingNote: null,

  setSelectedCategory: (id) => set({ selectedCategoryId: id }),

  setFilter: (filter) => set({ activeFilter: filter }),

  openSheet: (content, task) =>
    set({
      isSheetOpen: true,
      sheetContent: content,
      editingTask: task ?? null,
    }),

  closeSheet: () =>
    set({
      isSheetOpen: false,
      sheetContent: null,
      editingTask: null,
    }),

  setSearchQuery: (query) => set({ searchQuery: query }),

  openDetail: (task) => set({ isDetailOpen: true, activeTask: task }),
  closeDetail: () => set({ isDetailOpen: false, activeTask: null }),

  openNoteDetail: (note) => set({ isNoteDetailOpen: true, activeNote: note }),
  closeNoteDetail: () => set({ isNoteDetailOpen: false, activeNote: null }),

  openProfile: () => set({ isProfileOpen: true }),
  closeProfile: () => set({ isProfileOpen: false }),

  openCategoryManager: () => set({ isCategoryManagerOpen: true }),
  closeCategoryManager: () => set({ isCategoryManagerOpen: false }),

  openNoteSheet: (content, note) =>
    set({
      isNoteSheetOpen: true,
      noteSheetContent: content,
      editingNote: note ?? null,
    }),

  closeNoteSheet: () =>
    set({
      isNoteSheetOpen: false,
      noteSheetContent: null,
      editingNote: null,
    }),
}));
