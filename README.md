# TODOLIST

> A premium, **Local-First** to-do list application for iOS & Android, built with Expo SDK 54.  
> Delivers a strict **Apple-style** UI/UX with liquid glass aesthetics, haptic feedback, and fluid animations — all powered by a 100% offline SQLite backend.

---

## ✨ Key Features

- **100% Local-First** — All data stored on-device via SQLite. No accounts, no internet dependency, no backend.
- **Apple-Style UI** — Liquid glass (expo-blur) navigation bars, bottom sheets, and floating elements. SF Symbols iconography. System-native typography.
- **Rich Task Management** — Title, notes, due dates, priorities, categories, reminders, recurrence, and drag-to-reorder.
- **Haptic Feedback** — Every interaction (check, delete, reorder) uses `expo-haptics` for that native Apple feel.
- **Fluid Animations** — Screen transitions, list layout changes, and micro-interactions powered by `react-native-reanimated`.
- **Dark Mode** — Automatic system-aware theming via NativeWind's class strategy.
- **Categories** — Color-coded, icon-driven categories (Personal, Work, Shopping, Health) with smart filtering.
- **No Erosion** — Schema migration system with versioned, additive PRAGMA-based upgrades.

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Framework | **Expo SDK 54** (managed workflow) | OTA updates, EAS Build, native modules |
| Navigation | **Expo Router v6** (file-based) | Convention-over-config, typed routes, deep linking |
| Styling | **NativeWind v4** (TailwindCSS) | Utility-first, dark mode via class strategy |
| State | **Zustand v5** | Minimal boilerplate, persist middleware, works outside React tree |
| Database | **expo-sqlite v16** | Local-first, WAL mode, raw SQL with full control |
| Animations | **react-native-reanimated v4** | 60fps UI thread animations |
| Haptics | **expo-haptics** | Apple-style tactile feedback |
| Blur | **expo-blur** | Liquid glass / frosted glass effect |
| Icons | **expo-symbols** (SF Symbols) | Native Apple vector iconography |
| Fonts | System fonts | `ui-rounded`, `ui-monospace`, `-apple-system` |
| Language | **TypeScript ~5.9** | Strictly typed throughout |

---

## 📁 Project Structure

```
TODOLIST/
├── app/                          # Expo Router screens
│   ├── _layout.tsx               # Root layout (Stack navigator)
│   ├── (tabs)/
│   │   ├── _layout.tsx           # Bottom tab navigator
│   │   ├── index.tsx             # Home / task list screen
│   │   └── explore.tsx           # Explore / browse screen
│   ├── modal.tsx                 # Universal modal screen
│   └── global.css                # Global stylesheet
├── src/
│   ├── backend/                  # ★ Data layer (strictly separated from UI)
│   │   ├── database.ts           # DB init, schema, migrations, CRUD
│   │   └── queries.ts            # Higher-level query functions & filters
│   ├── frontend/
│   │   ├── components/           # Reusable UI components
│   │   │   ├── TaskItem.tsx      # Individual task row
│   │   │   ├── BottomSheet.tsx   # Apple-style bottom sheet
│   │   │   ├── GlassHeader.tsx   # Sticky header with blur
│   │   │   └── AddTaskBar.tsx    # Inline task creation
│   │   ├── store/                # Zustand state management
│   │   │   ├── task-store.ts     # Task CRUD + derived selectors
│   │   │   └── ui-store.ts       # UI state (modals, sheets, filters)
│   │   └── theme/                # Theming configuration
│   │       ├── colors.ts         # Apple-inspired color palette
│   │       └── spacing.ts        # Consistent spacing scale
│   └── shared/                   # Shared types & utilities
│       └── types.ts              # Common TypeScript interfaces
├── assets/
│   └── images/                   # Icons, splash screen, favicon
├── scripts/
│   └── reset-project.js          # Project reset utility
├── AGENTS.md                     # AI assistant instructions
├── ARCHITECTURE.md               # Detailed architecture reference
├── app.json                      # Expo configuration
├── tailwind.config.js            # NativeWind theme (Apple palette)
├── tsconfig.json                 # TypeScript configuration
└── package.json                  # Dependencies & scripts
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18
- [Expo CLI](https://docs.expo.dev/get-started/installation/)
- iOS Simulator (macOS) or Android Emulator (optional)

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/TODOLIST.git
cd TODOLIST

# Install dependencies
npm install

# Start the development server
npx expo start
```

Scan the QR code with **Expo Go** (iOS/Android) or press:
- `i` — open in iOS Simulator
- `a` — open in Android Emulator
- `w` — open in web browser

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm start` | Start Expo development server |
| `npm run android` | Start on Android emulator |
| `npm run ios` | Start on iOS simulator |
| `npm run web` | Start on web |
| `npm run lint` | Run ESLint across the project |
| `npx expo run:ios` | Build & run native development build |
| `npx eas build` | Production build via EAS |

---

## 🗄 Database Schema

The app uses **expo-sqlite** with a versioned migration system (`PRAGMA user_version`). Current schema version: **2**.

### `tasks` Table

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `id` | INTEGER PK | auto | Unique identifier |
| `title` | TEXT | — | Task title |
| `notes` | TEXT | `''` | Plain text notes |
| `is_completed` | INTEGER | `0` | Completion status |
| `due_date` | TEXT | `NULL` | ISO 8601 date |
| `priority` | INTEGER | `0` | 0=none, 1=low, 2=medium, 3=high |
| `category_id` | INTEGER | `NULL` | FK → `categories.id` |
| `position` | INTEGER | `0` | Drag-to-reorder index |
| `reminder_date` | TEXT | `NULL` | ISO 8601 datetime |
| `is_recurring` | INTEGER | `0` | Recurring task flag |
| `recurrence_rule` | TEXT | `NULL` | JSON recurrence config |
| `created_at` | TEXT | `now` | Creation timestamp |
| `updated_at` | TEXT | `now` | Last update timestamp |

### `categories` Table

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `id` | INTEGER PK | auto | Unique identifier |
| `name` | TEXT | — | Category name (e.g. "Personal") |
| `color` | TEXT | `#007AFF` | Hex color |
| `icon` | TEXT | `list.bullet` | SF Symbol name |
| `position` | INTEGER | `0` | Sort order |
| `created_at` | TEXT | `now` | Creation timestamp |

**Default Categories:** Personal, Work, Shopping, Health.

---

## 🧠 State Management (Zustand)

Two strictly separated stores:

- **`task-store.ts`** — Tasks, categories, loading state. Actions: `fetchTasks`, `createTask`, `updateTask`, `deleteTask`, `toggleCompletion`, `reorderTasks`. Derived selectors: `completedTasks`, `pendingTasks`, `tasksDueToday`, `overdueTasks`, `tasksByCategory`.
- **`ui-store.ts`** — UI concerns: `selectedCategory`, `activeFilter`, `isSheetOpen`, `editingTask`. Persisted via `zustand/middleware`.

All data mutations flow: **Component → Store → queries.ts → database.ts → SQLite**.

---

## 🎨 UI Design System

### Liquid Glass Effect

Extensive use of `expo-blur` (`BlurView` with `systemChromeMaterial` tint, intensity 80) on tab bars, modal sheets, sticky headers, and task item backgrounds.

### Animation Principles

- All animations run on the UI thread via `react-native-reanimated`
- Spring configs: `damping: 15, stiffness: 150` for Apple-native feel
- Page transitions: slide-from-right (iOS default)
- Modals: slide-up + scale (iOS 13+ style)
- Task completion: scale bounce + opacity fade

### Apple Color Palette (NativeWind)

Defined in `tailwind.config.js` under `theme.extend.colors.apple`, matching Apple's system colors: blue (`#007AFF`), green (`#34C759`), red (`#FF3B30`), orange (`#FF9500`), pink (`#FF2D55`), purple (`#AF52DE`), and system grays.

---

## 🧩 How to Add a New Feature

1. **Database** — Add migration block in `src/backend/database.ts` + update TypeScript interfaces
2. **Queries** — Add query function in `src/backend/queries.ts`
3. **Store** — Add actions + derived selectors in the relevant Zustand store
4. **Component** — Build UI component in `src/frontend/components/`
5. **Screen** — Wire up in Expo Router screen under `app/`

---

## 📄 License

This project is private and not licensed for distribution.

---

## 👤 Author

madebytahv7x using [Expo](https://expo.dev) and [React Native](https://reactnative.dev).
