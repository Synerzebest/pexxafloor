import { Navbar, Footer } from "@/components";
import OrderConfirmation from "@/components/success/OrderConfirmation";

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;
  // Stripe Checkout session ids look like cs_test_… / cs_live_…
  const sessionId = session_id && /^cs_[A-Za-z0-9_]{10,255}$/.test(session_id) ? session_id : null;

  return (
    <>
      <Navbar />
      <OrderConfirmation sessionId={sessionId} />
      <Footer />
    </>
  );
}
