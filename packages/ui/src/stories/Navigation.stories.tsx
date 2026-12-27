import type { Meta, StoryObj } from '@storybook/react-vite';
import { Nav, Tabs } from '../components/Tabs';

const meta = {
  title: 'Components/Navigation',
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const TabsDefault: Story = {
  render: () => (
    <Tabs
      items={[
        { id: 'discover', label: 'Discover', panel: <p>Open invitations and nearby stores.</p> },
        { id: 'hours', label: 'Hours', panel: <p>Approved hours stay at 3-decimal KWD.</p> },
        { id: 'pay', label: 'Pay', panel: <p>Worker view never shows employer billing.</p> },
      ]}
    />
  ),
};

export const NavDefault: Story = {
  render: () => (
    <Nav
      label="StudentHub"
      items={[
        { href: '#home', label: 'Home', current: true },
        { href: '#search', label: 'Search' },
        { href: '#assign', label: 'Assignment' },
      ]}
    />
  ),
};

export const Arabic: Story = {
  globals: { locale: 'ar' },
  render: () => (
    <Tabs
      items={[
        { id: 'discover', label: 'اكتشاف', panel: <p>الدعوات المفتوحة والفروع القريبة.</p> },
        { id: 'hours', label: 'الساعات', panel: <p>تبقى المبالغ 3.250 KWD بأرقام لاتينية.</p> },
      ]}
    />
  ),
};

export const CoWebsite420: Story = {
  globals: { viewport: { value: 'cowebsite420', isRotated: false } },
  render: () => (
    <Nav
      label="CoWebsite panel"
      items={[
        { href: '#record', label: 'Record', current: true },
        { href: '#notes', label: 'Notes' },
      ]}
    />
  ),
};
