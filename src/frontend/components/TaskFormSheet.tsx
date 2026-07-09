import { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useTaskStore } from '@/src/frontend/store/task-store';
import { useUIStore } from '@/src/frontend/store/ui-store';
import { useNotesStore } from '@/src/frontend/store/notes-store';
import BottomSheet from '@/src/frontend/components/BottomSheet';
import { useTheme } from '@/src/frontend/theme/useTheme';
import type { Priority } from '@/src/backend/database';

const PRIORITIES: { label: string; value: Priority; color: string }[] = [
  { label: 'None', value: 0, color: '#8E8E93' },
  { label: 'Low', value: 1, color: '#8E8E93' },
  { label: 'Med', value: 2, color: '#FF9500' },
  { label: 'High', value: 3, color: '#FF3B30' },
];

function getDateStr(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

const QUICK_DATES = [
  { label: 'Today', icon: 'sunny-outline' as const, offset: 0 },
  { label: 'Tomorrow', icon: 'arrow-forward-circle-outline' as const, offset: 1 },
  { label: '+7 Days', icon: 'calendar-outline' as const, offset: 7 },
];

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const t = getDateStr(0);
  const tm = getDateStr(1);
  if (dateStr === t) return 'Today';
  if (dateStr === tm) return 'Tomorrow';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function TaskFormSheet({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { colors, isDark } = useTheme();
  const { editingTask, sheetContent } = useUIStore();
  const { addTask, editTask, categories } = useTaskStore();
  const { notes, editNote } = useNotesStore();

  const [title, setTitle] = useState('');
  const [notesText, setNotesText] = useState('');
  const [priority, setPriority] = useState<Priority>(0);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [dueDate, setDueDate] = useState('');
  const [imageUris, setImageUris] = useState<string[]>([]);
  const [linkedNoteId, setLinkedNoteId] = useState<number | null>(null);
  const [showNotePicker, setShowNotePicker] = useState(false);

  const isEditing = sheetContent === 'edit-task' && editingTask;

  useEffect(() => {
    if (isEditing && editingTask) {
      setTitle(editingTask.title);
      setNotesText(editingTask.notes);
      setPriority(editingTask.priority as Priority);
      setCategoryId(editingTask.category_id);
      setDueDate(editingTask.due_date ?? '');
      try {
        setImageUris(editingTask.images ? JSON.parse(editingTask.images) : []);
      } catch {
        setImageUris([]);
      }
      // Find note already linked to this task
      const initialNote = notes.find((n) => n.task_id === editingTask.id);
      setLinkedNoteId(initialNote ? initialNote.id : null);
    } else {
      setTitle('');
      setNotesText('');
      setPriority(0);
      setCategoryId(null);
      setDueDate('');
      setImageUris([]);
      setLinkedNoteId(null);
    }
    setShowNotePicker(false);
  }, [isOpen, editingTask, isEditing, notes]);

  const handleAddImage = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow gallery access to select task photos.');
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
    if (!title.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const imagesJson = JSON.stringify(imageUris);
    let taskId = editingTask?.id;

    if (isEditing && editingTask) {
      await editTask(editingTask.id, {
        title: title.trim(),
        notes: notesText,
        priority,
        category_id: categoryId,
        due_date: dueDate || null,
        images: imagesJson,
      });
    } else {
      const newTask = await addTask({
        title: title.trim(),
        notes: notesText,
        is_completed: 0,
        due_date: dueDate || null,
        priority,
        category_id: categoryId,
        position: 0,
        reminder_date: null,
        is_recurring: 0,
        recurrence_rule: null,
        images: imagesJson,
      });
      taskId = newTask.id;
    }

    // Bidirectional linking: update notes table foreign keys
    if (taskId !== undefined) {
      const currentlyLinkedNote = notes.find((n) => n.task_id === taskId);
      if (currentlyLinkedNote && currentlyLinkedNote.id !== linkedNoteId) {
        // unlink old note
        await editNote(currentlyLinkedNote.id, { task_id: null });
      }
      if (linkedNoteId) {
        // link new note
        await editNote(linkedNoteId, { task_id: taskId });
      }
    }

    onClose();
  };

  const linkedNote = useMemo(() => {
    return notes.find((n) => n.id === linkedNoteId);
  }, [linkedNoteId, notes]);

  const inputBg = isDark ? '#2C2C2E' : '#F2F2F7';
  const inputBorderColor = isDark ? '#3A3A3C' : '#E5E5EA';
  const labelColor = isDark ? '#8E8E93' : '#6D6D72';
  const canSave = title.trim().length > 0;

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Task' : 'New Task'}
    >
      {/* ── Title ─────────────────────────────── */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: labelColor }]}>TITLE</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="What needs to be done?"
          placeholderTextColor={isDark ? '#48484A' : '#C7C7CC'}
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: inputBg,
              borderColor: inputBorderColor,
              fontSize: 16,
            },
          ]}
          autoFocus
          returnKeyType="next"
        />
      </View>

      {/* ── Notes ─────────────────────────────── */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: labelColor }]}>NOTES</Text>
        <TextInput
          value={notesText}
          onChangeText={setNotesText}
          placeholder="Add details..."
          placeholderTextColor={isDark ? '#48484A' : '#C7C7CC'}
          multiline
          numberOfLines={3}
          style={[
            styles.input,
            styles.notesInput,
            {
              color: colors.text,
              backgroundColor: inputBg,
              borderColor: inputBorderColor,
            },
          ]}
        />
      </View>

      {/* ── Priority ──────────────────────────── */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: labelColor }]}>PRIORITY</Text>
        <View style={styles.row}>
          {PRIORITIES.map((p) => {
            const isActive = priority === p.value;
            const activeBg = p.value === 0
              ? (isDark ? '#3A3A3C' : '#007AFF')
              : p.color;
            return (
              <Pressable
                key={p.value}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setPriority(p.value);
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isActive ? activeBg : inputBg,
                    borderColor: isActive ? 'transparent' : inputBorderColor,
                    flex: 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: isActive ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ── Category ──────────────────────────── */}
      {categories.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.label, { color: labelColor }]}>CATEGORY</Text>
          <View style={styles.tagsRow}>
            {categories.map((cat) => {
              const isActive = categoryId === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setCategoryId(isActive ? null : cat.id);
                  }}
                  style={[
                    styles.tag,
                    {
                      backgroundColor: isActive ? cat.color : inputBg,
                      borderColor: isActive ? cat.color : inputBorderColor,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.tagDot,
                      { backgroundColor: isActive ? '#FFF' : cat.color },
                    ]}
                  />
                  <Text
                    style={[
                      styles.tagText,
                      { color: isActive ? '#FFFFFF' : colors.text },
                    ]}
                  >
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* ── Due Date ──────────────────────────── */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: labelColor }]}>DUE DATE</Text>

        {/* Quick chips */}
        <View style={[styles.row, { marginBottom: 10 }]}>
          {QUICK_DATES.map((qd) => {
            const val = getDateStr(qd.offset);
            const isActive = dueDate === val;
            return (
              <Pressable
                key={qd.label}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setDueDate(isActive ? '' : val);
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isActive ? '#007AFF' : inputBg,
                    borderColor: isActive ? '#007AFF' : inputBorderColor,
                    flex: 1,
                    flexDirection: 'row',
                    gap: 5,
                  },
                ]}
              >
                <Ionicons
                  name={qd.icon}
                  size={13}
                  color={isActive ? '#FFFFFF' : labelColor}
                />
                <Text
                  style={[
                    styles.chipText,
                    { color: isActive ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {qd.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Selected date display */}
        {dueDate ? (
          <Animated.View entering={FadeIn.duration(200)}>
            <View
              style={[
                styles.dateDisplay,
                {
                  backgroundColor: 'rgba(0,122,255,0.1)',
                  borderColor: 'rgba(0,122,255,0.3)',
                },
              ]}
            >
              <View style={styles.dateDisplayLeft}>
                <Ionicons name="calendar" size={16} color="#007AFF" />
                <Text style={styles.dateDisplayText}>{formatDate(dueDate)}</Text>
              </View>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setDueDate('');
                }}
              >
                <Ionicons name="close-circle" size={20} color="rgba(0,122,255,0.5)" />
              </Pressable>
            </View>
          </Animated.View>
        ) : (
          <View
            style={[
              styles.dateDisplay,
              { backgroundColor: inputBg, borderColor: inputBorderColor },
            ]}
          >
            <Text style={{ color: isDark ? '#48484A' : '#C7C7CC', fontSize: 13 }}>
              No date — tap a quick option above
            </Text>
          </View>
        )}
      </View>

      {/* ── Linked Note ─────────────────────────── */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: labelColor }]}>LINKED NOTE</Text>
        {linkedNote ? (
          <View
            style={[
              styles.noteBadge,
              {
                backgroundColor: 'rgba(52,199,89,0.08)',
                borderColor: 'rgba(52,199,89,0.18)',
              },
            ]}
          >
            <View style={styles.noteBadgeLeft}>
              <Ionicons name="document-text-outline" size={16} color="#34C759" />
              <Text style={styles.noteBadgeText} numberOfLines={1}>
                {linkedNote.title}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setLinkedNoteId(null);
              }}
              style={styles.removeNoteBtn}
            >
              <Ionicons name="close-circle" size={18} color="#FF3B30" />
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowNotePicker(!showNotePicker);
            }}
            style={[
              styles.pickerButton,
              { backgroundColor: inputBg, borderColor: inputBorderColor },
            ]}
          >
            <Ionicons name="document-text-outline" size={16} color={colors.textSecondary} />
            <Text style={[styles.pickerButtonText, { color: colors.textSecondary }]}>
              Link a note...
            </Text>
          </Pressable>
        )}

        {/* Note Picker Dropdown */}
        {showNotePicker && !linkedNote && (
          <View
            style={[
              styles.pickerDropdown,
              { backgroundColor: inputBg, borderColor: inputBorderColor },
            ]}
          >
            {notes.length > 0 ? (
              <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
                {notes.map((n) => (
                  <Pressable
                    key={n.id}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setLinkedNoteId(n.id);
                      setShowNotePicker(false);
                    }}
                  >
                    {({ pressed }) => (
                      <View
                        style={[
                          styles.dropdownItem,
                          pressed && { backgroundColor: isDark ? '#3A3A3C' : '#E5E5EA' },
                          { borderBottomColor: inputBorderColor },
                        ]}
                      >
                        <Ionicons
                          name="document-text-outline"
                          size={14}
                          color={colors.textSecondary}
                        />
                        <Text style={[styles.itemText, { color: colors.text }]} numberOfLines={1}>
                          {n.title}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <Text style={[styles.emptyNotesText, { color: colors.textSecondary }]}>
                No notes written yet.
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
              { backgroundColor: inputBg, borderColor: inputBorderColor },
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

      {/* ── Save Button ───────────────────────── */}
      <Pressable
        onPress={handleSave}
        disabled={!canSave}
        style={[
          styles.saveButton,
          {
            backgroundColor: canSave
              ? '#007AFF'
              : (isDark ? '#2C2C2E' : '#E5E5EA'),
            opacity: canSave ? 1 : 0.5,
          },
        ]}
      >
        <Text
          style={[
            styles.saveButtonText,
            { color: canSave ? '#FFFFFF' : labelColor },
          ]}
        >
          {isEditing ? 'Update Task' : 'Add Task'}
        </Text>
      </Pressable>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 20,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 8,
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    fontSize: 15,
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  tagDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tagText: {
    fontSize: 13,
    fontWeight: '500',
  },
  dateDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
  },
  dateDisplayLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateDisplayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#007AFF',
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
  saveButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingVertical: 16,
    marginTop: 4,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  noteBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  noteBadgeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  noteBadgeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#34C759',
  },
  removeNoteBtn: {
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
  emptyNotesText: {
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 16,
  },
});
