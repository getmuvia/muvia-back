import { validateSpace } from './geometry';

const room = { width: 4, depth: 4, height: 3, openings: [] };
const chair = { width: 1, depth: 1, height: 1, x: 0, y: 0, z: 0, rotation: 0 };

describe('Room design validation', () => {
  it('allows touching surfaces but rejects rotated intersections', () => {
    const adjacent = { ...chair, x: 1 };
    expect(() => validateSpace(room, [chair, adjacent])).not.toThrow();
    expect(() =>
      validateSpace(room, [chair, { ...adjacent, rotation: 45 }]),
    ).toThrow(/intersect/);
    expect(() =>
      validateSpace(room, [chair, { ...chair, y: 1 }]),
    ).not.toThrow();
  });

  it.each([{ x: 1.5, rotation: 45 }, { z: -1.6 }, { y: 2.1 }, { y: -1 }])(
    'rejects an out-of-room placement %p',
    (change) => {
      expect(() => validateSpace(room, [{ ...chair, ...change }])).toThrow(
        /outside/,
      );
    },
  );

  it.each([
    ['back', -1.5, -1.5],
    ['front', 1.5, 1.5],
    ['left', -1.5, 1.5],
    ['right', 1.5, -1.5],
  ] as const)('reserves clearance inside the %s wall', (wall, x, z) => {
    const door = {
      kind: 'door',
      wall,
      width: 1,
      height: 2,
      sill: 0,
      offset: 0,
    };
    const space = { ...room, openings: [door] };
    expect(() => validateSpace(space, [{ ...chair, x, z }])).toThrow(/door/);
    expect(() => validateSpace(space, [chair])).not.toThrow();
  });
});
