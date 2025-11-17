import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { doc, getDoc, setDoc, Timestamp, writeBatch } from 'firebase/firestore';
import { isToday } from 'date-fns';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { Colors } from '@/constants/Colors';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { dailyWellnessMissions } from '@/constants/missionData';
import { Ionicons } from '@expo/vector-icons';

type Mission = {
  id: string;
  title: string;
  description: string;
  isCompleted: boolean;
};

type DailyMissionsCardProps = {
  pregnancyWeek: number;
};

function getRandomMissions(arr: typeof dailyWellnessMissions, n: number): Mission[] {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, n).map((m) => ({ ...m, isCompleted: false }));
}

export function DailyMissionsCard({ pregnancyWeek }: DailyMissionsCardProps) {
  const { user } = useAuth();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);
  const [streak, setStreak] = useState(0);

  const todayId = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (!user) return;

    const fetchMissions = async () => {
      setLoading(true);
      const missionDocRef = doc(db, 'users', user.uid, 'dailyMissions', todayId);
      const userDocRef = doc(db, 'users', user.uid);

      try {
        const [missionDocSnap, userDocSnap] = await Promise.all([
          getDoc(missionDocRef),
          getDoc(userDocRef),
        ]);
        const userData = userDocSnap.data();

        if (userData) {
          setStreak(userData.missionStreak || 0);
        }

        if (missionDocSnap.exists()) {
          const missionData = missionDocSnap.data();
          setMissions(missionData.missions);
        } else {
          const newMissions = getRandomMissions(dailyWellnessMissions, 4);
          await setDoc(missionDocRef, {
            missions: newMissions,
            isCompleted: false,
            generatedAt: Timestamp.now(),
          });
          setMissions(newMissions);
        }
      } catch (error) {
        console.error('Error fetching missions:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMissions();
  }, [user, todayId]);

  const handleMissionCheck = async (missionId: string) => {
    const updatedMissions = missions.map((m) =>
      m.id === missionId ? { ...m, isCompleted: !m.isCompleted } : m
    );
    setMissions(updatedMissions);

    const allCompleted = updatedMissions.every((m) => m.isCompleted);

    if (user) {
      const missionDocRef = doc(db, 'users', user.uid, 'dailyMissions', todayId);
      await setDoc(
        missionDocRef,
        { missions: updatedMissions, isCompleted: allCompleted },
        { merge: true }
      );

      if (allCompleted) {
        const userDocRef = doc(db, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);
        const userData = userDocSnap.data();
        const lastCompletionDate = userData?.lastMissionCompletionDate?.toDate();

        let newStreak = userData?.missionStreak || 0;
        if (!lastCompletionDate || !isToday(lastCompletionDate)) {
          newStreak = newStreak + 1;

          const batch = writeBatch(db);
          batch.update(userDocRef, {
            missionStreak: newStreak,
            longestMissionStreak: Math.max(
              userData?.longestMissionStreak || 0,
              newStreak
            ),
            lastMissionCompletionDate: Timestamp.now(),
          });
          await batch.commit();
          setStreak(newStreak);
        }
      }
    }
  };

  const progress =
    missions.length > 0
      ? (missions.filter((m) => m.isCompleted).length / missions.length) * 100
      : 0;

  return (
    <Card>
      <CardHeader>
        <View style={styles.header}>
          <View>
            <View style={styles.titleRow}>
              <Ionicons name="checkmark-circle" size={24} color={Colors.light.accent} />
              <CardTitle>Daily Wellness Missions</CardTitle>
            </View>
            <CardDescription>Complete your daily missions</CardDescription>
          </View>
          <View style={styles.streakBadge}>
            <Ionicons name="flame" size={24} color={Colors.light.secondary} />
            <Text style={styles.streakNumber}>{streak}</Text>
            <Text style={styles.streakLabel}>Day Streak</Text>
          </View>
        </View>
      </CardHeader>
      <CardContent>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>

        <View style={styles.missions}>
          {loading ? (
            <>
              {[1, 2, 3, 4].map((i) => (
                <View key={i} style={styles.missionSkeleton} />
              ))}
            </>
          ) : (
            missions.map((mission) => (
              <TouchableOpacity
                key={mission.id}
                style={[
                  styles.mission,
                  mission.isCompleted && styles.missionCompleted,
                ]}
                onPress={() => handleMissionCheck(mission.id)}
              >
                <View
                  style={[
                    styles.checkbox,
                    mission.isCompleted && styles.checkboxChecked,
                  ]}
                >
                  {mission.isCompleted && (
                    <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                  )}
                </View>
                <View style={styles.missionText}>
                  <Text
                    style={[
                      styles.missionTitle,
                      mission.isCompleted && styles.missionTitleCompleted,
                    ]}
                  >
                    {mission.title}
                  </Text>
                  <Text
                    style={[
                      styles.missionDescription,
                      mission.isCompleted && styles.missionDescriptionCompleted,
                    ]}
                  >
                    {mission.description}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </CardContent>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  streakBadge: {
    alignItems: 'center',
  },
  streakNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.foreground,
    marginTop: -4,
  },
  streakLabel: {
    fontSize: 10,
    color: Colors.light.mutedForeground,
    marginTop: -4,
  },
  progressBar: {
    height: 12,
    backgroundColor: Colors.light.muted,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.light.accent,
  },
  missions: {
    gap: 12,
  },
  mission: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 12,
    backgroundColor: Colors.light.muted + '80',
    borderRadius: 8,
  },
  missionCompleted: {
    opacity: 0.6,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.light.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: Colors.light.accent,
  },
  missionText: {
    flex: 1,
  },
  missionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.foreground,
    marginBottom: 4,
  },
  missionTitleCompleted: {
    textDecorationLine: 'line-through',
  },
  missionDescription: {
    fontSize: 12,
    color: Colors.light.mutedForeground,
  },
  missionDescriptionCompleted: {
    textDecorationLine: 'line-through',
  },
  missionSkeleton: {
    height: 72,
    backgroundColor: Colors.light.muted,
    borderRadius: 8,
  },
});