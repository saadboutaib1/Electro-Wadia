import { z } from 'zod'
import { isValidMoroccanPhone } from '@/lib/phone'

/**
 * Input validation shared by the forms (client) and the demo backend.
 * The Supabase backend re-validates everything in SQL — client checks are
 * for user experience only, never for trust.
 */

export const LIMITS = {
  name: 80,
  address: 300,
  notes: 500,
  device: 120,
  brandModel: 120,
  description: 1500,
  maxCartLines: 30,
} as const

const trimmed = (max: number) => z.string().trim().max(max)

export const checkoutInputSchema = z
  .object({
    idempotencyKey: z.string().uuid(),
    source: z.enum(['website', 'whatsapp']),
    customerName: trimmed(LIMITS.name).min(2),
    customerPhone: z.string().refine(isValidMoroccanPhone),
    deliveryMethod: z.enum(['home_delivery', 'store_pickup']),
    deliveryZoneId: z.string().min(1).nullable(),
    address: trimmed(LIMITS.address).nullable(),
    notes: trimmed(LIMITS.notes).nullable(),
    paymentMethod: z.enum(['cash_on_delivery', 'pay_in_store']),
    locale: z.enum(['fr', 'ar']),
    items: z
      .array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(100) }))
      .min(1)
      .max(LIMITS.maxCartLines),
    website: z.string().max(0).optional(),
  })
  .refine(
    (v) =>
      v.deliveryMethod === 'store_pickup' || (!!v.deliveryZoneId && !!v.address && v.address.length >= 5),
    {
      message: 'address',
    },
  )

export const serviceRequestInputSchema = z.object({
  idempotencyKey: z.string().uuid(),
  kind: z.enum(['repair', 'installation', 'electrical']),
  serviceId: z.string().nullable(),
  customerName: trimmed(LIMITS.name).min(2),
  customerPhone: z.string().refine(isValidMoroccanPhone),
  deviceType: trimmed(LIMITS.device).min(2),
  brandModel: trimmed(LIMITS.brandModel).nullable(),
  description: trimmed(LIMITS.description).min(10),
  channel: z.enum(['website', 'whatsapp']),
  locale: z.enum(['fr', 'ar']),
  website: z.string().max(0).optional(),
})

/** Safe external/internal link for admin-editable CTAs (no javascript: URLs). */
export const safeHref = z
  .string()
  .trim()
  .max(500)
  .refine((v) => /^(\/(?!\/)|https:\/\/|http:\/\/|mailto:|tel:)/i.test(v), 'url')

export const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^https:\/\//i.test(v), 'url')
