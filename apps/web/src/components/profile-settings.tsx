import { Camera } from "lucide-react"
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from "react"
import { Alert } from "./alert"
import { Button } from "./button"
import { Field } from "./field"
import { PasswordField } from "./password-field"
import { Select, type SelectOption } from "./select"

// The Thyme profile settings card: photo, full name, email and timezone in one
// form, and a separate password form below a divider. Built from the
// Components-v2 primitives (Field, PasswordField, Select, Button, Alert) so it
// inherits their tokens.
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

export type ProfileChanges = Omit<Profile, "photoUrl"> & {
  // A newly picked file, `null` to remove the photo, `undefined` if unchanged.
  photo?: File | null
}

export type ProfileSettingsProps = {
  profile: Profile
  onSaveProfile?: (changes: ProfileChanges) => void | Promise<void>
  onChangePassword?: (current: string, next: string) => void | Promise<void>
  // Timezone options; defaults to a short list of common zones. The current
  // value is always added if it isn't listed.
  timezones?: string[]
  className?: string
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
  timezones = DEFAULT_TIMEZONES,
  className,
}: ProfileSettingsProps) {
  return (
    <section
      className={`flex w-full flex-col gap-6 rounded-3xl border border-border bg-surface p-4 sm:p-6 ${className ?? ""}`}
    >
      <header>
        <h2 className="text-2xl font-extrabold text-foreground">Profile</h2>
        <p className="text-sm text-muted-foreground">How you appear to your household.</p>
      </header>

      <ProfileForm profile={profile} onSave={onSaveProfile} timezones={timezones} />

      {onChangePassword ? (
        <>
          <hr className="border-border" />
          <PasswordForm onChange={onChangePassword} />
        </>
      ) : null}
    </section>
  )
}

function ProfileForm({
  profile,
  onSave,
  timezones,
}: {
  profile: Profile
  onSave?: ProfileSettingsProps["onSaveProfile"]
  timezones: string[]
}) {
  const [name, setName] = useState(profile.name)
  const [email, setEmail] = useState(profile.email)
  const [timezone, setTimezone] = useState(profile.timezone)
  const [photo, setPhoto] = useState<File | null | undefined>(undefined)
  const status = useSubmitStatus()

  const dirty =
    name !== profile.name ||
    email !== profile.email ||
    timezone !== profile.timezone ||
    photo !== undefined
  const nameError = name.trim() ? undefined : "Enter your name."
  const emailError = /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : "Enter a valid email."
  const readOnly = !onSave

  async function submit(event: FormEvent) {
    event.preventDefault()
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
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <PhotoPicker
        name={name || profile.name}
        currentUrl={profile.photoUrl}
        value={photo}
        onChange={readOnly ? undefined : setPhoto}
      />
      <Field
        label="Full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoComplete="name"
        disabled={readOnly}
        error={status.touched ? nameError : undefined}
      />
      <Field
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        disabled={readOnly}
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
      />
    </form>
  )
}

function PhotoPicker({
  name,
  currentUrl,
  value,
  onChange,
}: {
  name: string
  currentUrl?: string
  value: File | null | undefined
  onChange?: (file: File | null | undefined) => void
}) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const preview = useObjectUrl(value ?? null)
  const src = value === null ? undefined : (preview ?? currentUrl)

  return (
    <div className="flex items-center gap-4">
      <Avatar name={name} src={src} />
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-foreground">Profile photo</span>
        {onChange ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="white" size="sm" onClick={() => inputRef.current?.click()}>
              <Camera className="size-4" />
              {src ? "Change photo" : "Upload photo"}
            </Button>
            {src ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChange(currentUrl ? null : undefined)}
              >
                Remove
              </Button>
            ) : null}
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) onChange(file)
                e.target.value = ""
              }}
            />
          </div>
        ) : null}
        <span className="text-xs text-muted-foreground">JPG or PNG, square works best.</span>
      </div>
    </div>
  )
}

// One sized frame for both states, so the photo and the initials fallback are
// always the same circle.
function Avatar({ name, src }: { name: string; src?: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-soft text-3xl font-extrabold text-soft-foreground"
    >
      {src ? <img src={src} alt="" className="size-full object-cover" /> : initials(name)}
    </span>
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
  const id = useId()
  const zones = timezones.includes(value) ? timezones : [value, ...timezones]
  const options: SelectOption[] = zones.map((zone) => ({
    value: zone,
    label: zone.replaceAll("_", " "),
    note: utcOffset(zone),
  }))
  return (
    <div className="flex flex-col gap-2">
      {/* Select's trigger carries the id, so the label points at it. */}
      <label htmlFor={id} className="font-sans text-sm font-medium text-foreground">
        Timezone
      </label>
      <Select
        id={id}
        value={value}
        onValueChange={onChange}
        options={options}
        disabled={disabled}
      />
      <p className="text-sm text-muted-foreground">Used for expiry reminders and meal plans.</p>
    </div>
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

  async function submit(event: FormEvent) {
    event.preventDefault()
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
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <h3 className="text-lg font-bold text-foreground">Password</h3>
      <PasswordField
        label="Current password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        autoComplete="current-password"
      />
      <PasswordField
        label="New password"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        autoComplete="new-password"
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        error={status.touched ? nextError : undefined}
      />
      <PasswordField
        label="Confirm new password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        autoComplete="new-password"
        error={status.touched ? confirmError : undefined}
      />
      <StatusAndSubmit
        status={status}
        success="Password updated."
        label="Update password"
        disabled={!current || !next || !confirm}
      />
    </form>
  )
}

function StatusAndSubmit({
  status,
  success,
  label,
  disabled,
}: {
  status: SubmitStatus
  success: string
  label: ReactNode
  disabled?: boolean
}) {
  return (
    <div className="flex flex-col gap-3">
      {status.error ? <Alert message={status.error} /> : null}
      {status.saved ? <Alert variant="success" message={success} /> : null}
      <div className="flex justify-end">
        <Button type="submit" loading={status.pending} disabled={disabled}>
          {label}
        </Button>
      </div>
    </div>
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

function useObjectUrl(file: File | null): string | undefined {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!file) {
      setUrl(undefined)
      return
    }
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  return url
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? "?"
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : ""
  return (first + last).toUpperCase()
}

function utcOffset(zone: string): string | undefined {
  try {
    return new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "shortOffset" })
      .formatToParts(new Date())
      .find((part) => part.type === "timeZoneName")?.value
  } catch {
    return undefined
  }
}
