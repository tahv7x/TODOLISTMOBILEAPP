import { View, Pressable, Text, ScrollView, useColorScheme } from 'react-native';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, SlideInUp } from 'react-native-reanimated';

export default function ModalScreen() {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const headerHeight = insets.top + 44;

  const textColor = isDark ? '#FFFFFF' : '#000000';
  const textSecondary = '#8E8E93';
  const bgColor = isDark ? '#000000' : '#F2F2F7';
  const cardBg = isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)';

  const features = [
    { icon: 'server-outline' as const, label: 'SQLite Local Storage', color: '#007AFF' },
    { icon: 'sparkles-outline' as const, label: 'Apple-Style UI/UX', color: '#AF52DE' },
    { icon: 'phone-portrait-outline' as const, label: 'iOS & Android', color: '#34C759' },
    { icon: 'cloud-offline-outline' as const, label: '100% Offline', color: '#FF9500' },
    { icon: 'shield-checkmark-outline' as const, label: 'Privacy First', color: '#FF2D55' },
    { icon: 'flash-outline' as const, label: 'Blazing Fast', color: '#FFCC00' },
  ];

  return (
    <View className="flex-1" style={{ backgroundColor: bgColor }}>
      {/* Header */}
      <View className="absolute top-0 w-full z-10">
        <BlurView
          intensity={isDark ? 60 : 90}
          tint={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterial'}
          style={{
            paddingTop: insets.top,
            borderBottomWidth: 0.5,
            borderBottomColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(60,60,67,0.08)',
          }}
        >
          <View className="flex-row items-center justify-between px-5 pb-3 pt-2 h-[44px]">
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.back();
              }}
              className="h-8 w-8 items-center justify-center rounded-full"
              style={{
                backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E5EA',
              }}
            >
              <Ionicons name="close" size={16} color={isDark ? '#AEAEB2' : '#000000'} />
            </Pressable>
            <Text
              className="text-[17px] font-semibold"
              style={{ fontFamily: 'system-ui', color: textColor }}
            >
              About
            </Text>
            <View className="h-8 w-8" />
          </View>
        </BlurView>
      </View>

      {/* Content */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: headerHeight + 20,
          paddingBottom: insets.bottom + 20,
          paddingHorizontal: 20,
        }}
      >
        <View className="items-center justify-center pt-8">
          {/* App Icon */}
          <Animated.View
            entering={SlideInUp.springify().damping(18).delay(100)}
            className="mb-6 h-[80px] w-[80px] items-center justify-center rounded-[22px]"
            style={{
              backgroundColor: '#007AFF',
              shadowColor: '#007AFF',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.35,
              shadowRadius: 16,
              elevation: 12,
            }}
          >
            <Ionicons name="checkbox" size={40} color="#FFFFFF" />
          </Animated.View>

          <Animated.Text
            entering={FadeIn.delay(200).duration(400)}
            className="mb-1 text-center text-[28px] font-bold"
            style={{ fontFamily: 'system-ui', color: textColor }}
          >
            TODOLIST
          </Animated.Text>

          <Animated.Text
            entering={FadeIn.delay(300).duration(400)}
            className="text-center text-[13px] mb-1"
            style={{ fontFamily: 'system-ui', color: textSecondary }}
          >
            Version 1.0.0
          </Animated.Text>

          <Animated.Text
            entering={FadeIn.delay(400).duration(400)}
            className="mb-8 text-center text-[15px] leading-5"
            style={{ fontFamily: 'system-ui', color: textSecondary }}
          >
            A premium, local-first, Apple-style{'\n'}to-do list app built with Expo.
          </Animated.Text>

          {/* Feature Cards */}
          <Animated.View
            entering={FadeIn.delay(500).duration(500)}
            className="w-full rounded-[18px] overflow-hidden"
            style={{
              backgroundColor: cardBg,
              borderWidth: isDark ? 0.5 : 0,
              borderColor: cardBorder,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: isDark ? 0 : 0.06,
              shadowRadius: 8,
              elevation: isDark ? 0 : 2,
            }}
          >
            {features.map((item, i) => (
              <View
                key={item.label}
                className="flex-row items-center gap-3 px-5 py-4"
                style={
                  i < features.length - 1
                    ? {
                        borderBottomWidth: 0.5,
                        borderBottomColor: isDark
                          ? 'rgba(255,255,255,0.06)'
                          : 'rgba(60,60,67,0.08)',
                      }
                    : undefined
                }
              >
                <View
                  className="h-8 w-8 items-center justify-center rounded-[8px]"
                  style={{ backgroundColor: `${item.color}15` }}
                >
                  <Ionicons name={item.icon} size={18} color={item.color} />
                </View>
                <Text
                  className="text-[15px]"
                  style={{ fontFamily: 'system-ui', color: textColor }}
                >
                  {item.label}
                </Text>
              </View>
            ))}
          </Animated.View>

          {/* Made with love */}
          <Animated.Text
            entering={FadeIn.delay(700).duration(400)}
            className="mt-8 text-center text-[12px]"
            style={{ fontFamily: 'system-ui', color: isDark ? '#48484A' : '#C7C7CC' }}
          >
            Made with ❤️ using Expo
          </Animated.Text>
        </View>
      </ScrollView>
    </View>
  );
}