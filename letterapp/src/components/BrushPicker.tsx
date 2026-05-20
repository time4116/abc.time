import React, { useState } from 'react';
import { Modal, TouchableOpacity, Text, StyleSheet, View, ScrollView } from 'react-native';
import { BrushStyle, BRUSHES } from '../data/brushes';

interface Props {
  selected: BrushStyle;
  accentColor: string;
  onSelect: (brush: BrushStyle) => void;
}

export function BrushPicker({ selected, accentColor, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const current = BRUSHES.find(b => b.id === selected)!;

  return (
    <>
      <TouchableOpacity
        style={[styles.trigger, { borderColor: accentColor }]}
        onPress={() => setOpen(true)}
        activeOpacity={0.75}
      >
        <Text style={styles.triggerEmoji}>{current.emoji}</Text>
        <Text style={[styles.triggerLabel, { color: accentColor }]}>{current.label}</Text>
        <Text style={[styles.chevron, { color: accentColor }]}>▾</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setOpen(false)}>
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Brush Style</Text>
            {BRUSHES.map(brush => {
              const active = brush.id === selected;
              return (
                <TouchableOpacity
                  key={brush.id}
                  style={[styles.option, active && { backgroundColor: accentColor + '28' }]}
                  onPress={() => { onSelect(brush.id); setOpen(false); }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.optEmoji}>{brush.emoji}</Text>
                  <Text style={[styles.optLabel, active && { color: accentColor }]}>
                    {brush.label}
                  </Text>
                  {active && <Text style={[styles.optCheck, { color: accentColor }]}>✓</Text>}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    backgroundColor: '#14142A',
    marginVertical: 6,
  },
  triggerEmoji: { fontSize: 18 },
  triggerLabel: {
    fontSize: 14,
    fontFamily: 'FredokaOne',
  },
  chevron: {
    fontSize: 14,
    marginTop: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
    paddingBottom: 48,
    paddingHorizontal: 24,
  },
  panel: {
    backgroundColor: '#16163A',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2A2A5A',
    padding: 12,
    gap: 2,
  },
  panelTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#5050A0',
    letterSpacing: 2,
    textAlign: 'center',
    paddingVertical: 6,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  optEmoji: { fontSize: 22 },
  optLabel: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'FredokaOne',
    color: '#8080C0',
  },
  optCheck: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
