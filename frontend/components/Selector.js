import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import styles from './StakeholderStyles';

// A labelled row of selectable chips. `options` is an array of
// { value, label }. Calls onChange(value) when a chip is tapped.
export default function Selector({ label, options, selectedValue, onChange }) {
  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.chipRow}>
        {options.length === 0 ? (
          <Text style={styles.cardDetail}>None available</Text>
        ) : (
          options.map((opt) => {
            const selected = String(opt.value) === String(selectedValue);
            return (
              <TouchableOpacity
                key={String(opt.value)}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => onChange(opt.value)}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })
        )}
      </View>
    </View>
  );
}
