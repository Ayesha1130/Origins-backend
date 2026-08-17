import { randomUUID } from 'crypto';
import { AppError } from '../../common/errors/AppError';
import { logger } from '../../config/logger';
import { supabase } from '../../supabase/client';
import { ListCustomersQuery, UploadProductImageDto } from './admin.dto';
import { adminAuditLogRepository, dashboardMetricsRepository, ordersRepository, usersRepository } from '../../repositories';
import { AUDIT_ACTIONS } from '../../common/constants/business.constants';

export const adminService = {
  async listCustomers(query: ListCustomersQuery) {
    const { items, count } = await usersRepository.listCustomers(query);

    return {
      items: items.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.full_name,
        loyaltyPoints: u.loyalty_points,
        loyaltyTier: u.loyalty_tier,
        isActive: u.is_active,
        createdAt: u.created_at,
      })),
      total: count,
      page: query.page,
      perPage: query.perPage,
      totalPages: Math.max(1, Math.ceil(count / query.perPage)),
    };
  },

  async getCustomerOrders(customerId: string) {
    return ordersRepository.listForCustomer(customerId);
  },

  async setCustomerActive(customerId: string, isActive: boolean, adminUserId: string) {
    const updated = await usersRepository.setActive(customerId, isActive);
    if (!updated) throw AppError.notFound('Customer not found');

    await adminAuditLogRepository.record({
      admin_user_id: adminUserId,
      action: isActive ? AUDIT_ACTIONS.CUSTOMER_REACTIVATED : AUDIT_ACTIONS.CUSTOMER_DEACTIVATED,
      entity_type: 'user',
      entity_id: customerId,
    });
  },

  async getDashboardMetrics() {
    const raw = await dashboardMetricsRepository.fetchAll();

    const revenue30dTotal = raw.revenue30dRows.reduce((sum, o) => sum + Number(o.total), 0);

    return {
      ordersToday: raw.ordersTodayCount,
      revenueLast30Days: Math.round(revenue30dTotal * 100) / 100,
      pendingOrders: raw.pendingOrdersCount,
      lowStockVariants: raw.lowStockVariantsCount,
      totalCustomers: raw.totalCustomersCount,
    };
  },

  /**
   * Uploads a product/variant photo to the `product-images` Storage bucket
   * (see migrations/0005_product_images_bucket.sql) and returns its public
   * URL — ready to paste straight into a variant's imageUrls (VariantSubTable
   * already accepts arbitrary https URLs via createVariantSchema/
   * updateVariantSchema, so no change was needed on that side of the contract).
   */
  async uploadProductImage(dto: UploadProductImageDto): Promise<{ url: string }> {
    const extension = dto.contentType.split('/')[1];
    const buffer = Buffer.from(dto.dataBase64, 'base64');

    if (buffer.length === 0) {
      throw AppError.badRequest('Uploaded file is empty', 'EMPTY_FILE');
    }
    if (buffer.length > 8 * 1024 * 1024) {
      throw AppError.badRequest('Image must be 8MB or smaller', 'FILE_TOO_LARGE');
    }

    const safeName = dto.filename.replace(/[^a-zA-Z0-9.\-_]/g, '_').slice(0, 100);
    const path = `variants/${randomUUID()}-${safeName}.${extension}`;

    const { error } = await supabase.storage.from('product-images').upload(path, buffer, {
      contentType: dto.contentType,
      upsert: false,
    });
    if (error) {
      logger.error(
        { storageMessage: error.message, path },
        '[DB ERROR] Failed to upload product image',
      );
      throw AppError.internal('Failed to upload product image');
    }

    const { data } = supabase.storage.from('product-images').getPublicUrl(path);
    return { url: data.publicUrl };
  },
};
