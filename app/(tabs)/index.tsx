import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Text,
} from 'react-native';
import { differenceInWeeks, subWeeks, differenceInDays } from 'date-fns';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { Colors } from '@/constants/Colors';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { DueDateCard } from '@/components/dashboard/DueDateCard';
import { SizeVizCard } from '@/components/dashboard/SizeVizCard';
import { WeeklyUpdateCard } from '@/components/dashboard/WeeklyUpdateCard';
import { DailyMissionsCard } from '@/components/dashboard/DailyMissionsCard';
import { DailyJournalCard } from '@/components/dashboard/DailyJournalCard';
import { QuestionOfTheDayCard } from '@/components/dashboard/QuestionOfTheDayCard';
import { TaskListCard } from '@/components/dashboard/TaskListCard';
import { Card, CardContent } from '@/components/ui/Card';
import { Ionicons } from '@expo/vector-icons';

type UnitPreference = 'imperial' | 'metric';

export default function DashboardScreen() {
  const { user } = useAuth();
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [unitPreference, setUnitPreference] = useState<UnitPreference>('imperial');

  useEffect(() => {
    const fetchUserData = async () => {
      if (user) {
        setLoading(true);
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const data = userDoc.data();
          if (data.dueDate && data.dueDate.toDate) {
            setDueDate(data.dueDate.toDate());
          }
          if (data.unitPreference) {
            setUnitPreference(data.unitPreference);
          }
        }
        setLoading(false);
      }
    };
    fetchUserData();
  }, [user]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  const today = new Date();
  const currentWeek = dueDate ? 40 - differenceInWeeks(dueDate, today) : 1;
  const daysRemaining = dueDate ? differenceInDays(dueDate, today) : 280;
  const currentTrimester = currentWeek <= 13 ? 1 : currentWeek <= 27 ? 2 : 3;

  return (
    <View style={styles.container}>
      <DashboardHeader />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {!dueDate ? (
          <View style={styles.centered}>
            <DueDateCard dueDate={dueDate} setDueDate={setDueDate} />
          </View>
        ) : (
          <>
            <View style={styles.row}>
              <SizeVizCard
                currentWeek={currentWeek}
                unitPreference={unitPreference}
                setUnitPreference={setUnitPreference}
              />
            </View>

            <Card style={styles.statsCard}>
              <CardContent style={styles.statsContent}>
                <View style={styles.statItem}>
                  <Ionicons name="calendar" size={24} color={Colors.light.primary} />
                  <Text style={styles.statValue}>{currentWeek}</Text>
                  <Text style={styles.statLabel}>Week</Text>
                </View>
                <View style={styles.separator} />
                <View style={styles.statItem}>
                  <Ionicons name="hourglass" size={24} color={Colors.light.primary} />
                  <Text style={styles.statValue}>{daysRemaining > 0 ? daysRemaining : 0}</Text>
                  <Text style={styles.statLabel}>Days Left</Text>
                </View>
                <View style={styles.separator} />
                <View style={styles.statItem}>
                  <Ionicons name="layers" size={24} color={Colors.light.primary} />
                  <Text style={styles.statValue}>{currentTrimester}</Text>
                  <Text style={styles.statLabel}>Trimester</Text>
                </View>
              </CardContent>
            </Card>

            <WeeklyUpdateCard currentWeek={currentWeek} />
            <DailyMissionsCard pregnancyWeek={currentWeek} />
            <DailyJournalCard />
            <QuestionOfTheDayCard />
            <TaskListCard currentTrimester={currentTrimester} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
    paddingBottom: 32,
  },
  centered: {
    alignItems: 'center',
  },
  row: {
    gap: 16,
  },
  statsCard: {
    marginTop: 0,
  },
  statsContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 8,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.light.primary,
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.light.mutedForeground,
    marginTop: 4,
  },
  separator: {
    width: 1,
    height: 48,
    backgroundColor: Colors.light.border,
  },
});