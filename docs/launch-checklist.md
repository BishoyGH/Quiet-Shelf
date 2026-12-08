# Before launch
- [ ] Confirm whether Egypt's Article 183 licence applies
- [ ] Choose CC0 or CC BY for translations and update footer + LICENSE-TRANSLATIONS.md
- [ ] Every story revised in a fresh session against the English original (Jekyll and Hyde: done 2026-12-08, see `docs/revision-jekyll-and-hyde.md`; Dorian Gray: done 2026-12-08, see `docs/revision-dorian-gray.md`; The King in Yellow: checked paragraph by paragraph while drafting plus mechanical audits, see `docs/revision-the-king-in-yellow.md`; a fresh-session read against the English is still recommended for this one)
- [x] Sample book removed
- [ ] Set `site` in astro.config.mjs to the workers.dev URL
- [ ] Deploy manually: `npm run build && npx wrangler deploy`
- [ ] PWA: test install and offline on a real Android phone and an iPhone (see `docs/app-pwa-plan.md`, section 7); review the placeholder icon (`scripts/make-icons.mjs`)
- [ ] If the site gets a custom domain instead of workers.dev, decide before launch: installed apps are tied to the origin
- [ ] Check the genre assignments in `src/data/site.ts` (first guesses) and the placeholder app icon
