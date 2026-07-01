# TODOLIST — Project Architecture

> A premium, local-first, Apple-style to-do list app for iOS & Android.
> Built with Expo SDK 54 + React Native 0.81 + Expo Router + NativeWind + Zustand + SQLite.

---

## 1. Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Expo SDK 54** (managed workflow) | OTA updates, EAS Build, native module access |
| Navigation | **Expo Router v6** (file-based) | Convention over config, deep linking, typed routes |
| Styling | **NativeWind v4** (TailwindCSS for RN) | Utility-first, dark mode via `class` strategy |
| State | **Zustand v5** | Minimal boilerplate, works outside React tree, persist middleware |
| Database | **expo-sqlite v16** | Local-first, WAL mode, no backend needed |
| Animations | **react-native-reanimated v4** | 60fps UI thread animations |
| Haptics | **expo-haptics** | Apple-style feedback on interactions |
| Blur | **expo-blur** | Liquid glass / frosted glass effect |
| Fonts | System fonts (`ui-rounded`, `ui-serif`, etc.) | Native Apple typography |
| Icons | SF Symbols (via `expo-symbols`) | Native Apple iconography |

---

## 2. Folder Structure

```
TODOLIST/
├── app/                          # Expo Router screens
│   ├── _layout.tsx               # Root layout (Stack navigator)
│   ├── (tabs)/
│   │   ├── _layout.tsx           # Bottom tab navigator
│   │   ├── index.tsx             # Home / task list screen
│   │   └── explore.tsx           # Placeholder
│   └── modal.tsx                 # Universal modal screen
├── src/
│   ├── backend/                  # ★ Data layer (strictly separated from UI)
│   │   ├── database.ts           # DB init, schema, migrations, CRUD
│   │   └── queries.ts            # Higher-level query functions + filters
│   ├── frontend/
│   │   ├── components/           # Reusable UI components
│   │   │   ├── TaskItem.tsx      # Individual task row
│   │   │   ├── BottomSheet.tsx   # Apple-style bottom sheet
│   │   │   ├── GlassHeader.tsx   # Sticky header with blur
│   │   │   └── AddTaskBar.tsx    # Inline task creation
│   │   ├── store/                # Zustand state management
│   │   │   ├── task-store.ts     # Task CRUD + derived state
│   │   │   └── ui-store.ts       # UI state (modals, sheets, filters)
│   │   └── theme/                # Theming configuration
│   │       ├── colors.ts         # Apple-inspired color palette
│   │       └── spacing.ts        # Consistent spacing scale
│   └── shared/                   # Shared types & utilities
│       └── types.ts              # Common TypeScript interfaces
├── assets/                       # Images, fonts, splash
├── components/                   # Legacy template components (deprecated)
├── constants/                    # Legacy theme constants (deprecated)
├── hooks/                        # Legacy hooks (deprecated)
├── AGENTS.md                     # AI assistant instructions
├── ARCHITECTURE.md               # ← This file
├── app.json                      # Expo config
└── tsconfig.json                 # TypeScript config
```

---

## 3. Database Schema (expo-sqlite)

Current version: **2**

### Table: `tasks`

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | INTEGER PK AUTO | — | |
| `title` | TEXT NOT NULL | — | |
| `notes` | TEXT NOT NULL | `''` | Rich text / plain |
| `is_completed` | INTEGER NOT NULL | `0` | 0 or 1 |
| `due_date` | TEXT | `NULL` | ISO 8601 (`YYYY-MM-DD`) |
| `priority` | INTEGER NOT NULL | `0` | 0=none, 1=low, 2=medium, 3=high |
| `category_id` | INTEGER | `NULL` | FK → `categories.id` (ON DELETE SET NULL) |
| `position` | INTEGER NOT NULL | `0` | Drag-to-reorder index |
| `reminder_date` | TEXT | `NULL` | ISO 8601 datetime |
| `is_recurring` | INTEGER NOT NULL | `0` | 0 or 1 |
| `recurrence_rule` | TEXT | `NULL` | JSON: `{ "type": "daily|weekly|monthly", "interval": 1 }` |
| `created_at` | TEXT NOT NULL | `datetime('now')` | |
| `updated_at` | TEXT NOT NULL | `datetime('now')` | Auto-updated via trigger |

### Table: `categories`

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | INTEGER PK AUTO | — | |
| `name` | TEXT NOT NULL | — | e.g. "Personal", "Work" |
| `color` | TEXT NOT NULL | `#007AFF` | Hex color |
| `icon` | TEXT NOT NULL | `list.bullet` | SF Symbol name |
| `position` | INTEGER NOT NULL | `0` | Sort order |
| `created_at` | TEXT NOT NULL | `datetime('now')` | |

### Indexes
- `idx_tasks_is_completed` — fast filtering
- `idx_tasks_due_date` — date-based queries
- `idx_tasks_category_id` — category joins
- `idx_tasks_position` — reordering

### Triggers
- `trg_tasks_updated_at` — auto-updates `updated_at` on write

### Default Categories (migration v2)
1. Personal (`#007AFF`, `person.fill`)
2. Work (`#FF9500`, `briefcase.fill`)
3. Shopping (`#34C759`, `cart.fill`)
4. Health (`#FF2D55`, `heart.fill`)

---

## 4. Migration System

```ts
// database.ts
const DB_VERSION = 2;

async function runMigrations(database) {
  const { user_version: currentVersion } = await database.getFirstAsync('PRAGMA user_version');
  if (currentVersion >= DB_VERSION) return;

  // Each version block is additive and idempotent
  if (currentVersion < 1) { /* v1 schema */ }
  if (currentVersion < 2) { /* v2 additions */ }

  await database.execAsync(`PRAGMA user_version = ${DB_VERSION}`);
}
```

**To add a new version:**
1. Increment `DB_VERSION`
2. Add a new `if (currentVersion < N)` block
3. Write only `ALTER TABLE` / `CREATE TABLE` statements (never destructive)

---

## 5. State Management (Zustand)

Two stores, strictly separated:

### `task-store.ts`
- **State:** `tasks: Task[]`, `categories: Category[]`, `isLoading: boolean`
- **Actions:** `fetchTasks`, `createTask`, `updateTask`, `deleteTask`, `toggleCompletion`, `reorderTasks`
- **Derived selectors:** `completedTasks`, `pendingTasks`, `tasksDueToday`, `overdueTasks`, `tasksByCategory`
- **Pattern:** All actions call into `queries.ts` → `database.ts`, then update local state from DB response.

```ts
// Pseudocode pattern
const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  isLoading: false,

  fetchTasks: async (filter?: TaskFilter) => {
    set({ isLoading: true });
    const tasks = await getAllTasks(filter);
    set({ tasks, isLoading: false });
  },

  createTask: async (input: TaskInput) => {
    const task = await createTask(input);
    set((state) => ({ tasks: [task, ...state.tasks] }));
    return task;
  },
}));
```

### `ui-store.ts`
- **State:** `selectedCategory`, `activeFilter`, `isSheetOpen`, `editingTask`
- **Actions:** `openSheet`, `closeSheet`, `setFilter`, `clearEditingTask`
- **Persistence:** `zustand/middleware` persist to AsyncStorage (optional)

---

## 6. Apple-Style UI Component Architecture

### Key components (to be built)

| Component | Description | Key Features |
|---|---|---|
| `TaskItem` | Single task row | Swipe-to-delete (Reanimated), tap to complete, haptic feedback, glass background |
| `BottomSheet` | Apple-style modal sheet | Blur backdrop, corner radius (16px), snap points, drag indicator |
| `GlassHeader` | Sticky translucent nav | `expo-blur` view, auto-hides on scroll, large title style |
| `AddTaskBar` | Inline text input | `UITextField`-style, "Done" keyboard button, auto-focus |
| `EmptyState` | No tasks placeholder | SF Symbol, descriptive text, CTA button |
| `CategoryPill` | Category filter chip | Haptic selection, animated selection underline |
| `DatePickerIOS` | Inline date picker | Apple calendar style, minimum/maximum dates |

### Liquid glass pattern (expo-blur)

```tsx
import { BlurView } from 'expo-blur';

<BlurView
  intensity={80}
  tint="systemChromeMaterial"
  className="rounded-2xl overflow-hidden"
>
  {/* Content */}
</BlurView>
```

Use on:
- Tab bar background
- Modal sheets
- Sticky section headers
- Task item backgrounds (subtle)
- Navigation bar

### Animation principles
- All animations via `react-native-reanimated` (UI thread)
- Spring configs: `damping: 15, stiffness: 150` for Apple feel
- Page transitions: slide-from-right (iOS default)
- Modal: slide-up + scale (iOS 13+)
- Task completion: scale bounce + opacity fade
- Long-press reorder: scale-up + shadow + haptic

---

## 7. How to Add a New Feature

1. **Database:** Add migration block in `database.ts` + update interfaces
2. **Queries:** Add query function in `queries.ts`
3. **Store:** Add actions + derived selectors in Zustand store
4. **Component:** Build UI component in `src/frontend/components/`
5. **Screen:** Wire up in Expo Router screen under `app/`

---

## 8. Key Design Decisions

| Decision | Rationale |
|---|---|
| **Data layer separate from UI** | Swap DB without touching components; test queries independently |
| **No ORM** | Raw SQL gives full control over WAL mode, indexes, and triggers |
| **Position-based ordering** | Avoids re-saving all items on single move (vs. fractional indexing) |
| **Zustand over Redux** | Less boilerplate, works outside React, built-in persist |
| **System fonts over custom** | Native rendering, no download delay, Apple's own typography |
| **SF Symbols over image icons** | Vector, color-tintable, native on iOS |
| **expo-blur for glass effect** | Matches iOS native `UIVisualEffectView` exactly |
| **NativeWind + inline styles** | Tailwind for layout, inline for dynamic values (colors, blur tint) |

---

## 9. Useful Commands

```bash
npm start              # Start Expo dev server
npm run android        # Start on Android emulator
npm run ios            # Start on iOS simulator
npm run web            # Start on web
npm run lint           # ESLint check
npx expo run:ios       # Build & run (development build)
npx eas build          # Production build via EAS
```

---

## 10. Migration Guide: Starting Fresh from this MD

If this conversation is lost, do the following:

1. Run `npx create-expo-app@latest TODOLIST --template tabs` (or use existing folder)
2. Install deps: `npx expo install expo-sqlite expo-blur expo-haptics zustand nativewind`
3. Copy the folder structure from §2 above
4. Copy `database.ts` and `queries.ts` from §3-4
5. Create Zustand stores per §5
6. Install `tailwindcss` for NativeWind per their setup guide
7. Build UI components per §6
8. Wire screens in `app/` with Expo Router

All data is stored locally in SQLite — no backend needed.
