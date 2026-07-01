import type { Meta, StoryObj } from '@storybook/react'
import { TiposDocumentoPage } from './TiposDocumentoPage'

const meta: Meta<typeof TiposDocumentoPage> = {
  component: TiposDocumentoPage,
  parameters: { layout: 'fullscreen' },
}
export default meta
type Story = StoryObj<typeof TiposDocumentoPage>

export const Default: Story = { args: {} }
