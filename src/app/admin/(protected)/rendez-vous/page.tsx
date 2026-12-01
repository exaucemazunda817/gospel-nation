import AppointmentsBoard from '@/components/admin/AppointmentsBoard';
import { listAppointments } from '@/lib/appointments-server';
import { isAdmin } from '@/lib/admin-auth';
import { isPastorsAlertConfigured } from '@/lib/email';
import { redirect } from 'next/navigation';

export default async function AdminAppointmentsPage() {
  if (!(await isAdmin())) redirect('/admin/login');
  const { upcoming, past } = await listAppointments();
  return (
    <div className="space-y-6">
      <p className="text-sm text-gn-cream/70">
        Les visiteurs réservent eux-mêmes un créneau libre : le rendez-vous est fixé aussitôt. Les pasteurs voient la
        même liste dans leur espace (/pasteurs).{' '}
        {isPastorsAlertConfigured()
          ? 'Chaque réservation est envoyée à la boîte commune des pasteurs.'
          : "Alerte par e-mail aux pasteurs : pas encore active (Resend et PASTORS_NOTIFY_EMAIL à configurer)."}
      </p>
      <AppointmentsBoard upcoming={upcoming} past={past} apiBase="/api/admin/rendez-vous" legacyAdminActions />
    </div>
  );
}
