import * as SQLite from 'expo-sqlite';

export type Priority = 0 | 1 | 2 | 3;

export interface Task {
  id: number;
  title: string;
  notes: string;
  is_completed: number;
  due_date: string | null;
  priority: Priority;
  category_id: number | null;
  position: number;
  reminder_date: string | null;
  is_recurring: number;
  recurrence_rule: string | null;
  created_at: string;
  updated_at: string;
  images?: string; // stringified JSON array of image uris
}

export type TaskInput = Omit<Task, 'id' | 'created_at' | 'updated_at'>;

export interface Note {
  id: number;
  title: string;
  content: string;
  task_id: number | null;
  created_at: string;
  updated_at: string;
  images?: string; // stringified JSON array of image uris
}

export type NoteInput = Omit<Note, 'id' | 'created_at' | 'updated_at'>;

export interface Category {
  id: number;
  name: string;
  color: string;
  icon: string;
  position: number;
  created_at: string;
}

export type CategoryInput = Omit<Category, 'id' | 'created_at'>;

const DATABASE_NAME = 'todolist.db';
const DB_VERSION = 6;

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;

  db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await runMigrations(db);
  return db;
}

async function runMigrations(database: SQLite.SQLiteDatabase): Promise<void> {
  const result = await database.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  );
  const currentVersion = result?.user_version ?? 0;

  if (currentVersion >= DB_VERSION) return;

  // Version 1: Initial schema
  if (currentVersion < 1) {
    await database.execAsync(
      `PRAGMA journal_mode = 'wal';
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        color TEXT NOT NULL DEFAULT '#007AFF',
        icon TEXT NOT NULL DEFAULT 'list.bullet',
        position INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        is_completed INTEGER NOT NULL DEFAULT 0,
        due_date TEXT,
        priority INTEGER NOT NULL DEFAULT 0,
        category_id INTEGER,
        position INTEGER NOT NULL DEFAULT 0,
        reminder_date TEXT,
        is_recurring INTEGER NOT NULL DEFAULT 0,
        recurrence_rule TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
      );
      CREATE INDEX IF NOT EXISTS idx_tasks_is_completed ON tasks(is_completed);
      CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
      CREATE INDEX IF NOT EXISTS idx_tasks_category_id ON tasks(category_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_position ON tasks(position);`
    );
  }

  // Version 2: Add default categories, add updated_at trigger
  if (currentVersion < 2) {
    await database.execAsync(
      `INSERT OR IGNORE INTO categories (id, name, color, icon, position) VALUES
        (1, 'Personal', '#007AFF', 'person.fill', 0),
        (2, 'Work', '#FF9500', 'briefcase.fill', 1),
        (3, 'Shopping', '#34C759', 'cart.fill', 2),
        (4, 'Health', '#FF2D55', 'heart.fill', 3);
      CREATE TRIGGER IF NOT EXISTS trg_tasks_updated_at
        AFTER UPDATE ON tasks
        FOR EACH ROW
      BEGIN
        UPDATE tasks SET updated_at = datetime('now') WHERE id = OLD.id;
      END;`
    );
  }

  // Version 3: Add images column
  if (currentVersion < 3) {
    try {
      await database.execAsync(
        `ALTER TABLE tasks ADD COLUMN images TEXT DEFAULT '[]';`
      );
    } catch (error) {
      // Column might already exist if migration was partially applied
      console.warn('Migration warning: images column might already exist.', error);
    }
  }

  // Version 5: Add notes table
  if (currentVersion < 5) {
    await database.execAsync(
      `CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL DEFAULT '',
        task_id INTEGER,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
      );
      CREATE INDEX IF NOT EXISTS idx_notes_task_id ON notes(task_id);`
    );
  }

  // Version 6: Add images column to notes
  if (currentVersion < 6) {
    try {
      await database.execAsync(
        `ALTER TABLE notes ADD COLUMN images TEXT DEFAULT '[]';`
      );
    } catch (error) {
      console.warn('Migration warning: images column might already exist on notes.', error);
    }
  }

  await database.execAsync(`PRAGMA user_version = ${DB_VERSION}`);
}
