import React, { useEffect, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  StyleSheet,
  Animated,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useThemeColors } from '../../constants/theme';
import { usePequenoFitStore } from '../../stores/usePequenoFitStore';
import { getAssistantName } from '../../services/ai/guardrails';
import { profileService } from '../../services/profile';

const MALE_AVATAR = require('../../../assets/pequeno-fit-male.png');
const FEMALE_AVATAR = require('../../../assets/pequena-fit-female.png');

export const FloatingAssistantButton: React.FC = () => {
  const colors = useThemeColors();
  const isOpen = usePequenoFitStore((state) => state.isOpen);
  const assistantGender = usePequenoFitStore((state) => state.assistantGender);
  const availability = usePequenoFitStore((state) => state.availability);
  const openAssistant = usePequenoFitStore((state) => state.openAssistant);
  const syncGenderFromProfile = usePequenoFitStore(
    (state) => state.syncGenderFromProfile
  );

  const { data: userProfile } = useQuery({
    queryKey: ['user_profile'],
    queryFn: () => profileService.getUserProfile(),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (userProfile?.gender) {
      syncGenderFromProfile(userProfile.gender);
    }
  }, [userProfile?.gender, syncGenderFromProfile]);

  // Animación de pulso suave para el indicador de disponibilidad
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.28,
          duration: 1100,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1100,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  if (isOpen) {
    return null;
  }

  const avatarSource = assistantGender === 'female' ? FEMALE_AVATAR : MALE_AVATAR;
  const statusColor = availability === 'online' ? '#30D158' : '#10B981';

  return (
    <View style={styles.floatingContainer} pointerEvents="box-none">
      <TouchableOpacity
        accessibilityLabel={`Abrir asistente ${getAssistantName(assistantGender)}`}
        accessibilityRole="button"
        activeOpacity={0.85}
        onPress={openAssistant}
        style={[
          styles.circleButton,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.primary,
            shadowColor: '#000000',
          },
        ]}
      >
        {/* Halo interior acorde al logo de FitLife+ */}
        <View
          style={[
            styles.avatarWrapper,
            { borderColor: colors.border },
          ]}
        >
          <Image
            source={avatarSource}
            style={styles.avatarImage}
            resizeMode="cover"
          />
        </View>

        {/* Indicador de Disponibilidad Pulsante */}
        <View
          style={[
            styles.statusBadgeContainer,
            { backgroundColor: colors.background },
          ]}
        >
          <Animated.View
            style={[
              styles.statusPulseRing,
              {
                backgroundColor: statusColor,
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
          <View
            style={[
              styles.statusDot,
              { backgroundColor: statusColor },
            ]}
          />
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    bottom: 92,
    right: 16,
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleButton: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  avatarWrapper: {
    width: 54,
    height: 54,
    borderRadius: 27,
    overflow: 'hidden',
    borderWidth: 1,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  statusBadgeContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPulseRing: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    opacity: 0.35,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
