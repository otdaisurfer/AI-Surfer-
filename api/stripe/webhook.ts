import Stripe from "stripe";
import { buffer } from "micro";
import { createClient } from "@supabase/supabase-js";

export const config = {
  api: { bodyParser: false },
};

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
});

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req, res) {
  const sig = req.headers["stripe-signature"];
  const buf = await buffer(req);

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      buf,
      sig!,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    return res.status(400).send("Webhook Error");
  }

  // 🧠 1. DEDUPE GUARD (CRITICAL)
  const { data: existingEvent, error: lookupError } = await supabase
    .from("stripe_events")
    .select("stripe_event_id")
    .eq("stripe_event_id", event.id)
    .maybeSingle();

  if (lookupError) return res.status(500).send("Webhook state unavailable");
  if (existingEvent) {
    return res.json({ received: true, deduped: true });
  }

  // 💳 2. MAIN LOGIC
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session: any = event.data.object;

    const email =
      session.customer_details?.email || session.customer_email;

    const tier = session.metadata?.tier;

    const subscriptionId = session.subscription;
    const customerId = session.customer;

    if (session.status !== "complete" || session.payment_status !== "paid" || session.mode !== "subscription" ||
        !email || !tier || !subscriptionId || !customerId ||
        !["bronze", "wave", "tsunami", "enterprise"].includes(tier)) {
      return res.json({ ok: true });
    }

    const expected = process.env["STRIPE_MEMBERSHIP_PRICE_" + tier.toUpperCase()];
    if (!expected) return res.status(503).send("Membership verification unavailable");
    let subscription: Stripe.Subscription;
    try { subscription = await stripe.subscriptions.retrieve(subscriptionId); }
    catch { return res.status(502).send("Membership verification unavailable"); }
    if (subscription.customer !== customerId || subscription.status !== "active" ||
        subscription.items.data.length !== 1 || subscription.items.data[0].price.id !== expected) {
      return res.status(200).json({ ok: true, ignored: true });
    }

    // 🧾 UPSERT SUBSCRIPTION (SOURCE OF TRUTH)
    const { error: subscriptionError } = await supabase.from("stripe_subscriptions").upsert(
      {
        user_email: email,
        stripe_customer_id: customerId,
        stripe_subscription_id: subscriptionId,
        status: "active",
        tier,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "stripe_subscription_id",
      }
    );

    if (subscriptionError) return res.status(500).send("Subscription update failed");
    // 👤 SYNC USER (FAST UI LAYER)
    const { error: userError } = await supabase
      .from("users")
      .update({
        tier,
        subscription_status: "active",
        updated_at: new Date().toISOString(),
      })
      .eq("email", email);
    if (userError) return res.status(500).send("User update failed");
  }

  // 💥 3. HANDLE FAILED PAYMENTS
  if (event.type === "invoice.payment_failed") {
    const invoice: any = event.data.object;

    const { error: updateError } = await supabase
      .from("stripe_subscriptions")
      .update({
        status: "past_due",
        updated_at: new Date().toISOString(),
      })
      .eq("stripe_customer_id", invoice.customer);
    if (updateError) return res.status(500).send("Payment status update failed");
  }

  // 💳 4. HANDLE CANCELLATION
  if (event.type === "customer.subscription.deleted") {
    const sub: any = event.data.object;

    const { error: updateError } = await supabase
      .from("stripe_subscriptions")
      .update({
        status: "canceled",
        updated_at: new Date().toISOString(),
      })
      .eq("stripe_subscription_id", sub.id);
    if (updateError) return res.status(500).send("Subscription cancellation update failed");
  }

  // Mark after successful idempotent fulfillment. Concurrent replay still needs transactional
  // event ordering and unique constraints verified in the private database fixture.
  const { error: eventError } = await supabase.from("stripe_events").insert({
    stripe_event_id: event.id,
    type: event.type,
  });
  if (eventError && eventError.code !== "23505") return res.status(500).send("Webhook receipt failed");
  return res.json({ received: true });
}