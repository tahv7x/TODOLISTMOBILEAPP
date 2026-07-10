import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import BottomSheet from './BottomSheet';
import { useUIStore } from '../store/ui-store';
import { useNotesStore } from '../store/notes-store';
import { useTaskStore } from '../store/task-store';
import { useTheme } from '../theme/useTheme';

export default function NoteFormSheet() {
  const { colors, isDark } = useTheme();
  const { isNoteSheetOpen, noteSheetContent, editingNote, closeNoteSheet } = useUIStore();
  const { addNote, editNote } = useNotesStore();
  const { tasks } = useTaskStore();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUris, setImageUris] = useState<string[]>([]);
  const [linkedTaskId, setLinkedTaskId] = useState<number | null>(null);
  const [showTaskPicker, setShowTaskPicker] = useState(false);

  const isEditing = noteSheetContent === 'edit-note' && editingNote;

  useEffect(() => {
    if (isEditing && editingNote) {
      setTitle(editingNote.title);
      setContent(editingNote.content);
      setLinkedTaskId(editingNote.task_id);
      try {
        setImageUris(editingNote.images ? JSON.parse(editingNote.images) : []);
      } catch {
        setImageUris([]);
      }
    } else {
      setTitle('');
      setContent('');
      setLinkedTaskId(null);
      setImageUris([]);
    }
    setShowTaskPicker(false);
  }, [isNoteSheetOpen, editingNote, isEditing]);

  const handleAddImage = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow gallery access to select note photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsMultipleSelection: true,
    });

    if (!result.canceled && result.assets) {
      const picked = result.assets.map((asset) => asset.uri);
      setImageUris((prev) => [...prev, ...picked]);
    }
  };

  const handleRemoveImage = (uriToRemove: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setImageUris((prev) => prev.filter((uri) => uri !== uriToRemove));
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Note title cannot be empty.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const imagesJson = JSON.stringify(imageUris);
      if (isEditing && editingNote) {
        await editNote(editingNote.id, {
          title: title.trim(),
          content: content.trim(),
          task_id: linkedTaskId,
          images: imagesJson,
        });
      } else {
        await addNote({
          title: title.trim(),
          content: content.trim(),
          task_id: linkedTaskId,
          images: imagesJson,
        });
      }
      closeNoteSheet();
    } catch (e) {
      console.warn('Failed to save note:', e);
    }
  };

  const activeTasks = tasks.filter((t) => !t.is_completed);
  const linkedTask = tasks.find((t) => t.id === linkedTaskId);

  const inputBg = isDark ? '#2C2C2E' : '#F2F2F7';
  const borderColor = isDark ? '#3A3A3C' : '#E5E5EA';
  const labelColor = isDark ? '#8E8E93' : '#6D6D72';
  const canSave = title.trim().length > 0;

  return (
    <BottomSheet
      isOpen={isNoteSheetOpen}
      onClose={closeNoteSheet}
      title={isEditing ? 'Edit Note' : 'New Note'}
    >
      <View style={styles.container}>
        {/* Title */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: labelColor }]}>TITLE</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Note Title"
            placeholderTextColor={isDark ? '#48484A' : '#C7C7CC'}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: inputBg,
                borderColor: borderColor,
              },
            ]}
            autoFocus
          />
        </View>

        {/* Content */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: labelColor }]}>CONTENT</Text>
          <TextInput
            value={content}
            onChangeText={setContent}
            placeholder="Type your notes here..."
            placeholderTextColor={isDark ? '#48484A' : '#C7C7CC'}
            multiline
            numberOfLines={8}
            style={[
              styles.input,
              styles.contentInput,
              {
                color: colors.text,
                backgroundColor: inputBg,
                borderColor: borderColor,
              },
            ]}
          />
        </View>

        {/* Link Task Section */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: labelColor }]}>LINKED TO TASK</Text>
          {linkedTask ? (
            <View
              style={[
                styles.taskBadge,
                {
                  backgroundColor: 'rgba(0,122,255,0.08)',
                  borderColor: 'rgba(0,122,255,0.18)',
                },
              ]}
            >
              <View style={styles.taskBadgeLeft}>
                <Ionicons name="checkbox-outline" size={16} color="#007AFF" />
                <Text style={styles.taskBadgeText} numberOfLines={1}>
                  {linkedTask.title}
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setLinkedTaskId(null);
                }}
                style={styles.removeTaskBtn}
              >
                <Ionicons name="close-circle" size={18} color="#FF3B30" />
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowTaskPicker(!showTaskPicker);
              }}
              style={[
                styles.pickerButton,
                { backgroundColor: inputBg, borderColor },
              ]}
            >
              <Ionicons name="link-outline" size={16} color={colors.textSecondary} />
              <Text style={[styles.pickerButtonText, { color: colors.textSecondary }]}>
                Link a task...
              </Text>
            </Pressable>
          )}

          {/* Task Picker Dropdown */}
          {showTaskPicker && !linkedTask && (
            <View
              style={[
                styles.pickerDropdown,
                { backgroundColor: inputBg, borderColor },
              ]}
            >
              {activeTasks.length > 0 ? (
                <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
                  {activeTasks.map((t) => (
                    <Pressable
                      key={t.id}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setLinkedTaskId(t.id);
                        setShowTaskPicker(false);
                      }}
                    >
                      {({ pressed }) => (
                        <View
                          style={[
                            styles.dropdownItem,
                            pressed && { backgroundColor: isDark ? '#3A3A3C' : '#E5E5EA' },
                            { borderBottomColor: borderColor },
                          ]}
                        >
                          <Ionicons
                            name="square-outline"
                            size={14}
                            color={colors.textSecondary}
                          />
                          <Text style={[styles.itemText, { color: colors.text }]} numberOfLines={1}>
                            {t.title}
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  ))}
                </ScrollView>
              ) : (
                <Text style={[styles.emptyTasksText, { color: colors.textSecondary }]}>
                  No active tasks to link.
                </Text>
              )}
            </View>
          )}
        </View>

        {/* ── Photos ────────────────────────────── */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: labelColor }]}>PHOTOS</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.imageScroll}
          >
            {/* Add Image Button */}
            <Pressable
              onPress={handleAddImage}
              style={[
                styles.addImageBtn,
                { backgroundColor: inputBg, borderColor },
              ]}
            >
              <Ionicons name="camera-outline" size={22} color={colors.textSecondary} />
              <Text style={[styles.addImageText, { color: colors.textSecondary }]}>
                Add Photo
              </Text>
            </Pressable>

            {/* Selected Images List */}
            {imageUris.map((uri) => (
              <View key={uri} style={styles.imageThumbContainer}>
                <Image source={{ uri }} style={styles.imageThumb} contentFit="cover" />
                <Pressable
                  onPress={() => handleRemoveImage(uri)}
                  style={styles.removeImageBtn}
                >
                  <Ionicons name="close-circle" size={18} color="#FF3B30" />
                </Pressable>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* Save Button */}
        <Pressable
          onPress={handleSave}
          disabled={!canSave}
          style={[
            styles.saveBtn,
            {
              backgroundColor: canSave ? '#007AFF' : (isDark ? '#2C2C2E' : '#E5E5EA'),
              opacity: canSave ? 1 : 0.6,
            },
          ]}
        >
          <Text style={[styles.saveBtnText, { color: canSave ? '#FFFFFF' : labelColor }]}>
            {isEditing ? 'Save Changes' : 'Create Note'}
          </Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  section: {
    gap: 6,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    fontSize: 15,
  },
  contentInput: {
    minHeight: 120,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  taskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  taskBadgeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  taskBadgeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  removeTaskBtn: {
    padding: 2,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pickerButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  pickerDropdown: {
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemText: {
    fontSize: 14,
    fontWeight: '500',
  },
  emptyTasksText: {
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 16,
  },
  saveBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700',
  },
  imageScroll: {
    gap: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  addImageBtn: {
    width: 80,
    height: 80,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addImageText: {
    fontSize: 11,
    fontWeight: '600',
  },
  imageThumbContainer: {
    width: 80,
    height: 80,
    borderRadius: 12,
    position: 'relative',
    overflow: 'visible',
  },
  imageThumb: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  removeImageBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
  },
});
