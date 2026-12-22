import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../components/Button';

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'Save changes' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary', children: 'Cancel' } };
export const Danger: Story = { args: { variant: 'danger', children: 'Decline invitation' } };
export const Loading: Story = { args: { loading: true, children: 'Saving' } };
export const Disabled: Story = { args: { disabled: true, children: 'Unavailable' } };
export const LongText: Story = {
  args: {
    children: 'Accept the evening barista invitation for Dana Coffee – Salmiya and keep the current 3.250 KWD rate',
  },
};
export const Arabic: Story = {
  globals: { locale: 'ar' },
  args: { children: 'حفظ التغييرات' },
};
export const MixedKwd: Story = {
  args: { children: 'Accept · 3.250 KWD / hour' },
};
