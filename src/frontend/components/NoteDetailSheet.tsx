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
import { useNotesStore } from '../store/notes-store';
import { useTaskStore } from '../store/task-store';
import { useTheme } from '../theme/useTheme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function NoteDetailSheet() {
  const { colors, isDark } = useTheme();
  const { isNoteDetailOpen, activeNote, closeNoteDetail, openNoteSheet, openDetail } = useUIStore();
  const { removeNote } = useNotesStore();
  const { tasks } = useTaskStore();

  const linkedTask = useMemo(() => {
    if (!activeNote || activeNote.task_id === null) return null;
    return tasks.find((t) => t.id === activeNote.task_id) || null;
  }, [activeNote, tasks]);

  const imageUris = useMemo((): string[] => {
    if (!activeNote || !activeNote.images) return [];
    try {
      return JSON.parse(activeNote.images);
    } catch {
      return [];
    }
  }, [activeNote]);

  if (!activeNote) return null;

  const handleEdit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    closeNoteDetail();
    // Open editing form sheet
    openNoteSheet('edit-note', activeNote);
  };

  const handleDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    removeNote(activeNote.id);
    closeNoteDetail();
  };

  const handleNavigateToTask = () => {
    if (!linkedTask) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    closeNoteDetail();
    // Open linked task details
    openDetail(linkedTask);
  };

  const cardBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const borderColor = isDark ? '#2C2C2E' : '#E5E5EA';

  return (
    <Modal
      visible={isNoteDetailOpen}
      transparent
      animationType="none"
      onRequestClose={closeNoteDetail}
      statusBarTranslucent
    >
      <View style={styles.container}>
        {/* Backdrop Blur */}
        <BlurView
          intensity={isDark ? 40 : 65}
          tint={isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFillObject}
        >
          <Pressable style={StyleSheet.absoluteFillObject} onPress={closeNoteDetail} />
        </BlurView>

        {/* Modal Card */}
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
              NOTE DETAILS
            </Text>
            <Pressable
              onPress={closeNoteDetail}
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
            {/* Note Title */}
            <Text style={[styles.title, { color: colors.text }]}>
              {activeNote.title}
            </Text>

            {/* Note Content */}
            {activeNote.content ? (
              <Text style={[styles.noteContent, { color: isDark ? '#D1D1D6' : '#3A3A3C' }]}>
                {activeNote.content}
              </Text>
            ) : (
              <Text style={[styles.noContent, { color: colors.textSecondary }]}>
                No content written in this note.
              </Text>
            )}

            {/* Associated Task */}
            {linkedTask && (
              <View style={styles.taskLinkSection}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  LINKED TASK
                </Text>
                <Pressable
                  onPress={handleNavigateToTask}
                  style={[
                    styles.taskLinkCard,
                    {
                      backgroundColor: isDark ? '#2D2D30' : '#F2F2F7',
                      borderColor: borderColor,
                    },
                  ]}
                >
                  <View style={styles.taskLinkHeader}>
                    <Ionicons name="checkbox-outline" size={16} color="#007AFF" />
                    <Text style={[styles.taskLinkTitle, { color: colors.text }]} numberOfLines={1}>
                      {linkedTask.title}
                    </Text>
                  </View>
                  {linkedTask.notes ? (
                    <Text style={[styles.taskLinkContent, { color: colors.textSecondary }]} numberOfLines={1}>
                      {linkedTask.notes}
                    </Text>
                  ) : null}
                </Pressable>
              </View>
            )}

            {/* Photos gallery */}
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

          {/* Footer actions */}
          <View style={[styles.actions, { borderTopColor: borderColor }]}>
            <Pressable
              onPress={handleDelete}
              style={[styles.actionBtn, styles.deleteBtn]}
            >
              <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
              <Text style={styles.btnTextWhite}>Delete</Text>
            </Pressable>

            <Pressable
              onPress={handleEdit}
              style={[styles.actionBtn, styles.editBtn]}
            >
              <Ionicons name="pencil-outline" size={18} color="#FFFFFF" />
              <Text style={styles.btnTextWhite}>Edit</Text>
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
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  modalTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  noteContent: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
  },
  noContent: {
    fontSize: 14,
    fontStyle: 'italic',
    marginBottom: 20,
  },
  taskLinkSection: {
    marginTop: 10,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  taskLinkCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  taskLinkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  taskLinkTitle: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  taskLinkContent: {
    fontSize: 12,
    marginLeft: 24,
  },
  gallerySection: {
    marginBottom: 10,
  },
  galleryScroll: {
    gap: 10,
  },
  imageContainer: {
    width: 120,
    height: 120,
    borderRadius: 14,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  actions: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingTop: 16,
    borderTopWidth: 0.5,
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  deleteBtn: {
    backgroundColor: '#FF3B30',
  },
  editBtn: {
    backgroundColor: '#007AFF',
  },
  btnTextWhite: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
