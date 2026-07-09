import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '@/src/frontend/theme/useTheme';

interface StatCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: number;
  color: string;
  index?: number;
}

export default function StatCard({
  icon,
  label,
  value,
  color,
  index = 0,
}: StatCardProps) {
  const { colors, isDark } = useTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const cardBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const cardBorder = isDark ? '#2C2C2E' : '#E5E5EA';

  return (
    <Animated.View
      entering={FadeIn.delay(120 + index * 80).springify().damping(18)}
      style={styles.flex}
    >
      <Animated.View style={animStyle}>
        <Pressable
          onPressIn={() => {
            scale.value = withSpring(0.96, { damping: 14, stiffness: 300 });
          }}
          onPressOut={() => {
            scale.value = withSpring(1, { damping: 14, stiffness: 300 });
          }}
          style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}
        >
          {/* Accent top stripe */}
          <View style={[styles.stripe, { backgroundColor: color }]} />

          {/* Icon */}
          <View style={[styles.iconBox, { backgroundColor: `${color}18` }]}>
            <Ionicons name={icon} size={22} color={color} />
          </View>

          {/* Value */}
          <Text style={[styles.value, { color: colors.text }]}>{value}</Text>

          {/* Label */}
          <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
  },
  stripe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    opacity: 0.7,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    marginTop: 6,
  },
  value: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -1,
    lineHeight: 34,
  },
  label: {
    fontSize: 12,
    fontWeight: '400',
    marginTop: 2,
  },
});
