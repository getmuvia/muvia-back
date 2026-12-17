export const ROOM_DESIGNER = Symbol('ROOM_DESIGNER');

export interface DesignContext {
  instruction: string;
  room: object;
  existing: readonly object[];
  catalog: readonly object[];
  budget?: number;
  correction?: { previous: unknown; error: string };
}

export interface RoomDesigner {
  propose(context: DesignContext): Promise<unknown>;
}
