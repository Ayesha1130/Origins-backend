import { supabase } from '../supabase/client';
import { CheckoutSessionInsert, CheckoutSessionRow, CheckoutSessionUpdate } from '../models';
import { assertNoError, unwrapNullable, unwrapRequired } from './base.repository';

const TABLE = 'checkout_sessions';

export const checkoutSessionsRepository = {
  async create(insert: CheckoutSessionInsert): Promise<Pick<CheckoutSessionRow, 'id'>> {
    const result = await supabase.from(TABLE).insert(insert).select('id').single();
    return unwrapRequired(result as any, 'Failed to persist checkout session');
  },

  async findByPaymentIntentId(paymentIntentId: string): Promise<CheckoutSessionRow | null> {
    const result = await supabase.from(TABLE).select('*').eq('stripe_payment_intent_id', paymentIntentId).maybeSingle();
    return unwrapNullable(result as any, 'Failed to load checkout session');
  },

  async update(id: string, patch: CheckoutSessionUpdate): Promise<void> {
    const result = await supabase.from(TABLE).update(patch).eq('id', id);
    assertNoError(result as any, 'Failed to update checkout session');
  },

  async updateByPaymentIntentId(paymentIntentId: string, patch: CheckoutSessionUpdate): Promise<void> {
    const result = await supabase.from(TABLE).update(patch).eq('stripe_payment_intent_id', paymentIntentId);
    assertNoError(result as any, 'Failed to update checkout session');
  },
};

/** Wraps the `fn_complete_checkout` Postgres RPC (see supabase/migrations/0002_checkout_function.sql). */
export const checkoutRpcRepository = {
  async completeCheckout(params: {
    p_cart_id: string;
    p_user_id: string | null;
    p_order_number: string;
    p_shipping_address_id: string | null;
    p_shipping_address_snapshot: Record<string, unknown> | null;
    p_shipping_method: string | null;
    p_shipping_cost: number;
    p_tax: number;
    p_stripe_payment_intent_id: string;
    p_contact_email: string | null;
    p_loyalty_points_per_unit: number;
  }): Promise<string> {
    const result = await supabase.rpc('fn_complete_checkout', params);
    return unwrapRequired(result as any, 'Failed to finalize order');
  },
};
