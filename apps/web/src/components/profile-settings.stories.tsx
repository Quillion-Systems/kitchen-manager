import type { Meta, StoryObj } from "@storybook/react-vite"
import { type Profile, ProfileSettings } from "./profile-settings"

const PROFILE: Profile = {
  name: "Sam Rivera",
  email: "sam@example.com",
  timezone: "Europe/London",
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const meta: Meta<typeof ProfileSettings> = {
  title: "Not used yet/ProfileSettings",
  component: ProfileSettings,
  parameters: { layout: "padded" },
  args: {
    profile: PROFILE,
    className: "max-w-[560px]",
    onSaveProfile: () => wait(800),
    onChangePassword: () => wait(800),
  },
}
export default meta

type Story = StoryObj<typeof ProfileSettings>

// No photo: shows initials.
export const Default: Story = {}

export const WithPhoto: Story = {
  args: {
    profile: { ...PROFILE, photoUrl: "https://picsum.photos/seed/thyme/200" },
  },
}

// Saving fails: the error from the callback shows as an Alert.
export const SaveError: Story = {
  args: {
    onSaveProfile: async () => {
      await wait(600)
      throw new Error("That email is already in use.")
    },
    onChangePassword: async () => {
      await wait(600)
      throw new Error("Current password is incorrect.")
    },
  },
}

// No callbacks: fields are disabled and the password section is hidden.
export const ReadOnly: Story = {
  args: { onSaveProfile: undefined, onChangePassword: undefined },
}
