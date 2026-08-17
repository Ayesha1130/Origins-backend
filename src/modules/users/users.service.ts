import { AppError } from '../../common/errors/AppError';
import { CreateAddressDto, UpdateAddressDto, UpdateProfileDto } from './users.dto';
import { addressesRepository, usersRepository } from '../../repositories';
import { AddressRow, UserRow } from '../../models';

function toPublicUser(row: UserRow) {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    loyaltyPoints: row.loyalty_points,
    loyaltyTier: row.loyalty_tier,
    createdAt: row.created_at,
  };
}

function toAddress(row: AddressRow) {
  return {
    id: row.id,
    label: row.label,
    fullName: row.full_name,
    phone: row.phone,
    line1: row.line1,
    line2: row.line2,
    city: row.city,
    state: row.state,
    postalCode: row.postal_code,
    country: row.country,
    isDefault: row.is_default,
  };
}

export const usersService = {
  async getProfile(userId: string) {
    const user = await usersRepository.findById(userId);
    if (!user) throw AppError.notFound('User not found');
    return toPublicUser(user);
  },

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await usersRepository.update(userId, { full_name: dto.fullName });
    return toPublicUser(user);
  },

  async listAddresses(userId: string) {
    const addresses = await addressesRepository.listForUser(userId);
    return addresses.map(toAddress);
  },

  async createAddress(userId: string, dto: CreateAddressDto) {
    if (dto.isDefault) {
      await addressesRepository.clearDefaultForUser(userId);
    }
    const address = await addressesRepository.create({
      user_id: userId,
      label: dto.label ?? null,
      full_name: dto.fullName,
      phone: dto.phone ?? null,
      line1: dto.line1,
      line2: dto.line2 ?? null,
      city: dto.city,
      state: dto.state ?? null,
      postal_code: dto.postalCode,
      country: dto.country.toUpperCase(),
      is_default: dto.isDefault ?? false,
    });
    return toAddress(address);
  },

  async updateAddress(userId: string, addressId: string, dto: UpdateAddressDto) {
    const existing = await addressesRepository.findByIdForUser(addressId, userId);
    if (!existing) throw AppError.notFound('Address not found');

    if (dto.isDefault) {
      await addressesRepository.clearDefaultForUser(userId);
    }

    const patch: Record<string, unknown> = {};
    if (dto.label !== undefined) patch.label = dto.label;
    if (dto.fullName !== undefined) patch.full_name = dto.fullName;
    if (dto.phone !== undefined) patch.phone = dto.phone;
    if (dto.line1 !== undefined) patch.line1 = dto.line1;
    if (dto.line2 !== undefined) patch.line2 = dto.line2;
    if (dto.city !== undefined) patch.city = dto.city;
    if (dto.state !== undefined) patch.state = dto.state;
    if (dto.postalCode !== undefined) patch.postal_code = dto.postalCode;
    if (dto.country !== undefined) patch.country = dto.country.toUpperCase();
    if (dto.isDefault !== undefined) patch.is_default = dto.isDefault;

    const address = await addressesRepository.update(addressId, patch);
    return toAddress(address);
  },

  async deleteAddress(userId: string, addressId: string) {
    const existing = await addressesRepository.findByIdForUser(addressId, userId);
    if (!existing) throw AppError.notFound('Address not found');

    await addressesRepository.delete(addressId);
  },
};
