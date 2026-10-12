import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useThemeColors, Spacing } from '../constants/theme';

export type NavTab = 'plan' | 'ejercicio' | 'social' | 'progreso' | 'coach';

interface BottomNavBarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onTabChange,
}) => {
  const colors = useThemeColors();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
        },
      ]}
    >
      <View style={styles.bar}>
        {/* TAB 1: PLAN */}
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => onTabChange('plan')}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.iconWrapper,
              activeTab === 'plan' && { backgroundColor: colors.pillActive },
            ]}
          >
            {/* Ícono de libreta / plan */}
            <View
              style={[
                styles.planIcon,
                {
                  borderColor:
                    activeTab === 'plan'
                      ? colors.pillActiveText
                      : colors.textMuted,
                },
              ]}
            >
              <View
                style={[
                  styles.planIconLine,
                  {
                    width: 14,
                    backgroundColor:
                      activeTab === 'plan'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
              <View
                style={[
                  styles.planIconLine,
                  {
                    width: 10,
                    backgroundColor:
                      activeTab === 'plan'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
              <View
                style={[
                  styles.planIconLine,
                  {
                    width: 12,
                    backgroundColor:
                      activeTab === 'plan'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
            </View>
          </View>
          <Text
            style={[
              styles.tabLabel,
              {
                color:
                  activeTab === 'plan'
                    ? colors.textPrimary
                    : colors.textMuted,
                fontWeight: activeTab === 'plan' ? '700' : '500',
              },
            ]}
          >
            Plan
          </Text>
        </TouchableOpacity>

        {/* TAB 2: EJERCICIO (Pesa / Mancuerna) */}
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => onTabChange('ejercicio')}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.iconWrapper,
              activeTab === 'ejercicio' && {
                backgroundColor: colors.pillActive,
              },
            ]}
          >
            <View style={styles.dumbbellContainer}>
              <View
                style={[
                  styles.dumbbellPlate,
                  {
                    backgroundColor:
                      activeTab === 'ejercicio'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
              <View
                style={[
                  styles.dumbbellBar,
                  {
                    backgroundColor:
                      activeTab === 'ejercicio'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
              <View
                style={[
                  styles.dumbbellPlate,
                  {
                    backgroundColor:
                      activeTab === 'ejercicio'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
            </View>
          </View>
          <Text
            style={[
              styles.tabLabel,
              {
                color:
                  activeTab === 'ejercicio'
                    ? colors.textPrimary
                    : colors.textMuted,
                fontWeight: activeTab === 'ejercicio' ? '700' : '500',
              },
            ]}
          >
            Ejercicio
          </Text>
        </TouchableOpacity>

        {/* TAB 3: SOCIAL */}
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => onTabChange('social')}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.iconWrapper,
              activeTab === 'social' && {
                backgroundColor: colors.pillActive,
              },
            ]}
          >
            <View style={styles.socialIcon}>
              <View
                style={[
                  styles.socialHead,
                  {
                    backgroundColor:
                      activeTab === 'social'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
              <View
                style={[
                  styles.socialBody,
                  {
                    backgroundColor:
                      activeTab === 'social'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
            </View>
          </View>
          <Text
            style={[
              styles.tabLabel,
              {
                color:
                  activeTab === 'social'
                    ? colors.textPrimary
                    : colors.textMuted,
                fontWeight: activeTab === 'social' ? '700' : '500',
              },
            ]}
          >
            Social
          </Text>
        </TouchableOpacity>

        {/* TAB 4: PROGRESO */}
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => onTabChange('progreso')}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.iconWrapper,
              activeTab === 'progreso' && {
                backgroundColor: colors.pillActive,
              },
            ]}
          >
            <View style={styles.barsContainer}>
              <View
                style={[
                  styles.barCol,
                  {
                    height: 10,
                    backgroundColor:
                      activeTab === 'progreso'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
              <View
                style={[
                  styles.barCol,
                  {
                    height: 18,
                    backgroundColor:
                      activeTab === 'progreso'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
              <View
                style={[
                  styles.barCol,
                  {
                    height: 14,
                    backgroundColor:
                      activeTab === 'progreso'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
            </View>
          </View>
          <Text
            style={[
              styles.tabLabel,
              {
                color:
                  activeTab === 'progreso'
                    ? colors.textPrimary
                    : colors.textMuted,
                fontWeight: activeTab === 'progreso' ? '700' : '500',
              },
            ]}
          >
            Progreso
          </Text>
        </TouchableOpacity>

        {/* TAB 5: COACH */}
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => onTabChange('coach')}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.iconWrapper,
              activeTab === 'coach' && {
                backgroundColor: colors.pillActive,
              },
            ]}
          >
            <View style={styles.coachContainer}>
              <View
                style={[
                  styles.coachLine,
                  {
                    width: 18,
                    backgroundColor:
                      activeTab === 'coach'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
              <View
                style={[
                  styles.coachLine,
                  {
                    width: 12,
                    backgroundColor:
                      activeTab === 'coach'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
              <View
                style={[
                  styles.coachLine,
                  {
                    width: 6,
                    backgroundColor:
                      activeTab === 'coach'
                        ? colors.pillActiveText
                        : colors.textMuted,
                  },
                ]}
              />
            </View>
          </View>
          <Text
            style={[
              styles.tabLabel,
              {
                color:
                  activeTab === 'coach'
                    ? colors.textPrimary
                    : colors.textMuted,
                fontWeight: activeTab === 'coach' ? '700' : '500',
              },
            ]}
          >
            Coach
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
    paddingTop: 8,
  },
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 62,
  },
  iconWrapper: {
    width: 52,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  tabLabel: {
    fontSize: 11,
  },

  // Plan
  planIcon: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.8,
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },
  planIconLine: {
    height: 1.5,
    borderRadius: 1,
  },

  // Dumbbell
  dumbbellContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dumbbellPlate: {
    width: 4,
    height: 14,
    borderRadius: 2,
  },
  dumbbellBar: {
    width: 10,
    height: 3,
    marginHorizontal: 1,
  },

  // Social
  socialIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  socialHead: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 2,
  },
  socialBody: {
    width: 16,
    height: 7,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },

  // Progreso
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 18,
  },
  barCol: {
    width: 4,
    borderRadius: 2,
  },

  // Coach
  coachContainer: {
    gap: 3,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  coachLine: {
    height: 2.5,
    borderRadius: 1.5,
  },
});
