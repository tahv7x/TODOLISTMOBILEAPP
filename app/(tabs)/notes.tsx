import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  FadeInDown,
  withSpring,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';

import { useNotesStore } from '@/src/frontend/store/notes-store';
import { useTaskStore } from '@/src/frontend/store/task-store';
import { useUIStore } from '@/src/frontend/store/ui-store';
import { useTheme } from '@/src/frontend/theme/useTheme';
import { useProfileStore } from '@/src/frontend/store/profile-store';
import { type Note } from '@/src/backend/database';

import AnimatedHeader from '@/src/frontend/components/AnimatedHeader';
import NoteFormSheet from '@/src/frontend/components/NoteFormSheet';
import NoteDetailSheet from '@/src/frontend/components/NoteDetailSheet';
import ContextMenu from '@/src/frontend/components/ContextMenu';
import type { ContextMenuAction } from '@/src/frontend/components/ContextMenu';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 48) / 2;

export default function NotesScreen() {
  const { colors, isDark } = useTheme();
  const { notes, fetchNotes, removeNote } = useNotesStore();
  const { tasks, fetchTasks } = useTaskStore();
  const { isNoteSheetOpen, openNoteSheet, closeNoteSheet, openNoteDetail } = useUIStore();
  const name = useProfileStore((s) => s.name);
  const isFocused = useIsFocused();

  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [contextMenuVisible, setContextMenuVisible] = useState(false);
  const [contextActions, setContextActions] = useState<ContextMenuAction[]>([]);

  const scrollY = useSharedValue(0);
  const fabScale = useSharedValue(1);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  useEffect(() => {
    if (isFocused) {
      fetchNotes();
      fetchTasks();
    }
  }, [isFocused]);

  const handleRefresh = async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await fetchNotes();
    await fetchTasks();
    setRefreshing(false);
  };

  const filteredNotes = useMemo(() => {
    let result = notes;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      );
    }
    return result;
  }, [notes, search]);

  const handleLongPress = (note: Note) => {
    setContextActions([
      {
        label: 'Edit Note',
        icon: 'pencil-outline',
        onPress: () => openNoteSheet('edit-note', note),
      },
      {
        label: 'Delete Note',
        icon: 'trash-outline',
        destructive: true,
        onPress: () => removeNote(note.id),
      },
    ]);
    setContextMenuVisible(true);
  };

  const fabAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }],
  }));

  const cardBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const borderColor = isDark ? '#2C2C2E' : '#E5E5EA';
  const searchBg = isDark ? '#1C1C1E' : '#FFFFFF';

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AnimatedHeader
        title={`${name}'s Notes`}
        subtitle={`${notes.length} note${notes.length !== 1 ? 's' : ''}`}
        scrollY={scrollY}
      />

      {/* Local Search bar */}
      <View style={styles.searchContainer}>
        <View style={[styles.searchBar, { backgroundColor: searchBg, borderColor }]}>
          <Ionicons name="search" size={18} color={isDark ? '#8E8E93' : '#AEAEB2'} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search notes..."
            placeholderTextColor={isDark ? '#48484A' : '#8E8E93'}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color={isDark ? '#8E8E93' : '#AEAEB2'} />
            </Pressable>
          )}
        </View>
      </View>

      <Animated.FlatList
        key={isFocused ? 'focused' : 'unfocused'}
        data={filteredNotes}
        numColumns={2}
        keyExtractor={(item: Note) => item.id.toString()}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.columnWrapper}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.textSecondary}
          />
        }
        renderItem={({ item, index }) => {
          const linkedTask = tasks.find((t) => t.id === item.task_id);
          return (
            <Animated.View
              entering={FadeInDown.delay(index * 40).duration(200)}
              style={styles.cardContainer}
            >
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  openNoteDetail(item);
                }}
                onLongPress={() => handleLongPress(item)}
                style={[styles.card, { backgroundColor: cardBg, borderColor }]}
              >
                <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
                  {item.title}
                </Text>
                
                <Text
                  style={[styles.cardContent, { color: colors.textSecondary }]}
                  numberOfLines={4}
                >
                  {item.content || 'No content...'}
                </Text>

                {linkedTask && (
                  <View style={styles.linkedChip}>
                    <Ionicons name="link-outline" size={11} color="#007AFF" />
                    <Text style={styles.linkedChipText} numberOfLines={1}>
                      {linkedTask.title}
                    </Text>
                  </View>
                )}

                <Text style={[styles.cardTime, { color: isDark ? '#48484A' : '#C7C7CC' }]}>
                  {new Date(item.updated_at || item.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </Text>
              </Pressable>
            </Animated.View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons
              name="document-text-outline"
              size={50}
              color={isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'}
            />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {search.trim() ? 'No notes match your search' : 'No notes written yet'}
            </Text>
          </View>
        }
      />

      {/* FAB */}
      <Animated.View style={[styles.fabWrapper, fabAnimStyle]}>
        <Pressable
          onPressIn={() => {
            fabScale.value = withSpring(0.84, { damping: 18, stiffness: 200 });
          }}
          onPressOut={() => {
            fabScale.value = withSpring(1, { damping: 18, stiffness: 200 });
            openNoteSheet('add-note');
          }}
          style={styles.fab}
        >
          <Ionicons name="add" size={30} color="#FFFFFF" />
        </Pressable>
      </Animated.View>

      <NoteFormSheet />
      <NoteDetailSheet />
      
      <ContextMenu
        isOpen={contextMenuVisible}
        onClose={() => setContextMenuVisible(false)}
        actions={contextActions}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 120,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardContainer: {
    width: CARD_WIDTH,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    height: 156,
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  cardContent: {
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
    marginTop: 8,
    marginBottom: 8,
  },
  linkedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,122,255,0.06)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  linkedChipText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#007AFF',
  },
  cardTime: {
    fontSize: 10,
    fontWeight: '500',
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 100,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '500',
  },
  fabWrapper: {
    position: 'absolute',
    bottom: 100,
    right: 20,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 8,
  },
});
