AURELIA Luxury Resorts & Retreats
=================================

Requirements
- Node.js 20.19+ or 22.12+
- npm

Install and run locally
1. Open this folder in PowerShell.
2. Run: npm install
3. Run: npm run dev
4. Open the local URL printed by Vite.

Production build
- npm run build
- npm run preview

Vercel
- Framework preset: Vite
- Build command: npm run build
- Output directory: dist
- Install command: npm install

Three.js is installed locally and bundled by Vite. The existing scene, texture,
and reveal scripts are loaded in dependency order by assets/js/bootstrap.js.
The Claude Search metadata has been removed.

Note
The booking form is a front-end enquiry demo. It validates the entered details
but does not submit them to a reservation backend.
