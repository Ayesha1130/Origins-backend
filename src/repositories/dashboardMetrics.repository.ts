import { supabase } from '../supabase/client';
import { LOW_STOCK_THRESHOLD } from '../common/constants/business.constants';

export interface RawDashboardMetrics {
  ordersTodayCount: number;
  revenue30dRows: { total: number }[];
  pendingOrdersCount: number;
  lowStockVariantsCount: number;
  totalCustomersCount: number;
}

export const dashboardMetricsRepository = {
  async fetchAll(): Promise<RawDashboardMetrics> {
    const startOfToday = new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
    const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const [ordersToday, revenue30d, pendingOrders, lowStock, totalCustomers] = await Promise.all([
      supabase.from('orders').select('id', { count: 'exact', head: true }).gte('created_at', startOfToday),
      supabase.from('orders').select('total').gte('created_at', last30Days).neq('status', 'cancelled'),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase
        .from('product_variants')
        .select('id', { count: 'exact', head: true })
        .lte('stock_quantity', LOW_STOCK_THRESHOLD)
        .gt('stock_quantity', 0),
      supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'customer'),
    ]);

    return {
      ordersTodayCount: ordersToday.count ?? 0,
      revenue30dRows: (revenue30d.data ?? []) as { total: number }[],
      pendingOrdersCount: pendingOrders.count ?? 0,
      lowStockVariantsCount: lowStock.count ?? 0,
      totalCustomersCount: totalCustomers.count ?? 0,
    };
  },
};
