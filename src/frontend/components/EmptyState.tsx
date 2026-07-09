import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import { useEffect } from 'react';
import { useTheme } from '@/src/frontend/theme/useTheme';

interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
}

export default function EmptyState({ icon, title, subtitle }: EmptyStateProps) {
  const { colors, isDark } = useTheme();
  const floatY = useSharedValue(0);
  const iconScale = useSharedValue(0.8);
  const iconOpacity = useSharedValue(0);

  useEffect(() => {
    iconScale.value = withDelay(200, withTiming(1, { duration: 450 }));
    iconOpacity.value = withDelay(200, withTiming(1, { duration: 350 }));

    floatY.value = withDelay(
      700,
      withRepeat(
        withSequence(
          withTiming(-7, { duration: 1800 }),
          withTiming(0, { duration: 1800 })
        ),
        -1,
        true
      )
    );
  }, [floatY, iconScale, iconOpacity]);

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }, { scale: iconScale.value }],
    opacity: iconOpacity.value,
  }));

  const iconBoxBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,122,255,0.07)';
  const iconBoxBorder = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,122,255,0.12)';

  return (
    <Animated.View
      entering={FadeIn.delay(80).duration(350)}
      style={styles.container}
    >
      <Animated.View style={iconAnimStyle}>
        <View
          style={[
            styles.iconBox,
            { backgroundColor: iconBoxBg, borderColor: iconBoxBorder },
          ]}
        >
          <Ionicons
            name={icon}
            size={34}
            color={isDark ? 'rgba(255,255,255,0.35)' : '#007AFF'}
          />
        </View>
      </Animated.View>

      <Animated.View
        entering={FadeIn.delay(280).duration(350)}
        style={styles.textBlock}
      >
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {subtitle}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    paddingHorizontal: 32,
  },
  iconBox: {
    width: 76,
    height: 76,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: 20,
  },
  textBlock: {
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '400',
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 240,
  },
});
