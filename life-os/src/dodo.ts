import { Webhook } from "standardwebhooks";
import { z } from "zod";

// Authentication boundary only. Mode and business must also be checked
// against server-side configuration before mapping a provider event.
const envelope = z.object({
  timestamp: z.iso.datetime({ offset: true }),
  business_id: z.string().min(1),
  type: z.enum(["payment.succeeded", "refund.succeeded"]),
  data: z.record(z.string(), z.unknown()),
});
export function verifyEvent(raw: Uint8Array, headers: Headers, secret: string) {
  const id = z.string().min(1).max(256).parse(headers.get("webhook-id"));
  const body = new Webhook(secret).verify(raw, {
    "webhook-id": id,
    "webhook-signature": headers.get("webhook-signature") ?? "",
    "webhook-timestamp": headers.get("webhook-timestamp") ?? "",
  });
  return { id, ...envelope.parse(body) };
}
