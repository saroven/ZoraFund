import React, { useState } from 'react';
import { View, Text, TextInput, TextInputProps, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
}

/**
 * ZoraFund Input — sharp-bordered field with mono uppercase label.
 * Mirrors the web's TextInput + InputLabel pattern:
 *   label: `text-xs font-mono font-bold text-slate-500 uppercase tracking-wider`
 *   field: `border border-slate-300 bg-white focus:border-slate-900`
 */
export function Input({ label, error, containerStyle, style, ...rest }: InputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && (
        <Text style={styles.label}>{label.toUpperCase()}</Text>
      )}
      <TextInput
        style={[
          styles.input,
          focused && styles.inputFocused,
          error ? styles.inputError : {},
          style,
        ]}
        placeholderTextColor={colors.textMuted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...rest}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  label: {
    ...typography.monoPrimary.label,
    color: colors.textMuted,
    marginBottom: 6,
    letterSpacing: 1.2,
  },
  input: {
    height: 46,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 2,
    paddingHorizontal: 12,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
    ...typography.body.md,
    fontFamily: typography.mono,
    fontSize: 13,
  },
  inputFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  inputError: {
    borderColor: colors.danger,
  },
  errorText: {
    ...typography.body.sm,
    color: colors.danger,
    marginTop: 4,
  },
});
