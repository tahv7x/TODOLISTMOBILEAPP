import { create } from 'zustand';
import {
  getAllNotes,
  createNote,
  updateNote,
  deleteNote,
  getNotesByTaskId,
} from '@/src/backend/queries';
import { type Note, type NoteInput } from '@/src/backend/database';

interface NotesState {
  notes: Note[];
  isLoading: boolean;

  fetchNotes: () => Promise<void>;
  addNote: (input: NoteInput) => Promise<Note>;
  editNote: (id: number, updates: Partial<NoteInput>) => Promise<void>;
  removeNote: (id: number) => Promise<void>;
  fetchNotesByTaskId: (taskId: number) => Promise<Note[]>;
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  isLoading: false,

  fetchNotes: async () => {
    set({ isLoading: true });
    try {
      const notes = await getAllNotes();
      set({ notes, isLoading: false });
    } catch (e) {
      console.warn('Failed to fetch notes:', e);
      set({ isLoading: false });
    }
  },

  addNote: async (input) => {
    const note = await createNote(input);
    set((state) => ({ notes: [note, ...state.notes] }));
    return note;
  },

  editNote: async (id, updates) => {
    await updateNote(id, updates);
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, ...updates, updated_at: new Date().toISOString() } : n)),
    }));
  },

  removeNote: async (id) => {
    await deleteNote(id);
    set((state) => ({ notes: state.notes.filter((n) => n.id !== id) }));
  },

  fetchNotesByTaskId: async (taskId) => {
    return getNotesByTaskId(taskId);
  },
}));
