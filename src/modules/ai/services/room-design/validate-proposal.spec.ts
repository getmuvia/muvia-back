import 'reflect-metadata';
import { validateProposal } from './validate-proposal';
const product = {
  id: '347a4a0f-b6d9-4b52-90bf-1cf709fba8d0',
  price: 19.99,
  stock: 2,
  currencyCode: 'BOB',
  title: 'Chair',
  width: 1,
  depth: 1,
  height: 1,
};
const locked = {
  instanceId: 'a',
  productId: product.id,
  x: -1,
  z: 0,
  rotation: 0,
};
const request = {
  room: { width: 4, height: 3, depth: 4, openings: [] },
  marketCode: 'BO',
  instruction: 'office',
  budget: 39.98,
  existing: [{ ...locked, y: 0, size: product, locked: true }],
};
const next = { ...locked, instanceId: null, x: 1 };
const plan = {
  explanation: 'Office',
  budget: null,
  placements: [locked, next],
};
describe('Design constraints', () => {
  it('charges existing locked units and new copies at listing prices', () => {
    expect(validateProposal(plan, request, [product]).total).toBe(39.98);
    expect(() =>
      validateProposal(plan, { ...request, budget: 39.97 }, [product]),
    ).toThrow(/exceeds/);
    expect(() =>
      validateProposal(plan, request, [{ ...product, stock: 1 }]),
    ).toThrow(/stock/);
  });
  it('repairs an overlap without moving the locked unit', () => {
    const result = validateProposal(
      { ...plan, placements: [locked, { ...next, x: -1 }] },
      request,
      [product],
    );
    expect(result.adjusted).toBe(true);
    expect(result.placements[0].x).toBe(-1);
    expect(result.placements[1]).not.toMatchObject({ x: -1, z: 0 });
  });
  it.each([
    { placements: [next] },
    { placements: [locked, locked] },
    { placements: [{ ...locked, x: 0 }] },
    { placements: [locked, { ...next, instanceId: 'unknown' }] },
    { price: 1 },
    { budget: 10 },
    {
      placements: [
        { ...next, productId: '11111111-1111-4111-8111-111111111111' },
      ],
    },
  ])('rejects %j', (change) => {
    expect(() =>
      validateProposal({ ...plan, ...change }, request, [product]),
    ).toThrow();
  });
});
