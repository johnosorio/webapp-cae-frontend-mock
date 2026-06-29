import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from './card';
import { Button } from './button';

const meta = {
  component: Card,
  tags: ['ai-generated'],
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Basic: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Título de la tarjeta</CardTitle>
        <CardDescription>Descripción breve del contenido.</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">Contenido principal de la tarjeta.</p>
      </CardContent>
    </Card>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Título de la tarjeta')).toBeVisible();
  },
};

export const WithFooter: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Proveedor ABC S.L.</CardTitle>
        <CardDescription>B12345678 · Nivel de riesgo: Alto</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm">3 documentos pendientes de revisión.</p>
      </CardContent>
      <CardFooter className="gap-2">
        <Button size="sm">Ver detalle</Button>
        <Button size="sm" variant="outline">Rechazar</Button>
      </CardFooter>
    </Card>
  ),
};
