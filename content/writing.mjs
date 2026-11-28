/**
 * Writing section content — single source of truth for LinkedIn write-ups.
 *
 * HOW TO ADD A NEW POST:
 * 1. Copy one object below and paste it at the TOP of the `posts` array (newest first).
 * 2. Fill in `category`, `title`, `summary`, and the real LinkedIn `url`.
 * 3. Run `npm run build && npm run check`, then commit and push.
 *
 * At most 5 posts are rendered on the homepage (newest first).
 * If `posts` is empty, the section automatically shows a single line linking to LinkedIn.
 */

export const writingConfig = {
  heading: 'Writing',
  intro: 'Engineering write-ups and build notes. I publish them on LinkedIn.',
  profileCta: 'Follow on LinkedIn',
  maxPosts: 5
};

export const posts = [
  {
    category: 'Build log',
    title: 'Shipping a coaching platform for a client',
    summary:
      "Stack choices, what AI-assisted development did and didn't do, and why I now test after every stage.",
    url: 'https://lnkd.in/p/gBPXhu9J'
  },
  {
    category: 'Linux',
    title: 'I broke Linux before I understood it',
    summary:
      'Installing Linux Mint, reinstalling after a failed partition, and what ls -la showed me.',
    url: 'https://lnkd.in/p/gHCMwf8v'
  }
];
