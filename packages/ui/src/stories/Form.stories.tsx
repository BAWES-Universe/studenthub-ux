import type { Meta, StoryObj } from '@storybook/react-vite';
import { FieldStack, FormField } from '../components/FormField';
import { Input, TextArea } from '../components/Input';
import { Select } from '../components/Select';

const meta = {
  title: 'Components/Form',
} satisfies Meta;

export default meta;
type Story = StoryObj;

const stores = [
  { value: 'ST-01', label: 'Dana Coffee – Salmiya' },
  { value: 'ST-05', label: 'Lulu Market – Fahaheel' },
];

export const Fields: Story = {
  render: () => (
    <FieldStack>
      <FormField label="Candidate name" hint="Made-up display name" required>
        <Input name="name" defaultValue="Noor Salem" />
      </FormField>
      <FormField label="Store">
        <Select name="store" options={stores} defaultValue="ST-01" />
      </FormField>
      <FormField label="Note">
        <TextArea name="note" defaultValue="Weekend evenings preferred." />
      </FormField>
    </FieldStack>
  ),
};

export const ErrorState: Story = {
  render: () => (
    <FormField label="Hourly rate" error="Enter a KWD amount with 3 decimals, for example 3.250." required>
      <Input name="rate" defaultValue="3.2" inputMode="decimal" />
    </FormField>
  ),
};

export const Empty: Story = {
  render: () => (
    <FormField label="Search candidates" hint="No query yet">
      <Input name="q" placeholder="Name, skill, or store" />
    </FormField>
  ),
};

export const LongText: Story = {
  render: () => (
    <FormField
      label="Work request title"
      hint="Long titles must wrap without covering the field."
    >
      <Input
        name="title"
        defaultValue="Evening barista for Dana Coffee – Salmiya, weekends and public holidays, 3.250 KWD per hour"
      />
    </FormField>
  ),
};

export const ArabicRtl: Story = {
  globals: { locale: 'ar' },
  render: () => (
    <FieldStack>
      <FormField label="اسم المرشح" required>
        <Input name="name" defaultValue="نور سالم" />
      </FormField>
      <FormField label="الفرع" error="اختر فرعاً قبل المتابعة.">
        <Select
          name="store"
          placeholder="اختر فرعاً"
          options={[
            { value: 'ST-01', label: 'قهوة دانة – السالمية' },
            { value: 'ST-05', label: 'سوق لولو – الفحيحيل' },
          ]}
        />
      </FormField>
    </FieldStack>
  ),
};

export const MixedKwd: Story = {
  render: () => (
    <FormField label="Pay · الأجر" hint="Latin digits stay 3.250 KWD in both languages.">
      <Input name="pay" defaultValue="3.250 KWD" />
    </FormField>
  ),
};
