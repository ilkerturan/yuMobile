import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
} from 'react-native';
import {
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { formatDistanceToNowStrict, isValid } from 'date-fns';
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

type KickSession = {
  id?: string;
  userId: string;
  sessionDate: any;
  startTime: any;
  endTime: any;
  kickCount: number;
  sessionDuration: number;
};

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

export function KickCounterCard() {
  const { user } = useAuth();
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [kickCount, setKickCount] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [recentSessions, setRecentSessions] = useState<KickSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [showHistory, setShowHistory] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<Date | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const q = query(
      collection(db, 'users', user.uid, 'kickTracking'),
      orderBy('sessionDate', 'desc'),
      limit(10)
    );
    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        const sessions: KickSession[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          sessions.push({
            id: doc.id,
            ...data,
            sessionDate: data.sessionDate?.toDate(),
            startTime: data.startTime?.toDate(),
            endTime: data.endTime?.toDate(),
          } as KickSession);
        });
        setRecentSessions(sessions);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching recent sessions:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const handleStartSession = () => {
    setIsSessionActive(true);
    setKickCount(0);
    setElapsedTime(0);
    startTimeRef.current = new Date();

    timerRef.current = setInterval(() => {
      if (startTimeRef.current) {
        setElapsedTime(
          Math.floor((new Date().getTime() - startTimeRef.current.getTime()) / 1000)
        );
      }
    }, 1000);
  };

  const handleStopSession = async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    setIsSessionActive(false);

    if (kickCount === 0 || !startTimeRef.current) {
      setKickCount(0);
      setElapsedTime(0);
      startTimeRef.current = null;
      return;
    }

    const endTime = new Date();
    const newSession: Omit<KickSession, 'id'> = {
      userId: user!.uid,
      sessionDate: serverTimestamp(),
      startTime: startTimeRef.current,
      endTime: endTime,
      kickCount: kickCount,
      sessionDuration: elapsedTime,
    };

    try {
      await addDoc(collection(db, 'users', user!.uid, 'kickTracking'), newSession);
    } catch (error) {
      console.error('Error saving session: ', error);
    }

    setKickCount(0);
    setElapsedTime(0);
    startTimeRef.current = null;
  };

  const handleKick = () => {
    if (!isSessionActive) return;
    setKickCount((prev) => prev + 1);
  };

  return (
    <>
      <Card style={styles.card}>
        <CardHeader>
          <View style={styles.header}>
            <View>
              <View style={styles.titleRow}>
                <Ionicons name="footsteps" size={24} color={Colors.light.primary} />
                <CardTitle>Kick Counter</CardTitle>
              </View>
              <CardDescription>Track your baby's movements.</CardDescription>
            </View>
            <TouchableOpacity
              onPress={() => setShowHistory(true)}
              disabled={recentSessions.length === 0}
              style={styles.historyButton}
            >
              <Ionicons
                name="time-outline"
                size={24}
                color={
                  recentSessions.length === 0
                    ? Colors.light.mutedForeground
                    : Colors.light.primary
                }
              />
            </TouchableOpacity>
          </View>
        </CardHeader>
        <CardContent>
          {isSessionActive ? (
            <View style={styles.activeSession}>
              <TouchableOpacity
                style={styles.kickButton}
                onPress={handleKick}
              >
                <Text style={styles.kickCount}>{kickCount}</Text>
                <Text style={styles.kickLabel}>Tap to count</Text>
              </TouchableOpacity>
              <View style={styles.sessionInfo}>
                <View style={styles.timerRow}>
                  <Ionicons name="timer-outline" size={16} color={Colors.light.mutedForeground} />
                  <Text style={styles.timerText}>{formatDuration(elapsedTime)}</Text>
                </View>
                <Button
                  title="Stop Session"
                  onPress={handleStopSession}
                  variant="destructive"
                  size="sm"
                />
              </View>
            </View>
          ) : (
            <View style={styles.inactiveSession}>
              <Text style={styles.infoText}>Ready to start counting kicks?</Text>
              <Button
                title="Start New Session"
                onPress={handleStartSession}
                size="lg"
              />
            </View>
          )}
        </CardContent>
      </Card>

      <Modal visible={showHistory} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Recent Sessions</Text>
              <TouchableOpacity onPress={() => setShowHistory(false)}>
                <Ionicons name="close" size={24} color={Colors.light.foreground} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.historyList}>
              {recentSessions.length > 0 ? (
                <View style={styles.sessions}>
                  {recentSessions.map((session) => (
                    <View key={session.id} style={styles.sessionItem}>
                      <Text style={styles.sessionCount}>
                        {session.kickCount} kicks in {formatDuration(session.sessionDuration)}
                      </Text>
                      {isValid(session.sessionDate) && (
                        <Text style={styles.sessionDate}>
                          {formatDistanceToNowStrict(session.sessionDate)} ago
                        </Text>
                      )}
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.noSessions}>
                  <Text style={styles.noSessionsText}>No recent sessions found.</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
  },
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
  historyButton: {
    padding: 8,
  },
  activeSession: {
    alignItems: 'center',
    gap: 24,
  },
  kickButton: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: Colors.light.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  kickCount: {
    fontSize: 64,
    fontWeight: 'bold',
    color: Colors.light.secondaryForeground,
  },
  kickLabel: {
    fontSize: 18,
    color: Colors.light.secondaryForeground,
  },
  sessionInfo: {
    alignItems: 'center',
    gap: 16,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timerText: {
    fontSize: 16,
    color: Colors.light.mutedForeground,
  },
  inactiveSession: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: Colors.light.secondary + '30',
    borderRadius: 12,
    gap: 16,
  },
  infoText: {
    fontSize: 16,
    color: Colors.light.mutedForeground,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.light.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.light.foreground,
  },
  historyList: {
    flex: 1,
  },
  sessions: {
    gap: 12,
  },
  sessionItem: {
    padding: 16,
    backgroundColor: Colors.light.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  sessionCount: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.foreground,
    marginBottom: 4,
  },
  sessionDate: {
    fontSize: 14,
    color: Colors.light.mutedForeground,
  },
  noSessions: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noSessionsText: {
    fontSize: 14,
    color: Colors.light.mutedForeground,
  },
});