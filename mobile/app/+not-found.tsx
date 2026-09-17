import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useTheme } from '../src/theme/useTheme';
import { radii } from '../src/theme/tokens';

export default function NotFoundScreen() {
  const router = useRouter();
  const segments = useSegments();
  const { colors } = useTheme();
  const inAuth = segments[0] === '(auth)';
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (inAuth) {
      router.replace('/(auth)/login');
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Screen Not Found</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>This screen doesn't exist.</Text>
        <TouchableOpacity style={[styles.link, { backgroundColor: colors.surface }]} onPress={handleBack}>
          <Text style={[styles.linkText, { color: colors.primary }]}>Go back</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 8,
  },
  link: {
    marginTop: 15,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: radii.sharp,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
