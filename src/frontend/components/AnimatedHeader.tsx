import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  interpolate,
  useAnimatedStyle,
  Extrapolation,
  type SharedValue,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/src/frontend/theme/useTheme';
import { useProfileStore } from '../store/profile-store';
import { useUIStore } from '../store/ui-store';

interface AnimatedHeaderProps {
  title: string;
  subtitle?: string;
  scrollY: SharedValue<number>;
  rightAction?: React.ReactNode;
}

const LARGE_HEIGHT = 100;
const SMALL_HEIGHT = 50;
const SCROLL_DIST = LARGE_HEIGHT - SMALL_HEIGHT;

export default function AnimatedHeader({
  title,
  subtitle,
  scrollY,
  rightAction,
}: AnimatedHeaderProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { name, avatarUri } = useProfileStore();
  const { openProfile } = useUIStore();

  const headerBg = isDark ? '#000000' : '#F2F2F7';
  const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)';

  const containerStyle = useAnimatedStyle(() => {
    const scroll = Math.max(0, scrollY.value);
    return {
      height: interpolate(
        scroll,
        [0, SCROLL_DIST],
        [LARGE_HEIGHT + insets.top, SMALL_HEIGHT + insets.top],
        Extrapolation.CLAMP
      ),
      paddingTop: insets.top,
    };
  });

  const titleSizeStyle = useAnimatedStyle(() => {
    const scroll = Math.max(0, scrollY.value);
    return {
      fontSize: interpolate(scroll, [0, SCROLL_DIST], [32, 20], Extrapolation.CLAMP),
      transform: [
        {
          translateY: interpolate(
            scroll,
            [0, SCROLL_DIST],
            [0, -5],
            Extrapolation.CLAMP
          ),
        },
      ],
    };
  });

  const subtitleOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(
      Math.max(0, scrollY.value),
      [0, SCROLL_DIST * 0.5],
      [1, 0],
      Extrapolation.CLAMP
    ),
  }));

  // Greeting personalized with profile name
  const displayTitle = title === 'My Tasks' || title === 'Summary' ? `${name}'s ${title}` : title;

  return (
    <Animated.View
      style={[
        styles.container,
        containerStyle,
        {
          backgroundColor: headerBg,
          borderBottomColor: borderColor,
        },
      ]}
    >
      <View style={styles.inner}>
        <View style={styles.textBlock}>
          <Animated.Text
            style={[
              styles.title,
              titleSizeStyle,
              { color: colors.text },
            ]}
            numberOfLines={1}
          >
            {displayTitle}
          </Animated.Text>

          {subtitle && (
            <Animated.Text
              style={[
                styles.subtitle,
                subtitleOpacity,
                { color: colors.textSecondary },
              ]}
            >
              {subtitle}
            </Animated.Text>
          )}
        </View>

        <View style={styles.rightSlot}>
          {rightAction}
          {/* Avatar */}
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              openProfile();
            }}
            style={[
              styles.avatar,
              {
                backgroundColor: isDark
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(0,122,255,0.08)',
                borderColor: isDark
                  ? 'rgba(255,255,255,0.12)'
                  : 'rgba(0,122,255,0.15)',
              },
            ]}
          >
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarEmoji}>👤</Text>
            )}
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    justifyContent: 'flex-end',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  textBlock: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '400',
    marginTop: 1,
  },
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
  avatarEmoji: {
    fontSize: 15,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
});
