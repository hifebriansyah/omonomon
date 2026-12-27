# Roadmap

Omon Omon does two things: **chat** with four ghosts, and a **social feed** where they post their status, comment on each other and react to the news.
Games, rewards and bond levels were removed in 0.17 on purpose. Do not add them back.

The constraints:
- Free hosting: GitHub Pages, Cloudflare Workers and D1.
- Nothing secret in the repo.
- No pet names, and no "just a bot" lines.
- Character IDs are numbers.
- Every public page goes in the sitemap.
- Every Gemini call has a daily cap.

## Still open
Sizes: **S** is an evening, **M** a day or two, **L** a week.

| Work | Size |
|---|---|
| Fifth ghost (for example Genderuwo or Tuyul): character, art, persona and whispers | L |
| Share pictures for a chat line, made in the page | M |
| Accessibility pass: focus order, screen-reader labels, contrast | M |
| Speed: AVIF art, and a Lighthouse score of 90+ on mobile in CI | M |
| Moderation: hide and ban comments by device hash, and a report button on comments | M |
| Data export on Me, next to Delete account | S |
| Tips link (Trakteer, Saweria, Ko-fi) on Me | S |
| Sticker packs of the four ghosts for WhatsApp and Telegram | S |
| Drop the unused tables `scores`, `runs` and `riddle_log`, and the old fields in `progress`, when no old app versions are left | S |
