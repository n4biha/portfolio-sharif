/*
  The ways to reach Nabiha, shown on the Contact screen (ContactPanel.tsx).

  TO CHANGE ONE: edit its line below. `label` is the word on the left, `handle`
  the small grey text on the right, `href` where it goes, and `color` the
  colour the word rolls to on hover.

  These are the same details the Projects and Experience pages show in their
  footer (PortfolioFooter.jsx); change them there too.
*/

export type ContactLink = { label: string; handle: string; href: string; color: string };

export const CONTACT_INTRO = {
  title: "Say hi.",
  text: "I’d love to hear from you.",
};

export const CONTACT_LINKS: ContactLink[] = [
  { label: "Email", handle: "nabihasharif@berkeley.edu", href: "mailto:nabihasharif@berkeley.edu", color: "var(--nb-mint)" },
  { label: "LinkedIn", handle: "in/nabihasharif", href: "https://www.linkedin.com/in/nabihasharif/", color: "var(--nb-apricot)" },
  { label: "GitHub", handle: "n4biha", href: "https://github.com/n4biha", color: "var(--nb-pink)" },
];
