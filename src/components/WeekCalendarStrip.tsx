import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useThemeColors } from '../constants/theme';
import { formatDateToISO, parseISODate } from '../utils/date';

interface WeekCalendarStripProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

interface DayItem {
  dayLetter: string;
  dayNumber: number;
  isoDate: string;
  isToday: boolean;
  isSelected: boolean;
}

const DAY_LABELS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

export const WeekCalendarStrip: React.FC<WeekCalendarStripProps> = ({
  selectedDate,
  onSelectDate,
}) => {
  const colors = useThemeColors();

  const days: DayItem[] = useMemo(() => {
    const current = parseISODate(selectedDate);
    const todayISO = formatDateToISO(new Date());

    const dayOfWeek = current.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(current);
    monday.setDate(current.getDate() + diffToMonday);

    const week: DayItem[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const iso = formatDateToISO(d);
      const dayIndex = d.getDay();

      week.push({
        dayLetter: DAY_LABELS[dayIndex],
        dayNumber: d.getDate(),
        isoDate: iso,
        isToday: iso === todayISO,
        isSelected: iso === selectedDate,
      });
    }
    return week;
  }, [selectedDate]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.daysRow}>
        {days.map((item) => (
          <TouchableOpacity
            key={item.isoDate}
            style={styles.dayCol}
            onPress={() => onSelectDate(item.isoDate)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.dayLetter,
                { color: item.isSelected ? colors.textPrimary : colors.textSecondary },
              ]}
            >
              {item.dayLetter}
            </Text>

            <View
              style={[
                styles.dayNumberWrapper,
                item.isSelected && {
                  borderWidth: 1.5,
                  borderColor: colors.primary,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <Text
                style={[
                  styles.dayNumber,
                  { color: item.isSelected ? colors.primary : colors.textSecondary },
                ]}
              >
                {item.dayNumber}
              </Text>
            </View>

            {/* Punto indicador */}
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: item.isSelected
                    ? colors.primary
                    : colors.border,
                },
              ]}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayCol: {
    alignItems: 'center',
    width: 42,
  },
  dayLetter: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  dayNumberWrapper: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  dayNumber: {
    fontSize: 14,
    fontWeight: '700',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
