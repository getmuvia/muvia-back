import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { UpdateUserDto } from './update-user.dto';

describe('Vendor social links DTO', () => {
  const first = {
    name: 'Catalog',
    url: 'https://example.com/catalog',
    icon: 'language',
  };
  const second = {
    name: 'Catalog',
    url: 'https://example.com/decor',
    icon: 'instagram',
  };
  const id = 'c0e3eefc-07a8-4906-9fb9-76c8b29ea8e9';
  const validate = (socialLinks: object[]) =>
    validateSync(
      plainToInstance(UpdateUserDto, { vendorProfile: { socialLinks } }),
      { whitelist: true, forbidNonWhitelisted: true },
    );

  it('accepts duplicate display names and links created before IDs were added', () => {
    expect(validate([first, { ...second, id }])).toHaveLength(0);
  });

  it('rejects repeated IDs and malformed UUIDs', () => {
    expect(
      validate([
        { ...first, id },
        { ...second, id },
      ]),
    ).not.toHaveLength(0);
    expect(validate([{ ...first, id: 'invalid' }])).not.toHaveLength(0);
  });
});
