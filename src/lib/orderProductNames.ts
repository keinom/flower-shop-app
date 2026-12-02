/** Common names reviewed against recent orders. Presets never set quantity or price. */
export const ORDER_PRODUCT_NAME_PRESETS = [
  "御祝アレンジ",
  "御祝鉢植",
  "御祝盛花",
  "御供アレンジ",
  "御供枕花",
  "御供盛花",
] as const;

export function getMissingProductNameError(names: readonly string[]): string | null {
  if (names.length === 0) return "商品名を1つ以上選択または入力してください";
  const index = names.findIndex(name => !name.trim());
  return index === -1 ? null : `商品 ${index + 1} の商品名を選択または入力してください`;
}
