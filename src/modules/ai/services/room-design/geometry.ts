import { DesignError } from './design-error';

export interface Box {
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  rotation: number;
}

interface Space {
  width: number;
  depth: number;
  height: number;
  openings: {
    kind: string;
    wall: string;
    offset: number;
    width: number;
    height: number;
    sill: number;
  }[];
}

const epsilon = 1e-6;

function axes(box: Box) {
  const angle = (box.rotation * Math.PI) / 180;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [
    { x: c, z: -s },
    { x: s, z: c },
  ];
}

function radius(box: Box, x: number, z: number) {
  const [u, v] = axes(box);
  return (
    (box.width * Math.abs(x * u.x + z * u.z) +
      box.depth * Math.abs(x * v.x + z * v.z)) /
    2
  );
}

function overlaps(a: Box, b: Box) {
  if (a.y >= b.y + b.height - epsilon || b.y >= a.y + a.height - epsilon)
    return false;
  return [...axes(a), ...axes(b)].every(
    ({ x, z }) =>
      Math.abs((a.x - b.x) * x + (a.z - b.z) * z) <
      radius(a, x, z) + radius(b, x, z) - epsilon,
  );
}

function doorBoxes(room: Space) {
  const doors = room.openings
    .filter((o) => o.kind === 'door')
    .map((o) => {
      const side = o.wall === 'left' || o.wall === 'right';
      const sign = o.wall === 'back' || o.wall === 'left' ? 1 : -1;
      const half = o.width / 2;
      return {
        x: sign * (half - room.width / 2 + (side ? 0 : o.offset)),
        z:
          sign *
          (half -
            room.depth / 2 +
            (side ? room.depth - o.width - o.offset : 0)),
        width: o.width,
        depth: o.width,
        height: o.height,
        y: o.sill,
        rotation: 0,
      };
    });
  return doors;
}

export function validateSpace(room: Space, boxes: Box[]) {
  const doors = doorBoxes(room);
  for (const [i, box] of boxes.entries()) {
    if (
      Math.abs(box.x) + radius(box, 1, 0) > room.width / 2 + epsilon ||
      Math.abs(box.z) + radius(box, 0, 1) > room.depth / 2 + epsilon ||
      box.y < 0 ||
      box.y + box.height > room.height + epsilon
    ) {
      throw new DesignError('ROOM_SPACE', `Placement ${i} outside room`);
    }
    if (doors.some((door) => overlaps(door, box)))
      throw new DesignError('ROOM_SPACE', `Placement ${i} blocks door`);
    for (let j = 0; j < i; j++) {
      if (overlaps(box, boxes[j]))
        throw new DesignError(
          'ROOM_SPACE',
          `Placements ${i} and ${j} intersect`,
        );
    }
  }
}

// Prefer the proposed pose, then the nearest valid point on a bounded grid.
function relocate(room: Space, box: Box, obstacles: Box[]) {
  let best: Box | undefined;
  let score = Infinity;
  for (const turn of [0, 90]) {
    const candidate = { ...box, rotation: (box.rotation + turn) % 360 };
    const x = room.width / 2 - radius(candidate, 1, 0);
    const z = room.depth / 2 - radius(candidate, 0, 1);
    if (x < 0 || z < 0) continue;
    const nx = Math.max(1, Math.min(48, Math.ceil(x * 20)));
    const nz = Math.max(1, Math.min(48, Math.ceil(z * 20)));
    const clamp = (n: number, max: number) => Math.min(max, Math.max(-max, n));
    for (let i = -1; i <= nx; i++) {
      candidate.x = i < 0 ? clamp(box.x, x) : x * ((2 * i) / nx - 1);
      for (let j = -1; j <= nz; j++) {
        candidate.z = j < 0 ? clamp(box.z, z) : z * ((2 * j) / nz - 1);
        const cost =
          (candidate.x - box.x) ** 2 +
          (candidate.z - box.z) ** 2 +
          (turn ? 0.09 : 0);
        if (
          cost >= score ||
          obstacles.some((other) => overlaps(candidate, other))
        )
          continue;
        if (cost === 0) return candidate;
        score = cost;
        best = { ...candidate };
      }
    }
  }
  return best;
}

export function arrange(room: Space, boxes: Box[], locked: boolean[]) {
  const obstacles = doorBoxes(room);
  const order = boxes
    .map((box, index) => ({ box, index }))
    .sort(
      (a, b) =>
        Number(locked[b.index]) - Number(locked[a.index]) ||
        b.box.width * b.box.depth - a.box.width * a.box.depth,
    );
  const result = boxes.slice();
  for (const { box, index } of order) {
    const placement = locked[index] ? box : relocate(room, box, obstacles);
    if (!placement)
      throw new DesignError(
        'ROOM_SPACE',
        'No free space for placement ' + index,
      );
    obstacles.push(placement);
    result[index] = placement;
  }
  validateSpace(room, result);
  return result;
}
