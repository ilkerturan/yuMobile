import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { getDayOfYear } from 'date-fns';
import { Colors } from '@/constants/Colors';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/Card';
import { questionOfTheDayData } from '@/constants/questionData';
import { Ionicons } from '@expo/vector-icons';

export function QuestionOfTheDayCard() {
  const [isRevealed, setIsRevealed] = useState(false);
  const today = new Date();
  const dayIndex = getDayOfYear(today) % questionOfTheDayData.length;
  const question = questionOfTheDayData[dayIndex];

  return (
    <Card>
      <CardHeader>
        <View style={styles.header}>
          <Ionicons name="help-circle" size={24} color={Colors.light.primary} />
          <CardTitle>Question of the Day</CardTitle>
        </View>
        <CardDescription>
          A new question to help you learn every day.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Text style={styles.question}>{question.question}</Text>

        <TouchableOpacity
          style={styles.revealButton}
          onPress={() => setIsRevealed(!isRevealed)}
        >
          <View style={styles.revealContent}>
            <Ionicons
              name={isRevealed ? 'sparkles' : 'sparkles-outline'}
              size={20}
              color={Colors.light.primary}
            />
            <Text style={styles.revealText}>
              {isRevealed ? 'Hide the Answer' : 'Reveal the Answer'}
            </Text>
          </View>
          <Ionicons
            name={isRevealed ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={Colors.light.primary}
          />
        </TouchableOpacity>

        {isRevealed && (
          <View style={styles.answer}>
            <Text style={styles.answerText}>{question.answer}</Text>
          </View>
        )}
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
  question: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.foreground,
    marginBottom: 16,
    lineHeight: 24,
  },
  revealButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: Colors.light.muted,
    borderRadius: 8,
  },
  revealContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  revealText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  answer: {
    marginTop: 16,
    padding: 16,
    backgroundColor: Colors.light.muted + '80',
    borderRadius: 8,
  },
  answerText: {
    fontSize: 14,
    color: Colors.light.mutedForeground,
    lineHeight: 20,
  },
});