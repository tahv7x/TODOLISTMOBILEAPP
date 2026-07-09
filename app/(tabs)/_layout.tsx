import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, StyleSheet, Platform } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const tabBarBg = isDark ? '#000000' : '#F9F9F9';
  const tabBarBorderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarActiveTintColor: isDark ? '#0A84FF' : '#007AFF',
        tabBarInactiveTintColor: isDark ? '#636366' : '#8E8E93',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          letterSpacing: 0.1,
        },
        tabBarStyle: {
          backgroundColor: tabBarBg,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: tabBarBorderColor,
          height: Platform.OS === 'ios' ? 82 : 65,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 8,
          elevation: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Tasks',
          tabBarIcon: ({ color, focused }) => (
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: focused
                    ? (isDark ? 'rgba(10,132,255,0.15)' : 'rgba(0,122,255,0.1)')
                    : 'transparent',
                },
              ]}
            >
              <Ionicons
                name={focused ? 'checkbox' : 'checkbox-outline'}
                size={22}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="notes"
        options={{
          title: 'Notes',
          tabBarIcon: ({ color, focused }) => (
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: focused
                    ? (isDark ? 'rgba(10,132,255,0.15)' : 'rgba(0,122,255,0.1)')
                    : 'transparent',
                },
              ]}
            >
              <Ionicons
                name={focused ? 'document-text' : 'document-text-outline'}
                size={22}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Summary',
          tabBarIcon: ({ color, focused }) => (
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: focused
                    ? (isDark ? 'rgba(10,132,255,0.15)' : 'rgba(0,122,255,0.1)')
                    : 'transparent',
                },
              ]}
            >
              <Ionicons
                name={focused ? 'pie-chart' : 'pie-chart-outline'}
                size={22}
                color={color}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 34,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
