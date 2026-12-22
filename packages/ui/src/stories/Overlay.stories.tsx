import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../components/Button';
import { CommandPaletteItem } from '../components/CommandPaletteItem';
import { Dialog, Sheet } from '../components/Dialog';
import { Amount } from '../components/Amount';

const meta = {
  title: 'Components/Overlay',
} satisfies Meta;

export default meta;
type Story = StoryObj;

function DialogDemo({ locale }: { locale?: 'en' | 'ar' }) {
  const [open, setOpen] = useState(true);
  const ar = locale === 'ar';
  return (
    <>
      <Button onClick={() => setOpen(true)}>{ar ? 'فتح الحوار' : 'Open dialog'}</Button>
      <Dialog
        open={open}
        title={ar ? 'قبول الدعوة' : 'Accept invitation'}
        closeLabel={ar ? 'إغلاق' : 'Close'}
        onClose={() => setOpen(false)}
        footer={<Button>{ar ? 'قبول' : 'Accept'}</Button>}
      >
        <p>
          {ar ? 'نور سالم · قهوة دانة – السالمية · ' : 'Noor Salem · Dana Coffee – Salmiya · '}
          <Amount value="3.250" suffix={ar ? '/ ساعة' : '/ hour'} />
        </p>
      </Dialog>
    </>
  );
}

function SheetDemo() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open sheet</Button>
      <Sheet open={open} title="Assignment" onClose={() => setOpen(false)}>
        <p>Staff Candidate Search stays in a 420–600px CoWebsite panel.</p>
      </Sheet>
    </>
  );
}

export const DialogOpen: Story = { render: () => <DialogDemo /> };
export const DialogArabic: Story = {
  globals: { locale: 'ar' },
  render: () => <DialogDemo locale="ar" />,
};
export const SheetOpen: Story = {
  globals: { viewport: { value: 'cowebsite600', isRotated: false } },
  render: () => <SheetDemo />,
};

export const CommandItems: Story = {
  render: () => (
    <div role="listbox" aria-label="Commands" style={{ display: 'grid', gap: '0.25rem' }}>
      <CommandPaletteItem label="Fahaheel hours" hint="ST-05" shortcut="↵" selected />
      <CommandPaletteItem label="Hire" hint="Start a draft, do not publish" shortcut="H" />
      <CommandPaletteItem
        label="نور سالم · Noor Salem"
        hint="3.250 KWD / hour"
        shortcut="C"
      />
    </div>
  ),
};

export const CommandEmpty: Story = {
  render: () => (
    <div role="listbox" aria-label="Commands">
      <p className="sh-field-hint">No matching records. Try a store name or a candidate id.</p>
    </div>
  ),
};
