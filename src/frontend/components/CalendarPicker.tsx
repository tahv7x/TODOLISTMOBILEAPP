import { useState, useMemo, useEffect } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/src/frontend/theme/useTheme';

interface CalendarPickerProps {
  value: string; // Format: 'YYYY-MM-DD'
  onChange: (date: string) => void;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function CalendarPicker({ value, onChange }: CalendarPickerProps) {
  const { colors, isDark } = useTheme();

  // Determine the initially displayed month/year
  const today = new Date();
  const initialDate = useMemo(() => {
    if (value) {
      const parsed = new Date(value + 'T00:00:00');
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return today;
  }, [value]);

  const [viewDate, setViewDate] = useState(initialDate);

  // Sync viewDate when value changes externally (e.g. user selects Today chip)
  useEffect(() => {
    if (value) {
      const parsed = new Date(value + 'T00:00:00');
      if (!isNaN(parsed.getTime())) {
        setViewDate(parsed);
      }
    }
  }, [value]);

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  const handlePrevMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setViewDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setViewDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const daysGrid = useMemo(() => {
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay(); // 0 = Sun, 6 = Sat

    const prevMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const daysInPrevMonth = new Date(prevMonthYear, prevMonth + 1, 0).getDate();

    const grid = [];

    // 1. Padding days from the previous month
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      grid.push({
        day,
        month: prevMonth,
        year: prevMonthYear,
        isCurrentMonth: false,
      });
    }

    // 2. Days of the current month
    for (let i = 1; i <= daysInMonth; i++) {
      grid.push({
        day: i,
        month: currentMonth,
        year: currentYear,
        isCurrentMonth: true,
      });
    }

    // 3. Padding days from the next month (to fill 42 slots = 6 weeks)
    const remaining = 42 - grid.length;
    for (let i = 1; i <= remaining; i++) {
      const nextMonthYear = currentMonth === 11 ? currentYear + 1 : currentYear;
      const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
      grid.push({
        day: i,
        month: nextMonth,
        year: nextMonthYear,
        isCurrentMonth: false,
      });
    }

    return grid;
  }, [currentYear, currentMonth]);

  const formatDateString = (year: number, month: number, day: number) => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  const handleSelectDay = (year: number, month: number, day: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const dateStr = formatDateString(year, month, day);
    // Toggle date selection: clicking selected date again clears it
    if (value === dateStr) {
      onChange('');
    } else {
      onChange(dateStr);
    }
  };

  // Styled colors
  const cardBg = isDark ? 'rgba(44, 44, 46, 0.4)' : 'rgba(242, 242, 247, 0.6)';
  const borderColor = isDark ? '#2C2C2E' : '#E5E5EA';
  const controlIconColor = isDark ? '#AEAEB2' : '#8E8E93';

  return (
    <View style={[styles.container, { backgroundColor: cardBg, borderColor }]}>
      {/* Calendar Header: Month, Year, Nav Buttons */}
      <View style={styles.header}>
        <Text style={[styles.headerText, { color: colors.text }]}>
          {MONTH_NAMES[currentMonth]} {currentYear}
        </Text>
        <View style={styles.navButtons}>
          <Pressable onPress={handlePrevMonth} style={styles.navBtn}>
            <Ionicons name="chevron-back" size={18} color={controlIconColor} />
          </Pressable>
          <Pressable onPress={handleNextMonth} style={styles.navBtn}>
            <Ionicons name="chevron-forward" size={18} color={controlIconColor} />
          </Pressable>
        </View>
      </View>

      {/* Weekdays Row */}
      <View style={styles.weekdaysRow}>
        {WEEKDAYS.map((day, idx) => (
          <Text key={idx} style={[styles.weekdayText, { color: colors.textSecondary }]}>
            {day}
          </Text>
        ))}
      </View>

      {/* Days Grid */}
      <View style={styles.daysGrid}>
        {daysGrid.map((item, idx) => {
          const dateStr = formatDateString(item.year, item.month, item.day);
          const isSelected = value === dateStr;
          const isToday =
            today.getDate() === item.day &&
            today.getMonth() === item.month &&
            today.getFullYear() === item.year;

          let dayTextColor = colors.text;
          if (!item.isCurrentMonth) {
            dayTextColor = isDark ? '#48484A' : '#C7C7CC';
          } else if (isSelected) {
            dayTextColor = '#FFFFFF';
          } else if (isToday) {
            dayTextColor = '#007AFF';
          }

          return (
            <Pressable
              key={idx}
              onPress={() => handleSelectDay(item.year, item.month, item.day)}
              style={[
                styles.dayCell,
                isSelected && { backgroundColor: '#007AFF' },
              ]}
            >
              <Text
                style={[
                  styles.dayText,
                  { color: dayTextColor },
                  isToday && !isSelected && styles.todayTextWeight,
                  isSelected && styles.selectedTextWeight,
                ]}
              >
                {item.day}
              </Text>
              {isToday && !isSelected && (
                <View style={styles.todayDot} />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    marginTop: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  headerText: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  navButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  navBtn: {
    padding: 4,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 6,
  },
  weekdayText: {
    width: 36,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
  },
  dayCell: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
    position: 'relative',
  },
  dayText: {
    fontSize: 13,
    fontWeight: '500',
  },
  todayTextWeight: {
    fontWeight: '700',
  },
  selectedTextWeight: {
    fontWeight: '700',
  },
  todayDot: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#007AFF',
  },
});
