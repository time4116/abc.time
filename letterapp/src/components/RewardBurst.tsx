import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

interface Props {
  color: string;
  letter: string;
  visible: boolean;
}

const CONFETTI_COLORS = [
  '#FF6B6B', '#FF8E53', '#FFD700', '#51CF66',
  '#339AF0', '#CC5DE8', '#FF69B4', '#00CED1',
  '#FF4500', '#A8FF3E', '#F06595', '#74C0FC',
];

const NUM_PARTICLES = 32;

interface Particle {
  angle: number;
  distance: number;
  size: number;
  color: string;
  rotate: number;
  isRect: boolean;
}

function makeParticles(): Particle[] {
  return Array.from({ length: NUM_PARTICLES }, (_, i) => ({
    angle: (i / NUM_PARTICLES) * 2 * Math.PI + (Math.random() - 0.5) * 0.4,
    distance: 90 + Math.random() * 100,
    size: 8 + Math.random() * 12,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    rotate: Math.random() * 360,
    isRect: Math.random() > 0.5,
  }));
}

const PARTICLES = makeParticles();

function ConfettiParticle({
  particle,
  burst,
  gravity,
  fade,
}: {
  particle: Particle;
  burst: Animated.Value;
  gravity: Animated.Value;
  fade: Animated.Value;
}) {
  const tx = burst.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.cos(particle.angle) * particle.distance],
  });
  const ty = Animated.add(
    burst.interpolate({
      inputRange: [0, 1],
      outputRange: [0, Math.sin(particle.angle) * particle.distance],
    }),
    gravity.interpolate({ inputRange: [0, 1], outputRange: [0, 180] })
  );
  const rotate = burst.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', `${particle.rotate}deg`],
  });

  return (
    <Animated.View
      style={[
        styles.particle,
        particle.isRect ? styles.rect : styles.circle,
        {
          width: particle.size,
          height: particle.isRect ? particle.size * 0.45 : particle.size,
          backgroundColor: particle.color,
          opacity: fade,
          transform: [{ translateX: tx }, { translateY: ty }, { rotate }],
        },
      ]}
    />
  );
}

export function RewardBurst({ color, letter, visible }: Props) {
  const burst   = useRef(new Animated.Value(0)).current;
  const gravity = useRef(new Animated.Value(0)).current;
  const fade    = useRef(new Animated.Value(0)).current;
  const scale   = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    burst.setValue(0);
    gravity.setValue(0);
    fade.setValue(1);
    scale.setValue(0);

    Animated.parallel([
      // Confetti burst outward
      Animated.spring(burst, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
      // Gravity pulls them down after burst
      Animated.sequence([
        Animated.delay(200),
        Animated.timing(gravity, { toValue: 1, duration: 1200, useNativeDriver: true }),
      ]),
      // Fade out
      Animated.sequence([
        Animated.delay(600),
        Animated.timing(fade, { toValue: 0, duration: 900, useNativeDriver: true }),
      ]),
      // Center badge springs in
      Animated.spring(scale, { toValue: 1, friction: 4, tension: 130, useNativeDriver: true }),
    ]).start();
  }, [visible]);

  return (
    <View style={styles.overlay} pointerEvents="none">
      {/* Confetti particles */}
      <View style={styles.origin}>
        {PARTICLES.map((p, i) => (
          <ConfettiParticle key={i} particle={p} burst={burst} gravity={gravity} fade={fade} />
        ))}
      </View>

      {/* Center badge */}
      <Animated.View style={[styles.badge, { backgroundColor: color, transform: [{ scale }] }]}>
        <Text style={styles.badgeLetter}>{letter}</Text>
        <Text style={styles.badgeStars}>★ ★ ★</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  origin: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  particle: {
    position: 'absolute',
  },
  circle: {
    borderRadius: 50,
  },
  rect: {
    borderRadius: 2,
  },
  badge: {
    width: 200,
    height: 200,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  badgeLetter: {
    fontSize: 88,
    fontWeight: 'bold',
    color: 'white',
    lineHeight: 96,
    fontFamily: 'FredokaOne',
  },
  badgeStars: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 8,
    marginTop: 2,
  },
});
