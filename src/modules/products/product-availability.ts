import { BadRequestException } from '@nestjs/common';
import { ProductAvailabilityMode } from './enums/product-availability.enum';

export const MAX_PRODUCT_LEAD_TIME_DAYS = 180;
export const MAX_STORED_PRODUCT_LEAD_TIME_DAYS = 2_147_483_647;

export interface ProductAvailability {
  availabilityMode: ProductAvailabilityMode;
  leadTimeMinDays: number | null;
  leadTimeMaxDays: number | null;
  acceptsCustomDimensions: boolean;
}

/** Normalize a listing with its stored production range. */
export function readStoredProductAvailability(
  stored: Partial<ProductAvailability>,
): ProductAvailability {
  return resolveProductAvailability(stored, stored);
}

/** Validate the effective state, including values retained by a partial update. */
export function resolveProductAvailability(
  changes: Partial<ProductAvailability>,
  current?: Partial<ProductAvailability>,
): ProductAvailability {
  if (
    (changes.availabilityMode !== undefined &&
      !Object.values(ProductAvailabilityMode).includes(
        changes.availabilityMode,
      )) ||
    (changes.acceptsCustomDimensions !== undefined &&
      typeof changes.acceptsCustomDimensions !== 'boolean')
  ) {
    throw new BadRequestException('Invalid product availability');
  }
  const availabilityMode =
    changes.availabilityMode ??
    current?.availabilityMode ??
    ProductAvailabilityMode.IN_STOCK;
  const acceptsCustomDimensions =
    changes.acceptsCustomDimensions ??
    current?.acceptsCustomDimensions ??
    false;
  if (availabilityMode === ProductAvailabilityMode.IN_STOCK) {
    return {
      availabilityMode,
      acceptsCustomDimensions,
      leadTimeMinDays: null,
      leadTimeMaxDays: null,
    };
  }
  const leadTimeMinDays =
    changes.leadTimeMinDays !== undefined
      ? changes.leadTimeMinDays
      : current?.leadTimeMinDays;
  const leadTimeMaxDays =
    changes.leadTimeMaxDays !== undefined
      ? changes.leadTimeMaxDays
      : current?.leadTimeMaxDays;
  if (
    !isPositiveDayCount(leadTimeMinDays) ||
    !isPositiveDayCount(leadTimeMaxDays) ||
    leadTimeMinDays > leadTimeMaxDays
  ) {
    throw new BadRequestException(
      'Made-to-order products require a positive whole-day production range with minimum <= maximum',
    );
  }
  const keepsStoredRange =
    current?.availabilityMode === ProductAvailabilityMode.MADE_TO_ORDER &&
    current.leadTimeMinDays === leadTimeMinDays &&
    current.leadTimeMaxDays === leadTimeMaxDays;
  if (!keepsStoredRange && leadTimeMaxDays > MAX_PRODUCT_LEAD_TIME_DAYS) {
    throw new BadRequestException(
      `Production lead time must be at most ${MAX_PRODUCT_LEAD_TIME_DAYS} days`,
    );
  }
  return {
    availabilityMode,
    acceptsCustomDimensions,
    leadTimeMinDays,
    leadTimeMaxDays,
  };
}

function isPositiveDayCount(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= MAX_STORED_PRODUCT_LEAD_TIME_DAYS
  );
}
