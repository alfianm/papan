import { registerWidgetTaskHandler } from 'react-native-android-widget';

import { widgetTaskHandler } from './src/widget/task-handler';

// Import ES diangkat ke atas, jadi expo-router/entry dievaluasi sebelum baris di bawah ini.
// Itu aman karena pendaftaran ini hanya dipakai saat Android mengirim event widget.
registerWidgetTaskHandler(widgetTaskHandler);

import 'expo-router/entry';
