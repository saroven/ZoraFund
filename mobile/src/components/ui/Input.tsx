import React, { useState } from 'react';
import { View, Text, TextInput, TextInputProps, StyleSheet, ViewStyle, TextStyle, Platform } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  rightAccessory?: React.ReactNode;
}

/**
 * ZoraFund Input — sharp-bordered field with mono uppercase label.
 * Mirrors the web's TextInput + InputLabel pattern:
 *   label: `text-xs font-mono font-bold text-slate-500 uppercase tracking-wider`
 *   field: `border border-slate-300 bg-white focus:border-slate-900`
 */
export function Input({ label, error, containerStyle, style, rightAccessory, ...rest }: InputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && (
        <Text style={styles.label}>{label.toUpperCase()}</Text>
      )}
      <View style={styles.inputContainer}>
        <TextInput
          style={[
            styles.input,
            rightAccessory ? styles.inputWithRightAccessory : null,
            focused && styles.inputFocused,
            error ? styles.inputError : {},
            Platform.OS === 'web' && ({ outlineStyle: 'none', outlineWidth: 0 } as TextStyle),
            style,
          ]}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          accessibilityState={{ disabled: rest.editable === false }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...rest}
        />
        {rightAccessory && (
          <View style={styles.rightAccessoryContainer}>
            {rightAccessory}
          </View>
        )}
      </View>
      {error && (
        <Text style={styles.errorText} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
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
  inputContainer: {
    position: 'relative',
    justifyContent: 'center',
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
  inputWithRightAccessory: {
    paddingRight: 42,
  },
  rightAccessoryContainer: {
    position: 'absolute',
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  inputFocused: {
    // NOTE: borderWidth must stay identical to the base style (1.5).
    // RN includes borders in layout (no box-sizing), so 1.5 -> 2 shifts
    // the field and its siblings by a pixel on every focus/blur — the
    // "blink" seen on auth and form screens. Only the color changes here.
    borderColor: colors.primary,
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
