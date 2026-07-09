import { useState, useRef, useCallback } from 'react';
import { View, TextInput, Pressable, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeIn,
  FadeOut,
} from 'react-native-reanimated';
import { useTheme } from '@/src/frontend/theme/useTheme';
import { useUIStore } from '../store/ui-store';

interface AddTaskBarProps {
  onSubmit: (title: string) => void;
  placeholder?: string;
}

export default function AddTaskBar({
  onSubmit,
  placeholder = 'Add a new task...',
}: AddTaskBarProps) {
  const { colors, isDark } = useTheme();
  const [title, setTitle] = useState('');
  const inputRef = useRef<TextInput>(null);
  const submitScale = useSharedValue(1);

  const handleSubmit = useCallback(() => {
    const trimmed = title.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSubmit(trimmed);
    setTitle('');
  }, [title, onSubmit]);

  const handleExpand = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    useUIStore.getState().openSheet('add-task');
  }, []);

  const submitAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: submitScale.value }],
  }));

  const hasText = title.trim().length > 0;
  const barBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const barBorder = isDark ? '#2C2C2E' : '#E5E5EA';
  const dashBorder = isDark ? 'rgba(255,255,255,0.18)' : '#C7C7CC';

  return (
    <View style={[styles.wrapper]}>
      <View
        style={[
          styles.bar,
          { backgroundColor: barBg, borderColor: barBorder },
        ]}
      >
        {/* Dashed circle */}
        <Pressable
          onPress={() => inputRef.current?.focus()}
          style={[styles.addCircle, { borderColor: dashBorder }]}
        >
          <Ionicons
            name="add"
            size={12}
            color={isDark ? 'rgba(255,255,255,0.25)' : '#C7C7CC'}
          />
        </Pressable>

        <TextInput
          ref={inputRef}
          value={title}
          onChangeText={setTitle}
          placeholder={placeholder}
          placeholderTextColor={isDark ? '#48484A' : '#8E8E93'}
          style={[styles.input, { color: colors.text }]}
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />

        {/* Expand button (↗) */}
        <Pressable onPress={handleExpand} style={styles.expandBtn}>
          <Ionicons
            name="open-outline"
            size={18}
            color={isDark ? '#AEAEB2' : '#8E8E93'}
          />
        </Pressable>

        {hasText && (
          <Animated.View
            entering={FadeIn.springify().damping(14).stiffness(200)}
            exiting={FadeOut.duration(100)}
          >
            <Pressable
              onPressIn={() => {
                submitScale.value = withSpring(0.82, { damping: 15, stiffness: 250 });
              }}
              onPressOut={() => {
                submitScale.value = withSpring(1, { damping: 15, stiffness: 250 });
                handleSubmit();
              }}
            >
              <Animated.View style={[styles.submitBtn, submitAnimStyle]}>
                <Ionicons name="arrow-up" size={15} color="#FFFFFF" />
              </Animated.View>
            </Pressable>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: 20,
    marginBottom: 10,
    marginTop: 6,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  addCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '400',
    letterSpacing: -0.1,
  },
  expandBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
});
