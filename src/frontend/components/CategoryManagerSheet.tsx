import React, { useState } from 'react';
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
import BottomSheet from './BottomSheet';
import { useUIStore } from '../store/ui-store';
import { useTaskStore } from '../store/task-store';
import { useTheme } from '../theme/useTheme';

const COLOR_PALETTE = [
  '#007AFF', // Blue
  '#FF9500', // Orange
  '#34C759', // Green
  '#FF2D55', // Pink
  '#AF52DE', // Purple
  '#5AC8FA', // Light Blue/Teal
  '#FFCC00', // Yellow
  '#5856D6', // Indigo
];

export default function CategoryManagerSheet() {
  const { colors, isDark } = useTheme();
  const { isCategoryManagerOpen, closeCategoryManager } = useUIStore();
  const { categories, addCategory, removeCategory } = useTaskStore();

  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLOR_PALETTE[0]);

  const handleAddCategory = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Error', 'Category name cannot be empty.');
      return;
    }
    
    // Check if name already exists
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      Alert.alert('Error', 'A category with this name already exists.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await addCategory({
        name: trimmed,
        color: selectedColor,
        icon: 'list.bullet',
        position: categories.length,
      });
      setName('');
      setSelectedColor(COLOR_PALETTE[0]);
    } catch (e) {
      console.warn('Failed to add category:', e);
    }
  };

  const handleDeleteCategory = (id: number, name: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      'Delete Category',
      `Are you sure you want to delete "${name}"? Tasks associated with this category will be unassigned.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            await removeCategory(id);
          },
        },
      ]
    );
  };

  const inputBg = isDark ? '#2C2C2E' : '#F2F2F7';
  const borderColor = isDark ? '#3A3A3C' : '#E5E5EA';

  return (
    <BottomSheet
      isOpen={isCategoryManagerOpen}
      onClose={closeCategoryManager}
      title="Manage Categories"
    >
      <View style={styles.container}>
        {/* Categories List */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          CURRENT CATEGORIES
        </Text>
        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          <View style={styles.listContainer}>
            {categories.map((cat) => {
              const isDefault = cat.id <= 4; // personal, work, shopping, health
              return (
                <View
                  key={cat.id}
                  style={[styles.categoryRow, { borderColor }]}
                >
                  <View style={styles.catInfo}>
                    <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
                    <Text style={[styles.catName, { color: colors.text }]}>
                      {cat.name}
                    </Text>
                    {isDefault && (
                      <Text style={[styles.defaultBadge, { color: colors.textSecondary }]}>
                        Default
                      </Text>
                    )}
                  </View>
                  {!isDefault && (
                    <Pressable
                      onPress={() => handleDeleteCategory(cat.id, cat.name)}
                      style={styles.deleteBtn}
                    >
                      <Ionicons name="trash-outline" size={18} color="#FF3B30" />
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        </ScrollView>

        {/* Create Category form */}
        <View style={[styles.createForm, { borderTopColor: borderColor }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, marginBottom: 12 }]}>
            CREATE NEW CATEGORY
          </Text>

          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Category Name"
            placeholderTextColor={isDark ? '#48484A' : '#C7C7CC'}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: inputBg,
                borderColor: borderColor,
              },
            ]}
            maxLength={15}
          />

          {/* Color Palette */}
          <View style={styles.palette}>
            {COLOR_PALETTE.map((color) => {
              const isSelected = selectedColor === color;
              return (
                <Pressable
                  key={color}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedColor(color);
                  }}
                  style={[
                    styles.colorCircle,
                    { backgroundColor: color },
                    isSelected && styles.selectedCircle,
                  ]}
                />
              );
            })}
          </View>

          <Pressable onPress={handleAddCategory} style={styles.addBtn}>
            <Text style={styles.addBtnText}>Create Category</Text>
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 480,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  list: {
    flex: 1,
    marginBottom: 16,
  },
  listContainer: {
    gap: 8,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 14,
  },
  catInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  catName: {
    fontSize: 15,
    fontWeight: '600',
  },
  defaultBadge: {
    fontSize: 10,
    fontWeight: '500',
    backgroundColor: 'rgba(0,0,0,0.05)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  deleteBtn: {
    padding: 4,
  },
  createForm: {
    borderTopWidth: 1,
    paddingTop: 16,
    gap: 12,
  },
  input: {
    height: 46,
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  palette: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  colorCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  selectedCircle: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.15 }],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  addBtn: {
    backgroundColor: '#007AFF',
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
