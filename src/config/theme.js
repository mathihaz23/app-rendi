// React Native Elements theme (sobrio, profesional) + paletas claro/oscuro
const palette = {
  primary: '#0A84FF',   // Azul sobrio (iOS-like)
  success: '#28a745',
  danger: '#dc3545',
  warning: '#f59e0b',
  info: '#17a2b8',
  bg: '#F7F8FA',
  card: '#FFFFFF',
  text: '#1F2937',
  textMuted: '#6B7280',
  border: '#E5E7EB',
};

const darkPalette = {
  primary: '#0A84FF',
  success: '#34D399',
  danger: '#F87171',
  warning: '#FBBF24',
  info: '#60A5FA',
  bg: '#0B0B0C',
  card: '#121417',
  text: '#E5E7EB',
  textMuted: '#9CA3AF',
  border: '#1F2937',
};

const baseComponents = (p) => ({
  Button: {
    buttonStyle: {
      borderRadius: 12,
      paddingVertical: 12,
      backgroundColor: p.primary,
    },
    titleStyle: {
      fontWeight: '600',
      color: '#FFFFFF',
    },
  },
  Input: {
    inputContainerStyle: {
      borderBottomWidth: 0,
    },
    containerStyle: {
      backgroundColor: p.card,
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingTop: 2,
      paddingBottom: 2,
    },
    placeholderTextColor: p.textMuted,
  },
  ListItem: {
    containerStyle: {
      backgroundColor: p.card,
      borderRadius: 12,
      marginHorizontal: 8,
      marginVertical: 6,
      shadowColor: '#000',
      shadowOpacity: 0.06,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 3 },
      elevation: 2,
    },
  },
  Text: {
    style: {
      color: p.text,
    },
  },
});

const lightTheme = {
  colors: {
    primary: palette.primary,
    secondary: palette.success,
    success: palette.success,
    error: palette.danger,
    warning: palette.warning,
    black: palette.text,
    grey0: palette.textMuted,
    grey1: palette.border,
    background: palette.bg,
  },
  ...baseComponents(palette),
};

const darkTheme = {
  colors: {
    primary: darkPalette.primary,
    secondary: darkPalette.success,
    success: darkPalette.success,
    error: darkPalette.danger,
    warning: darkPalette.warning,
    black: darkPalette.text,
    grey0: darkPalette.textMuted,
    grey1: darkPalette.border,
    background: darkPalette.bg,
  },
  ...baseComponents(darkPalette),
};

const getTheme = (scheme) => (scheme === 'dark' ? darkTheme : lightTheme);

export { palette, darkPalette, lightTheme, darkTheme, getTheme };
export default lightTheme;