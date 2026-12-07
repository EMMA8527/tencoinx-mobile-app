import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";

const LAUNCH_BACKGROUND = "#0B0F1A";
const logo = require("../assets/images/tcx-logo-transparent.png");

export function LaunchAnimation() {
  const fade = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.9)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 55,
        friction: 9,
        useNativeDriver: true,
      }),
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 4600,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    const progressLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: 1450,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );

    pulseLoop.start();
    spinLoop.start();
    progressLoop.start();

    return () => {
      pulseLoop.stop();
      spinLoop.stop();
      progressLoop.stop();
    };
  }, [fade, logoScale, progress, pulse, spin]);

  const glowScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1.08],
  });
  const glowOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.18, 0.42],
  });
  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });
  const progressX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-90, 90],
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: fade }]}>
        <View style={styles.logoStage}>
          <Animated.View
            style={[
              styles.glow,
              {
                opacity: glowOpacity,
                transform: [{ scale: glowScale }],
              },
            ]}
          />
          <Animated.View
            style={[styles.orbit, { transform: [{ rotate }, { scale: 1.02 }] }]}
          />
          <Animated.View
            style={[
              styles.logoWrap,
              {
                transform: [{ scale: logoScale }],
              },
            ]}
          >
            <Image source={logo} resizeMode="contain" style={styles.logo} />
          </Animated.View>
        </View>

        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                transform: [{ translateX: progressX }],
              },
            ]}
          />
        </View>
        <Text style={styles.caption}>Preparing your secure wallet</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    backgroundColor: LAUNCH_BACKGROUND,
    justifyContent: "center",
    zIndex: 9999,
    elevation: 9999,
  },
  content: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  logoStage: {
    alignItems: "center",
    height: 250,
    justifyContent: "center",
    marginBottom: 34,
    width: 300,
  },
  glow: {
    backgroundColor: "rgba(245,166,35,0.26)",
    borderRadius: 118,
    height: 236,
    position: "absolute",
    width: 236,
  },
  orbit: {
    borderColor: "rgba(245,166,35,0.28)",
    borderLeftColor: "transparent",
    borderRadius: 132,
    borderRightColor: "rgba(0,208,132,0.3)",
    borderWidth: 2,
    height: 264,
    position: "absolute",
    width: 264,
  },
  logoWrap: {
    alignItems: "center",
    height: 190,
    justifyContent: "center",
    width: 250,
  },
  logo: {
    height: 190,
    width: 250,
  },
  progressTrack: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 999,
    height: 4,
    overflow: "hidden",
    width: 180,
  },
  progressFill: {
    backgroundColor: "#F5A623",
    borderRadius: 999,
    height: 4,
    width: 72,
  },
  caption: {
    color: "rgba(255,255,255,0.68)",
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0,
    marginTop: 18,
  },
});
