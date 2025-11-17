import React from 'react';
import {
  ScrollView as RNScrollView,
  ScrollViewProps as RNScrollViewProps,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { Colors } from '@/constants/Colors';

interface ScrollViewProps extends RNScrollViewProps {
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function ScrollView({
  children,
  style,
  contentContainerStyle,
  refreshing = false,
  onRefresh,
  ...props
}: ScrollViewProps) {
  return (
    <RNScrollView
      style={[styles.scrollView, style]}
      contentContainerStyle={[styles.contentContainer, contentContainerStyle]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.light.primary}
            colors={[Colors.light.primary]}
          />
        ) : undefined
      }
      {...props}
    >
      {children}
    </RNScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    flexGrow: 1,
  },
});