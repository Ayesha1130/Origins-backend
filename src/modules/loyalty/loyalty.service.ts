import { AppError } from '../../common/errors/AppError';
import { ordersRepository, usersRepository } from '../../repositories';
import { LOYALTY_TIERS } from '../../common/constants/business.constants';

function tierForPoints(points: number) {
  return LOYALTY_TIERS.find((t) => points >= t.minPoints)?.name ?? 'bronze';
}

export const loyaltyService = {
  async getSummary(userId: string) {
    const user = await usersRepository.findById(userId);
    if (!user) throw AppError.notFound('User not found');

    const currentTier = tierForPoints(user.loyalty_points);
    const nextTier = LOYALTY_TIERS.filter((t) => t.minPoints > user.loyalty_points).sort((a, b) => a.minPoints - b.minPoints)[0];

    // Keep the persisted tier in sync if points have crossed a threshold since last write.
    if (currentTier !== user.loyalty_tier) {
      await usersRepository.updateLoyaltyTier(userId, currentTier);
    }

    return {
      points: user.loyalty_points,
      tier: currentTier,
      nextTier: nextTier ? { name: nextTier.name, pointsNeeded: nextTier.minPoints - user.loyalty_points } : null,
    };
  },

  async getHistory(userId: string) {
    const rows = await ordersRepository.listLoyaltyHistoryForUser(userId);

    return rows.map((row) => ({
      orderId: row.id,
      orderNumber: row.order_number,
      pointsEarned: row.loyalty_points_awarded,
      earnedAt: row.created_at,
    }));
  },
};
