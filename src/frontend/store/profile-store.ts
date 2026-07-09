import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

interface ProfileState {
  name: string;
  avatarUri: string | null;
  isLoaded: boolean;
  setProfile: (name: string, avatarUri: string | null) => Promise<void>;
  loadProfile: () => Promise<void>;
}

const PROFILE_KEY = 'user_profile';

export const useProfileStore = create<ProfileState>((set) => ({
  name: 'My Tasks',
  avatarUri: null,
  isLoaded: false,

  loadProfile: async () => {
    try {
      const raw = await SecureStore.getItemAsync(PROFILE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        set({
          name: parsed.name ?? 'My Tasks',
          avatarUri: parsed.avatarUri ?? null,
          isLoaded: true,
        });
      } else {
        set({ isLoaded: true });
      }
    } catch (e) {
      console.warn('Failed to load profile:', e);
      set({ isLoaded: true });
    }
  },

  setProfile: async (name, avatarUri) => {
    try {
      await SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify({ name, avatarUri }));
      set({ name, avatarUri });
    } catch (e) {
      console.warn('Failed to save profile:', e);
      // Still update in-memory state so UI reflects changes immediately
      set({ name, avatarUri });
    }
  },
}));
