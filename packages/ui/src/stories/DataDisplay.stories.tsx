import type { Meta, StoryObj } from '@storybook/react-vite';
import { Amount } from '../components/Amount';
import { Card } from '../components/Card';
import { List, ListRow, Table, TableRow } from '../components/ListRow';
import { StatusBadge } from '../components/StatusBadge';

const meta = {
  title: 'Components/Data display',
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const CardAndBadges: Story = {
  render: () => (
    <Card title="Noor Salem · نور سالم">
      <p style={{ marginTop: 0 }}>
        Dana Coffee – Salmiya · <Amount value="3.250" suffix="/ hour" />
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <StatusBadge tone="success">Verified</StatusBadge>
        <StatusBadge tone="warning">Pending review</StatusBadge>
        <StatusBadge tone="danger">Expired</StatusBadge>
        <StatusBadge>Not uploaded</StatusBadge>
      </div>
    </Card>
  ),
};

export const ListRows: Story = {
  render: () => (
    <List>
      <ListRow title="Noor Salem" meta="Salmiya · Barista" trailing={<StatusBadge tone="accent">Invited</StatusBadge>} />
      <ListRow title="Faisal Al-Otaibi" meta="Sharq · Assigned" trailing={<Amount value="320.000" suffix="/ month" />} />
      <ListRow
        title="A very long made-up candidate name used to prove wrapping on a 390px phone viewport"
        meta="Jleeb Al-Shuyoukh · Cashier"
        trailing={<StatusBadge tone="warning">Pending</StatusBadge>}
      />
    </List>
  ),
};

export const TableRows: Story = {
  render: () => (
    <Table headers={['Candidate', 'Store', 'Rate', 'Status']}>
      <TableRow cells={['Noor Salem', 'ST-01', <Amount value="3.250" />, <StatusBadge tone="success">Approved</StatusBadge>]} />
      <TableRow cells={['Dalal Al-Rashidi', 'ST-07', <Amount value="3.000" />, <StatusBadge tone="warning">Pending</StatusBadge>]} />
    </Table>
  ),
};

export const EmptyList: Story = {
  render: () => (
    <List>
      <ListRow title="No candidates match these filters" meta="Clear a filter or search again." />
    </List>
  ),
};

export const ArabicMixed: Story = {
  globals: { locale: 'ar' },
  render: () => (
    <Card title="نور سالم">
      <p style={{ marginTop: 0 }}>
        قهوة دانة – السالمية · <Amount value="3.250" suffix="/ ساعة" />
      </p>
      <StatusBadge tone="success">موثّق</StatusBadge>
    </Card>
  ),
};

export const Phone390: Story = {
  globals: { viewport: { value: 'phone390', isRotated: false } },
  render: () => (
    <List>
      <ListRow title="Noor Salem · نور سالم" meta="3.250 KWD / hour" trailing={<StatusBadge>Open</StatusBadge>} />
    </List>
  ),
};
