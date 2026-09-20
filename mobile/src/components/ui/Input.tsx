import type React from 'react';
import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  type TextInputProps,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
  Platform,
} from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { typography } from '../../theme/typography';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  containerStyle?: ViewStyle;
  rightAccessory?: React.ReactNode;
}

/**
 * Standardized input component with dynamic theming and stable 1.5px border.
 */
export function Input({
  label,
  error,
  containerStyle,
  style,
  rightAccessory,
  ...rest
}: InputProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const isMultiline = !!rest.multiline;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          {label}
        </Text>
      ) : null}

      <View
        style={[
          styles.inputContainer,
          isMultiline && styles.inputContainerMultiline,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : focused ? colors.primary : colors.borderStrong,
          },
        ]}
      >
        <TextInput
          style={[
            styles.input,
            isMultiline && styles.inputMultiline,
            { color: colors.textPrimary },
            rightAccessory ? styles.inputWithRightAccessory : null,
            Platform.OS === 'web' && ({ outlineStyle: 'none', outlineWidth: 0 } as TextStyle),
            style,
          ]}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          textAlignVertical={isMultiline ? 'top' : 'center'}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          accessibilityState={{ disabled: rest.editable === false }}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          {...rest}
        />

        {rightAccessory ? (
          <View style={styles.rightAccessoryContainer}>
            {rightAccessory}
          </View>
        ) : null}
      </View>

      {error ? (
        <Text style={[styles.errorText, { color: colors.danger }]} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  label: {
    ...typography.body.sm,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
  },
  inputContainer: {
    position: 'relative',
    justifyContent: 'center',
    height: 48,
    borderWidth: 1.5,
    borderRadius: 4,
  },
  inputContainerMultiline: {
    height: undefined,
    minHeight: 80,
    justifyContent: 'flex-start',
  },
  input: {
    height: '100%',
    paddingHorizontal: 12,
    ...typography.body.md,
    fontSize: 14,
  },
  inputMultiline: {
    height: undefined,
    minHeight: 80,
    paddingVertical: 12,
  },
  inputWithRightAccessory: {
    paddingRight: 44,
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
  errorText: {
    ...typography.body.sm,
    fontSize: 11,
    marginTop: 4,
  },
});
