import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ScrollView,
  Keyboard,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  type WithSpringConfig,
} from 'react-native-reanimated';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import { useTheme } from '@/src/frontend/theme/useTheme';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.88;

const springConfig: WithSpringConfig = {
  damping: 28, stiffness: 260, mass: 0.6,
};

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export default function BottomSheet({ isOpen, onClose, title, children }: BottomSheetProps) {
  const { colors, isDark } = useTheme();
  const [visible, setVisible] = useState(false);
  const slideY = useSharedValue(SHEET_HEIGHT);
  const backdropOpacity = useSharedValue(0);
  const contextY = useRef(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSubscription = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const sheetBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const separatorColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)';
  const handleColor = isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.18)';

  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      slideY.value = withTiming(0, { duration: 260 });
      backdropOpacity.value = withTiming(1, { duration: 260 });
    } else if (visible) {
      slideY.value = withTiming(SHEET_HEIGHT, { duration: 260 });
      backdropOpacity.value = withTiming(0, { duration: 200 }, () => {
        runOnJS(setVisible)(false);
      });
    }
  }, [isOpen, slideY, backdropOpacity, visible]);

  const closeSheet = useCallback(() => {
    'worklet';
    slideY.value = withTiming(SHEET_HEIGHT, { duration: 260 });
    backdropOpacity.value = withTiming(0, { duration: 200 }, () => {
      runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
      runOnJS(onClose)();
      runOnJS(setVisible)(false);
    });
  }, [onClose, slideY, backdropOpacity]);

  const panGesture = Gesture.Pan()
    .onStart(() => {
      contextY.current = slideY.value;
    })
    .onUpdate((e) => {
      const next = contextY.current + e.translationY;
      slideY.value = Math.max(0, next); // can only drag down
    })
    .onEnd((e) => {
      if (e.velocityY > 500 || slideY.value > SHEET_HEIGHT * 0.25) {
        closeSheet();
      } else {
        slideY.value = withSpring(0, springConfig);
      }
    });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      {/* KAV wraps EVERYTHING — this is the keyboard fix */}
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {/* Backdrop */}
        <Animated.View
          style={[
            StyleSheet.absoluteFillObject,
            { backgroundColor: isDark ? 'rgba(0,0,0,0.65)' : 'rgba(0,0,0,0.45)' },
            backdropStyle,
          ]}
          pointerEvents="box-none"
        >
          <Pressable style={styles.backdropPressable} onPress={onClose} />
        </Animated.View>

        {/* Spacer pushes sheet to bottom */}
        <View style={styles.spacer} pointerEvents="none" />

        {/* Sheet — translateY from SHEET_HEIGHT (hidden) to 0 (visible) */}
        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: sheetBg,
              borderTopColor: separatorColor,
              maxHeight: SCREEN_HEIGHT * 0.88 - (Platform.OS === 'ios' ? keyboardHeight : 0),
            },
            sheetStyle,
          ]}
        >
          {/* Drag Handle */}
          <GestureDetector gesture={panGesture}>
            <View style={styles.handleArea}>
              <View style={[styles.handle, { backgroundColor: handleColor }]} />
            </View>
          </GestureDetector>

          {/* Header */}
          {title && (
            <View style={[styles.header, { borderBottomColor: separatorColor }]}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>
                {title}
              </Text>
              <Pressable
                onPress={onClose}
                style={[
                  styles.closeButton,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.1)'
                      : 'rgba(0,0,0,0.06)',
                  },
                ]}
              >
                <Ionicons
                  name="close"
                  size={16}
                  color={isDark ? '#AEAEB2' : '#8E8E93'}
                />
              </Pressable>
            </View>
          )}

          {/* Content — wrapped in ScrollView for keyboard scroll */}
          <ScrollView
            style={styles.content}
            contentContainerStyle={styles.contentInner}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {children}
          </ScrollView>

          {/* Solid filler to cover the gap when pushed up by the keyboard */}
          <View style={[styles.bottomFiller, { backgroundColor: sheetBg }]} />
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  spacer: {
    flex: 1,
  },
  backdropPressable: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 0.5,
    maxHeight: SCREEN_HEIGHT * 0.88,
    overflow: 'visible',
  },
  handleArea: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 0.5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexGrow: 0,
  },
  contentInner: {
    padding: 20,
    paddingBottom: 40,
  },
  bottomFiller: {
    position: 'absolute',
    bottom: -600,
    left: 0,
    right: 0,
    height: 600,
    zIndex: -1,
  },
});
