import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { Image, StyleSheet, Text, type TextStyle, View, type ViewStyle } from "react-native"
import { Badge, type BadgeVariant } from "./Badge"

export type AvatarSize = "sm" | "md" | "lg" | "xl"
export type AvatarTone = "primary" | "soft" | "sage" | "muted" | "accent"

export type AvatarProps = {
  size?: AvatarSize
  tone?: AvatarTone
  name?: string
  initials?: string
  src?: string
  alt?: string
  badgeCount?: number
  testID?: string
}

export function getInitials(name?: string, fallback = "?"): string {
  if (!name) return fallback
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]
  if (!first) return fallback
  if (parts.length === 1) return first.slice(0, 2).toUpperCase()
  const last = parts[parts.length - 1] ?? ""
  return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase()
}

export function Avatar({
  size = "md",
  tone = "primary",
  name,
  initials,
  src,
  alt = "",
  badgeCount,
  testID,
}: AvatarProps) {
  const label = initials ?? getInitials(name)
  const dimension = sizeDimensions[size]
  const accessibleName = alt || name

  return (
    <View
      testID={testID}
      // Initials alone read as gibberish to a screen reader; expose the
      // person's name instead when we have one (web does the same via `alt`).
      accessible={Boolean(accessibleName)}
      accessibilityRole={accessibleName ? "image" : undefined}
      accessibilityLabel={accessibleName || undefined}
      style={[
        styles.base,
        { borderRadius: dimension / 2, height: dimension, width: dimension },
        toneStyles[tone].container,
      ]}
    >
      {src ? (
        <Image
          source={{ uri: src }}
          style={{ borderRadius: dimension / 2, height: dimension, width: dimension }}
        />
      ) : (
        <Text style={[styles.label, { fontSize: sizeFontSizes[size] }, toneStyles[tone].label]}>
          {label}
        </Text>
      )}
      {typeof badgeCount === "number" && badgeCount > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badgeCount}</Text>
        </View>
      ) : null}
    </View>
  )
}

export type AvatarGroupItem = {
  id: string
  name?: string
  initials?: string
  src?: string
  tone?: AvatarTone
}

export type AvatarGroupProps = {
  items: ReadonlyArray<AvatarGroupItem>
  max?: number
  size?: AvatarSize
}

const overflowFontSizes: Record<AvatarSize, number> = {
  sm: fontSizes["2xs"],
  md: fontSizes.xs,
  lg: fontSizes.sm,
  xl: fontSizes.base,
}

export function AvatarGroup({ items, max = 3, size = "md" }: AvatarGroupProps) {
  const visible = items.slice(0, max)
  const overflow = items.length - visible.length
  const dimension = sizeDimensions[size]

  return (
    <View style={styles.group}>
      {visible.map((item, idx) => (
        // RN has no `ring` utility; a surface-coloured padded wrapper gives
        // the same cut-out look where avatars overlap.
        <View key={item.id} style={[styles.ring, idx > 0 && styles.overlap]}>
          <Avatar
            name={item.name}
            initials={item.initials}
            src={item.src}
            tone={item.tone ?? (idx % 2 === 0 ? "sage" : "primary")}
            size={size}
          />
        </View>
      ))}
      {overflow > 0 ? (
        <View style={[styles.ring, styles.overlap]}>
          <View
            accessibilityLabel={`${overflow} more`}
            style={[
              styles.overflow,
              { borderRadius: dimension / 2, height: dimension, width: dimension },
            ]}
          >
            <Text style={[styles.overflowText, { fontSize: overflowFontSizes[size] }]}>
              +{overflow}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  )
}

export type HouseholdMember = {
  id: string
  name: string
  initials?: string
  role: string
  statusLabel: string
  statusTone?: BadgeVariant
  avatarTone?: AvatarTone
}

export type HouseholdRosterProps = {
  members: ReadonlyArray<HouseholdMember>
  eyebrow?: string
}

export function HouseholdRoster({
  members,
  eyebrow = "Household · Shared pantry & cookbook",
}: HouseholdRosterProps) {
  return (
    <View style={styles.roster}>
      <Text style={styles.rosterEyebrow}>{eyebrow}</Text>
      <View accessibilityRole="list">
        {members.map((member, idx) => (
          <View key={member.id} style={[styles.rosterRow, idx > 0 && styles.rosterRowDivider]}>
            <Avatar
              name={member.name}
              initials={member.initials}
              tone={member.avatarTone ?? "primary"}
              size="md"
            />
            <View style={styles.rosterText}>
              <Text numberOfLines={1} style={styles.rosterName}>
                {member.name}
              </Text>
              <Text numberOfLines={1} style={styles.rosterRole}>
                {member.role}
              </Text>
            </View>
            <Badge variant={member.statusTone ?? "success"}>{member.statusLabel}</Badge>
          </View>
        ))}
      </View>
    </View>
  )
}

const sizeDimensions: Record<AvatarSize, number> = { sm: 32, md: 40, lg: 48, xl: 64 }

const sizeFontSizes: Record<AvatarSize, number> = {
  sm: fontSizes.xs,
  md: fontSizes.sm,
  lg: fontSizes.base,
  xl: fontSizes.md,
}

const toneStyles: Record<AvatarTone, { container: ViewStyle; label: TextStyle }> = {
  primary: {
    container: { backgroundColor: semantics.primary },
    label: { color: semantics.accent },
  },
  soft: {
    container: { backgroundColor: semantics.soft },
    label: { color: semantics.softForeground },
  },
  sage: {
    container: { backgroundColor: primitives.forest[400] },
    label: { color: semantics.foreground },
  },
  muted: {
    container: { backgroundColor: semantics.muted },
    label: { color: semantics.primary },
  },
  accent: {
    container: { backgroundColor: semantics.accent },
    label: { color: semantics.accentForeground },
  },
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    backgroundColor: semantics.accent,
    borderColor: semantics.surface,
    borderRadius: 999,
    borderWidth: 2,
    height: 20,
    justifyContent: "center",
    minWidth: 20,
    paddingHorizontal: 4,
    position: "absolute",
    right: -4,
    top: -2,
  },
  badgeText: {
    color: semantics.accentForeground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["2xs"],
    fontVariant: ["tabular-nums"],
  },
  base: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  group: { alignItems: "center", flexDirection: "row" },
  label: { fontFamily: mobileFonts.sansBold },
  overflow: {
    alignItems: "center",
    backgroundColor: semantics.muted,
    justifyContent: "center",
  },
  overflowText: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansBold,
    fontVariant: ["tabular-nums"],
  },
  overlap: { marginLeft: -8 },
  ring: {
    backgroundColor: semantics.surface,
    borderRadius: 999,
    padding: 2,
  },
  roster: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    width: "100%",
  },
  rosterEyebrow: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    letterSpacing: fontSizes.xs * 0.06,
    marginBottom: 12,
    textTransform: "uppercase",
  },
  rosterName: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  rosterRole: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  rosterRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 60,
    paddingVertical: 12,
  },
  rosterRowDivider: {
    borderTopColor: semantics.muted,
    borderTopWidth: 1,
  },
  rosterText: { flex: 1, minWidth: 0 },
})
