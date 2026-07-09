import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import BottomSheet from './BottomSheet';
import { useUIStore } from '../store/ui-store';
import { useProfileStore } from '../store/profile-store';
import { useTheme } from '../theme/useTheme';

export default function ProfileSheet() {
  const { colors, isDark } = useTheme();
  const { isProfileOpen, closeProfile } = useUIStore();
  const { name, avatarUri, setProfile } = useProfileStore();

  const [inputName, setInputName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);

  useEffect(() => {
    if (isProfileOpen) {
      setInputName(name);
      setSelectedAvatar(avatarUri);
    }
  }, [isProfileOpen, name, avatarUri]);

  const handlePickAvatar = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow media library access to set profile photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setSelectedAvatar(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!inputName.trim()) {
      Alert.alert('Error', 'Name cannot be empty.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await setProfile(inputName.trim(), selectedAvatar);
    closeProfile();
  };

  const inputBg = isDark ? '#2C2C2E' : '#F2F2F7';
  const borderColor = isDark ? '#3A3A3C' : '#E5E5EA';

  return (
    <BottomSheet
      isOpen={isProfileOpen}
      onClose={closeProfile}
      title="Edit Profile"
    >
      <View style={styles.container}>
        {/* Avatar Select Section */}
        <View style={styles.avatarContainer}>
          <Pressable onPress={handlePickAvatar} style={styles.avatarButton}>
            {selectedAvatar ? (
              <Image
                source={{ uri: selectedAvatar }}
                style={styles.avatarImage}
                contentFit="cover"
              />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: isDark ? '#2C2C2E' : '#E5E5EA' }]}>
                <Ionicons
                  name="person"
                  size={40}
                  color={isDark ? '#AEAEB2' : '#8E8E93'}
                />
              </View>
            )}
            <View style={styles.cameraIconContainer}>
              <Ionicons name="camera" size={16} color="#FFFFFF" />
            </View>
          </Pressable>
          <Text style={[styles.avatarLabel, { color: colors.textSecondary }]}>
            Tap to change photo
          </Text>
        </View>

        {/* Name Input Section */}
        <View style={styles.inputSection}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            YOUR NAME
          </Text>
          <TextInput
            value={inputName}
            onChangeText={setInputName}
            placeholder="Enter your name"
            placeholderTextColor={isDark ? '#48484A' : '#C7C7CC'}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: inputBg,
                borderColor: borderColor,
              },
            ]}
            maxLength={25}
          />
        </View>

        {/* Save Button */}
        <Pressable onPress={handleSave} style={styles.saveBtn}>
          <Text style={styles.saveBtnText}>Save changes</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 24,
  },
  avatarContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  avatarButton: {
    width: 100,
    height: 100,
    borderRadius: 50,
    position: 'relative',
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraIconContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#007AFF',
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  inputSection: {
    gap: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
  },
  input: {
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  saveBtn: {
    backgroundColor: '#007AFF',
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
