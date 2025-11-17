import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { doc, setDoc, getDoc } from 'firebase/firestore';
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
import { pregnancyTasks } from '@/constants/pregnancyData';
import { Ionicons } from '@expo/vector-icons';

type TaskListCardProps = {
  currentTrimester: number;
};

export function TaskListCard({ currentTrimester }: TaskListCardProps) {
  const { user } = useAuth();
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});
  const [expandedTrimester, setExpandedTrimester] = useState(currentTrimester);

  useEffect(() => {
    const fetchCheckedTasks = async () => {
      if (user) {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists() && userDoc.data().checkedTasks) {
          setCheckedTasks(userDoc.data().checkedTasks);
        }
      }
    };
    fetchCheckedTasks();
  }, [user]);

  const handleCheckChange = async (taskId: string) => {
    if (!user) return;

    const newCheckedState = {
      ...checkedTasks,
      [taskId]: !checkedTasks[taskId],
    };
    setCheckedTasks(newCheckedState);

    try {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(
        userDocRef,
        { checkedTasks: newCheckedState },
        { merge: true }
      );
    } catch (error) {
      console.error('Error saving checked tasks:', error);
    }
  };

  return (
    <Card>
      <CardHeader>
        <View style={styles.header}>
          <Ionicons
            name="checkmark-circle"
            size={24}
            color={Colors.light.primary}
          />
          <CardTitle>Trimester Checklist</CardTitle>
        </View>
        <CardDescription>
          A helpful checklist for your pregnancy journey.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {pregnancyTasks.map((trimester) => {
          const isLocked = trimester.trimester > currentTrimester;
          const isExpanded = expandedTrimester === trimester.trimester;

          return (
            <View key={trimester.trimester} style={styles.trimesterContainer}>
              <TouchableOpacity
                style={[
                  styles.trimesterHeader,
                  isLocked && styles.trimesterHeaderLocked,
                ]}
                onPress={() =>
                  !isLocked &&
                  setExpandedTrimester(
                    isExpanded ? 0 : trimester.trimester
                  )
                }
                disabled={isLocked}
              >
                <View style={styles.trimesterTitleRow}>
                  {isLocked && (
                    <Ionicons
                      name="lock-closed"
                      size={16}
                      color={Colors.light.mutedForeground}
                    />
                  )}
                  <Text
                    style={[
                      styles.trimesterTitle,
                      isLocked && styles.trimesterTitleLocked,
                    ]}
                  >
                    {trimester.title}
                  </Text>
                  {isLocked && (
                    <Text style={styles.comingSoon}>(Coming Soon)</Text>
                  )}
                </View>
                {!isLocked && (
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color={Colors.light.foreground}
                  />
                )}
              </TouchableOpacity>

              {isExpanded && !isLocked && (
                <View style={styles.tasks}>
                  {trimester.tasks.map((task) =>
                    task.isHeading ? (
                      <Text key={task.id} style={styles.taskHeading}>
                        {task.text}
                      </Text>
                    ) : (
                      <TouchableOpacity
                        key={task.id}
                        style={styles.task}
                        onPress={() => handleCheckChange(task.id)}
                        disabled={!user}
                      >
                        <View
                          style={[
                            styles.checkbox,
                            checkedTasks[task.id] && styles.checkboxChecked,
                          ]}
                        >
                          {checkedTasks[task.id] && (
                            <Ionicons
                              name="checkmark"
                              size={16}
                              color="#FFFFFF"
                            />
                          )}
                        </View>
                        <Text
                          style={[
                            styles.taskText,
                            checkedTasks[task.id] && styles.taskTextCompleted,
                          ]}
                        >
                          {task.text}
                        </Text>
                      </TouchableOpacity>
                    )
                  )}
                </View>
              )}
            </View>
          );
        })}
      </CardContent>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trimesterContainer: {
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  trimesterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  trimesterHeaderLocked: {
    opacity: 0.5,
  },
  trimesterTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trimesterTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.foreground,
  },
  trimesterTitleLocked: {
    color: Colors.light.mutedForeground,
  },
  comingSoon: {
    fontSize: 12,
    color: Colors.light.mutedForeground,
  },
  tasks: {
    paddingBottom: 16,
    gap: 12,
  },
  taskHeading: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.primary,
    marginTop: 8,
    marginBottom: 4,
  },
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: Colors.light.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.light.primary,
  },
  taskText: {
    flex: 1,
    fontSize: 14,
    color: Colors.light.foreground,
    lineHeight: 20,
  },
  taskTextCompleted: {
    textDecorationLine: 'line-through',
    color: Colors.light.mutedForeground,
  },
});