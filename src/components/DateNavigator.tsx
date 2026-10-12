import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/theme';
import { addDays, getTodayDateString, isToday } from '../utils/date';

interface DateNavigatorProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
}

export const DateNavigator: React.FC<DateNavigatorProps> = ({
  selectedDate,
  onDateChange,
}) => {
  const isCurrentDay = isToday(selectedDate);

  const getFormattedLabel = (dateStr: string): string => {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    const dayName = isCurrentDay
      ? 'Hoy'
      : dateStr === addDays(getTodayDateString(), -1)
      ? 'Ayer'
      : dateStr === addDays(getTodayDateString(), 1)
      ? 'Mañana'
      : date.toLocaleDateString('es-ES', { weekday: 'short' });

    const formattedDayMonth = date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
    });

    return `${dayName}, ${formattedDayMonth}`;
  };

  return (
    <View style={styles.container}>
      {/* Botón Día Anterior */}
      <TouchableOpacity
        style={styles.navButton}
        onPress={() => onDateChange(addDays(selectedDate, -1))}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        activeOpacity={0.7}
      >
        <Text style={styles.arrowText}>‹</Text>
      </TouchableOpacity>

      {/* Fecha Legible Central */}
      <View style={styles.centerContainer}>
        <Text style={styles.dateLabel}>{getFormattedLabel(selectedDate)}</Text>
      </View>

      {/* Botón "Hoy" directo si no estamos en el día actual */}
      {!isCurrentDay && (
        <TouchableOpacity
          style={styles.todayButton}
          onPress={() => onDateChange(getTodayDateString())}
          activeOpacity={0.7}
        >
          <Text style={styles.todayText}>Hoy</Text>
        </TouchableOpacity>
      )}

      {/* Botón Día Siguiente */}
      <TouchableOpacity
        style={styles.navButton}
        onPress={() => onDateChange(addDays(selectedDate, 1))}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        activeOpacity={0.7}
      >
        <Text style={styles.arrowText}>›</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  navButton: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: {
    fontSize: 24,
    color: Colors.textPrimary,
    fontWeight: '400',
    lineHeight: 28,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateLabel: {
    ...Typography.subtitle,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    textTransform: 'capitalize',
  },
  todayButton: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    marginRight: Spacing.xs,
  },
  todayText: {
    ...Typography.caption,
    color: Colors.primaryDark,
    fontWeight: '700',
  },
});
