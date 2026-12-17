import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { Proposal, DesignRequest } from './design.dto';
import { arrange } from './geometry';
import { DesignError } from './design-error';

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
    if (!product)
      throw new DesignError('ROOM_STOCK', 'Unknown product ' + p.productId);
    const old = p.instanceId === null ? undefined : remaining.get(p.instanceId);
    if (p.instanceId !== null && old?.productId !== p.productId)
      throw new Error('Invalid or duplicate instance');
    if (old) {
      remaining.delete(old.instanceId);
      if (
        old.locked &&
        (old.x !== p.x || old.z !== p.z || old.rotation !== p.rotation)
      )
        throw new DesignError('ROOM_LOCKED', 'Locked furniture moved');
    }
    const count = (quantities.get(product.id) ?? 0) + 1;
    quantities.set(product.id, count);
    if (product.stock !== null && count > product.stock)
      throw new DesignError(
        'ROOM_STOCK',
        'Insufficient stock for ' + product.id,
      );
    cents += Math.round(product.price * 100);
    return { ...p, product, y: old?.y ?? 0 };
  });
  if ([...remaining.values()].some((item) => item.locked))
    throw new DesignError('ROOM_LOCKED', 'Missing locked furniture');
  const budget =
    request.budget === null
      ? plan.budget
      : Math.min(request.budget, plan.budget ?? Infinity);
  if (budget !== null && cents > Math.round(budget * 100))
    throw new DesignError(
      'ROOM_BUDGET',
      'Total ' + cents / 100 + ' exceeds ' + budget,
    );
  const layout = arrange(
    request.room,
    placements.map((p) => ({
      ...(request.existing.find((item) => item.instanceId === p.instanceId)
        ?.size ?? p.product),
      x: p.x,
      y: p.y,
      z: p.z,
      rotation: p.rotation,
    })),
    placements.map((p) =>
      request.existing.some(
        (item) => item.instanceId === p.instanceId && item.locked,
      ),
    ),
  );
  return {
    adjusted: placements.some(
      (p, i) =>
        p.x !== layout[i].x ||
        p.z !== layout[i].z ||
        p.rotation !== layout[i].rotation,
    ),
    placements: placements.map((p, i) => ({
      ...p,
      x: layout[i].x,
      z: layout[i].z,
      rotation: layout[i].rotation,
    })),
    budget,
    total: cents / 100,
    currencyCode: placements[0].product.currencyCode,
    explanation: plan.explanation,
  };
}
