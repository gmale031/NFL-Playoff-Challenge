import React from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import App from './App';
import './style.css';

const headingFont = '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", system-ui, sans-serif';
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#232323', light: '#4b4b4b', dark: '#111111', contrastText: '#ffffff' },
    secondary: { main: '#ffb612', light: '#ffcf59', dark: '#d89a00', contrastText: '#181818' },
    background: { default: '#f4f3ef', paper: '#ffffff' },
    text: { primary: '#1b1b1b', secondary: '#62605b' },
    divider: '#dedcd5',
  },
  typography: {
    fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    button: { textTransform: 'none', fontWeight: 700 },
    h4: { fontFamily: headingFont, fontWeight: 800, letterSpacing: '.01em', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' },
    h5: { fontFamily: headingFont, fontWeight: 700, letterSpacing: '.015em', lineHeight: 1.2 },
    h6: { fontFamily: headingFont, fontWeight: 700, letterSpacing: '.015em', lineHeight: 1.25, fontSize: '1.5rem' },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        containedPrimary: {
          backgroundColor: '#ffb612',
          color: '#181818',
          '&:hover': { backgroundColor: '#e5a400' },
          '&.Mui-focusVisible': { outline: '3px solid #816000', outlineOffset: 2 },
        },
      },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 750, color: '#514e46', fontSize: 12, backgroundColor: '#f7f6f2' },
        root: { borderBottom: '1px solid #e8e5de' },
      },
    },
    MuiTabs: { styleOverrides: { indicator: { backgroundColor: '#ffb612' } } },
    MuiTab: { styleOverrides: { root: { '&.Mui-selected': { color: '#181818' } } } },
    MuiLinearProgress: { styleOverrides: { barColorPrimary: { backgroundColor: '#ffb612' } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 9,
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#9a6b00' },
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        standardInfo: {
          backgroundColor: '#fff5db',
          color: '#64490f',
          '& .MuiAlert-icon': { color: '#835d04' },
        },
      },
    },
  },
});
createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
