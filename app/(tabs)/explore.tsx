import { useEffect, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  FadeIn,
  FadeInDown,
  SlideInUp,
} from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';

import { useTaskStore } from '@/src/frontend/store/task-store';
import { useTheme } from '@/src/frontend/theme/useTheme';
import AnimatedHeader from '@/src/frontend/components/AnimatedHeader';
import StatCard from '@/src/frontend/components/StatCard';
import ProgressRing from '@/src/frontend/components/ProgressRing';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning ☀️';
  if (hour < 17) return 'Good Afternoon 🌤️';
  return 'Good Evening 🌙';
}

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

export default function SummaryScreen() {
  const { tasks, categories, fetchTasks, fetchCategories } = useTaskStore();
  const { colors, isDark } = useTheme();
  const scrollY = useSharedValue(0);
  const isFocused = useIsFocused();

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  useEffect(() => {
    fetchTasks();
    fetchCategories();
  }, [fetchTasks, fetchCategories]);

  const todayStr = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.is_completed).length;
    const pending = total - completed;
    const dueToday = tasks.filter(
      (t) => t.due_date === todayStr && !t.is_completed
    ).length;
    const overdue = tasks.filter(
      (t) => t.due_date && t.due_date < todayStr && !t.is_completed
    ).length;
    const highPriority = tasks.filter(
      (t) => t.priority >= 2 && !t.is_completed
    ).length;
    const progress = total > 0 ? completed / total : 0;
    return { total, completed, pending, dueToday, overdue, highPriority, progress };
  }, [tasks, todayStr]);

  const categoryStats = useMemo(() => {
    return categories
      .map((cat) => {
        const catTasks = tasks.filter((t) => t.category_id === cat.id);
        const completed = catTasks.filter((t) => t.is_completed).length;
        const pending = catTasks.filter((t) => !t.is_completed).length;
        return { ...cat, completed, pending, total: catTasks.length };
      })
      .filter((c) => c.total > 0);
  }, [tasks, categories]);

  const weekDays = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString('en-US', { weekday: 'narrow' });
      const count = tasks.filter((t) => t.due_date === dateStr).length;
      const completed = tasks.filter(
        (t) => t.due_date === dateStr && t.is_completed
      ).length;
      return { dateStr, dayLabel, count, completed, isToday: i === 6 };
    });
  }, [tasks]);

  const maxCount = Math.max(1, ...weekDays.map((d) => d.count));

  const cardBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const cardBorder = isDark ? '#2C2C2E' : '#E5E5EA';
  const trackBg = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AnimatedHeader
        title="Summary"
        subtitle="Your productivity at a glance"
        scrollY={scrollY}
      />

      <AnimatedScrollView
        key={isFocused ? 'focused' : 'unfocused'}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Greeting */}
        <Animated.View entering={FadeIn.delay(80).duration(400)} style={styles.greetingBlock}>
          <Text style={[styles.greetingTitle, { color: colors.text }]}>
            {getGreeting()}
          </Text>
          <Text style={[styles.greetingSubtitle, { color: colors.textSecondary }]}>
            {stats.pending > 0
              ? `${stats.pending} task${stats.pending !== 1 ? 's' : ''} remaining`
              : 'All caught up! 🎉'}
          </Text>
        </Animated.View>

        {/* Progress Ring */}
        <Animated.View
          entering={SlideInUp.delay(150).springify().damping(18)}
          style={styles.ringWrapper}
        >
          <ProgressRing
            progress={stats.progress}
            completed={stats.completed}
            total={stats.total}
          />
        </Animated.View>

        {/* Stat cards */}
        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <StatCard
              icon="today-outline"
              label="Due Today"
              value={stats.dueToday}
              color="#007AFF"
              index={0}
            />
            <StatCard
              icon="alert-circle-outline"
              label="Overdue"
              value={stats.overdue}
              color="#FF3B30"
              index={1}
            />
          </View>
          <View style={styles.statsRow}>
            <StatCard
              icon="flag-outline"
              label="High Priority"
              value={stats.highPriority}
              color="#FF9500"
              index={2}
            />
            <StatCard
              icon="checkmark-circle-outline"
              label="Completed"
              value={stats.completed}
              color="#34C759"
              index={3}
            />
          </View>
        </View>

        {/* Weekly chart */}
        <Animated.View
          entering={FadeInDown.delay(420).springify().damping(20)}
          style={styles.card(cardBg, cardBorder)}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              This Week
            </Text>
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#007AFF' }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>
                  Tasks
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#34C759' }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>
                  Done
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.chartRow}>
            {weekDays.map((day) => {
              const barH = day.count > 0
                ? Math.max(8, (day.count / maxCount) * 70)
                : 4;
              const doneH = day.count > 0 && day.completed > 0
                ? (day.completed / day.count) * barH
                : 0;

              return (
                <View key={day.dateStr} style={styles.dayCol}>
                  <View style={[styles.barTrack, { height: 74 }]}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: barH,
                          backgroundColor: day.isToday
                            ? 'rgba(0,122,255,0.25)'
                            : trackBg,
                        },
                      ]}
                    >
                      {/* Done portion */}
                      {doneH > 0 && (
                        <View
                          style={[
                            styles.doneBar,
                            { height: doneH, backgroundColor: '#34C759' },
                          ]}
                        />
                      )}
                      {/* Today fill */}
                      {day.isToday && day.count > 0 && (
                        <View
                          style={[
                            styles.doneBar,
                            { height: barH, backgroundColor: '#007AFF', opacity: 0.7 },
                          ]}
                        />
                      )}
                    </View>
                  </View>

                  <Text
                    style={[
                      styles.dayLabel,
                      {
                        color: day.isToday ? '#007AFF' : colors.textSecondary,
                        fontWeight: day.isToday ? '700' : '400',
                      },
                    ]}
                  >
                    {day.dayLabel}
                  </Text>

                  {day.isToday && (
                    <View style={styles.todayDot} />
                  )}
                </View>
              );
            })}
          </View>
        </Animated.View>

        {/* Category breakdown */}
        {categoryStats.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(550).springify().damping(20)}
            style={styles.card(cardBg, cardBorder)}
          >
            <Text style={[styles.cardTitle, { color: colors.text, marginBottom: 16 }]}>
              Categories
            </Text>

            <View style={styles.catList}>
              {categoryStats.map((cat) => {
                const ratio = cat.total > 0 ? cat.completed / cat.total : 0;
                const pct = Math.round(ratio * 100);

                return (
                  <View key={cat.id} style={styles.catRow}>
                    <View style={styles.catHeader}>
                      <View style={styles.catLeft}>
                        <View
                          style={[styles.catDot, { backgroundColor: cat.color }]}
                        />
                        <Text style={[styles.catName, { color: colors.text }]}>
                          {cat.name}
                        </Text>
                      </View>
                      <View style={styles.catRight}>
                        <Text style={[styles.catCount, { color: colors.textSecondary }]}>
                          {cat.completed}/{cat.total}
                        </Text>
                        <Text
                          style={[
                            styles.catPct,
                            { color: pct >= 100 ? '#34C759' : cat.color },
                          ]}
                        >
                          {pct}%
                        </Text>
                      </View>
                    </View>

                    {/* Progress bar */}
                    <View style={[styles.progressTrack, { backgroundColor: trackBg }]}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${ratio * 100}%`,
                            backgroundColor: pct >= 100 ? '#34C759' : cat.color,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        )}

        {/* Motivation footer */}
        {stats.total > 0 && (
          <Animated.View
            entering={FadeIn.delay(680).duration(400)}
            style={[
              styles.motivCard,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <Text style={styles.motivEmoji}>
              {stats.progress >= 1 ? '🏆' : stats.progress > 0.5 ? '🔥' : '💪'}
            </Text>
            <View style={styles.motivText}>
              <Text style={[styles.motivTitle, { color: colors.text }]}>
                {stats.progress >= 1
                  ? 'Perfect score!'
                  : stats.progress > 0.7
                  ? 'Almost there!'
                  : stats.progress > 0.3
                  ? 'Making progress'
                  : 'Keep it going!'}
              </Text>
              <Text style={[styles.motivSub, { color: colors.textSecondary }]}>
                {Math.round(stats.progress * 100)}% of all tasks completed
              </Text>
            </View>
          </Animated.View>
        )}
      </AnimatedScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingBottom: 120 },

  greetingBlock: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
  greetingTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.5 },
  greetingSubtitle: { fontSize: 14, marginTop: 3 },

  ringWrapper: { alignItems: 'center', paddingVertical: 20 },

  statsGrid: { paddingHorizontal: 16, gap: 12 },
  statsRow: { flexDirection: 'row', gap: 12 },

  card: (bg: string, border: string) => ({
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: bg,
    borderColor: border,
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
  }),

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  cardTitle: { fontSize: 15, fontWeight: '600', letterSpacing: -0.3 },
  legend: { flexDirection: 'row', gap: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 11 },

  chartRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 90 },
  dayCol: { flex: 1, alignItems: 'center', gap: 5 },
  barTrack: { justifyContent: 'flex-end', width: '100%', alignItems: 'center' },
  bar: {
    width: '100%',
    borderRadius: 5,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  doneBar: { position: 'absolute', bottom: 0, left: 0, right: 0, borderRadius: 5 },
  dayLabel: { fontSize: 11 },
  todayDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#007AFF' },

  catList: { gap: 16 },
  catRow: { gap: 8 },
  catHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  catLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catDot: { width: 10, height: 10, borderRadius: 5 },
  catName: { fontSize: 14, fontWeight: '500' },
  catRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catCount: { fontSize: 12 },
  catPct: { fontSize: 12, fontWeight: '600' },
  progressTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },

  motivCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  motivEmoji: { fontSize: 28 },
  motivText: { flex: 1, gap: 3 },
  motivTitle: { fontSize: 14, fontWeight: '600', letterSpacing: -0.2 },
  motivSub: { fontSize: 12 },
} as any);
