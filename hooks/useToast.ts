import { Alert, Platform, ToastAndroid } from 'react-native';

interface ToastOptions {
  title: string;
  description?: string;
  variant?: 'default' | 'destructive';
}

export function useToast() {
  const toast = ({ title, description, variant = 'default' }: ToastOptions) => {
    const message = description ? `${title}\n${description}` : title;

    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.LONG);
    } else {
      Alert.alert(
        title,
        description,
        [{ text: 'OK', style: variant === 'destructive' ? 'destructive' : 'default' }]
      );
    }
  };

  return { toast };
}