import type { Metadata } from 'next'
import { AdminApp } from '@/components/admin/AdminApp'

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false, nocache: true },
}

// The admin shell is static and contains no data. Everything is loaded after sign-in
// and is protected by Supabase Auth + Row Level Security on the server side.
export default function AdminPage() {
  return <AdminApp />
}
