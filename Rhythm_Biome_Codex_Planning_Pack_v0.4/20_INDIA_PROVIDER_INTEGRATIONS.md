# 20 — India-first provider integration decisions and operational flows

[Index](00_README.md) · [Adapters](17_API_CONTRACT_AND_PLUGIN_ARCHITECTURE.md) · [Research](22_RESEARCH_AND_DECISIONS.md)

Recommendations, not contracted vendors. No fees or capabilities assumed guaranteed. Obtain merchant KYC, quotes, production access, approved product categories, data processing terms, sandbox credentials and real-device certification before launch. Each integration behind typed port and versioned config.

## Selection matrix

| Service | Recommended initial option | Alternative / gate |
|---|---|---|
| Payment | Razorpay Standard Checkout, RN native plugin + website hosted checkout | Cashfree hosted checkout; compare fees, settlements, refunds, success by method and Expo compatibility using sandbox and contractual quotes |
| COD | Internal payment method + courier collection/remittance | gateway COD features if independently verified; pincode, SKU, amount and RTO risk configurable |
| Product/unused-kit courier | Shiprocket aggregator pilot | direct Delhivery/other approved carrier adapter after due diligence |
| Collected biological sample | separately contracted lab-approved transport | never assume ordinary parcel reverse logistics accepts specimens; written specimen classification, packaging, temperature, pickup/custody and turnaround approval |
| Address & map | Google Maps Platform Android/web + Places/Geocoding | Mappls evaluation for India; manual address always supported; check licensing/cost/retention |
| Push | Expo Push Service + FCM | direct FCM adapter if needed; app notifications primary |
| WhatsApp | Meta Cloud API directly, opt-in utility templates | approved BSP if support/operations justify; check template category and pricing |
| Calendar | device calendar export / web .ics | Google OAuth incremental scope later; no full calendar scope just for reminders |
| Auth | Supabase Auth for Google and email/password. Email codes for password recovery via custom SMTP. | Configure the sending domain and test recovery delivery. Phone and carrier SMS authentication stay disabled. |
| AI & speech | server-side model/speech adapter, typed tool calls | select provider on structured output, regional language accuracy, retention/DPA, cost/latency, data transfer; no sensitive payload by default |
| Lab / LIMS | manual structured import + review before live integration | vendor-specific port once lab contract/schema known; barcode and sample matching safety |
| Storage/hosting | managed Supabase + regional Node container + worker + Next.js web and CDN | verify backups/restores including storage; India region availability/latency and regulatory contractual review |

## Payments and checkout in India

Razorpay documents card, UPI, netbanking, wallet and other methods; actual networks/methods depend on account and integration eligibility. Launch: UPI intent on Android (installed apps such as Google Pay/PhonePe/BHIM if available); provider QR on desktop web as supported; card Visa, Mastercard, RuPay (others if enabled); netbanking and wallets if enabled. RuPay credit card on UPI depends on issuer/merchant/provider support. EMI/pay later deliberately off initially. UPI Collect manual VPA entry is not a default: provider documents deprecation from 28 February 2026 with limited exemptions. Follow current documented channel-specific intent/QR flow and avoid designing around exemptions. Never collect UPI PIN, CVV, card number, OTP, or banking credentials; hosted/native gateway handles entry and authentication. Assess PCI obligations with gateway/finance. Do not invent fixed pricing or MDR; compare signed offers inclusive of GST/fees, refund/dispute policies, settlement cadence, COD remittance and operational support.

```mermaid
sequenceDiagram
 participant C as Mobile/Web
 participant B as API
 participant D as Supabase
 participant G as Gateway
 C->>B: Quote cart/address/coupon
 B->>D: Read prices, eligibility, stock
 B-->>C: Expiring quote + eligible methods
 C->>B: Confirm order (idempotency key)
 B->>D: Reserve stock/coupon, pending order
 C->>B: Create payment session
 B->>G: Create provider order (server amount)
 G-->>B: Provider reference
 B-->>C: Checkout config (public key only)
 C->>G: UPI/card hosted or native checkout
 G-->>C: Return callback (not proof)
 G->>B: Signed webhook
 B->>G: Verify/fetch payment if needed
 B->>D: Atomic confirmation + outbox
 C->>B: Refresh order status
 B-->>C: Confirmed / pending / failed
```

Server verifies signature and raw body, order/payment refs, amount/currency, actual captured/success state; dedupe webhook ID and provider payment reference; handle out-of-order, webhook delayed/duplicate, app killed during UPI redirect, abandoned or expired session. Return callback triggers server verification, never sets paid itself. Reconcile pending attempts before retry (new attempt only after prior resolved); if duplicate capture refund excess via audited flow. Reserve stock/coupon with expiry, valid late payment may require compensation/refund if inventory unavailable. On capture, create test instances/assign pinned forms and fulfill orders idempotently. Payment status distinct from fulfillment and test status. Gift discounts and coupon allocations in [05](05_PRICING_DISCOUNTS_AND_COUPONS.md) authoritative. Refund server-only; preserve allocations on partial refund, taxes/credit note reviewed; don't notify successful until confirmed. Reconciliation daily gross, fees, taxes, net, chargebacks, refunds, settlements; mismatch queue. Merchant settlement destination maintained in provider's verified portal, local masked version reference only.

### COD

COD is not online gateway capture. Default enable only eligible physical products after pincode/amount/carrier checks; test service/package prepaid-only until explicit finance/lab policy. Mixed cart with prohibited component prepaid-only initially (avoid confusing split payment). Confirm order with `payment_state=cod_due`, reserve stock and mark accepted, carrier collect at delivery; `cod_collected` only with verified collection, `cod_remitted` separately following reconciliation. If delivered without collection evidence open exception. Failed delivery/RTO releases stock only after physical QC and appropriate coupon policy; no false online refund. COD cancellation/rejection, fee policy, high-value threshold, manual verification and return remittance control configured admin-side. Never accept an offline cash payment claim as proof.

Play Billing: physical products/physical services not paid through Play Billing under policy; assess test/report bundle's primary nature with Play review; future separately sold digital features, subscriptions and in-app ad purchases require separate billing policy assessment. Advertiser billing web-only initially. Use gateway RN plugin in Expo custom development build; Expo Go is not sufficient for arbitrary native SDKs. Validate Android UPI app switch/back, activity recreation, cold return, no app installed, card authentication, QR/web and callback deep links on real devices. Prefer documented hosted checkout/custom browser fallback if native SDK incompatible, not custom card forms.

## Logistics, maps and specimen chain of custody

Product fulfillment: serviceability pincode, weight/dimensions, warehouse mapping, create shipment, assign AWB, label/manifest, pickup, tracking events, NDR/RTO, delivery and COD remittance. Each shipment has order item allocations. Outbound kits have separate kit IDs, activation check, expiry and lot. Return sample uses separate qualified provider, pickup and transport evidence, accession/QC rejection, recollect process; courier delivered ≠ lab accession. Use verified actual scan time and source. MapPin with lat/lng and evidence type (`scan`,`live`,`none`), age/accuracy, explicit status. Source city if only city verified; no fabricated route or moving icon. Timeline accessible without map. Maps API keys restricted by Android package/signature, web referrer and server identity/IP; no unrestricted keys. Debounce autocomplete, session token, fetch minimal fields, request location permission only on user's tap, confirm map pin and full address, manual pincode fallback. Respect map provider storage/attribution terms. Shipment updates webhook/poll with dedupe, never override lab state with courier status.

### Proof of delivery for outbound kits and products

- **When courier-managed delivery is selected**, use the carrier's tracking events and proof of delivery where available. Confirm what the actual account or aggregator integration exposes before relying on a delivery scan, signature or code as proof. Normalize shipment status and record the source, evidence type and provider reference where supplied. Handle duplicate and out-of-order updates, and route disputed deliveries and missing evidence to support. Customers see tracking and a way to report a delivery problem.
- **Use a carrier's own stronger handover option when justified.** Some couriers already offer OTP. Delhivery One documents an option that applies to all prepaid shipments when enabled. Confirm fees, scope and whether the option is available through the selected integration before switching it on. Prefer selective coverage for higher-risk shipments where supported. Compare fees and reattempts with losses, replacements and dispute volume before paying for blanket coverage. [Delhivery One communication options](https://help.delhivery.com/docs/communication)
- **Require a handover OTP when the assigned agent uses Rhythm Biome's delivery workflow.** The customer shares the shipment code after receiving the parcel and the assigned agent enters it in their restricted delivery view before completion. This applies to kits and products handled through our workflow, whether the agent is in-house or from a partner using that workflow. Verify the code server-side, make it short-lived and single-use, limit attempts and record the outcome without logging plaintext codes. A missing code or offline agent goes to a missed-delivery or support path. Record any authorized manual exception separately from code-verified delivery. Defer implementation, provider selection and whether the code is shown in Your Orders or sent via WhatsApp until logistics is decided.
- Keep handover proof separate from login and password recovery, COD settlement, kit activation and return-sample chain of custody. An outbound delivery code confirms receipt of that parcel only.

## Password recovery code delivery

Use the Supabase password recovery template with `{{ .Token }}` and authenticated SMTP for the Rhythm Biome domain. Request recovery with `resetPasswordForEmail`, verify the emailed code for the recovery purpose, and use the resulting session to set a new password. Verify this sequence with the pinned client in staging. Use rate limits and a resend cooldown. Keep codes, passwords and recovery tokens out of application records, URLs, analytics and logs. [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates) · [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

WhatsApp is available for independently approved support or notification use. Revisit OTP delivery only when a specific workflow needs it. Cellular SMS remains out of scope.

## Notifications and calendar

Push registration per installation, send generic deep link, token receipt processing and disable invalid tokens. Local reminders for offline routine where appropriate, reconcile scheduling with server to avoid duplicate; date/timezone changes, Android permission and battery restrictions. Do not guarantee exact alarm time. Server events: order confirmed, shipped, sample received, report ready, log reminder; dedupe by user/event/channel/scheduled date, quiet hours, consent and opt-out. WhatsApp business onboarding, approved utility template, opt-in evidence, generic message no test type/health details, secure app link requiring auth; delivery callbacks normalized, fallback only with consent. Device Add to Calendar uses minimal permissions or system event UI, neutral title, preview, external ID mapping and update/delete semantics; web ICS export no OAuth needed. Calendar OAuth later scoped, encrypted token ref, disconnect, revoked access; user can remove event independent of app.

## AI assistant

Text + microphone only with explicit permission and visible recording, typed manual fallback. Prefer transcription then typed proposed action from allowlisted schema; assistant never executes arbitrary URL/SQL/code. Server validates actor, current state, exact product/test/version and user confirmation. Checkout opens native screen; no AI payment capture. Questionnaire reads only assigned version; review transcript and answer, saves draft with idempotency, final submit after user confirmation; daily log preview, no invented answers. Report explanations cite released section evidence, separate educational text from clinical interpretation, no diagnosis/treatment prescription; urgent red-flag guidance to appropriate care, do not claim emergency monitoring. Minimize sent fields; no audio retention by default, no model training on sensitive data absent explicit approved terms/consent; legal/DPA review and feature gate. Benchmark speech for English/Hindi and languages approved by product; fallback manual. Cost caps and circuit breaker, disable assistant without blocking core app.

## Provider onboarding checklist

Create sandbox and prod accounts separately; owner/admin roles, test keys; confirm merchant category, fee/tax/settlement terms, forbidden goods and specimen policy; rotate, restrict and store keys separately; verify callbacks using provider docs, stable refs, retry and reconciliation; run sandbox fixtures then small controlled live tests approved by finance/lab; sign off incident runbook, support SLA and privacy retention. Record provider capability/version in Admin Hub, never secrets in Codex prompt or ZIP. No live integration has been tested.


## v0.4 repository-informed addition

Sol Rasa uses Stripe/Sendcloud with overseas defaults; neither supersedes the proposed India-first Razorpay/Shiprocket and specimen carrier approval. Adopt operation recovery/reconciliation pattern, not geographic assumptions, in [24](24_CODE_REUSE_AND_REFACTORING.md).
