import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { fn } from 'storybook/test';
import { SortableHead } from './sortable-table-head';
import { Table, TableHeader, TableRow } from './table';

const meta = {
  component: SortableHead,
  tags: ['ai-generated'],
  decorators: [
    (Story) => (
      <Table>
        <TableHeader>
          <TableRow>
            <Story />
          </TableRow>
        </TableHeader>
      </Table>
    ),
  ],
} satisfies Meta<typeof SortableHead>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inactive: Story = {
  args: {
    sortKey: 'razonSocial',
    currentKey: null,
    currentDir: 'asc',
    onSort: fn(),
    children: 'Razón social',
  },
  play: async ({ canvas }) => {
    const th = canvas.getByRole('columnheader', { name: /razón social/i });
    await expect(th).toHaveAttribute('aria-sort', 'none');
  },
};

export const ActiveAsc: Story = {
  args: {
    sortKey: 'razonSocial',
    currentKey: 'razonSocial',
    currentDir: 'asc',
    onSort: fn(),
    children: 'Razón social',
  },
  play: async ({ canvas }) => {
    const th = canvas.getByRole('columnheader', { name: /razón social/i });
    await expect(th).toHaveAttribute('aria-sort', 'ascending');
  },
};

export const ActiveDesc: Story = {
  args: {
    sortKey: 'razonSocial',
    currentKey: 'razonSocial',
    currentDir: 'desc',
    onSort: fn(),
    children: 'Razón social',
  },
  play: async ({ canvas }) => {
    const th = canvas.getByRole('columnheader', { name: /razón social/i });
    await expect(th).toHaveAttribute('aria-sort', 'descending');
  },
};

export const ClickDispatchesSort: Story = {
  args: {
    sortKey: 'cif',
    currentKey: null,
    currentDir: 'asc',
    onSort: fn(),
    children: 'CIF',
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('columnheader', { name: /cif/i }));
    await expect(args.onSort).toHaveBeenCalledWith('cif');
  },
};
