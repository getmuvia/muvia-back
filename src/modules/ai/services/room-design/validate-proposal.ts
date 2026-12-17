import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { Proposal, DesignRequest } from './design.dto';
import { validateSpace } from './geometry';

export interface Candidate {
  id: string;
  title: string;
  price: number;
  currencyCode: string;
  stock: number | null;
  width: number;
  height: number;
  depth: number;
}

export function validateProposal(
  raw: unknown,
  request: DesignRequest,
  catalog: Candidate[],
) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('Expected an object');
  const plan = plainToInstance(Proposal, raw);
  if (
    validateSync(plan, { whitelist: true, forbidNonWhitelisted: true }).length
  )
    throw new Error('Invalid proposal schema');
  const remaining = new Map(
    request.existing.map((item) => [item.instanceId, item]),
  );
  const quantities = new Map<string, number>();
  let cents = 0;
  const placements = plan.placements.map((p) => {
    const product = catalog.find((item) => item.id === p.productId);
    if (!product) throw new Error('Unknown product ' + p.productId);
    const old = p.instanceId === null ? undefined : remaining.get(p.instanceId);
    if (p.instanceId !== null && old?.productId !== p.productId)
      throw new Error('Invalid or duplicate instance');
    if (old) {
      remaining.delete(old.instanceId);
      if (
        old.locked &&
        (old.x !== p.x || old.z !== p.z || old.rotation !== p.rotation)
      )
        throw new Error('Locked furniture moved');
    }
    const count = (quantities.get(product.id) ?? 0) + 1;
    quantities.set(product.id, count);
    if (product.stock !== null && count > product.stock)
      throw new Error('Insufficient stock for ' + product.id);
    cents += Math.round(product.price * 100);
    return { ...p, product, y: old?.y ?? 0 };
  });
  if ([...remaining.values()].some((item) => item.locked))
    throw new Error('Missing locked furniture');
  const budget =
    request.budget === null
      ? plan.budget
      : Math.min(request.budget, plan.budget ?? Infinity);
  if (budget !== null && cents > Math.round(budget * 100))
    throw new Error('Total ' + cents / 100 + ' exceeds ' + budget);
  validateSpace(
    request.room,
    placements.map((p) => ({
      ...(request.existing.find((item) => item.instanceId === p.instanceId)
        ?.size ?? p.product),
      x: p.x,
      y: p.y,
      z: p.z,
      rotation: p.rotation,
    })),
  );
  return {
    placements,
    budget,
    total: cents / 100,
    currencyCode: placements[0].product.currencyCode,
    explanation: plan.explanation,
  };
}
