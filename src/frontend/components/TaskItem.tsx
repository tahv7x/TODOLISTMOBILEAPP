import React, { useCallback, useMemo } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  runOnJS,
  type WithSpringConfig,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Image } from 'expo-image';
import type { Task } from '@/src/backend/database';
import { useTheme } from '@/src/frontend/theme/useTheme';
import { useUIStore } from '../store/ui-store';
import { useTaskStore } from '../store/task-store';
import { useNotesStore } from '../store/notes-store';

const SWIPE_THRESHOLD = -72;
const DELETE_THRESHOLD = -150;
const springConfig: WithSpringConfig = { damping: 18, stiffness: 200, mass: 0.7 };

const PRIORITY_COLORS: Record<number, string> = {
  0: 'transparent',
  1: '#8E8E93',
  2: '#FF9500',
  3: '#FF3B30',
};

const PRIORITY_LABELS: Record<number, string> = {
  0: '',
  1: 'Low',
  2: 'Medium',
  3: 'High',
};

interface TaskItemProps {
  task: Task;
  onToggle: (id: number, is_completed: number) => void;
  onPress: (task: Task) => void;
  onDelete: (id: number) => void;
}

export default function TaskItem({ task, onToggle, onPress, onDelete }: TaskItemProps) {
  const { colors, isDark } = useTheme();
  const { categories } = useTaskStore();
  const { notes } = useNotesStore();

  const translateX = useSharedValue(0);
  const isSwipedOpen = useSharedValue(false);
  const rowOpacity = useSharedValue(1);
  const checkScale = useSharedValue(1);

  const isCompleted = task.is_completed === 1;

  const isOverdue = useMemo(() => {
    if (!task.due_date || isCompleted) return false;
    return task.due_date < new Date().toISOString().slice(0, 10);
  }, [task.due_date, isCompleted]);

  const handleDeleteJS = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onDelete(task.id);
  }, [task.id, onDelete]);

  const handleToggleJS = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onToggle(task.id, task.is_completed ? 0 : 1);
  }, [task.id, task.is_completed, onToggle]);

  const handleOpenDetailJS = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    useUIStore.getState().openDetail(task);
  }, [task]);

  const panGesture = Gesture.Pan()
    .enabled(!isCompleted)
    .activeOffsetX([-10, 10])
    .failOffsetY([-5, 5])
    .onStart(() => {
      translateX.value = isSwipedOpen.value ? SWIPE_THRESHOLD : 0;
    })
    .onUpdate((e) => {
      const base = isSwipedOpen.value ? SWIPE_THRESHOLD : 0;
      translateX.value = Math.max(-200, Math.min(0, base + e.translationX));
    })
    .onEnd((e) => {
      if (e.velocityX < -600 || translateX.value < DELETE_THRESHOLD) {
        rowOpacity.value = withTiming(0, { duration: 200 });
        translateX.value = withTiming(-400, { duration: 220 });
        runOnJS(handleDeleteJS)();
      } else if (translateX.value < SWIPE_THRESHOLD) {
        isSwipedOpen.value = true;
        translateX.value = withSpring(SWIPE_THRESHOLD, springConfig);
      } else {
        isSwipedOpen.value = false;
        translateX.value = withSpring(0, springConfig);
      }
    });

  const tapGesture = Gesture.Tap().onEnd((e) => {
    if (isSwipedOpen.value) {
      isSwipedOpen.value = false;
      translateX.value = withSpring(0, springConfig);
    } else {
      if (e.x < 50) {
        checkScale.value = withSequence(
          withSpring(0.72, { damping: 12, stiffness: 400 }),
          withSpring(1.2, { damping: 10, stiffness: 280 }),
          withSpring(1, { damping: 16, stiffness: 240 })
        );
        runOnJS(handleToggleJS)();
      } else {
        runOnJS(handleOpenDetailJS)();
      }
    }
  });

  const composedGesture = Gesture.Race(panGesture, tapGesture);

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    opacity: rowOpacity.value,
  }));

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const formattedDate = useMemo(() => {
    if (!task.due_date) return '';
    const d = new Date(task.due_date + 'T00:00:00');
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  }, [task.due_date]);

  const taskCategory = useMemo(() => {
    return categories.find((c) => c.id === task.category_id);
  }, [task.category_id, categories]);

  const linkedNote = useMemo(() => {
    return notes.find((n) => n.task_id === task.id);
  }, [task.id, notes]);

  const firstImage = useMemo(() => {
    if (!linkedNote || !linkedNote.images) return null;
    try {
      const parsed = JSON.parse(linkedNote.images);
      return parsed.length > 0 ? parsed[0] : null;
    } catch {
      return null;
    }
  }, [linkedNote]);

  const hasLinkedNote = useMemo(() => {
    return !!linkedNote;
  }, [linkedNote]);

  const cardBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const categoryColor = taskCategory ? taskCategory.color : 'transparent';

  return (
    <View style={styles.wrapper}>
      {/* Delete reveal — only visible behind the card */}
      <View style={styles.deleteReveal}>
        <Pressable onPress={handleDeleteJS} style={styles.deleteButton}>
          <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
          <Text style={styles.deleteText}>Delete</Text>
        </Pressable>
      </View>

      {/* Swipeable card */}
      <GestureDetector gesture={composedGesture}>
        <Animated.View style={rowStyle}>
          <View
            style={[
              styles.card,
              {
                backgroundColor: cardBg,
                borderColor: isDark ? '#2C2C2E' : '#E5E5EA',
              },
            ]}
          >
            {/* Category Color vertical strip */}
            <View
              style={[styles.categoryStrip, { backgroundColor: categoryColor }]}
            />

            <View style={styles.cardInner}>
              {/* Checkbox */}
              <Animated.View style={checkStyle}>
                <View
                  style={[
                    styles.checkbox,
                    {
                      backgroundColor: isCompleted ? '#007AFF' : 'transparent',
                      borderColor: isCompleted
                        ? '#007AFF'
                        : isDark
                        ? 'rgba(255,255,255,0.25)'
                        : '#C7C7CC',
                      borderWidth: isCompleted ? 0 : 1.8,
                    },
                  ]}
                >
                  {isCompleted && (
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  )}
                </View>
              </Animated.View>

              {/* Text content */}
              <View style={styles.textContent}>
                <Text
                  style={[
                    styles.title,
                    {
                      color: isCompleted ? colors.textSecondary : colors.text,
                      opacity: isCompleted ? 0.5 : 1,
                      textDecorationLine: isCompleted ? 'line-through' : 'none',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {task.title}
                </Text>

                <View style={styles.meta}>
                  {/* Category Name chip */}
                  {taskCategory && (
                    <View
                      style={[
                        styles.metaChip,
                        { backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7' },
                      ]}
                    >
                      <View style={[styles.dot, { backgroundColor: taskCategory.color }]} />
                      <Text style={[styles.metaChipText, { color: colors.text }]}>
                        {taskCategory.name}
                      </Text>
                    </View>
                  )}

                  {/* Priority icon badge */}
                  {task.priority > 0 && (
                    <View style={[styles.metaChip, { backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7' }]}>
                      <Ionicons
                        name="flag"
                        size={10}
                        color={PRIORITY_COLORS[task.priority]}
                      />
                      <Text
                        style={[
                          styles.metaChipText,
                          { color: PRIORITY_COLORS[task.priority] },
                        ]}
                      >
                        {PRIORITY_LABELS[task.priority]}
                      </Text>
                    </View>
                  )}

                  {/* Note link indicator */}
                  {hasLinkedNote && (
                    <View style={[styles.metaChip, { backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7' }]}>
                      <Ionicons name="document-text" size={10} color="#34C759" />
                      <Text style={[styles.metaChipText, { color: colors.textSecondary }]}>
                        Note
                      </Text>
                    </View>
                  )}

                  {/* Divider dot */}
                  {(taskCategory || task.priority > 0 || hasLinkedNote) && formattedDate ? (
                    <Text style={[styles.metaSep, { color: colors.textSecondary }]}>·</Text>
                  ) : null}

                  {/* Due Date */}
                  {formattedDate && (
                    <View style={styles.dateChip}>
                      <Ionicons
                        name={isOverdue ? 'alert-circle' : 'calendar-outline'}
                        size={10}
                        color={isOverdue ? '#FF3B30' : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.dateText,
                          { color: isOverdue ? '#FF3B30' : colors.textSecondary },
                        ]}
                      >
                        {formattedDate}
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {/* First Image Thumbnail on the right */}
              {firstImage && (
                <Image
                  source={{ uri: firstImage }}
                  style={styles.thumbnail}
                  contentFit="cover"
                />
              )}
            </View>
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 8,
    borderRadius: 14,
    overflow: 'hidden',
  },
  deleteReveal: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 80,
    backgroundColor: '#FF3B30',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  deleteText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    overflow: 'visible',
  },
  categoryStrip: {
    width: 4,
    borderTopLeftRadius: 14,
    borderBottomLeftRadius: 14,
  },
  cardInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContent: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  metaText: {
    fontSize: 12,
    maxWidth: 140,
  },
  metaSep: {
    fontSize: 12,
    opacity: 0.4,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metaChipText: {
    fontSize: 9,
    fontWeight: '600',
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '500',
  },
  thumbnail: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#F2F2F7',
  },
});
