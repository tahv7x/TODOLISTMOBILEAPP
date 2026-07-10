import {
  getDatabase,
  type Task,
  type TaskInput,
  type Category,
  type CategoryInput,
  type Priority,
  type Note,
  type NoteInput,
} from './database';

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export interface TaskFilter {
  is_completed?: number;
  category_id?: number | null;
  priority?: Priority;
  search?: string;
  dueBefore?: string;
  dueAfter?: string;
}

export async function getAllTasks(filter?: TaskFilter): Promise<Task[]> {
  const db = await getDatabase();
  const conditions: string[] = [];
  const params: any[] = [];

  if (filter?.is_completed !== undefined) {
    conditions.push('t.is_completed = ?');
    params.push(filter.is_completed);
  }
  if (filter?.category_id !== undefined) {
    if (filter.category_id === null) {
      conditions.push('t.category_id IS NULL');
    } else {
      conditions.push('t.category_id = ?');
      params.push(filter.category_id);
    }
  }
  if (filter?.priority !== undefined) {
    conditions.push('t.priority = ?');
    params.push(filter.priority);
  }
  if (filter?.search) {
    conditions.push('(t.title LIKE ? OR t.notes LIKE ?)');
    params.push(`%${filter.search}%`, `%${filter.search}%`);
  }
  if (filter?.dueBefore) {
    conditions.push('t.due_date < ?');
    params.push(filter.dueBefore);
  }
  if (filter?.dueAfter) {
    conditions.push('t.due_date >= ?');
    params.push(filter.dueAfter);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  return db.getAllAsync<Task>(
    `SELECT t.* FROM tasks t ${where} ORDER BY t.position ASC, t.created_at DESC`,
    params
  );
}

export async function getTaskById(id: number): Promise<Task | null> {
  const db = await getDatabase();
  const task = await db.getFirstAsync<Task>(
    'SELECT * FROM tasks WHERE id = ?',
    id
  );
  return task ?? null;
}

export async function createTask(input: TaskInput): Promise<Task> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO tasks (title, notes, is_completed, due_date, priority, category_id, position, reminder_date, is_recurring, recurrence_rule, images)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.title,
    input.notes,
    input.is_completed,
    input.due_date,
    input.priority,
    input.category_id,
    input.position,
    input.reminder_date,
    input.is_recurring,
    input.recurrence_rule,
    input.images ?? '[]'
  );
  const task = await db.getFirstAsync<Task>(
    'SELECT * FROM tasks WHERE id = ?',
    result.lastInsertRowId
  );
  return task!;
}

export type TaskUpdate = Partial<Omit<TaskInput, 'position'>>;

export async function updateTask(
  id: number,
  updates: TaskUpdate
): Promise<void> {
  const db = await getDatabase();
  const fields: string[] = [];
  const values: any[] = [];

  if (updates.title !== undefined) {
    fields.push('title = ?');
    values.push(updates.title);
  }
  if (updates.notes !== undefined) {
    fields.push('notes = ?');
    values.push(updates.notes);
  }
  if (updates.is_completed !== undefined) {
    fields.push('is_completed = ?');
    values.push(updates.is_completed);
  }
  if (updates.due_date !== undefined) {
    fields.push('due_date = ?');
    values.push(updates.due_date);
  }
  if (updates.priority !== undefined) {
    fields.push('priority = ?');
    values.push(updates.priority);
  }
  if (updates.category_id !== undefined) {
    fields.push('category_id = ?');
    values.push(updates.category_id);
  }
  if (updates.reminder_date !== undefined) {
    fields.push('reminder_date = ?');
    values.push(updates.reminder_date);
  }
  if (updates.is_recurring !== undefined) {
    fields.push('is_recurring = ?');
    values.push(updates.is_recurring);
  }
  if (updates.recurrence_rule !== undefined) {
    fields.push('recurrence_rule = ?');
    values.push(updates.recurrence_rule);
  }
  if (updates.images !== undefined) {
    fields.push('images = ?');
    values.push(updates.images);
  }

  if (fields.length === 0) return;

  values.push(id);
  await db.runAsync(
    `UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
}

export async function deleteTask(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM tasks WHERE id = ?', id);
}

export async function reorderTasks(
  orderedIds: number[]
): Promise<void> {
  const db = await getDatabase();
  const updateStmt = await db.prepareAsync(
    'UPDATE tasks SET position = ? WHERE id = ?'
  );
  try {
    for (let i = 0; i < orderedIds.length; i++) {
      await updateStmt.executeAsync(i, orderedIds[i]);
    }
  } finally {
    await updateStmt.finalizeAsync();
  }
}

export async function toggleTaskCompletion(
  id: number,
  is_completed: number
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE tasks SET is_completed = ? WHERE id = ?',
    is_completed,
    id
  );
}

export async function getTasksDueToday(): Promise<Task[]> {
  const db = await getDatabase();
  return db.getAllAsync<Task>(
    `SELECT * FROM tasks
     WHERE is_completed = 0
       AND due_date = date('now')
     ORDER BY priority DESC, position ASC`
  );
}

export async function getOverdueTasks(): Promise<Task[]> {
  const db = await getDatabase();
  return db.getAllAsync<Task>(
    `SELECT * FROM tasks
     WHERE is_completed = 0
       AND due_date < date('now')
     ORDER BY due_date ASC`
  );
}

export async function getTasksForDate(date: string): Promise<Task[]> {
  const db = await getDatabase();
  return db.getAllAsync<Task>(
    `SELECT * FROM tasks
     WHERE due_date = ?
     ORDER BY priority DESC, position ASC`,
    date
  );
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function getAllCategories(): Promise<Category[]> {
  const db = await getDatabase();
  return db.getAllAsync<Category>(
    `SELECT c.*,
       (SELECT COUNT(*) FROM tasks t WHERE t.category_id = c.id AND t.is_completed = 0) AS task_count
     FROM categories c
     ORDER BY c.position ASC`
  );
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO categories (name, color, icon, position)
     VALUES (?, ?, ?, ?)`,
    input.name,
    input.color,
    input.icon,
    input.position
  );
  const category = await db.getFirstAsync<Category>(
    'SELECT * FROM categories WHERE id = ?',
    result.lastInsertRowId
  );
  return category!;
}

export async function updateCategory(
  id: number,
  updates: Partial<CategoryInput>
): Promise<void> {
  const db = await getDatabase();
  const fields: string[] = [];
  const values: any[] = [];

  if (updates.name !== undefined) {
    fields.push('name = ?');
    values.push(updates.name);
  }
  if (updates.color !== undefined) {
    fields.push('color = ?');
    values.push(updates.color);
  }
  if (updates.icon !== undefined) {
    fields.push('icon = ?');
    values.push(updates.icon);
  }
  if (updates.position !== undefined) {
    fields.push('position = ?');
    values.push(updates.position);
  }

  if (fields.length === 0) return;

  values.push(id);
  await db.runAsync(
    `UPDATE categories SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
}

export async function deleteCategory(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM categories WHERE id = ?', id);
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

export async function getAllNotes(): Promise<Note[]> {
  const db = await getDatabase();
  return db.getAllAsync<Note>(
    'SELECT * FROM notes ORDER BY updated_at DESC, created_at DESC'
  );
}

export async function createNote(input: NoteInput): Promise<Note> {
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO notes (title, content, task_id, images) VALUES (?, ?, ?, ?)',
    input.title,
    input.content,
    input.task_id,
    input.images || '[]'
  );
  const note = await db.getFirstAsync<Note>(
    'SELECT * FROM notes WHERE id = ?',
    result.lastInsertRowId
  );
  return note!;
}

export async function updateNote(
  id: number,
  updates: Partial<NoteInput>
): Promise<void> {
  const db = await getDatabase();
  const fields: string[] = [];
  const values: any[] = [];

  if (updates.title !== undefined) {
    fields.push('title = ?');
    values.push(updates.title);
  }
  if (updates.content !== undefined) {
    fields.push('content = ?');
    values.push(updates.content);
  }
  if (updates.task_id !== undefined) {
    fields.push('task_id = ?');
    values.push(updates.task_id);
  }
  if (updates.images !== undefined) {
    fields.push('images = ?');
    values.push(updates.images);
  }

  if (fields.length === 0) return;

  // Add trigger manually or programmatically for updated_at
  fields.push("updated_at = datetime('now')");

  values.push(id);
  await db.runAsync(
    `UPDATE notes SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
}

export async function deleteNote(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM notes WHERE id = ?', id);
}

export async function getNotesByTaskId(taskId: number): Promise<Note[]> {
  const db = await getDatabase();
  return db.getAllAsync<Note>(
    'SELECT * FROM notes WHERE task_id = ? ORDER BY updated_at DESC',
    taskId
  );
}
