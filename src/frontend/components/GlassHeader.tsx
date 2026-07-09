import { View, Text, useColorScheme } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface GlassHeaderProps {
  title: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
}

export default function GlassHeader({ title, subtitle, rightAction }: GlassHeaderProps) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';

  return (
    <BlurView
      intensity={100}
      tint={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterial'}
      className="border-b border-[rgba(60,60,67,0.08)]"
      style={{ paddingTop: insets.top }}
    >
      <View className="flex-row items-end justify-between px-6 pb-2.5 pt-2">
        <View className="flex-1">
          <Text
            className="text-[34px] font-bold tracking-tight text-[#000000]"
            style={{ fontFamily: 'system-ui' }}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle && (
            <Text
              className="mt-0.5 text-[14px] text-[#8E8E93]"
              style={{ fontFamily: 'system-ui' }}
            >
              {subtitle}
            </Text>
          )}
        </View>
        {rightAction && <View className="mb-1 ml-4">{rightAction}</View>}
      </View>
    </BlurView>
  );
}
