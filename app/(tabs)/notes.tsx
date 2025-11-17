import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Colors } from '@/constants/Colors';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { SymptomLogCard } from '@/components/dashboard/SymptomLogCard';

export default function NotesScreen() {
  return (
    <View style={styles.container}>
      <DashboardHeader />
      <View style={styles.content}>
        <SymptomLogCard />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    flex: 1,
    padding: 16,
  },
});