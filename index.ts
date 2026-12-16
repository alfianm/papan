import { registerWidgetTaskHandler } from 'react-native-android-widget';

import { defineNotificationTask } from './src/spike/notifications';
import { appendLog } from './src/spike/store';
import { widgetTaskHandler } from './src/spike/widget-task-handler';

appendLog('boot: JS dimuat');
defineNotificationTask();
registerWidgetTaskHandler(widgetTaskHandler);

// Harus diimpor terakhir (panduan custom entry point Expo Router).
import 'expo-router/entry';
