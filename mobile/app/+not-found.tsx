import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Link, Stack, useRouter, useSegments } from 'expo-router';
import { colors } from '../src/theme/colors';
import { radii } from '../src/theme/tokens';

export default function NotFoundScreen() {
  const router = useRouter();
  const segments = useSegments();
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
      <View style={styles.container}>
        <Text style={styles.title}>Screen Not Found</Text>
        <Text style={styles.subtitle}>This screen doesn't exist.</Text>
        <TouchableOpacity style={styles.link} onPress={handleBack}>
            <Text style={styles.linkText}>Go back</Text>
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
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 8,
  },
  link: {
    marginTop: 15,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: colors.surface,
    borderRadius: radii.sharp,
  },
  linkText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
});
