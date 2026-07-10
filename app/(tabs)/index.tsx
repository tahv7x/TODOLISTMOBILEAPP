import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  SectionList,
  RefreshControl,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  withSpring,
  type WithSpringConfig,
} from 'react-native-reanimated';

import { useTaskStore } from '@/src/frontend/store/task-store';
import { useUIStore } from '@/src/frontend/store/ui-store';
import { useTheme } from '@/src/frontend/theme/useTheme';
import { useProfileStore } from '@/src/frontend/store/profile-store';
import type { Task } from '@/src/backend/database';

import TaskItem from '@/src/frontend/components/TaskItem';
import AnimatedHeader from '@/src/frontend/components/AnimatedHeader';
import AddTaskBar from '@/src/frontend/components/AddTaskBar';
import CategoryPill from '@/src/frontend/components/CategoryPill';
import EmptyState from '@/src/frontend/components/EmptyState';
import TaskFormSheet from '@/src/frontend/components/TaskFormSheet';
import TaskDetailSheet from '@/src/frontend/components/TaskDetailSheet';
import NoteDetailSheet from '@/src/frontend/components/NoteDetailSheet';
import ProfileSheet from '@/src/frontend/components/ProfileSheet';
import CategoryManagerSheet from '@/src/frontend/components/CategoryManagerSheet';
import ContextMenu from '@/src/frontend/components/ContextMenu';
import type { ContextMenuAction } from '@/src/frontend/components/ContextMenu';
import { useNotesStore } from '@/src/frontend/store/notes-store';
import { requestNotificationPermissions } from '@/src/backend/notifications';

const springConfig: WithSpringConfig = { damping: 18, stiffness: 200 };
const AnimatedSectionList = Animated.createAnimatedComponent(SectionList) as typeof SectionList;

function groupTasks(tasks: Task[]) {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  const groups: { title: string; data: Task[] }[] = [];

  // Overdue
  const overdue = tasks.filter((t) => t.due_date && t.due_date < todayStr);
  if (overdue.length) groups.push({ title: '⚠ Overdue', data: overdue });

  // Today
  const dueToday = tasks.filter((t) => t.due_date === todayStr);
  if (dueToday.length) groups.push({ title: 'Today', data: dueToday });

  // Tomorrow
  const dueTomorrow = tasks.filter((t) => t.due_date === tomorrowStr);
  if (dueTomorrow.length) groups.push({ title: 'Tomorrow', data: dueTomorrow });

  // Daily agenda for all future dates
  const futureTasks = tasks.filter(
    (t) => t.due_date && t.due_date > tomorrowStr
  );

  // Sort and group by unique dates
  const uniqueDates = Array.from(
    new Set(futureTasks.map((t) => t.due_date as string))
  ).sort();

  uniqueDates.forEach((dateStr) => {
    const dateTasks = futureTasks.filter((t) => t.due_date === dateStr);
    if (dateTasks.length) {
      const d = new Date(dateStr + 'T00:00:00');
      const title = d.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });
      groups.push({ title, data: dateTasks });
    }
  });

  // Unscheduled
  const unscheduled = tasks.filter((t) => !t.due_date);
  if (unscheduled.length) groups.push({ title: 'No Date', data: unscheduled });

  return groups;
}

export default function HomeScreen() {
  const { tasks, categories, fetchTasks, addTask, removeTask, toggleCompletion, fetchCategories } =
    useTaskStore();
  const fetchNotes = useNotesStore((s) => s.fetchNotes);
  const { selectedCategoryId, searchQuery, isSheetOpen, openSheet, closeSheet } = useUIStore();
  const { colors, isDark } = useTheme();
  const name = useProfileStore((s) => s.name);

  const [filteredTasks, setFilteredTasks] = useState<Task[]>([]);
  const [contextMenuVisible, setContextMenuVisible] = useState(false);
  const [contextActions, setContextActions] = useState<ContextMenuAction[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Advanced search filters
  const [filterPriority, setFilterPriority] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState<'active' | 'completed' | 'all'>('active');

  const fabScale = useSharedValue(1);
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  useEffect(() => {
    fetchTasks();
    fetchCategories();
    fetchNotes();
    requestNotificationPermissions();
  }, [fetchTasks, fetchCategories, fetchNotes]);

  useEffect(() => {
    let result = tasks;
    if (selectedCategoryId !== null) {
      result = result.filter((t) => t.category_id === selectedCategoryId);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q)
      );
    }
    if (filterPriority !== null) {
      result = result.filter((t) => t.priority === filterPriority);
    }
    if (filterStatus === 'active') {
      result = result.filter((t) => !t.is_completed);
    } else if (filterStatus === 'completed') {
      result = result.filter((t) => t.is_completed === 1);
    }
    setFilteredTasks(result);
  }, [tasks, selectedCategoryId, searchQuery, filterPriority, filterStatus]);

  const sections = useMemo(() => {
    return groupTasks(filteredTasks);
  }, [filteredTasks]);

  const handleToggle = useCallback(
    (id: number, is_completed: number) => toggleCompletion(id, is_completed),
    [toggleCompletion]
  );
  const handleDelete = useCallback((id: number) => removeTask(id), [removeTask]);

  const handleAddTask = useCallback(
    (title: string) =>
      addTask({
        title,
        notes: '',
        is_completed: 0,
        due_date: null,
        priority: 0,
        category_id: selectedCategoryId,
        position: 0,
        reminder_date: null,
        is_recurring: 0,
        recurrence_rule: null,
      }),
    [addTask, selectedCategoryId]
  );

  const handleLongPress = useCallback(
    (task: Task) => {
      setContextActions([
        {
          label: 'Edit Task',
          icon: 'pencil-outline',
          onPress: () => openSheet('edit-task', task),
        },
        {
          label: task.is_completed ? 'Mark Incomplete' : 'Mark Complete',
          icon: task.is_completed ? 'refresh-outline' : 'checkmark-circle-outline',
          onPress: () => toggleCompletion(task.id, task.is_completed ? 0 : 1),
        },
        {
          label: 'Delete',
          icon: 'trash-outline',
          destructive: true,
          onPress: () => removeTask(task.id),
        },
      ]);
      setContextMenuVisible(true);
    },
    [openSheet, toggleCompletion, removeTask]
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await fetchTasks();
    await fetchCategories();
    setRefreshing(false);
  }, [fetchTasks, fetchCategories]);

  const fabAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }],
  }));

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const pendingCount = tasks.filter((t) => !t.is_completed).length;
  const subtitle =
    pendingCount > 0
      ? `${today} · ${pendingCount} task${pendingCount !== 1 ? 's' : ''}`
      : today;

  const sectionHeaderBg = isDark ? '#000000' : '#F2F2F7';

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AnimatedHeader title={`${name}'s Tasks`} subtitle={subtitle} scrollY={scrollY} />

      <AnimatedSectionList
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        sections={sections}
        keyExtractor={(item: Task) => item.id.toString()}
        renderItem={({ item }: { item: Task }) => (
          <View style={styles.itemWrapper}>
            <TaskItem
              task={item}
              onToggle={handleToggle}
              onPress={handleLongPress}
              onDelete={handleDelete}
            />
          </View>
        )}
        renderSectionHeader={({ section }) => (
          <View style={[styles.sectionHeader, { backgroundColor: sectionHeaderBg }]}>
            <Text
              style={[
                styles.sectionTitle,
                {
                  color: section.title.includes('Overdue')
                    ? '#FF3B30'
                    : colors.textSecondary,
                },
              ]}
            >
              {section.title.toUpperCase()}
            </Text>
            <View
              style={[
                styles.sectionBadge,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.08)'
                    : 'rgba(0,0,0,0.05)',
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionCount,
                  {
                    color: section.title.includes('Overdue')
                      ? '#FF3B30'
                      : colors.textSecondary,
                  },
                ]}
              >
                {section.data.length}
              </Text>
            </View>
          </View>
        )}
        ListHeaderComponent={
          <View>
            <AddTaskBar onSubmit={handleAddTask} />
            <CategoryPill
              categories={categories}
              selectedId={selectedCategoryId}
              onSelect={(id: number | null) =>
                useUIStore.getState().setSelectedCategory(id)
              }
            />
            
            {/* Filter bar */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterScroll}
            >
              {/* Status Filters */}
              <View style={styles.filterGroup}>
                {(['active', 'completed', 'all'] as const).map((status) => {
                  const isActive = filterStatus === status;
                  return (
                    <Pressable
                      key={status}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setFilterStatus(status);
                      }}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: isActive ? '#007AFF' : (isDark ? '#2C2C2E' : '#FFFFFF'),
                          borderColor: isActive ? 'transparent' : (isDark ? '#3A3A3C' : '#E5E5EA'),
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: isActive ? '#FFFFFF' : (isDark ? '#EBEBF5' : '#1C1C1E'),
                            fontWeight: isActive ? '600' : '500',
                          },
                        ]}
                      >
                        {status === 'active' ? 'Active' : status === 'completed' ? 'Done' : 'All'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={[styles.filterDivider, { backgroundColor: isDark ? '#3A3A3C' : '#E5E5EA' }]} />

              {/* Priority Filters */}
              <View style={styles.filterGroup}>
                {([null, 3, 2, 1] as const).map((prio) => {
                  const isActive = filterPriority === prio;
                  const label = prio === null ? 'Any Priority' : prio === 3 ? '🔴 High' : prio === 2 ? '🟠 Med' : '🟡 Low';
                  return (
                    <Pressable
                      key={prio ?? 'any'}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setFilterPriority(prio);
                      }}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: isActive ? '#007AFF' : (isDark ? '#2C2C2E' : '#FFFFFF'),
                          borderColor: isActive ? 'transparent' : (isDark ? '#3A3A3C' : '#E5E5EA'),
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: isActive ? '#FFFFFF' : (isDark ? '#EBEBF5' : '#1C1C1E'),
                            fontWeight: isActive ? '600' : '500',
                          },
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        }
        ListFooterComponent={null}
        ListEmptyComponent={
          <EmptyState
            icon="checkbox-outline"
            title={searchQuery.trim() ? "No Matches" : "Empty List"}
            subtitle={searchQuery.trim() ? "Try searching for something else or clearing filters" : "You have no tasks matching this filter!"}
          />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.textSecondary}
          />
        }
      />

      {/* FAB */}
      <Animated.View style={[styles.fabWrapper, fabAnimStyle]}>
        <Pressable
          onPressIn={() => {
            fabScale.value = withSpring(0.84, springConfig);
          }}
          onPressOut={() => {
            fabScale.value = withSpring(1, springConfig);
            openSheet('add-task');
          }}
          style={styles.fab}
        >
          <Ionicons name="add" size={30} color="#FFFFFF" />
        </Pressable>
      </Animated.View>

      <TaskFormSheet isOpen={isSheetOpen} onClose={closeSheet} />
      <TaskDetailSheet />
      <NoteDetailSheet />
      <ProfileSheet />
      <CategoryManagerSheet />
      <ContextMenu
        isOpen={contextMenuVisible}
        onClose={() => setContextMenuVisible(false)}
        actions={contextActions}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  itemWrapper: { paddingHorizontal: 16 },
  listContent: { paddingBottom: 160 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  sectionBadge: {
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  sectionCount: {
    fontSize: 10,
    fontWeight: '700',
  },
  filterScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingBottom: 12,
    paddingTop: 4,
  },
  filterGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  filterDivider: {
    width: 1,
    height: 16,
    marginHorizontal: 4,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterChipText: {
    fontSize: 11,
  },
  fabWrapper: {
    position: 'absolute',
    bottom: 100,
    right: 20,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 8,
  },
});
