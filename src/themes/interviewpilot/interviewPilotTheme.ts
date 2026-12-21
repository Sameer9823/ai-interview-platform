import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

export const interviewPilotTheme = defineTheme({
  name: 'interviewpilot',
  extends: neutralTheme,

  typography: {
    scale: {base: 16, ratio: 1.2},
    body: {family: 'Manrope', fallbacks: '-apple-system, system-ui, sans-serif'},
    heading: {weight: 'semibold', weights: {1: 'bold', 2: 'bold'}},
    code: {
      family: 'Geist Mono',
      fallbacks: '"SF Mono", ui-monospace, monospace',
    },
  },

  radius: {base: 4, multiplier: 1},

  motion: {fast: 140, medium: 200, slow: 280, ratio: 0.75},

  tokens: {
    '--color-accent': ['#c2410c', '#ff7d0c'],
    '--color-on-accent': ['#ffffff', '#0a0a0a'],
    '--color-background-body': ['#ffffff', '#000000'],
    '--color-background-surface': ['#fafafa', '#181818'],
    '--color-background-card': ['#f5f5f5', '#1f1f1f'],
    '--color-background-muted': ['#ededed', '#272727'],
    '--color-text-primary': ['#0a0a0a', '#fafafa'],
    '--color-text-secondary': ['#525252', '#a3a3a3'],
    '--color-border': ['#e5e5e5', '#313131'],
    '--color-border-emphasized': ['#d4d4d4', '#4a4a4a'],
    '--color-border-control': ['#737373', '#737373'],
    '--focus-outline-color': 'var(--color-accent)',
    '--shadow-low': '0 1px 2px light-dark(#0000001A, #00000066)',
  },

  components: {
    button: {
      base: {
        borderRadius: 'var(--radius-full)',
        fontWeight: 'var(--font-weight-semibold)',
        minHeight: '44px',
        ':hover': {transform: 'translateY(-1px)'},
        ':active': {transform: 'translateY(0)'},
      },
    },
    card: {
      base: {
        borderRadius: 'var(--radius-container)',
        padding: 'var(--spacing-6)',
      },
    },
  },
});