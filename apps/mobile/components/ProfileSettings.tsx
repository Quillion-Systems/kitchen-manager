import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { Camera } from "lucide-react-native"
import { type ReactNode, useState } from "react"
import { Image, StyleSheet, Text, View } from "react-native"
import { Alert } from "./Alert"
import { Button } from "./Button"
import { Field } from "./Field"
import { PasswordField } from "./PasswordField"
import { Select, type SelectOption } from "./Select"

// The Thyme profile settings card: photo, full name, email and timezone in one
// form, and a separate password form below a divider. Built from the shared
// primitives (Field, PasswordField, Select, Button, Alert) so it inherits
// their tokens.
//
// The parent owns persistence. Each save callback may return a promise; while
// it is pending the matching button shows its spinner, and a thrown Error's
// message is shown as an Alert above the button.

export type Profile = {
  name: string
  email: string
  timezone: string
  // URL of the current photo; omit for initials.
  photoUrl?: string
}

// A picked image. RN has no File, so this is the local URI plus whatever the
// picker reports — enough to build a multipart upload.
export type ProfilePhoto = {
  uri: string
  mimeType?: string
  fileName?: string
}

export type ProfileChanges = Omit<Profile, "photoUrl"> & {
  // A newly picked photo, `null` to remove the photo, `undefined` if unchanged.
  photo?: ProfilePhoto | null
}

export type ProfileSettingsProps = {
  profile: Profile
  onSaveProfile?: (changes: ProfileChanges) => void | Promise<void>
  onChangePassword?: (current: string, next: string) => void | Promise<void>
  // Opens the platform image picker and resolves with the chosen photo, or
  // null/undefined if cancelled. Injected because the app has no picker
  // dependency yet; without it the upload button is hidden.
  onPickPhoto?: () => Promise<ProfilePhoto | null | undefined>
  // Timezone options; defaults to a short list of common zones. The current
  // value is always added if it isn't listed.
  timezones?: string[]
  testID?: string
}

const DEFAULT_TIMEZONES = [
  "Pacific/Honolulu",
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "America/Sao_Paulo",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Africa/Johannesburg",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Pacific/Auckland",
]

const MIN_PASSWORD_LENGTH = 8

export function ProfileSettings({
  profile,
  onSaveProfile,
  onChangePassword,
  onPickPhoto,
  timezones = DEFAULT_TIMEZONES,
  testID,
}: ProfileSettingsProps) {
  return (
    <View testID={testID} style={styles.card}>
      <View>
        <Text accessibilityRole="header" style={styles.title}>
          Profile
        </Text>
        <Text style={styles.subtitle}>How you appear to your household.</Text>
      </View>

      <ProfileForm
        profile={profile}
        onSave={onSaveProfile}
        onPickPhoto={onPickPhoto}
        timezones={timezones}
      />

      {onChangePassword ? (
        <>
          <View style={styles.divider} />
          <PasswordForm onChange={onChangePassword} />
        </>
      ) : null}
    </View>
  )
}

function ProfileForm({
  profile,
  onSave,
  onPickPhoto,
  timezones,
}: {
  profile: Profile
  onSave?: ProfileSettingsProps["onSaveProfile"]
  onPickPhoto?: ProfileSettingsProps["onPickPhoto"]
  timezones: string[]
}) {
  const [name, setName] = useState(profile.name)
  const [email, setEmail] = useState(profile.email)
  const [timezone, setTimezone] = useState(profile.timezone)
  const [photo, setPhoto] = useState<ProfilePhoto | null | undefined>(undefined)
  const status = useSubmitStatus()

  const dirty =
    name !== profile.name ||
    email !== profile.email ||
    timezone !== profile.timezone ||
    photo !== undefined
  const nameError = name.trim() ? undefined : "Enter your name."
  const emailError = /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : "Enter a valid email."
  const readOnly = !onSave

  async function submit() {
    if (!onSave) return
    if (nameError || emailError) {
      status.touch()
      return
    }
    const ok = await status.run(() =>
      onSave({ name: name.trim(), email: email.trim(), timezone, photo }),
    )
    if (ok) setPhoto(undefined)
  }

  return (
    <View style={styles.form}>
      <PhotoPicker
        name={name || profile.name}
        currentUrl={profile.photoUrl}
        value={photo}
        onChange={readOnly ? undefined : setPhoto}
        onPick={onPickPhoto}
      />
      <Field
        label="Full name"
        value={name}
        onChangeText={setName}
        autoComplete="name"
        textContentType="name"
        editable={!readOnly}
        error={status.touched ? nameError : undefined}
      />
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        editable={!readOnly}
        error={status.touched ? emailError : undefined}
        hint={
          email.trim() !== profile.email
            ? "We'll send a link to confirm the new address."
            : undefined
        }
      />
      <TimezoneField
        value={timezone}
        onChange={setTimezone}
        timezones={timezones}
        disabled={readOnly}
      />

      <StatusAndSubmit
        status={status}
        success="Profile saved."
        label="Save changes"
        disabled={readOnly || !dirty}
        onSubmit={submit}
      />
    </View>
  )
}

function PhotoPicker({
  name,
  currentUrl,
  value,
  onChange,
  onPick,
}: {
  name: string
  currentUrl?: string
  value: ProfilePhoto | null | undefined
  onChange?: (photo: ProfilePhoto | null | undefined) => void
  onPick?: ProfileSettingsProps["onPickPhoto"]
}) {
  const src = value === null ? undefined : (value?.uri ?? currentUrl)

  async function pick() {
    if (!onChange || !onPick) return
    const picked = await onPick()
    if (picked) onChange(picked)
  }

  return (
    <View style={styles.photoRow}>
      <Avatar name={name} src={src} />
      <View style={styles.photoSide}>
        <Text style={styles.photoLabel}>Profile photo</Text>
        {onChange ? (
          <View style={styles.photoActions}>
            {onPick ? (
              <Button variant="white" size="sm" onPress={pick}>
                <Camera size={16} color={semantics.foreground} strokeWidth={2} />
                <Text style={styles.photoButtonLabel}>{src ? "Change photo" : "Upload photo"}</Text>
              </Button>
            ) : null}
            {src ? (
              <Button
                variant="ghost"
                size="sm"
                onPress={() => onChange(currentUrl ? null : undefined)}
              >
                Remove
              </Button>
            ) : null}
          </View>
        ) : null}
        <Text style={styles.photoHint}>JPG or PNG, square works best.</Text>
      </View>
    </View>
  )
}

// One sized frame for both states, so the photo and the initials fallback are
// always the same circle.
function Avatar({ name, src }: { name: string; src?: string }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.avatar}
    >
      {src ? (
        <Image source={{ uri: src }} style={styles.avatarImage} resizeMode="cover" />
      ) : (
        <Text style={styles.avatarInitials}>{initials(name)}</Text>
      )}
    </View>
  )
}

function TimezoneField({
  value,
  onChange,
  timezones,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  timezones: string[]
  disabled?: boolean
}) {
  const zones = timezones.includes(value) ? timezones : [value, ...timezones]
  const options: SelectOption[] = zones.map((zone) => ({
    value: zone,
    label: zone.replaceAll("_", " "),
    note: utcOffset(zone),
  }))
  return (
    <View style={styles.tzField}>
      <Text style={styles.tzLabel}>Timezone</Text>
      <Select value={value} onValueChange={onChange} options={options} disabled={disabled} />
      <Text style={styles.tzHint}>Used for expiry reminders and meal plans.</Text>
    </View>
  )
}

function PasswordForm({
  onChange,
}: {
  onChange: NonNullable<ProfileSettingsProps["onChangePassword"]>
}) {
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [confirm, setConfirm] = useState("")
  const status = useSubmitStatus()

  const nextError =
    next.length >= MIN_PASSWORD_LENGTH
      ? undefined
      : `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  const confirmError = confirm === next ? undefined : "Passwords don't match."

  async function submit() {
    if (nextError || confirmError) {
      status.touch()
      return
    }
    const ok = await status.run(() => onChange(current, next))
    if (ok) {
      setCurrent("")
      setNext("")
      setConfirm("")
    }
  }

  return (
    <View style={styles.form}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        Password
      </Text>
      <PasswordField
        label="Current password"
        value={current}
        onChangeText={setCurrent}
        autoComplete="current-password"
        textContentType="password"
      />
      <PasswordField
        label="New password"
        value={next}
        onChangeText={setNext}
        autoComplete="new-password"
        textContentType="newPassword"
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        error={status.touched ? nextError : undefined}
      />
      <PasswordField
        label="Confirm new password"
        value={confirm}
        onChangeText={setConfirm}
        autoComplete="new-password"
        textContentType="newPassword"
        error={status.touched ? confirmError : undefined}
      />
      <StatusAndSubmit
        status={status}
        success="Password updated."
        label="Update password"
        disabled={!current || !next || !confirm}
        onSubmit={submit}
      />
    </View>
  )
}

function StatusAndSubmit({
  status,
  success,
  label,
  disabled,
  onSubmit,
}: {
  status: SubmitStatus
  success: string
  label: ReactNode
  disabled?: boolean
  onSubmit: () => void
}) {
  return (
    <View style={styles.status}>
      {status.error ? <Alert message={status.error} /> : null}
      {status.saved ? <Alert variant="success" message={success} /> : null}
      <View style={styles.submitRow}>
        <Button loading={status.pending} disabled={disabled} onPress={onSubmit}>
          {label}
        </Button>
      </View>
    </View>
  )
}

type SubmitStatus = ReturnType<typeof useSubmitStatus>

// Pending / error / saved state for one form. `touched` turns on validation
// messages after the first submit attempt, so fields aren't red while typing.
function useSubmitStatus() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [touched, setTouched] = useState(false)

  async function run(action: () => void | Promise<void>): Promise<boolean> {
    setTouched(true)
    setPending(true)
    setError(null)
    setSaved(false)
    try {
      await action()
      setSaved(true)
      setTouched(false)
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.")
      return false
    } finally {
      setPending(false)
    }
  }

  return { pending, error, saved, touched, touch: () => setTouched(true), run }
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? "?"
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : ""
  return (first + last).toUpperCase()
}

// Hermes' Intl may not support `shortOffset`; fall back to no note.
function utcOffset(zone: string): string | undefined {
  try {
    return new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "shortOffset" })
      .formatToParts(new Date())
      .find((part) => part.type === "timeZoneName")?.value
  } catch {
    return undefined
  }
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    backgroundColor: semantics.soft,
    borderColor: semantics.border,
    borderRadius: 999,
    borderWidth: 1,
    height: 80,
    justifyContent: "center",
    overflow: "hidden",
    width: 80,
  },
  avatarImage: { height: "100%", width: "100%" },
  avatarInitials: {
    color: semantics.softForeground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["3xl"],
  },
  card: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    gap: 24,
    padding: 16,
    width: "100%",
  },
  divider: { backgroundColor: semantics.border, height: 1 },
  form: { gap: 20 },
  photoActions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  photoButtonLabel: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  photoHint: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  photoLabel: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
  },
  photoRow: { alignItems: "center", flexDirection: "row", gap: 16 },
  photoSide: { flex: 1, gap: 8 },
  sectionTitle: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.lg,
  },
  status: { gap: 12 },
  submitRow: { alignItems: "flex-end" },
  subtitle: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["2xl"],
  },
  tzField: { gap: 8 },
  tzHint: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  tzLabel: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
  },
})
