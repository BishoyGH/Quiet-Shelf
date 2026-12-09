# Before launch
- [ ] Confirm whether Egypt's Article 183 licence applies
- [ ] Choose CC0 or CC BY for translations and update footer + LICENSE-TRANSLATIONS.md
- [ ] Every story revised in a fresh session against the English original (Jekyll and Hyde: done 2026-12-08, see `docs/revision-jekyll-and-hyde.md`; Dorian Gray: done 2026-12-08, see `docs/revision-dorian-gray.md`; The King in Yellow: done 2026-12-08, see `docs/revision-the-king-in-yellow.md`)
- [x] Sample book removed
- [ ] Set `site` in astro.config.mjs to the workers.dev URL
- [ ] Deploy manually: `npm run build && npx wrangler deploy`
- [ ] PWA: test install and offline on a real Android phone and an iPhone (see `docs/app-pwa-plan.md`, section 7); review the placeholder icon (`scripts/make-icons.mjs`)
- [ ] If the site gets a custom domain instead of workers.dev, decide before launch: installed apps are tied to the origin
- [ ] Check the genre assignments in `src/data/site.ts` (first guesses) and the placeholder app icon

- [ ] Lovecraft batch 2 (The Festival, The Quest of Iranon, He, The Call of Cthulhu; first drafts 2026-12-09, Gutenberg #68553, #73182, #68547, #68283) still needs a fresh-session revision against the English original. Check the years in `site.ts` and the racial-language note on Cthulhu.
