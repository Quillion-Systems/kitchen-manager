import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { MEAL_PLAN_LIMITS, type MealSlotRow, slotNameProblem } from "@kitchen-manager/powersync"
import { ArrowDown, ArrowUp, ChevronLeft, Lock, Plus, Trash2 } from "lucide-react-native"
import { type ReactNode, useState } from "react"
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from "react-native"
import { Button } from "./Button"
import { Field } from "./Field"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { Input } from "./Input"

// RN mirror of apps/web/src/components/meal-slot-settings.tsx — the meals a day
// is split into: rename, reorder, add, remove. Other always comes last and can't
// be changed. The callbacks line up with addSlot, renameSlot, moveSlot and
// deleteSlot. It fills its parent and scrolls by itself.

export type MealSlotSettingsProps = {
  slots: MealSlotRow[]
  // Says that changes show for everyone.
  sharedHousehold?: boolean
  onRename: (slot: MealSlotRow, name: string) => void
  onMove: (slots: MealSlotRow[], index: number, delta: -1 | 1) => void
  onAdd: (name: string) => void
  onRemove: (slot: MealSlotRow) => void
  onBack?: () => void
  // A Toast, floated above everything else, e.g. Undo after removing.
  toast?: ReactNode
}

export function MealSlotSettings({
  slots,
  sharedHousehold = false,
  onRename,
  onMove,
  onAdd,
  onRemove,
  onBack,
  toast,
}: MealSlotSettingsProps) {
  const [name, setName] = useState("")
  const problem = name.trim() ? slotNameProblem(name, slots) : null

  function add() {
    if (!name.trim() || problem) return
    onAdd(name.trim())
    setName("")
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        {onBack ? (
          <View style={styles.back}>
            <Button variant="ghost" size="sm" onPress={onBack}>
              <ChevronLeft size={16} color={semantics.primary} />
              <Text style={styles.backText}>Meal plan</Text>
            </Button>
          </View>
        ) : null}
        <View style={styles.intro}>
          <Text accessibilityRole="header" style={styles.title}>
            Meal slots
          </Text>
          <Text style={styles.text}>
            Each day is split into these, in this order.
            {sharedHousehold ? " Changes show for everyone in your household." : ""}
          </Text>
        </View>

        <View style={styles.slots}>
          {slots.map((slot, index) => (
            <SlotRow
              key={slot.id}
              slot={slot}
              slots={slots}
              index={index}
              onRename={onRename}
              onMove={onMove}
              onRemove={onRemove}
            />
          ))}
          <View style={styles.other}>
            <Lock size={16} color={semantics.mutedForeground} />
            <Text style={styles.otherText}>
              {slots.length ? (
                <>
                  <Text style={styles.otherName}>Other</Text> always comes last. Entries from a slot
                  you remove move here.
                </>
              ) : (
                "With no slots, each day is one plain list."
              )}
            </Text>
          </View>
        </View>

        <View style={styles.add}>
          <Field
            label="New slot"
            maxLength={MEAL_PLAN_LIMITS.slotName}
            value={name}
            onChangeText={setName}
            onSubmitEditing={add}
            returnKeyType="done"
            error={problem}
            hint="For example, Packed lunch or Second breakfast"
          />
          <View style={styles.addButton}>
            <Button variant="soft" disabled={!name.trim() || !!problem} onPress={add}>
              <Plus size={16} color={semantics.softForeground} />
              <Text style={styles.addText}>Add slot</Text>
            </Button>
          </View>
        </View>
      </ScrollView>
      {toast ? (
        <View pointerEvents="box-none" style={styles.toast}>
          {toast}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  )
}

function SlotRow({
  slot,
  slots,
  index,
  onRename,
  onMove,
  onRemove,
}: { slot: MealSlotRow; index: number } & Pick<
  MealSlotSettingsProps,
  "slots" | "onRename" | "onMove" | "onRemove"
>) {
  // What's typed, until it's saved on leaving the field.
  const [draft, setDraft] = useState<string | null>(null)
  const problem = draft === null ? null : slotNameProblem(draft, slots, slot.id)
  const color = iconButtonIconColor.ghost

  function save() {
    if (draft === null || problem) return
    if (draft.trim() !== slot.name) onRename(slot, draft.trim())
    setDraft(null)
  }

  return (
    <View style={styles.slot}>
      <View style={styles.slotLine}>
        <Input
          value={draft ?? slot.name}
          invalid={!!problem}
          accessibilityLabel={`Name of ${slot.name}`}
          maxLength={MEAL_PLAN_LIMITS.slotName}
          onChangeText={setDraft}
          onBlur={save}
          returnKeyType="done"
          containerStyle={styles.slotName}
        />
        <IconButton
          variant="ghost"
          size="sm"
          accessibilityLabel={`Move ${slot.name} up`}
          disabled={index === 0}
          onPress={() => onMove(slots, index, -1)}
        >
          <ArrowUp size={20} color={color} />
        </IconButton>
        <IconButton
          variant="ghost"
          size="sm"
          accessibilityLabel={`Move ${slot.name} down`}
          disabled={index === slots.length - 1}
          onPress={() => onMove(slots, index, 1)}
        >
          <ArrowDown size={20} color={color} />
        </IconButton>
        <IconButton
          variant="ghost"
          size="sm"
          accessibilityLabel={`Remove ${slot.name}`}
          onPress={() => onRemove(slot)}
        >
          <Trash2 size={20} color={semantics.destructive} />
        </IconButton>
      </View>
      {problem ? (
        <Text accessibilityRole="alert" style={styles.problem}>
          {problem}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  add: { gap: 12 },
  addButton: { alignItems: "flex-start" },
  addText: {
    color: semantics.softForeground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  back: { alignItems: "flex-start", marginLeft: -12 },
  backText: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  intro: { gap: 4 },
  other: {
    alignItems: "center",
    borderColor: semantics.input,
    borderRadius: 24,
    borderStyle: "dashed",
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  otherName: { color: semantics.foreground, fontFamily: mobileFonts.sansBold },
  otherText: {
    color: semantics.mutedForeground,
    flex: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  problem: {
    color: semantics.destructive,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    paddingBottom: 4,
    paddingHorizontal: 12,
  },
  root: { backgroundColor: semantics.background, flex: 1 },
  // The bottom is clear of the toast.
  scroll: {
    alignSelf: "center",
    gap: 20,
    maxWidth: 672,
    padding: 16,
    paddingBottom: 96,
    width: "100%",
  },
  slot: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    gap: 4,
    padding: 8,
  },
  // The gaps leave room for each button's wider touch area.
  slotLine: { alignItems: "center", flexDirection: "row", gap: 10, paddingRight: 4 },
  slotName: { flex: 1 },
  slots: { gap: 8 },
  text: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.base,
  },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["2xl"],
    letterSpacing: fontSizes["2xl"] * -0.02,
  },
  toast: { alignItems: "center", bottom: 16, left: 12, position: "absolute", right: 12 },
})
