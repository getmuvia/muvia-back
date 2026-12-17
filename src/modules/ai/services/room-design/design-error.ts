export class DesignError extends Error {
  constructor(
    readonly reason:
      | 'ROOM_SPACE'
      | 'ROOM_LOCKED'
      | 'ROOM_STOCK'
      | 'ROOM_BUDGET',
    detail: string,
  ) {
    super(detail);
  }
}
