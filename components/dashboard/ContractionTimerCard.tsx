import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  doc,
  writeBatch,
  serverTimestamp,
  query,
  orderBy,
  limit,
  onSnapshot,
  deleteDoc,
} from 'firebase/firestore';
import { format, isValid } from 'date-fns';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { Colors } from '@/constants/Colors';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Ionicons } from '@expo/vector-icons';

type Contraction = {
  id?: string;
  startTime: number;
  endTime: number | null;
  duration: number | null;
  interval: number | null;
  contractionStart?: Date;
  sessionDate?: Date;
};

function formatDuration(seconds: number) {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

const LOCAL_STORAGE_KEY = 'yupregnancy_contraction_session';

export function ContractionTimerCard() {
  const { user } = useAuth();
  const [isTiming, setIsTiming] = useState(false);
  const [currentSession, setCurrentSession] = useState<Contraction[]>([]);
  const [pastSessions, setPastSessions] = useState<Contraction[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [currentDuration, setCurrentDuration] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Load session from storage
  useEffect(() => {
    if (!user) return;
    const loadSession = async () => {
      try {
        const savedSession = await AsyncStorage.getItem(
          `${LOCAL_STORAGE_KEY}_${user.uid}`
        );
        if (savedSession) {
          setCurrentSession(JSON.parse(savedSession));
        }
      } catch (error) {
        console.error('Failed to load session from storage', error);
      }
    };
    loadSession();
  }, [user]);

  // Save current session to storage
  useEffect(() => {
    if (!user) return;
    const saveSession = async () => {
      try {
        if (currentSession.length > 0) {
          await AsyncStorage.setItem(
            `${LOCAL_STORAGE_KEY}_${user.uid}`,
            JSON.stringify(currentSession)
          );
        } else {
          await AsyncStorage.removeItem(`${LOCAL_STORAGE_KEY}_${user.uid}`);
        }
      } catch (error) {
        console.error('Failed to save session to storage', error);
      }
    };
    saveSession();
  }, [currentSession, user]);

  // Fetch past sessions
  useEffect(() => {
    if (!user) return;
    setLoadingHistory(true);
    const q = query(
      collection(db, 'users', user.uid, 'contractionTracking'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        const sessions: Contraction[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          sessions.push({
            id: doc.id,
            ...data,
            startTime: data.contractionStart?.toDate().getTime(),
            duration: data.duration,
            interval: data.intervalBetween,
          } as Contraction);
        });
        setPastSessions(sessions);
        setLoadingHistory(false);
      },
      (error) => {
        console.error('Error fetching recent sessions:', error);
        setLoadingHistory(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const startTimer = () => {
    const now = Date.now();
    const lastContraction = currentSession[currentSession.length - 1];
    const newContraction: Contraction = {
      startTime: now,
      endTime: null,
      duration: null,
      interval: lastContraction ? (now - lastContraction.startTime) / 1000 : null,
    };

    setCurrentSession((prev) => [...prev, newContraction]);
    setIsTiming(true);
    setCurrentDuration(0);

    timerRef.current = setInterval(() => {
      setCurrentDuration((prev) => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    setIsTiming(false);

    setCurrentSession((prev) => {
      const last = prev[prev.length - 1];
      if (last) {
        const updatedContraction = {
          ...last,
          endTime: Date.now(),
          duration: currentDuration,
        };
        return [...prev.slice(0, -1), updatedContraction];
      }
      return prev;
    });
  };

  const handleStartStop = () => {
    if (isTiming) {
      stopTimer();
    } else {
      startTimer();
    }
  };

  const handleClearCurrentSession = () => {
    Alert.alert(
      'Clear current session?',
      "This will delete the current timed contractions from this device. This won't affect any sessions you've already saved.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Current',
          style: 'destructive',
          onPress: () => {
            if (isTiming) stopTimer();
            setCurrentSession([]);
          },
        },
      ]
    );
  };

  const handleSaveSession = async () => {
    if (!user || currentSession.length === 0) {
      return;
    }

    try {
      const batch = writeBatch(db);
      const sessionDate = new Date();
      const userContractionsCol = collection(
        db,
        'users',
        user.uid,
        'contractionTracking'
      );

      currentSession.forEach((c) => {
        const newDocRef = doc(userContractionsCol);
        batch.set(newDocRef, {
          userId: user.uid,
          sessionDate: sessionDate,
          contractionStart: new Date(c.startTime),
          contractionEnd: c.endTime ? new Date(c.endTime) : null,
          duration: c.duration,
          intervalBetween: c.interval,
          createdAt: serverTimestamp(),
        });
      });

      await batch.commit();
      setCurrentSession([]);
    } catch (error) {
      console.error('Error saving session: ', error);
    }
  };

  const handleDeleteContraction = (id: string) => {
    Alert.alert('Delete this entry?', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (!user) return;
          try {
            await deleteDoc(
              doc(db, 'users', user.uid, 'contractionTracking', id)
            );
          } catch (error) {
            console.error('Error deleting contraction: ', error);
          }
        },
      },
    ]);
  };

  const allContractions = [
    ...pastSessions.filter(
      (ps) => !currentSession.some((cs) => cs.id === ps.id)
    ),
    ...currentSession,
  ].sort((a, b) => b.startTime - a.startTime);

  const calculateStats = (contractions: Contraction[]) => {
    if (contractions.length < 2)
      return { avgDuration: 0, avgFrequency: 0, isRegular: false };
    const validContractions = contractions.filter(
      (c) => c.duration !== null && c.duration > 0
    );
    if (validContractions.length < 2)
      return { avgDuration: 0, avgFrequency: 0, isRegular: false };

    const totalDuration = validContractions.reduce((acc, c) => acc + c.duration!, 0);
    const avgDuration = totalDuration / validContractions.length;

    const validIntervals = contractions
      .slice(1)
      .map((c) => c.interval)
      .filter((i): i is number => i !== null && i > 0);
    if (validIntervals.length === 0)
      return { avgDuration, avgFrequency: 0, isRegular: false };

    const totalIntervalTime = validIntervals.reduce((acc, i) => acc + i!, 0);
    const avgFrequency = totalIntervalTime / validIntervals.length;

    const stdDev = Math.sqrt(
      validIntervals
        .map((x) => Math.pow(x! - avgFrequency, 2))
        .reduce((a, b) => a + b) / validIntervals.length
    );
    const isRegular = stdDev < 60;

    return { avgDuration, avgFrequency, isRegular };
  };

  const { avgDuration, avgFrequency, isRegular } = calculateStats(currentSession);
  const lastContractionDuration =
    currentSession.length > 0 ? currentSession[currentSession.length - 1].duration : 0;

  return (
    <Card style={styles.card}>
      <CardHeader>
        <View style={styles.header}>
          <Ionicons name="pulse" size={24} color={Colors.light.primary} />
          <CardTitle>Contraction Timer</CardTitle>
        </View>
        <CardDescription>Time contractions and track their frequency.</CardDescription>
      </CardHeader>
      <CardContent>
        <View style={styles.timerSection}>
          <Text style={styles.timeDisplay}>
            {formatDuration(isTiming ? currentDuration : lastContractionDuration ?? 0)}
          </Text>
          <Text style={styles.statusText}>
            {isTiming
              ? 'Contraction in Progress...'
              : currentSession.length > 0
              ? 'Last Contraction Duration'
              : 'Start a new session'}
          </Text>
          <Button
            title={isTiming ? 'Stop' : 'Start'}
            onPress={handleStartStop}
            size="lg"
            variant={isTiming ? 'destructive' : 'default'}
            style={styles.button}
          />
        </View>

        <View style={styles.historySection}>
          <View style={styles.historyHeader}>
            <Text style={styles.historyTitle}>Session History</Text>
            <View style={styles.historyActions}>
              <Button
                title="Save"
                onPress={handleSaveSession}
                disabled={currentSession.length === 0}
                size="sm"
              />
              <Button
                title="Clear"
                onPress={handleClearCurrentSession}
                disabled={currentSession.length === 0}
                variant="outline"
                size="sm"
              />
            </View>
          </View>

          {currentSession.length > 0 && (
            <View style={styles.stats}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{formatDuration(avgDuration)}</Text>
                <Text style={styles.statLabel}>Avg. Duration</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{formatDuration(avgFrequency)}</Text>
                <Text style={styles.statLabel}>Avg. Frequency</Text>
              </View>
              <View style={styles.statItem}>
                <Text
                  style={[
                    styles.statValue,
                    { color: isRegular ? '#10B981' : '#F59E0B' },
                  ]}
                >
                  {isRegular ? 'Regular' : 'Irregular'}
                </Text>
                <Text style={styles.statLabel}>Pattern</Text>
              </View>
            </View>
          )}

          <ScrollView style={styles.contractionsList} showsVerticalScrollIndicator={false}>
            {allContractions.length > 0 ? (
              <View style={styles.contractions}>
                {allContractions.map((c) => (
                  <View
                    key={c.id || c.startTime}
                    style={[
                      styles.contraction,
                      currentSession.some((cs) => cs.startTime === c.startTime) &&
                        styles.contractionCurrent,
                    ]}
                  >
                    <Text style={styles.contractionTime}>
                      {isValid(new Date(c.startTime))
                        ? format(new Date(c.startTime), 'h:mm:ss a')
                        : '--:--:--'}
                    </Text>
                    <Text style={styles.contractionDuration}>
                      {c.duration ? formatDuration(c.duration) : '--:--'} dur.
                    </Text>
                    <Text style={styles.contractionInterval}>
                      {c.interval ? formatDuration(c.interval) : '--:--'} freq.
                    </Text>
                    {c.id && (
                      <TouchableOpacity
                        onPress={() => handleDeleteContraction(c.id!)}
                        style={styles.deleteButton}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={20}
                          color={Colors.light.destructive}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.noContractions}>
                <Text style={styles.noContractionsText}>
                  {loadingHistory
                    ? 'Loading history...'
                    : 'No contractions recorded yet.'}
                </Text>
                <Text style={styles.noContractionsText}>
                  Press "Start" to begin timing.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </CardContent>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timerSection: {
    alignItems: 'center',
    padding: 16,
    backgroundColor: Colors.light.muted,
    borderRadius: 12,
    marginBottom: 24,
  },
  timeDisplay: {
    fontSize: 48,
    fontWeight: 'bold',
    color: Colors.light.primary,
    fontVariant: ['tabular-nums'],
  },
  statusText: {
    fontSize: 14,
    color: Colors.light.mutedForeground,
    marginVertical: 12,
  },
  button: {
    minWidth: 120,
  },
  historySection: {
    flex: 1,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.foreground,
  },
  historyActions: {
    flexDirection: 'row',
    gap: 8,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 12,
    backgroundColor: Colors.light.muted,
    borderRadius: 8,
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.foreground,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.light.mutedForeground,
    marginTop: 4,
  },
  contractionsList: {
    maxHeight: 300,
  },
  contractions: {
    gap: 8,
  },
  contraction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: Colors.light.muted + '80',
    borderRadius: 8,
  },
  contractionCurrent: {
    backgroundColor: Colors.light.primary + '20',
  },
  contractionTime: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.foreground,
  },
  contractionDuration: {
    fontSize: 12,
    color: Colors.light.mutedForeground,
    marginRight: 8,
  },
  contractionInterval: {
    fontSize: 12,
    color: Colors.light.mutedForeground,
    marginRight: 8,
  },
  deleteButton: {
    padding: 4,
  },
  noContractions: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noContractionsText: {
    fontSize: 14,
    color: Colors.light.mutedForeground,
    textAlign: 'center',
  },
});