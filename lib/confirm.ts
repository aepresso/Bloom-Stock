// Confirm and notice dialogs that work on every platform the app ships to.
//
// react-native-web's Alert.alert is an empty function, so on the web PWA (the primary
// target) any flow that waited on an Alert button silently did nothing: "Mark
// delivered" on an under-supplied order, "Cancel order", "Resume draft?". On web
// these use the browser's own blocking dialogs; on native they use Alert.

import { Alert, Platform } from 'react-native';

type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
};

export function confirmAction({
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive,
  onConfirm,
  onCancel,
}: ConfirmOptions): void {
  if (Platform.OS === 'web') {
    // window.confirm only offers OK/Cancel, so the title and message carry the action.
    if (globalThis.confirm(`${title}\n\n${message}`)) onConfirm();
    else onCancel?.();
    return;
  }
  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel', onPress: onCancel },
    { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}

export function showNotice(title: string, message: string): void {
  if (Platform.OS === 'web') {
    globalThis.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}
