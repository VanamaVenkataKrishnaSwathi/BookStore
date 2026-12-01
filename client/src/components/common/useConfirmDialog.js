import { useContext } from 'react';
import ConfirmDialogContext from './confirmDialogStore';

export function useConfirmDialog() {
  const dialog = useContext(ConfirmDialogContext);
  if (!dialog) {
    throw new Error('useConfirmDialog must be used within ConfirmDialogProvider');
  }
  return dialog.confirm;
}

export function useAlertDialog() {
  const dialog = useContext(ConfirmDialogContext);
  if (!dialog) {
    throw new Error('useAlertDialog must be used within ConfirmDialogProvider');
  }
  return dialog.alert;
}
