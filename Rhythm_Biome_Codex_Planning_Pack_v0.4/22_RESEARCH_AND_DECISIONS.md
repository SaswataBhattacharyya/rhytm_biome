# 22 — Research notes, sources and decision register

> **v0.5 refinement — 18 November 2026:** Read [29](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) for current UI/brand/motion requirements and [30](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md) for phased delivery and Claude/Codex ownership. Current local asset/reference availability and test limits are in [32](32_REVIEW_FINDINGS_AND_EVIDENCE.md); historical repository research is not a current verification. These additions supersede conflicting earlier visual, missing-input and sequence language; release safeguards remain.

[Index](00_README.md)

Research checked 18 November 2026. Sources are public engineering/provider documentation, not benchmarks of Rhythm Biome or vendor contracts. Recheck moving SDK versions, pricing, policy and provider eligibility at implementation and release. At the earlier research stage Clovia clone, owner assets and backend/vendor accounts were not supplied or inspected. Current local brand/reference availability is documented in 29/32; vendor accounts remain unconfigured. Private source reports are not app fixtures. Use reference patterns not proprietary assets/code. No vendor fees assumed or fastest provider claimed.

| Research reference | Implication |
|---|---|
| [Duolingo Android performance engineering](https://blog.duolingo.com/android-app-performance/) | defer startup work, smaller requests, disk progress, measure actual/perceived latency on low-end Android; published results are theirs, not ours |
| [Android developer Duolingo architecture case study](https://android-developers.googleblog.com/2021/08/android-app-excellence-duolingo.html) | separate feature state and views/business logic, improve modularity, reduce rendering regressions |
| [Duolingo server-driven UI](https://blog.duolingo.com/server-driven-ui/) | versioned supported component registry; retain native navigation and trusted flows |
| [Expo Hermes](https://docs.expo.dev/guides/using-hermes/) / [app size](https://docs.expo.dev/distribution/app-size/) | use Hermes and inspect actual binary size; avoid bundled media/unused libraries |
| [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) | encrypted SQLite SQLCipher requires configured custom native build; verify runtime compatibility |
| [Expo notifications](https://docs.expo.dev/push-notifications/sending-notifications/) | receipts, retry, invalid-device token management; not proof of user reading |
| [Supabase production checklist](https://supabase.com/docs/guides/deployment/going-into-prod) / [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) | least privilege, access tests, indexes, staging and load tests; RLS is not sufficient if privileged role bypasses it |
| [Razorpay payment methods](https://razorpay.com/docs/payments/payment-methods/) / [UPI](https://razorpay.com/docs/payments/payment-methods/upi/) | payment availability depends on account; UPI Intent/QR rather than deprecated Collect default |
| [Razorpay RN integration](https://razorpay.com/docs/payments/payment-gateway/react-native-integration/standard/) / [webhook verification](https://razorpay.com/docs/webhooks/validate-test/) | native integration spike, server order, signature and duplicate/out-of-order handling |
| [Cashfree hosted checkout](https://www.cashfree.com/docs/payments/online/web/redirect) | viable evaluated alternate; actual SDK and account support to test |
| [Shiprocket API](https://apidocs.shiprocket.in/) | serviceability, shipment/AWB/pickup, NDR/RTO and tracking; separate approval for collected samples |
| [Google Maps docs](https://developers.google.com/maps/documentation) / [India pricing](https://developers.google.com/maps/billing-and-pricing/pricing-india) | address search and geocoding, restricted keys and cost quotas; no assumed live GPS |
| [Meta WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview) | approved templates and webhooks; opt-in, privacy-safe message body |
| [Play payments policy](https://support.google.com/googleplay/android-developer/answer/9858738) / [health declaration](https://support.google.com/googleplay/android-developer/answer/14738291) / [health content policy](https://support.google.com/googleplay/android-developer/answer/16679511) | external checkout for physical goods/services, assess digital products separately, privacy and health declarations |
| [MeitY DPDP Rules, corrigendum and enforcement timeline](https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa?pageTitle=Digital-Personal-Data-Protection-Rules-2025%3B) / [PIB phased implementation](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190655&lang=2&reg=48) | obtain India counsel review of phased commencement and obligations; implement consent, rights, minimization, incident response and retention now |

## Decision record

| ADR | Decision / status | Tradeoff and review condition |
|---|---|---|
| 01 | User direction: Expo Android-first, Supabase, shared API, Admin Hub web-only | retain use of current stable Expo SDK compatible with native dependencies |
| 02 | Proposed: Next.js + NestJS/Fastify + Postgres worker modular monolith | simpler ops; split only after measured need, keep domain ports |
| 03 | User direction: existing brand and Clovia-inspired shopping UX, original Duolingo-like motion | owner supplies assets and clone; do not recreate brand; verify original animations |
| 04 | Proposed: typed finite server-driven components, not fully remote UI | lower compatibility/security risk; new native component requires build |
| 05 | Proposed: encrypted bounded device cache, offline drafts and logs only | protects sensitive data; sync and real native tests gate; no offline payments |
| 06 | Proposed: Razorpay initial, Cashfree candidate, COD physical eligible only | merchant fees, KYC and lab/finance policies pending; no failover on ambiguous payment |
| 07 | Proposed: Shiprocket ordinary shipments; approved specialist sample logistics | verify specimen acceptance in writing, no promise of live tracking |
| 08 | Proposed: Google Maps, Expo Push, Meta Cloud API, device calendar; alternate adapters | compare cost, region, consent, actual capability |
| 09 | User direction: ads, professional onboarding, health media hidden at launch | implement contracts/gates now; defer heavy SDK and live activation |
| 10 | Proposed: adult-first until clinical/legal age review; no minors intake by default | consent and clinical policies to confirm, no assumption age alone satisfies regulation |
| 11 | Proposed: clinical data separate from ad analytics, no PHI ad targeting or session replay | aggregate telemetry only, secure review for research data |
| 12 | Proposed: P2 voice assistant after stable manual flows | protects correctness and cost, plan voice contracts upfront |

Pending product-scientific data: actual assets, test questionnaire banks, metadata mappings, report JSON and PDFs, lab SOP and validation rules, pricing and packaging, supplement label/claims, payment settlement business details, warehouses, vendor contracts, brand copy, support and consent text. Use synthetic seeds until supplied; Codex must not make clinical/legal/business decisions silently. No production credentials in this plan.


## v0.4 repository-informed addition

ADR-13 (proposed): patterns from source audit [23](23_EXISTING_REPOSITORY_AUDIT.md), not legacy stack migration; reuse according to [24](24_CODE_REUSE_AND_REFACTORING.md). ADR-14 (owner creative direction, proposed technical implementation): isolated public immersive scene [25](25_IMMERSIVE_WEBSITE_ARCHITECTURE.md), no confirmed legacy GSAP/Three.js source; owner artwork pending. ADR-15 (proposed): R0 pre-build refinement, external read-only refs and clean Git workflow [28](28_REPOSITORY_STRUCTURE_AND_GIT_WORKFLOW.md).
