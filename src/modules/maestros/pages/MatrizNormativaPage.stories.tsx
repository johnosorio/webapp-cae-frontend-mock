import type { Meta, StoryObj } from '@storybook/react'
import { MatrizNormativaPage } from './MatrizNormativaPage'

const meta: Meta<typeof MatrizNormativaPage> = {
  component: MatrizNormativaPage,
  parameters: {
    layout: 'fullscreen',
  },
}
export default meta
type Story = StoryObj<typeof MatrizNormativaPage>

export const Default: Story = {
  args: {},
}
