import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import {
  MEAL_PLAN_LIMITS,
  type MealSlotRow,
  putBefore,
  slotNameProblem,
} from "@kitchen-manager/powersync"
import { ChevronLeft, Lock, Plus, Trash2 } from "lucide-react-native"
import { Fragment, type ReactNode, useEffect, useState } from "react"
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from "react-native"
import { Button } from "./Button"
import { DragArea, DragGrip, DragRow, DropGap, DropZone, useDragArea } from "./DragArea"
import { Field } from "./Field"
import { IconButton } from "./IconButton"
import { Input } from "./Input"
import { usePhone } from "./layout"
import { useEaseRows } from "./motion"
import { ToastArea } from "./ToastArea"

// RN mirror of apps/web/src/components/meal-slot-settings.tsx — the meals a day
// is split into: rename, drag to reorder, add, remove. Other always comes
// last and can't be changed. The callbacks line up with addSlot, renameSlot,
// placeSlot and deleteSlot. It fills its parent and scrolls by itself.

export type MealSlotSettingsProps = {
  slots: MealSlotRow[]
  // Says that changes show for everyone.
  sharedHousehold?: boolean
  onRename: (slot: MealSlotRow, name: string) => void
  // Moves a slot in front of another one, or to the end when `before` is null.
  onMove: (slot: MealSlotRow, before: string | null) => void
  onAdd: (name: string) => void
  onRemove: (slot: MealSlotRow) => void
  onBack?: () => void
  // A Toast, floated above everything else, e.g. Undo after removing. Give it a
  // `key` that changes with each message.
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

  // Once dropped, it stays where it landed until the saved slots come back.
  const [placed, setPlaced] = useState<{ id: string; before: string | null } | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: new slots are what end it.
  useEffect(() => setPlaced(null), [slots])
  const { drag, scroll, host } = useDragArea(({ id, before }) => {
    const slot = slots.find((s) => s.id === id)
    if (!slot || putBefore(slots, id, before).every((s, i) => s === slots[i])) return
    setPlaced({ id, before })
    onMove(slot, before)
  })
  const shown = placed ? putBefore(slots, placed.id, placed.before) : slots
  useEaseRows(
    shown.map((slot) => slot.id),
    placed?.id,
  )
  const gap = drag ? <DropGap height={drag.height} style={styles.gap} /> : null

  function add() {
    if (!name.trim() || problem) return
    onAdd(name.trim())
    setName("")
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <DragArea
        host={host}
        style={styles.root}
        renderGhost={(id) => {
          const slot = slots.find((s) => s.id === id)
          return slot ? (
            <SlotRow
              slot={slot}
              slots={slots}
              onRename={onRename}
              onStep={() => {}}
              onRemove={onRemove}
            />
          ) : null
        }}
      >
        <ScrollView
          {...scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}
        >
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
            <DropZone id={ZONE} style={styles.slots}>
              {shown.map((slot, index) => (
                <Fragment key={slot.id}>
                  {drag?.before === slot.id ? gap : null}
                  <DragRow id={slot.id} zone={ZONE} hold={false}>
                    <SlotRow
                      slot={slot}
                      slots={shown}
                      onRename={onRename}
                      onStep={(delta) => {
                        if (!shown[index + delta]) return
                        onMove(slot, shown[delta === -1 ? index - 1 : index + 2]?.id ?? null)
                      }}
                      onRemove={onRemove}
                    />
                  </DragRow>
                </Fragment>
              ))}
              {drag && drag.before === null ? gap : null}
            </DropZone>
            <View style={styles.other}>
              <Lock size={16} color={semantics.mutedForeground} />
              <Text style={styles.otherText}>
                {slots.length ? (
                  <>
                    <Text style={styles.otherName}>Other</Text> always comes last. Entries from a
                    slot you remove move here.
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
        <ToastArea>{toast}</ToastArea>
      </DragArea>
    </KeyboardAvoidingView>
  )
}

// Everything lands in the one list.
const ZONE = "slots"

function SlotRow({
  slot,
  slots,
  onRename,
  onStep,
  onRemove,
}: {
  slot: MealSlotRow
  slots: MealSlotRow[]
  onStep: (delta: -1 | 1) => void
} & Pick<MealSlotSettingsProps, "onRename" | "onRemove">) {
  const phone = usePhone()
  const grip = <DragGrip id={slot.id} name={slot.name} onMove={onStep} />
  // What's typed, until it's saved on leaving the field.
  const [draft, setDraft] = useState<string | null>(null)
  const problem = draft === null ? null : slotNameProblem(draft, slots, slot.id)

  function save() {
    if (draft === null || problem) return
    if (draft.trim() !== slot.name) onRename(slot, draft.trim())
    setDraft(null)
  }

  return (
    <View style={styles.slot}>
      <View style={styles.slotLine}>
        {phone ? null : grip}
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
          accessibilityLabel={`Remove ${slot.name}`}
          onPress={() => onRemove(slot)}
        >
          <Trash2 size={20} color={semantics.destructive} />
        </IconButton>
        {phone ? grip : null}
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
  gap: { borderRadius: 24 },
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
})
