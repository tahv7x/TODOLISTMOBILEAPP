import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  Dimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useUIStore } from '../store/ui-store';
import { useTaskStore } from '../store/task-store';
import { useNotesStore } from '../store/notes-store';
import { useTheme } from '../theme/useTheme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const PRIORITY_LABELS: Record<number, string> = {
  0: 'None',
  1: 'Low',
  2: 'Medium',
  3: 'High',
};

const PRIORITY_COLORS: Record<number, string> = {
  0: '#8E8E93',
  1: '#8E8E93',
  2: '#FF9500',
  3: '#FF3B30',
};

export default function TaskDetailSheet() {
  const { colors, isDark } = useTheme();
  const { isDetailOpen, activeTask, closeDetail } = useUIStore();
  const { toggleCompletion, removeTask, categories } = useTaskStore();
  const { notes } = useNotesStore();

  const taskCategory = useMemo(() => {
    if (!activeTask || activeTask.category_id === null) return null;
    return categories.find((c) => c.id === activeTask.category_id) || null;
  }, [activeTask, categories]);

  const imageUris = useMemo((): string[] => {
    if (!activeTask || !activeTask.images) return [];
    try {
      return JSON.parse(activeTask.images);
    } catch {
      return [];
    }
  }, [activeTask]);

  const linkedNote = useMemo(() => {
    if (!activeTask) return null;
    return notes.find((n) => n.task_id === activeTask.id) || null;
  }, [activeTask, notes]);

  if (!activeTask) return null;

  const isCompleted = activeTask.is_completed === 1;

  const handleToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    toggleCompletion(activeTask.id, isCompleted ? 0 : 1);
    closeDetail();
  };

  const handleDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    removeTask(activeTask.id);
    closeDetail();
  };

  const cardBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const borderColor = isDark ? '#2C2C2E' : '#E5E5EA';

  return (
    <Modal
      visible={isDetailOpen}
      transparent
      animationType="none"
      onRequestClose={closeDetail}
      statusBarTranslucent
    >
      <View style={styles.container}>
        {/* Full-screen Blur Backdrop */}
        <BlurView
          intensity={isDark ? 40 : 65}
          tint={isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFillObject}
        >
          <Pressable style={StyleSheet.absoluteFillObject} onPress={closeDetail} />
        </BlurView>

        {/* Centered Modal Card */}
        <Animated.View
          entering={ZoomIn.duration(200)}
          style={[
            styles.card,
            {
              backgroundColor: cardBg,
              borderColor: borderColor,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.cardHeader}>
            <Text style={[styles.modalTitle, { color: colors.textSecondary }]}>
              TASK DETAILS
            </Text>
            <Pressable
              onPress={closeDetail}
              style={[
                styles.closeButton,
                { backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7' },
              ]}
            >
              <Ionicons
                name="close"
                size={16}
                color={isDark ? '#AEAEB2' : '#8E8E93'}
              />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Task Title */}
            <Text style={[styles.title, { color: colors.text }]}>
              {activeTask.title}
            </Text>

            {/* Task Notes */}
            {activeTask.notes ? (
              <Text style={[styles.notes, { color: isDark ? '#AEAEB2' : '#48484A' }]}>
                {activeTask.notes}
              </Text>
            ) : (
              <Text style={[styles.noNotes, { color: colors.textSecondary }]}>
                No description provided.
              </Text>
            )}

            {/* Metadata Badges */}
            <View style={styles.metadataContainer}>
              {/* Category */}
              {taskCategory && (
                <View style={[styles.badge, { backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7' }]}>
                  <View style={[styles.badgeDot, { backgroundColor: taskCategory.color }]} />
                  <Text style={[styles.badgeText, { color: colors.text }]}>
                    {taskCategory.name}
                  </Text>
                </View>
              )}

              {/* Priority */}
              <View style={[styles.badge, { backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7' }]}>
                <Ionicons
                  name="flag"
                  size={12}
                  color={PRIORITY_COLORS[activeTask.priority]}
                />
                <Text style={[styles.badgeText, { color: colors.text }]}>
                  {PRIORITY_LABELS[activeTask.priority]} Priority
                </Text>
              </View>

              {/* Due Date */}
              {activeTask.due_date && (
                <View style={[styles.badge, { backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7' }]}>
                  <Ionicons name="calendar-outline" size={12} color="#007AFF" />
                  <Text style={[styles.badgeText, { color: colors.text }]}>
                    {new Date(activeTask.due_date + 'T00:00:00').toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </Text>
                </View>
              )}
            </View>

            {/* Linked Note */}
            {linkedNote && (
              <View style={styles.noteLinkSection}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  LINKED NOTE
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    closeDetail();
                    useUIStore.getState().openNoteSheet('edit-note', linkedNote);
                  }}
                  style={[
                    styles.noteLinkCard,
                    {
                      backgroundColor: isDark ? '#2D2D30' : '#F2F2F7',
                      borderColor: borderColor,
                    },
                  ]}
                >
                  <View style={styles.noteLinkHeader}>
                    <Ionicons name="document-text" size={16} color="#34C759" />
                    <Text style={[styles.noteLinkTitle, { color: colors.text }]} numberOfLines={1}>
                      {linkedNote.title}
                    </Text>
                  </View>
                  <Text style={[styles.noteLinkContent, { color: colors.textSecondary }]} numberOfLines={2}>
                    {linkedNote.content || 'Empty note...'}
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Image Gallery */}
            {imageUris.length > 0 && (
              <View style={styles.gallerySection}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  ATTACHED PHOTOS
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.galleryScroll}
                >
                  {imageUris.map((uri, idx) => (
                    <Animated.View
                      key={uri}
                      entering={FadeIn.delay(idx * 80)}
                      style={styles.imageContainer}
                    >
                      <Image source={{ uri }} style={styles.image} contentFit="cover" />
                    </Animated.View>
                  ))}
                </ScrollView>
              </View>
            )}
          </ScrollView>

          {/* Action Buttons */}
          <View style={[styles.actions, { borderTopColor: borderColor }]}>
            <Pressable
              onPress={handleDelete}
              style={[styles.actionBtn, styles.deleteBtn]}
            >
              <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
              <Text style={styles.btnTextWhite}>Delete</Text>
            </Pressable>

            <Pressable
              onPress={handleToggle}
              style={[
                styles.actionBtn,
                styles.doneBtn,
                { backgroundColor: isCompleted ? '#8E8E93' : '#007AFF' },
              ]}
            >
              <Ionicons
                name={isCompleted ? 'refresh-outline' : 'checkmark-circle-outline'}
                size={18}
                color="#FFFFFF"
              />
              <Text style={styles.btnTextWhite}>
                {isCompleted ? 'Reopen' : 'Done'}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: SCREEN_WIDTH - 40,
    maxHeight: '75%',
    borderRadius: 24,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
    paddingVertical: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  modalTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  notes: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 18,
  },
  noNotes: {
    fontSize: 14,
    fontStyle: 'italic',
    marginBottom: 18,
  },
  metadataContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  gallerySection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  galleryScroll: {
    gap: 10,
  },
  imageContainer: {
    width: 110,
    height: 110,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#F2F2F7',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 16,
    borderTopWidth: 1,
    marginTop: 10,
    paddingHorizontal: 20,
  },
  actionBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deleteBtn: {
    backgroundColor: '#FF3B30',
  },
  doneBtn: {
    backgroundColor: '#007AFF',
  },
  btnTextWhite: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  noteLinkSection: {
    marginTop: 14,
    marginBottom: 8,
  },
  noteLinkCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    marginTop: 6,
    gap: 6,
  },
  noteLinkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noteLinkTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  noteLinkContent: {
    fontSize: 12,
    lineHeight: 16,
  },
});
