import { showMessage } from 'react-native-flash-message';

export function showToast(type, message, description) {
  showMessage({
    message,
    description,
    type, // 'success' | 'danger' | 'warning' | 'info'
    icon: type,
    duration: 2500,
    floating: true,
    style: { borderRadius: 12, marginHorizontal: 8 },
  });
}