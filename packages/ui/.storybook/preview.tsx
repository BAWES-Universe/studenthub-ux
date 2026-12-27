import type { Preview } from '@storybook/react-vite';
import { ThemeRoot } from '../src/components/ThemeRoot';
import '../src/styles.css';

const preview: Preview = {
  parameters: {
    layout: 'padded',
    a11y: {
      options: {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
      },
    },
    viewport: {
      options: {
        phone390: {
          name: 'Phone 390',
          styles: { width: '390px', height: '844px' },
          type: 'mobile',
        },
        cowebsite420: {
          name: 'CoWebsite 420',
          styles: { width: '420px', height: '800px' },
          type: 'tablet',
        },
        cowebsite600: {
          name: 'CoWebsite 600',
          styles: { width: '600px', height: '800px' },
          type: 'tablet',
        },
        desktop1280: {
          name: 'Desktop 1280',
          styles: { width: '1280px', height: '800px' },
          type: 'desktop',
        },
      },
    },
    controls: { expanded: true },
  },
  initialGlobals: {
    locale: 'en',
    theme: 'light',
    viewport: { value: 'desktop1280', isRotated: false },
  },
  globalTypes: {
    locale: {
      description: 'Language and direction',
      toolbar: {
        title: 'Locale',
        items: [
          { value: 'en', title: 'English' },
          { value: 'ar', title: 'العربية' },
        ],
      },
    },
    theme: {
      description: 'Light or dark tokens',
      toolbar: {
        title: 'Theme',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
  },
  decorators: [
    (Story, context) => {
      const locale = context.globals.locale === 'ar' ? 'ar' : 'en';
      const theme = context.globals.theme === 'dark' ? 'dark' : 'light';
      return (
        <ThemeRoot locale={locale} theme={theme} style={{ minHeight: '100%', padding: '1rem' }}>
          <Story />
        </ThemeRoot>
      );
    },
  ],
};

export default preview;
