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

export function validateSpace(room: Space, boxes: Box[]) {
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
  for (const [i, box] of boxes.entries()) {
    if (
      Math.abs(box.x) + radius(box, 1, 0) > room.width / 2 + epsilon ||
      Math.abs(box.z) + radius(box, 0, 1) > room.depth / 2 + epsilon ||
      box.y < 0 ||
      box.y + box.height > room.height + epsilon
    ) {
      throw new Error(`Placement ${i} outside room`);
    }
    if (doors.some((door) => overlaps(door, box)))
      throw new Error(`Placement ${i} blocks door`);
    for (let j = 0; j < i; j++) {
      if (overlaps(box, boxes[j]))
        throw new Error(`Placements ${i} and ${j} intersect`);
    }
  }
}
