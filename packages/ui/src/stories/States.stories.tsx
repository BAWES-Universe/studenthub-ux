import type { Meta, StoryObj } from '@storybook/react-vite';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { Button } from '../components/Button';

const meta = {
  title: 'Components/States',
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const Empty: Story = {
  render: () => (
    <EmptyState
      title="No invitations yet"
      description="When a store sends a made-up invitation, it will appear here."
      action={<Button variant="secondary">Browse stores</Button>}
    />
  ),
};

export const Loading: Story = {
  render: () => <LoadingState label="Loading candidates" />,
};

export const Error: Story = {
  render: () => (
    <ErrorState
      title="Could not load hours"
      description="The mock request failed. Nothing was saved."
      onRetry={() => undefined}
    />
  ),
};

export const Arabic: Story = {
  globals: { locale: 'ar' },
  render: () => (
    <EmptyState title="لا توجد دعوات بعد" description="ستظهر هنا الدعوات التجريبية عند إرسالها." />
  ),
};

export const DarkPhone: Story = {
  globals: { theme: 'dark', viewport: { value: 'phone390', isRotated: false } },
  render: () => <LoadingState label="Loading on a 390px phone" />,
};
