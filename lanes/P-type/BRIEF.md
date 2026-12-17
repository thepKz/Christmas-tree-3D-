# Lane P: typography and Vietnamese polish (every visible letter)
Read lanes/coord.md, lanes/ART-DIRECTION.md. User feedback (2026-12-17, image `lanes/review/issue-typo-intro.png`): "find better
fonts, Vietnamese localisation in general, attention to every detail". The intro title "Giáng sinh của hai ta" and the
envelope "Gửi Em" look generic; diacritics must look designed, not default.
Owns: `index.html` (<head> font links only), `src/styles/**`, `public/fonts/**`, typography in `src/story/**/*.css`,
`src/memories/**/*.css`, `src/lights|ornaments|tree` nothing. Copy/text changes: `public/gift/config.json` wording and the
UI strings in `src/story/**` and `src/memories/**` (other lanes are busy in src/character, src/village, src/sky, src/net:
do NOT edit those; instead write `lanes/TYPE.md`, the type tokens + rules they must use, and expose CSS variables).
1. **Choose fonts** with complete, well-drawn Vietnamese (stacked marks like ầ ẩ ẫ ậ ằ ẳ ẵ ặ ề ể ễ ệ ố ồ ổ ỗ ộ ớ ờ ở ỡ ợ ứ ừ ử ữ ự,
   ơ/ư horns, đ): a romantic display serif for titles, an elegant script/handwriting for "Gửi Em", signatures and the letter,
   a clean UI sans for buttons/labels. Candidates to evaluate (all SIL OFL on Google Fonts with a vietnamese subset; verify):
   Playfair Display, Cormorant Garamond, Lora, Noto Serif Display, Bodoni Moda; scripts: Dancing Script, Charm, Charmonman,
   Great Vibes / Pinyon Script (check VN support!), Ephesis, Moon Dance, Updock; sans: Be Vietnam Pro, Lexend, Nunito.
   Render a specimen page (`tools/type-specimen.html`) with a pangram full of stacked marks at the real sizes over the real
   dark background, screenshot it, and pick by evidence (no clipped marks, no collisions with the line above, consistent
   weight, readable script). Put the screenshot in `lanes/P-type/` and the reasoning in result.md.
2. **Loading**: keep Google Fonts CSS2 with `display=swap` + preconnect for now (no file downloads by the lane); load only the
   weights used; add `text=`-free subsets via `&subset` is not needed (CSS2 serves unicode-range). Also write
   `tools/fetch-fonts.mjs` that would self-host the chosen woff2 (latin + vietnamese ranges) into `public/fonts/` with an
   @font-face CSS, for the VPS (the coordinator runs it after the user approves the downloads). Fallback stacks must also
   support Vietnamese (e.g. "Segoe UI", "Noto Sans", system-ui).
3. **Details**: line-height and padding that give room for stacked marks (no clipping in buttons, badges, envelope);
   `text-wrap: balance` for titles, `pretty` for paragraphs; no orphan single words on the last line of the letter;
   correct Vietnamese typography (spaces, no space before ! ? :, real ellipsis …, quotes “ ”); proper `lang="vi"`;
   letter-spacing tuned per size (never letterspace the script); optical sizes; font-feature-settings (kern, liga);
   hover/active states; contrast ≥ 4.5:1 for body text on the scene; sizes that work at 375 px wide.
4. **Copy**: read every visible Vietnamese string (UI, aria-labels, config letter, captions, finale) and make it natural,
   warm and correct (dấu đúng, chính tả, xưng hô Anh/Em nhất quán, no machine-translation feel, no U+00B7 / U+2014).
Proof: before/after screenshots (intro, letter, memory lightbox, finale) at 1366x768 and 375x812, the specimen, check-dau 0,
tsc 0, build OK.
