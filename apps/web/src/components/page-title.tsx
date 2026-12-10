// Uniform Manrope title helper used by auth/status pages. Accepts `prefix` and
// `italic` (kept as a prop name for caller compatibility) and renders them as
// a single uniform text run inheriting the parent heading's font, size, weight,
// and color.
export function PageTitle({ prefix, italic }: { prefix: string; italic: string }) {
  return (
    <>
      {prefix} {italic}
    </>
  )
}
