import type { Meta, StoryObj } from '@storybook/react-vite';
import { formatKwd, viewports } from '@studenthub-ux/tokens';
import { Amount } from '../components/Amount';
import { Card } from '../components/Card';

const meta = {
  title: 'Foundations/Tokens',
  parameters: {
    docs: {
      description: {
        component:
          'Look-neutral tokens. Switch locale, theme, and viewport in the toolbar. MOCK fake data only.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const ColourTypeSpace: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <Card title="Semantic colour">
        <p style={{ margin: 0 }}>
          Surfaces, text, accent, danger, success, and warning come from CSS custom properties. Looks may override them.
        </p>
      </Card>
      <Card title="Type and mixed lines">
        <p style={{ margin: 0 }}>
          نور سالم · Noor Salem · <Amount value="3.250" suffix="/ hour" />
        </p>
        <p className="sh-field-hint">Latin digits and 3-decimal KWD stay consistent in Arabic and English.</p>
      </Card>
      <Card title="Viewports">
        <ul>
          <li>Phone {viewports.phone}px</li>
          <li>
            CoWebsite {viewports.cowebsiteMin}–{viewports.cowebsiteMax}px
          </li>
          <li>Desktop {viewports.desktop}px</li>
        </ul>
      </Card>
      <p>
        Example amount helper: <span className="sh-latin-digits">{formatKwd('45.000')}</span>
      </p>
    </div>
  ),
};

export const ArabicRtl: Story = {
  globals: { locale: 'ar', theme: 'light' },
  render: () => (
    <Card title="رموز محايدة">
      <p style={{ margin: 0 }}>
        الأجر المعروض: <Amount value="3.250" suffix="للساعة" /> · Store ST-01
      </p>
    </Card>
  ),
};

export const Dark: Story = {
  globals: { theme: 'dark' },
  render: () => (
    <Card title="Dark tokens">
      <p style={{ margin: 0 }}>Dark mode uses the same roles with inverted surfaces.</p>
    </Card>
  ),
};

export const Phone390: Story = {
  globals: { viewport: { value: 'phone390', isRotated: false } },
  render: () => (
    <Card title="Phone 390">
      <p style={{ margin: 0 }}>This story locks the 390px phone viewport.</p>
    </Card>
  ),
};
