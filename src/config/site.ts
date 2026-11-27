/**
 * Public site settings. Everything here ends up in the public bundle — never put
 * secrets, supplier data or pricing settings in this file.
 */
export const site = {
  name: 'Gulf Lab Diamonds',
  nameAr: 'غلف لاب دايموندز',
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://qizhangumich.github.io/diamond').replace(/\/$/, ''),
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? '/diamond',
  /** International format, digits only, e.g. 971501234567. Empty → WhatsApp asks the visitor to pick a chat. */
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '').replace(/\D/g, ''),
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '',
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
  /** The anon key is designed to be public; Row Level Security protects all data. */
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
  countries: ['AE', 'SA', 'QA', 'KW', 'BH', 'OM'] as const,
}

export const hasBackend = Boolean(site.supabaseUrl && site.supabaseAnonKey)
