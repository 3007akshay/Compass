import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated
} from 'react-native';
import { Magnetometer } from 'expo-sensors';

const DashboardScreen = () => {
  const [heading, setHeading] = useState(0);
  const [direction, setDirection] = useState("N");
  const [offset, setOffset] = useState(0);

  const rotateAnim = useRef(new Animated.Value(0)).current;
  const lastHeading = useRef(0);

  // 🧭 Direction Logic
  const getDirection = (angle: number) => {
    if (angle >= 337.5 || angle < 22.5) return "N";
    if (angle >= 22.5 && angle < 67.5) return "NE";
    if (angle >= 67.5 && angle < 112.5) return "E";
    if (angle >= 112.5 && angle < 157.5) return "SE";
    if (angle >= 157.5 && angle < 202.5) return "S";
    if (angle >= 202.5 && angle < 247.5) return "SW";
    if (angle >= 247.5 && angle < 292.5) return "W";
    return "NW";
  };

  useEffect(() => {
    Magnetometer.setUpdateInterval(100);

    const subscription = Magnetometer.addListener((data) => {
      // ✅ 🔥 FINAL AXIS FIX (this solves 90° issue)
      let angle =
        Math.atan2(-data.x, data.y) * (180 / Math.PI);

      // ✅ Normalize 0–360
      angle = angle >= 0 ? angle : angle + 360;

      // ✅ Smooth
      const alpha = 0.2;
      const smooth =
        lastHeading.current +
        alpha * (angle - lastHeading.current);

      lastHeading.current = smooth;

      // ✅ Auto-calibration (drift correction)
      const drift = smooth - heading;

      if (Math.abs(drift) < 3) {
        setOffset((prev) => prev - drift * 0.01);
      }

      // ✅ Apply offset
      const finalAngle = (smooth + offset + 360) % 360;

      setHeading(finalAngle);
      setDirection(getDirection(finalAngle));

      // ✅ Animate
      Animated.timing(rotateAnim, {
        toValue: finalAngle,
        duration: 120,
        useNativeDriver: true
      }).start();
    });

    return () => subscription.remove();
  }, [offset, heading]);

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg']
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🧭 Smart Compass</Text>

      <Text style={styles.note}>
        Auto-calibrating... move phone naturally
      </Text>

      {/* Compass */}
      <View style={styles.dial}>
        <Text style={[styles.marker, styles.north]}>N</Text>
        <Text style={[styles.marker, styles.south]}>S</Text>
        <Text style={[styles.marker, styles.east]}>E</Text>
        <Text style={[styles.marker, styles.west]}>W</Text>

        <Animated.View
          style={[
            styles.needleContainer,
            { transform: [{ rotate }] }
          ]}
        >
          <View style={styles.needleTop} />
          <View style={styles.needleBottom} />
        </Animated.View>
      </View>

      <Text style={styles.direction}>{direction}</Text>
      <Text style={styles.angle}>{heading.toFixed(0)}°</Text>
    </View>
  );
};

export default DashboardScreen;

// 🎨 Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },

  title: {
    fontSize: 26,
    marginBottom: 10
  },

  note: {
    color: 'gray',
    marginBottom: 15
  },

  dial: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20
  },

  marker: {
    position: 'absolute',
    fontWeight: 'bold',
    fontSize: 16
  },

  north: { top: 10 },
  south: { bottom: 10 },
  east: { right: 10 },
  west: { left: 10 },

  needleContainer: {
    position: 'absolute',
    alignItems: 'center'
  },

  needleTop: {
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 60,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: 'red'
  },

  needleBottom: {
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 60,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: 'black'
  },

  direction: {
    fontSize: 30
  },

  angle: {
    fontSize: 18
  }
});