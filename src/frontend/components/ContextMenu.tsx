import { useEffect, useState, useCallback } from 'react';
import { View, Text, Pressable, Modal, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  FadeIn,
} from 'react-native-reanimated';
import { useTheme } from '@/src/frontend/theme/useTheme';

export interface ContextMenuAction {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color?: string;
  destructive?: boolean;
  onPress: () => void;
}

interface ContextMenuProps {
  isOpen: boolean;
  onClose: () => void;
  actions: ContextMenuAction[];
}

export default function ContextMenu({ isOpen, onClose, actions }: ContextMenuProps) {
  const { colors, isDark } = useTheme();
  const [visible, setVisible] = useState(false);
  const slideY = useSharedValue(300);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      slideY.value = withSpring(0, { damping: 24, stiffness: 240, mass: 0.6 });
      backdropOpacity.value = withTiming(1, { duration: 200 });
    } else if (visible) {
      slideY.value = withTiming(300, { duration: 200 });
      backdropOpacity.value = withTiming(0, { duration: 180 }, () => {
        runOnJS(setVisible)(false);
      });
    }
  }, [isOpen, slideY, backdropOpacity, visible]);

  const handleAction = useCallback(
    (action: ContextMenuAction) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      action.onPress();
      onClose();
    },
    [onClose]
  );

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideY.value }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const menuBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const borderColor = isDark ? '#2C2C2E' : '#E5E5EA';
  const accentBlue = isDark ? '#0A84FF' : '#007AFF';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        {/* Backdrop */}
        <Animated.View
          style={[
            StyleSheet.absoluteFillObject,
            {
              backgroundColor: isDark ? 'rgba(0,0,0,0.65)' : 'rgba(0,0,0,0.4)',
            },
            backdropStyle,
          ]}
          pointerEvents="box-none"
        >
          <Pressable style={styles.backdropPress} onPress={onClose} />
        </Animated.View>

        {/* Sheet */}
        <Animated.View style={[styles.sheetWrapper, sheetStyle]}>
          {/* Actions card */}
          <View style={[styles.card, { backgroundColor: menuBg, borderColor }]}>
            {actions.map((action, i) => (
              <Animated.View
                key={i}
                entering={FadeIn.delay(i * 40).duration(180)}
              >
                <Pressable
                  onPress={() => handleAction(action)}
                  style={[
                    styles.actionRow,
                    i < actions.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: borderColor,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.actionLabel,
                      {
                        color: action.destructive
                          ? '#FF3B30'
                          : action.color ?? accentBlue,
                      },
                    ]}
                  >
                    {action.label}
                  </Text>
                  <Ionicons
                    name={action.icon}
                    size={20}
                    color={action.destructive ? '#FF3B30' : action.color ?? accentBlue}
                  />
                </Pressable>
              </Animated.View>
            ))}
          </View>

          {/* Cancel */}
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onClose();
            }}
            style={[styles.cancelCard, { backgroundColor: menuBg, borderColor }]}
          >
            <Text style={[styles.cancelText, { color: accentBlue }]}>Cancel</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropPress: {
    flex: 1,
  },
  sheetWrapper: {
    paddingHorizontal: 10,
    paddingBottom: 36,
    gap: 8,
  },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  actionLabel: {
    fontSize: 17,
    fontWeight: '400',
  },
  cancelCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    paddingVertical: 16,
  },
  cancelText: {
    fontSize: 17,
    fontWeight: '700',
  },
});
