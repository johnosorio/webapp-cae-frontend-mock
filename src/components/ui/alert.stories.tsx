import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Alert, AlertDescription, AlertTitle } from './alert';

const meta = {
  component: Alert,
  tags: ['ai-generated'],
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Alert>
      <AlertTitle>Información</AlertTitle>
      <AlertDescription>El documento ha sido enviado a revisión.</AlertDescription>
    </Alert>
  ),
  play: async ({ canvas }) => {
    const alert = canvas.getByRole('alert');
    await expect(alert).toBeVisible();
    await expect(canvas.getByText('El documento ha sido enviado a revisión.')).toBeVisible();
  },
};

export const Destructive: Story = {
  render: () => (
    <Alert variant="destructive">
      <AlertTitle>Error</AlertTitle>
      <AlertDescription>No se ha podido cargar el documento. Inténtalo de nuevo.</AlertDescription>
    </Alert>
  ),
};
