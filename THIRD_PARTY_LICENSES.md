# Third-Party Licenses and Attributions

Clipy incorporates patterns, design references, and assets inspired by or derived from the following projects. Their respective licenses and attribution terms remain with their original authors.

## Referenced Repositories

- **Kuku** (`https://github.com/Reinhart-py/kuku.git`)
  - Author: Reinhart
  - Usage: Reference for landing page motion techniques (particles, marquee, kinetic transitions, staggered scroll reveals).

- **Jules-final** (`https://github.com/Reinhart-py/Jules-final.git`)
  - Author: Reinhart
  - Usage: Backend architecture pattern using Node 22 built-in `node:sqlite` in WAL mode, Server-Sent Events (SSE) live progress streaming, `Ctrl+K` navigation palette, and clean workspace dashboard design.

- **Key** (`https://github.com/Reinhart-py/key.git`)
  - License: MIT
  - Usage: Catalog-driven discovery (`AGENTS.md`, `CATALOG.json`), webhook HMAC-SHA256 signature verification pattern (`messaging/whatsapp/configs/webhook-verifier.ts`), Stripe and Razorpay payment signature checks (`commerce/payment-gateways/examples/webhook-verification.ts`, used in `server/gateways.js`), and Heroicons reference.

- **Appsmith** (`https://github.com/appsmithorg/appsmith.git`)
  - License: Apache License 2.0
  - Usage: Design reference for clean application layout, workspace switching, navigation, and table UX. No Appsmith runtime code was copied directly.

- **Baileys** (`https://github.com/WhiskeySockets/Baileys.git`)
  - License: MIT
  - Usage: Architectural reference for the optional modular WhatsApp adapter (`server/integrations/whatsapp.js`). Not installed as a required runtime dependency for core video clipping.

- **Coloured Icons** (`https://github.com/dheereshag/coloured-icons.git`)
  - Author: Dheeresh Agarwal
  - License: MIT
  - Usage: Coloured social media SVG icons copied into `public/icons/social/`.

## Key Runtime Packages

- **React / React DOM / React Router**: MIT
- **Vite**: MIT
- **Express**: MIT
- **Multer**: MIT
- **Archiver**: MIT
- **Nodemailer**: MIT-0
- **qrcode-generator**: MIT
- **Framer Motion**: MIT
- **Lenis**: MIT
- **Lucide React**: ISC

## Fonts

- **Urbanist** (`@fontsource-variable/urbanist`): SIL Open Font License 1.1
- **Poppins** (`@fontsource/poppins`): SIL Open Font License 1.1
