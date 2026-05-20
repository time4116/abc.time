import React, { useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, Animated, StyleSheet } from 'react-native';

interface Props {
  choices: string[];
  onChoose: (letter: string) => void;
  wrongLetter: string | null;
  correctLetter?: string | null;
  disabled: boolean;
}

function Choice({
  letter, isWrong, isCorrect, onPress, disabled,
}: { letter: string; isWrong: boolean; isCorrect: boolean; onPress: () => void; disabled: boolean }) {
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isWrong) return;
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, { toValue:  10, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue:  10, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue:   0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [isWrong]);

  const btnStyle = isWrong ? styles.btnWrong
                 : isCorrect ? styles.btnCorrect
                 : disabled ? styles.btnLocked
                 : null;

  return (
    <Animated.View style={{ transform: [{ translateX: shake }] }}>
      <TouchableOpacity
        style={[styles.btn, btnStyle]}
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.7}
      >
        <Text style={[styles.letter, disabled && !isWrong && !isCorrect && styles.letterLocked]}>
          {letter}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export function LetterChoiceGrid({ choices, onChoose, wrongLetter, correctLetter, disabled }: Props) {
  return (
    <View style={styles.grid}>
      {choices.map(letter => (
        <Choice
          key={letter}
          letter={letter}
          isWrong={wrongLetter === letter}
          isCorrect={!!correctLetter && correctLetter === letter}
          onPress={() => onChoose(letter)}
          disabled={disabled}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
  },
  btn: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#1E1E42',
    borderWidth: 2,
    borderColor: '#3A3A70',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  btnWrong: {
    borderColor: '#FF4444',
    backgroundColor: '#3A1010',
  },
  btnCorrect: {
    borderColor: '#51CF66',
    backgroundColor: '#0E3320',
  },
  btnLocked: {
    borderColor: '#22224A',
    backgroundColor: '#12122A',
    opacity: 0.4,
  },
  letter: {
    fontSize: 32,
    fontFamily: 'FredokaOne',
    color: '#E0E0FF',
  },
  letterLocked: {
    color: '#404070',
  },
});
