import { ValidationPipe } from '@nestjs/common';
import { ProductFilterDto } from './product-filter.dto';

describe('ProductFilterDto requireImage', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  const query = { type: 'query', metatype: ProductFilterDto } as const;

  it.each([
    ['true', true],
    ['false', false],
  ])('transforms the query value %s to %s', async (value, expected) => {
    await expect(
      pipe.transform({ requireImage: value }, query),
    ).resolves.toMatchObject({
      requireImage: expected,
    });
  });

  it('makes the filter optional', async () => {
    const filters = (await pipe.transform({}, query)) as ProductFilterDto;
    expect(filters.requireImage).toBeUndefined();
  });

  it.each(['', 'yes', ['true', 'false']])(
    'rejects an invalid query value %j',
    async (value) => {
      await expect(
        pipe.transform({ requireImage: value }, query),
      ).rejects.toMatchObject({
        status: 400,
      });
    },
  );
});
