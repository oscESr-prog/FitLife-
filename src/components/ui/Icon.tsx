import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';

export type IconName =
  | 'sun'
  | 'moon'
  | 'flame'
  | 'dumbbell'
  | 'pencil'
  | 'scale'
  | 'target'
  | 'search'
  | 'trash'
  | 'timer'
  | 'play'
  | 'video'
  | 'camera'
  | 'calendar'
  | 'eye'
  | 'eye-off'
  | 'lock'
  | 'check'
  | 'close'
  | 'plus'
  | 'chevron-down'
  | 'chevron-right'
  | 'chevron-left'
  | 'chevron-up'
  | 'water'
  | 'breakfast'
  | 'lunch'
  | 'dinner'
  | 'snack'
  | 'alert'
  | 'activity'
  | 'bolt'
  | 'user'
  | 'trending-up';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

export const Icon: React.FC<IconProps> = ({
  name,
  size = 20,
  color = '#FFFFFF',
  style,
}) => {
  const s = size;
  const stroke = Math.max(1.5, Math.round(s / 10));

  const renderIcon = () => {
    switch (name) {
      case 'sun': {
        const center = Math.round(s * 0.44);
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: center,
                height: center,
                borderRadius: center / 2,
                borderWidth: stroke,
                borderColor: color,
              }}
            />
            {/* Rays */}
            <View
              style={{
                position: 'absolute',
                width: stroke,
                height: s,
                backgroundColor: color,
                borderRadius: stroke / 2,
              }}
            />
            <View
              style={{
                position: 'absolute',
                width: s,
                height: stroke,
                backgroundColor: color,
                borderRadius: stroke / 2,
              }}
            />
            <View
              style={{
                position: 'absolute',
                width: stroke,
                height: s * 0.85,
                backgroundColor: color,
                transform: [{ rotate: '45deg' }],
                borderRadius: stroke / 2,
              }}
            />
            <View
              style={{
                position: 'absolute',
                width: stroke,
                height: s * 0.85,
                backgroundColor: color,
                transform: [{ rotate: '-45deg' }],
                borderRadius: stroke / 2,
              }}
            />
            {/* Mask center cutout */}
            <View
              style={{
                position: 'absolute',
                width: center - stroke,
                height: center - stroke,
                borderRadius: (center - stroke) / 2,
                backgroundColor: 'transparent',
              }}
            />
          </View>
        );
      }

      case 'moon': {
        const radius = s * 0.45;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: radius * 2,
                height: radius * 2,
                borderRadius: radius,
                borderWidth: stroke,
                borderColor: color,
                borderRightColor: 'transparent',
                borderBottomColor: 'transparent',
                transform: [{ rotate: '-45deg' }],
              }}
            />
          </View>
        );
      }

      case 'flame': {
        const w = s * 0.7;
        const h = s * 0.85;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: w,
                height: h,
                borderWidth: stroke,
                borderColor: color,
                borderTopLeftRadius: w,
                borderTopRightRadius: w * 0.15,
                borderBottomLeftRadius: w * 0.6,
                borderBottomRightRadius: w * 0.6,
                transform: [{ rotate: '-45deg' }],
              }}
            />
          </View>
        );
      }

      case 'dumbbell': {
        const barW = s * 0.75;
        const barH = stroke;
        const plateW = Math.max(3, stroke * 1.5);
        const plateH = s * 0.6;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            {/* Left plate */}
            <View
              style={{
                position: 'absolute',
                left: (s - barW) / 2,
                width: plateW,
                height: plateH,
                borderRadius: plateW / 2,
                backgroundColor: color,
              }}
            />
            {/* Center Bar */}
            <View
              style={{
                width: barW,
                height: barH,
                backgroundColor: color,
                borderRadius: barH / 2,
              }}
            />
            {/* Right plate */}
            <View
              style={{
                position: 'absolute',
                right: (s - barW) / 2,
                width: plateW,
                height: plateH,
                borderRadius: plateW / 2,
                backgroundColor: color,
              }}
            />
          </View>
        );
      }

      case 'pencil': {
        const bodyW = s * 0.28;
        const bodyH = s * 0.65;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: bodyW,
                height: bodyH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 2,
                transform: [{ rotate: '45deg' }],
              }}
            />
          </View>
        );
      }

      case 'scale': {
        const beamW = s * 0.75;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            {/* Stand */}
            <View
              style={{
                position: 'absolute',
                bottom: 2,
                width: s * 0.45,
                height: stroke,
                backgroundColor: color,
              }}
            />
            <View
              style={{
                position: 'absolute',
                width: stroke,
                height: s * 0.65,
                backgroundColor: color,
                bottom: 2,
              }}
            />
            {/* Beam */}
            <View
              style={{
                position: 'absolute',
                top: 4,
                width: beamW,
                height: stroke,
                backgroundColor: color,
              }}
            />
            {/* Pans */}
            <View
              style={{
                position: 'absolute',
                top: 7,
                left: 1,
                width: s * 0.28,
                height: s * 0.28,
                borderBottomWidth: stroke,
                borderLeftWidth: stroke,
                borderRightWidth: stroke,
                borderColor: color,
                borderBottomLeftRadius: 6,
                borderBottomRightRadius: 6,
              }}
            />
            <View
              style={{
                position: 'absolute',
                top: 7,
                right: 1,
                width: s * 0.28,
                height: s * 0.28,
                borderBottomWidth: stroke,
                borderLeftWidth: stroke,
                borderRightWidth: stroke,
                borderColor: color,
                borderBottomLeftRadius: 6,
                borderBottomRightRadius: 6,
              }}
            />
          </View>
        );
      }

      case 'target': {
        const outer = s * 0.8;
        const inner = s * 0.35;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: outer,
                height: outer,
                borderRadius: outer / 2,
                borderWidth: stroke,
                borderColor: color,
              }}
            />
            <View
              style={{
                position: 'absolute',
                width: inner,
                height: inner,
                borderRadius: inner / 2,
                backgroundColor: color,
              }}
            />
          </View>
        );
      }

      case 'search': {
        const lens = s * 0.55;
        const handleL = s * 0.35;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                position: 'absolute',
                top: 2,
                left: 2,
                width: lens,
                height: lens,
                borderRadius: lens / 2,
                borderWidth: stroke,
                borderColor: color,
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: 2,
                right: 3,
                width: stroke,
                height: handleL,
                backgroundColor: color,
                borderRadius: stroke / 2,
                transform: [{ rotate: '-45deg' }],
              }}
            />
          </View>
        );
      }

      case 'trash': {
        const bodyW = s * 0.55;
        const bodyH = s * 0.55;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            {/* Lid */}
            <View
              style={{
                width: bodyW * 1.3,
                height: stroke,
                backgroundColor: color,
                marginBottom: 2,
                borderRadius: 1,
              }}
            />
            {/* Can */}
            <View
              style={{
                width: bodyW,
                height: bodyH,
                borderWidth: stroke,
                borderColor: color,
                borderTopWidth: 0,
                borderBottomLeftRadius: 4,
                borderBottomRightRadius: 4,
              }}
            />
          </View>
        );
      }

      case 'timer': {
        const dial = s * 0.75;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            {/* Top pin */}
            <View
              style={{
                position: 'absolute',
                top: 0,
                width: s * 0.25,
                height: stroke,
                backgroundColor: color,
                borderRadius: 1,
              }}
            />
            {/* Dial circle */}
            <View
              style={{
                width: dial,
                height: dial,
                borderRadius: dial / 2,
                borderWidth: stroke,
                borderColor: color,
                marginTop: stroke * 1.5,
              }}
            />
            {/* Needle */}
            <View
              style={{
                position: 'absolute',
                width: stroke,
                height: dial * 0.35,
                backgroundColor: color,
                borderRadius: stroke / 2,
                top: dial * 0.25 + stroke * 1.5,
              }}
            />
          </View>
        );
      }

      case 'play': {
        const side = s * 0.55;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: 0,
                height: 0,
                borderTopWidth: side * 0.55,
                borderBottomWidth: side * 0.55,
                borderLeftWidth: side * 0.9,
                borderTopColor: 'transparent',
                borderBottomColor: 'transparent',
                borderLeftColor: color,
                marginLeft: side * 0.25,
              }}
            />
          </View>
        );
      }

      case 'video': {
        const boxW = s * 0.6;
        const boxH = s * 0.5;
        return (
          <View style={[styles.center, { width: s, height: s, flexDirection: 'row' }]}>
            <View
              style={{
                width: boxW,
                height: boxH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 3,
              }}
            />
            <View
              style={{
                width: 0,
                height: 0,
                borderTopWidth: boxH * 0.3,
                borderBottomWidth: boxH * 0.3,
                borderRightWidth: boxH * 0.45,
                borderTopColor: 'transparent',
                borderBottomColor: 'transparent',
                borderRightColor: color,
                marginLeft: 2,
              }}
            />
          </View>
        );
      }

      case 'camera': {
        const bodyW = s * 0.75;
        const bodyH = s * 0.55;
        const lens = s * 0.3;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            {/* Top flash */}
            <View
              style={{
                width: s * 0.3,
                height: stroke * 1.5,
                backgroundColor: color,
                borderTopLeftRadius: 2,
                borderTopRightRadius: 2,
              }}
            />
            {/* Body */}
            <View
              style={[
                styles.center,
                {
                  width: bodyW,
                  height: bodyH,
                  borderWidth: stroke,
                  borderColor: color,
                  borderRadius: 4,
                },
              ]}
            >
              <View
                style={{
                  width: lens,
                  height: lens,
                  borderRadius: lens / 2,
                  borderWidth: stroke,
                  borderColor: color,
                }}
              />
            </View>
          </View>
        );
      }

      case 'calendar': {
        const boxW = s * 0.7;
        const boxH = s * 0.65;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            {/* Top hooks */}
            <View style={{ flexDirection: 'row', gap: s * 0.28, marginBottom: -stroke }}>
              <View
                style={{
                  width: stroke,
                  height: stroke * 2.5,
                  backgroundColor: color,
                  borderRadius: 1,
                  zIndex: 2,
                }}
              />
              <View
                style={{
                  width: stroke,
                  height: stroke * 2.5,
                  backgroundColor: color,
                  borderRadius: 1,
                  zIndex: 2,
                }}
              />
            </View>
            <View
              style={{
                width: boxW,
                height: boxH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 3,
                paddingTop: stroke * 1.5,
              }}
            >
              <View style={{ width: '100%', height: stroke, backgroundColor: color }} />
            </View>
          </View>
        );
      }

      case 'eye': {
        const eyeW = s * 0.8;
        const eyeH = s * 0.48;
        const pupil = s * 0.24;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={[
                styles.center,
                {
                  width: eyeW,
                  height: eyeH,
                  borderWidth: stroke,
                  borderColor: color,
                  borderTopLeftRadius: eyeW / 2,
                  borderTopRightRadius: eyeW / 2,
                  borderBottomLeftRadius: eyeW / 2,
                  borderBottomRightRadius: eyeW / 2,
                },
              ]}
            >
              <View
                style={{
                  width: pupil,
                  height: pupil,
                  borderRadius: pupil / 2,
                  backgroundColor: color,
                }}
              />
            </View>
          </View>
        );
      }

      case 'eye-off': {
        const eyeW = s * 0.8;
        const eyeH = s * 0.48;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: eyeW,
                height: eyeH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: eyeH / 2,
              }}
            />
            {/* Slash */}
            <View
              style={{
                position: 'absolute',
                width: stroke,
                height: s * 0.9,
                backgroundColor: color,
                transform: [{ rotate: '45deg' }],
                borderRadius: stroke / 2,
              }}
            />
          </View>
        );
      }

      case 'lock': {
        const shackleW = s * 0.45;
        const shackleH = s * 0.4;
        const bodyW = s * 0.65;
        const bodyH = s * 0.45;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: shackleW,
                height: shackleH,
                borderTopLeftRadius: shackleW / 2,
                borderTopRightRadius: shackleW / 2,
                borderWidth: stroke,
                borderBottomWidth: 0,
                borderColor: color,
              }}
            />
            <View
              style={{
                width: bodyW,
                height: bodyH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 3,
                marginTop: -1,
              }}
            />
          </View>
        );
      }

      case 'check': {
        const w = s * 0.35;
        const h = s * 0.6;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: w,
                height: h,
                borderBottomWidth: stroke * 1.3,
                borderRightWidth: stroke * 1.3,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                marginBottom: s * 0.15,
              }}
            />
          </View>
        );
      }

      case 'close': {
        const l = s * 0.65;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                position: 'absolute',
                width: l,
                height: stroke,
                backgroundColor: color,
                transform: [{ rotate: '45deg' }],
                borderRadius: stroke / 2,
              }}
            />
            <View
              style={{
                position: 'absolute',
                width: l,
                height: stroke,
                backgroundColor: color,
                transform: [{ rotate: '-45deg' }],
                borderRadius: stroke / 2,
              }}
            />
          </View>
        );
      }

      case 'plus': {
        const l = s * 0.65;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                position: 'absolute',
                width: l,
                height: stroke,
                backgroundColor: color,
                borderRadius: stroke / 2,
              }}
            />
            <View
              style={{
                position: 'absolute',
                width: stroke,
                height: l,
                backgroundColor: color,
                borderRadius: stroke / 2,
              }}
            />
          </View>
        );
      }

      case 'chevron-down': {
        const arrow = s * 0.35;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: arrow,
                height: arrow,
                borderBottomWidth: stroke,
                borderRightWidth: stroke,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                marginBottom: arrow * 0.3,
              }}
            />
          </View>
        );
      }

      case 'chevron-right': {
        const arrow = s * 0.35;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: arrow,
                height: arrow,
                borderTopWidth: stroke,
                borderRightWidth: stroke,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                marginRight: arrow * 0.3,
              }}
            />
          </View>
        );
      }

      case 'chevron-left': {
        const arrow = s * 0.35;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: arrow,
                height: arrow,
                borderBottomWidth: stroke,
                borderLeftWidth: stroke,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                marginLeft: arrow * 0.3,
              }}
            />
          </View>
        );
      }

      case 'chevron-up': {
        const arrow = s * 0.35;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: arrow,
                height: arrow,
                borderTopWidth: stroke,
                borderLeftWidth: stroke,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                marginTop: arrow * 0.3,
              }}
            />
          </View>
        );
      }

      case 'water': {
        const drop = s * 0.5;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: drop,
                height: drop,
                borderWidth: stroke,
                borderColor: color,
                borderTopLeftRadius: 0,
                borderTopRightRadius: drop,
                borderBottomLeftRadius: drop,
                borderBottomRightRadius: drop,
                transform: [{ rotate: '-45deg' }],
              }}
            />
          </View>
        );
      }

      case 'breakfast': {
        // Morning cup / steam
        const cupW = s * 0.55;
        const cupH = s * 0.45;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            {/* Steam lines */}
            <View style={{ flexDirection: 'row', gap: 3, marginBottom: 2 }}>
              <View style={{ width: stroke, height: 4, backgroundColor: color, borderRadius: 1 }} />
              <View style={{ width: stroke, height: 5, backgroundColor: color, borderRadius: 1 }} />
              <View style={{ width: stroke, height: 4, backgroundColor: color, borderRadius: 1 }} />
            </View>
            {/* Cup */}
            <View
              style={{
                width: cupW,
                height: cupH,
                borderWidth: stroke,
                borderColor: color,
                borderBottomLeftRadius: 6,
                borderBottomRightRadius: 6,
              }}
            />
          </View>
        );
      }

      case 'lunch': {
        // Bowl / cloche
        const bowlW = s * 0.65;
        const bowlH = s * 0.35;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            {/* Plate base */}
            <View
              style={{
                width: bowlW,
                height: bowlH,
                borderWidth: stroke,
                borderColor: color,
                borderTopLeftRadius: 2,
                borderTopRightRadius: 2,
                borderBottomLeftRadius: bowlW / 2,
                borderBottomRightRadius: bowlW / 2,
              }}
            />
            {/* Plate rim */}
            <View
              style={{
                width: s * 0.8,
                height: stroke,
                backgroundColor: color,
                marginTop: 2,
                borderRadius: stroke / 2,
              }}
            />
          </View>
        );
      }

      case 'dinner': {
        // Moon + plate
        const rad = s * 0.35;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: rad * 2,
                height: rad * 2,
                borderRadius: rad,
                borderWidth: stroke,
                borderColor: color,
                borderRightColor: 'transparent',
                borderBottomColor: 'transparent',
                transform: [{ rotate: '-30deg' }],
              }}
            />
          </View>
        );
      }

      case 'snack': {
        // Small leaf / apple contour
        const w = s * 0.5;
        const h = s * 0.55;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                position: 'absolute',
                top: 2,
                width: stroke,
                height: 4,
                backgroundColor: color,
                transform: [{ rotate: '25deg' }],
              }}
            />
            <View
              style={{
                width: w,
                height: h,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: w / 2,
                marginTop: 4,
              }}
            />
          </View>
        );
      }

      case 'alert': {
        const triW = s * 0.75;
        const triH = s * 0.65;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: 0,
                height: 0,
                borderLeftWidth: triW / 2,
                borderRightWidth: triW / 2,
                borderBottomWidth: triH,
                borderLeftColor: 'transparent',
                borderRightColor: 'transparent',
                borderBottomColor: color,
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: 5,
                width: stroke,
                height: triH * 0.45,
                backgroundColor: '#000000',
              }}
            />
          </View>
        );
      }

      case 'activity': {
        // Pulse wave
        return (
          <View style={[styles.center, { width: s, height: s, flexDirection: 'row', gap: 2 }]}>
            <View style={{ width: stroke, height: s * 0.3, backgroundColor: color, borderRadius: 1 }} />
            <View style={{ width: stroke, height: s * 0.65, backgroundColor: color, borderRadius: 1 }} />
            <View style={{ width: stroke, height: s * 0.9, backgroundColor: color, borderRadius: 1 }} />
            <View style={{ width: stroke, height: s * 0.5, backgroundColor: color, borderRadius: 1 }} />
            <View style={{ width: stroke, height: s * 0.25, backgroundColor: color, borderRadius: 1 }} />
          </View>
        );
      }

      case 'bolt': {
        const h = s * 0.7;
        const w = s * 0.35;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: w,
                height: h,
                borderLeftWidth: stroke * 1.5,
                borderTopWidth: stroke * 1.5,
                borderColor: color,
                transform: [{ skewX: '-20deg' }, { rotate: '15deg' }],
              }}
            />
          </View>
        );
      }

      case 'user': {
        const head = s * 0.35;
        const bodyW = s * 0.65;
        const bodyH = s * 0.35;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: head,
                height: head,
                borderRadius: head / 2,
                borderWidth: stroke,
                borderColor: color,
                marginBottom: 2,
              }}
            />
            <View
              style={{
                width: bodyW,
                height: bodyH,
                borderTopLeftRadius: bodyW / 2,
                borderTopRightRadius: bodyW / 2,
                borderWidth: stroke,
                borderBottomWidth: 0,
                borderColor: color,
              }}
            />
          </View>
        );
      }

      case 'trending-up': {
        const lineL = s * 0.65;
        return (
          <View style={[styles.center, { width: s, height: s }]}>
            <View
              style={{
                width: lineL,
                height: stroke,
                backgroundColor: color,
                transform: [{ rotate: '-35deg' }],
              }}
            />
            <View
              style={{
                position: 'absolute',
                top: 4,
                right: 3,
                width: s * 0.25,
                height: s * 0.25,
                borderTopWidth: stroke,
                borderRightWidth: stroke,
                borderColor: color,
              }}
            />
          </View>
        );
      }

      default:
        return null;
    }
  };

  return <View style={style}>{renderIcon()}</View>;
};

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
