# Asset Sources & Licensing Report — EMAD CODER (v3 Visual Overhaul)

> All assets are stored locally inside `apps/web/public/images/` so the deployed website never relies on fragile external CDN hotlinks. Every asset can be replaced from `/admin`.

## 1. Official Game Promotional Artwork (Editorial / Portfolio Fan Showcase)
Used strictly in the personal *Off The Clock / Gaming Sanctuary* section to represent Emad's verified favorite games. All trademarks and artwork belong to their respective publishers. Replaceable at any time via `/admin`.

| Game | Local Files | Original Source (Steam Store CDN) | Rights Holder / Notice |
| :--- | :--- | :--- | :--- |
| Marvel's Spider-Man 2 | `images/gaming/spiderman2-cover.jpg`, `spiderman2-hero.jpg` | Steam App ID `2651280` (`library_600x900_2x.jpg`, `library_hero.jpg`) | Sony Interactive Entertainment / Insomniac Games / Marvel |
| Pragmata | `images/gaming/pragmata-cover.jpg`, `pragmata-hero.jpg` | Steam App ID `3357650` (`header.jpg`, `page_bg_raw.jpg`) | Capcom Co., Ltd. |
| God of War (2018) | `images/gaming/godofwar-cover.jpg`, `godofwar-hero.jpg` | Steam App ID `1593500` (`library_600x900_2x.jpg`, `library_hero.jpg`) | Sony Interactive Entertainment / Santa Monica Studio |
| Resident Evil 4 (Series) | `images/gaming/residentevil-cover.jpg`, `residentevil-hero.jpg` | Steam App ID `2050650` (`library_600x900_2x.jpg`, `library_hero.jpg`) | Capcom Co., Ltd. |

## 2. Real Live Project Screenshots (Owner's Own Projects)
Captured directly from Emad's own live public deployments at `1440×900` via Chrome DevTools.

| Project | Local File | Live Source URL | Owner |
| :--- | :--- | :--- | :--- |
| SmartServicesBot | `images/projects/smartservicesbot.png` | https://smartservicesbot.pages.dev/ | Emad Coder (`emadcode`) |
| Noor Al-Quran | `images/projects/noor-al-quran.png` | https://emadcode.github.io/noor-al-quran/ | Emad Coder (`emadcode`) |
| DeepVision | `images/projects/deep-vision.png` | https://emadcode.github.io/DeepVision/ | Emad Coder (`emadcode`) |
| LaRose.js | Component schematic (`LaRoseLibraryVisual.tsx`) | https://github.com/emadcode/LaRose.js | Emad Coder (`emadcode`) — `larose.vercel.app` excluded after live verification showed a mismatched site |

## 3. Verified Free Editorial Photography (Unsplash License)
High-resolution hardware & gaming photography licensed under the **Unsplash License** (free for commercial and non-commercial use without attribution required; credited here for transparency).

| Asset | Local File | Original Source | Purpose |
| :--- | :--- | :--- | :--- |
| Custom PC Workstation | `images/studio-workstation.jpg` | Unsplash (`photo-1587202372775-e229f172b9d7`) | Personal Identity & Hardware Chapter (`02 / 07`) |
| Gaming Controller & Setup | `images/gaming-setup.jpg` | Unsplash (`photo-1592156668899-2cc871c9ac2d`) | Gaming Lounge Banner (`/gaming`) |
| Hardware Circuit Architecture | `images/hardware-circuit.jpg` | Unsplash (`photo-1518770660439-4636190af475`) | Silicon & Diagnostics Chapter (`03 / 07`) |

## 4. Licensed 3D Models, Procedural Shaders & Owner Avatar
- **Real Profile Picture (`images/emad-github-avatar.jpg`):** Retrieved directly from Emad's public GitHub profile (`https://avatars.githubusercontent.com/u/165240908?v=4`). Owner-owned likeness, unaltered (awaiting optional higher-res owner-attached portrait).
- **Interactive 3D Spider-Man Hero Model (`models/spider-hero.glb`):**
  - Title: *Spider-man (Spider-man: No Way Home)* (Integrated Suit)
  - Author: **Spiderware** (Sketchfab: `https://sketchfab.com/3d-models/spider-man-spider-man-no-way-home-2cb11e591cc44357bffc6e23931a78e2`)
  - Source mirror: `https://github.com/victor-kiss/spider-man-3DUI`
  - License: **CC-BY-4.0** (`https://creativecommons.org/licenses/by/4.0/`)
  - Note: Attribution provided here and in the portfolio credits. No official Marvel affiliation is claimed. Replaceable via `/admin` `.glb` upload.
- **Other Procedural 3D & Schematics:** `SiliconCoreScene`, `HeroRigScene`, `LaptopDiagnosticScene`, `PCBuilderScene`, `AvatarPlaceholderScene`, `GameCase3D`, `GamingRoomScene`, and `SmartCashArchitectureVisual` are 100% original code written for this repository.
