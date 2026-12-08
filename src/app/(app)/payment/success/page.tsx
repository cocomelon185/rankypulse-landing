import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isCheckoutReference } from "@/lib/paid-link";
import { supabaseAdmin } from "@/lib/supabase";

export default async function PaymentStatus({ searchParams }: {
  searchParams: Promise<{ reference?: string }>;
}) {
  const { reference } = await searchParams;
  const session = await getServerSession(authOptions);
  const checkout = session?.user?.id && isCheckoutReference(reference)
    ? await supabaseAdmin.from("billing_checkouts").select("paid_at")
      .eq("id", reference).eq("user_id", session.user.id).maybeSingle()
    : null;

  return (
    <main className="mx-auto max-w-xl space-y-4 px-6 py-20">
      <h1 className="text-2xl font-semibold">Payment status</h1>
      {checkout?.data?.paid_at ? (
        <p role="status">Payment confirmed. Your access has been updated.</p>
      ) : checkout?.data ? (
        <>
          <p role="status">Waiting for payment confirmation. If you paid, refresh this page in a moment.</p>
          <a className="underline" href={`/payment/success?reference=${reference}`}>Refresh payment status</a>
        </>
      ) : (
        <p role="status">This checkout could not be verified. If you paid, contact support before trying again.</p>
      )}
      <Link className="block underline" href="/billing">Go to billing</Link>
    </main>
  );
}

