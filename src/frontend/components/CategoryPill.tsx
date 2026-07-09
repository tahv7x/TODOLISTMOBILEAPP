import { useCallback } from 'react';
import { Text, Pressable, ScrollView, View, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import type { Category } from '@/src/backend/database';
import { useTheme } from '@/src/frontend/theme/useTheme';
import { useUIStore } from '../store/ui-store';

interface CategoryPillProps {
  categories: Category[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
}

function Pill({
  label,
  color,
  isSelected,
  onPress,
  isDark,
}: {
  label: string;
  color?: string;
  isSelected: boolean;
  onPress: () => void;
  isDark: boolean;
}) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const unselectedBg = isDark ? '#2C2C2E' : '#FFFFFF';
  const unselectedBorder = isDark ? '#3A3A3C' : '#E5E5EA';

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.9, { damping: 14, stiffness: 220 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 14, stiffness: 220 });
        }}
        style={[
          styles.pill,
          {
            backgroundColor: isSelected ? (color ?? '#007AFF') : unselectedBg,
            borderColor: isSelected ? 'transparent' : unselectedBorder,
          },
        ]}
      >
        {color && (
          <View
            style={[
              styles.dot,
              { backgroundColor: isSelected ? 'rgba(255,255,255,0.8)' : color },
            ]}
          />
        )}
        <Text
          style={[
            styles.pillText,
            {
              color: isSelected ? '#FFFFFF' : (isDark ? '#EBEBF5' : '#1C1C1E'),
              fontWeight: isSelected ? '600' : '500',
            },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export default function CategoryPill({
  categories,
  selectedId,
  onSelect,
}: CategoryPillProps) {
  const { isDark } = useTheme();

  const handleSelect = useCallback(
    (id: number | null) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onSelect(id === selectedId ? null : id);
    },
    [selectedId, onSelect]
  );

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
    >
      <Pill
        label="All"
        isSelected={selectedId === null}
        onPress={() => handleSelect(null)}
        isDark={isDark}
      />
      {categories.map((cat) => (
        <Pill
          key={cat.id}
          label={cat.name}
          color={cat.color}
          isSelected={selectedId === cat.id}
          onPress={() => handleSelect(cat.id)}
          isDark={isDark}
        />
      ))}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          useUIStore.getState().openCategoryManager();
        }}
        style={[
          styles.pill,
          {
            backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF',
            borderColor: isDark ? '#3A3A3C' : '#E5E5EA',
          },
        ]}
      >
        <Ionicons
          name="settings-outline"
          size={14}
          color={isDark ? '#EBEBF5' : '#1C1C1E'}
        />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    paddingRight: 20,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  pillText: {
    fontSize: 13,
    letterSpacing: -0.1,
  },
});
