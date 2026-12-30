export interface OrderedEntity {
  id: string;
  display_order: number;
}

/**
 * Clamps a requested 1-based position into [1, maxPosition].
 * When `requested` is missing or invalid, defaults to `maxPosition` (append at end).
 */
export function clampOrderPosition(
  requested: number | null | undefined,
  maxPosition: number
): number {
  const safeMax = Math.max(1, Math.floor(maxPosition));
  if (
    requested === null ||
    requested === undefined ||
    !Number.isFinite(requested)
  ) {
    return safeMax;
  }
  const intVal = Math.floor(requested);
  if (intVal < 1) return 1;
  if (intVal > safeMax) return safeMax;
  return intVal;
}

/**
 * Inserts a new item at `requestedOrder` (1-based) and shifts subsequent items
 * down so every item has a unique sequential `display_order` (1..N).
 */
export function applyInsertOrder<T extends OrderedEntity>(
  existingItems: readonly T[],
  newItem: T,
  requestedOrder?: number | null
): T[] {
  const sorted = [...existingItems]
    .filter((item) => item.id !== newItem.id)
    .sort((a, b) => a.display_order - b.display_order);

  const targetPos = clampOrderPosition(requestedOrder, sorted.length + 1);
  const next = [
    ...sorted.slice(0, targetPos - 1),
    newItem,
    ...sorted.slice(targetPos - 1),
  ];

  return next.map((item, idx) => ({
    ...item,
    display_order: idx + 1,
  }));
}

/**
 * Moves an existing item to `requestedOrder` (1-based) within the same scope,
 * shifting intermediate items up or down so no gaps or duplicates remain.
 */
export function applyMoveOrder<T extends OrderedEntity>(
  existingItems: readonly T[],
  updatedItem: T,
  requestedOrder?: number | null
): T[] {
  const remaining = [...existingItems]
    .filter((item) => item.id !== updatedItem.id)
    .sort((a, b) => a.display_order - b.display_order);

  const targetPos = clampOrderPosition(requestedOrder, remaining.length + 1);
  const next = [
    ...remaining.slice(0, targetPos - 1),
    updatedItem,
    ...remaining.slice(targetPos - 1),
  ];

  return next.map((item, idx) => ({
    ...item,
    display_order: idx + 1,
  }));
}

/**
 * Removes `deletedId` and decrements subsequent items so sequential ordering
 * (1..N) is preserved without gaps.
 */
export function applyDeleteOrder<T extends OrderedEntity>(
  existingItems: readonly T[],
  deletedId: string
): T[] {
  return [...existingItems]
    .filter((item) => item.id !== deletedId)
    .sort((a, b) => a.display_order - b.display_order)
    .map((item, idx) => ({
      ...item,
      display_order: idx + 1,
    }));
}

/**
 * Applies insert/update/delete ordering only within items matching `inScope`,
 * leaving items in other scopes untouched.
 */
export function applyScopedOrderMutation<T extends OrderedEntity>(
  allItems: readonly T[],
  inScope: (item: T) => boolean,
  mutation:
    | { type: "upsert"; item: T; requestedOrder?: number | null }
    | { type: "delete"; id: string }
): T[] {
  const scoped: T[] = [];
  const untouched: T[] = [];

  for (const item of allItems) {
    if (mutation.type === "upsert" && item.id === mutation.item.id) {
      // Exclude old version from both buckets; it will be placed into `scoped` if inScope.
      continue;
    }
    if (inScope(item)) {
      scoped.push(item);
    } else {
      untouched.push(item);
    }
  }

  let updatedScoped: T[];
  if (mutation.type === "delete") {
    updatedScoped = applyDeleteOrder(scoped, mutation.id);
  } else {
    const existsInScope = allItems.some(
      (i) => i.id === mutation.item.id && inScope(i)
    );
    updatedScoped = existsInScope
      ? applyMoveOrder(
          scoped,
          mutation.item,
          mutation.requestedOrder ?? mutation.item.display_order
        )
      : applyInsertOrder(
          scoped,
          mutation.item,
          mutation.requestedOrder ?? mutation.item.display_order
        );
  }

  return [...untouched, ...updatedScoped].sort(
    (a, b) => a.display_order - b.display_order
  );
}
