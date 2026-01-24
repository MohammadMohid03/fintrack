import { darkColors, lightColors } from './colors';

export const getTheme = (theme: 'dark' | 'light') => {
  return theme === 'dark' ? darkColors : lightColors;
};