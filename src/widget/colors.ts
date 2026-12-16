export type WidgetTheme = 'light' | 'dark';

export const WIDGET_COLORS = {
  light: {
    background: '#FFFFFF',
    text: '#111111',
    muted: '#5F6368',
    accent: '#1F6FEB',
    divider: '#E2E4E8',
    surface: '#F1F3F5',
  },
  dark: {
    background: '#1B1C1F',
    text: '#F5F5F5',
    muted: '#A8ADB4',
    accent: '#6EA8FF',
    divider: '#33363B',
    surface: '#26282C',
  },
} as const;
