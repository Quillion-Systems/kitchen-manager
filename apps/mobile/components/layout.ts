import { useWindowDimensions } from "react-native"

// The widths the layouts change at, the same as the web's `md` and `lg`.
export const PHONE_WIDTH = 768
export const WIDE_LAYOUT_WIDTH = 1024

export const usePhone = () => useWindowDimensions().width < PHONE_WIDTH
