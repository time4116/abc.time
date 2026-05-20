import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  onDigit: (d: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
  submitDisabled: boolean;
  disabled: boolean;
  accentColor: string;
}

const ROWS = [['7','8','9'], ['4','5','6'], ['1','2','3'], ['⌫','0','✓']];

function PadKey({
  label, onPress, variant, disabled,
}: {
  label: string;
  onPress: () => void;
  variant: 'digit' | 'back' | 'submit';
  disabled: boolean;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.key,
        variant === 'back'   && styles.keyBack,
        variant === 'submit' && (disabled ? styles.keySubmitOff : styles.keySubmitOn),
        disabled && variant !== 'submit' && styles.keyDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <Text style={[
        styles.keyText,
        variant === 'submit' && !disabled && styles.keyTextSubmit,
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function NumberPad({ onDigit, onBackspace, onSubmit, submitDisabled, disabled, accentColor }: Props) {
  return (
    <View style={styles.pad}>
      {ROWS.map((row, ri) => (
        <View key={ri} style={styles.row}>
          {row.map(key => {
            const isBack   = key === '⌫';
            const isSubmit = key === '✓';
            return (
              <PadKey
                key={key}
                label={key}
                variant={isBack ? 'back' : isSubmit ? 'submit' : 'digit'}
                disabled={isSubmit ? (submitDisabled || disabled) : disabled}
                onPress={isBack ? onBackspace : isSubmit ? onSubmit : () => onDigit(key)}
              />
            );
          })}
        </View>
      ))}
      <View style={[styles.accentLine, { backgroundColor: accentColor + '66' }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { gap: 10, paddingHorizontal: 24, paddingBottom: 28 },
  row: { flexDirection: 'row', gap: 10 },
  key: {
    flex: 1, height: 68, borderRadius: 20,
    backgroundColor: '#1E1E42',
    borderWidth: 1.5, borderColor: '#3A3A70',
    justifyContent: 'center', alignItems: 'center',
    elevation: 4,
    shadowColor: '#000', shadowOpacity: 0.3,
    shadowRadius: 5, shadowOffset: { width: 0, height: 2 },
  },
  keyBack:      { backgroundColor: '#160A28', borderColor: '#4A2060' },
  keySubmitOff: { backgroundColor: '#1A1A3A', borderColor: '#2A2A5A' },
  keySubmitOn:  { backgroundColor: '#3A3AFF', borderColor: '#6060FF', elevation: 6 },
  keyDisabled:  { opacity: 0.35 },
  keyText:       { fontSize: 30, fontFamily: 'FredokaOne', color: '#D0D0FF' },
  keyTextSubmit: { color: 'white' },
  accentLine:    { height: 2, borderRadius: 1, marginTop: 4, marginHorizontal: 4 },
});
