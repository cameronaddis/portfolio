// Work for each company section, in the order it scrolls on the right.
// `caption` is the short line shown under each item: "Project · what it is".
//
// Still images live in src/assets/work/<company>/ (Astro resizes + compresses them).
// Looping clips are MP4s in public/work/, made from the original screen recordings
// (1440px wide, ~1.5 MB each, with a poster frame). YouTube embeds load only when clicked.
import type { ImageMetadata } from "astro";

import pulpCover from "../assets/work/mailchimp/pulp-cover.jpg";
import pulpInside from "../assets/work/mailchimp/pulp-inside-pages.jpg";
import pulpThumb from "../assets/work/mailchimp/pulp-video-thumb.jpg";
import multilingualMockup from "../assets/work/mailchimp/multilingual-mockup.png";
import emailTrio from "../assets/work/mailchimp/email-trio.png";
import quickbooksCover from "../assets/work/intuit/quickbooks-cover-green.png";
import enterpriseQuickbooks from "../assets/work/intuit/enterprise-suite-quickbooks.png";
import handouts from "../assets/work/healthee/handouts.png";
import booth from "../assets/work/healthee/booth.png";
import allwhere from "../assets/work/other/allwhere.png";
import benchmarkPage from "../assets/work/regal/voice-cx-benchmark-page.jpg";

type Base = { caption?: string };
type Single = Base &
  (
    | { kind: "image"; src: ImageMetadata; alt: string }
    // silent looping clip, plays like a GIF but sharper and lighter
    | { kind: "video"; src: string; poster: string; width: number; height: number; alt: string }
    | { kind: "youtube"; id: string; title: string; thumb: ImageMetadata }
    | { kind: "placeholder"; ratio: string }
    // a live page shown in a browser frame (for sites that can't be embedded):
    // a full-page capture that slowly scrolls, linking to the real page
    | { kind: "site"; src: ImageMetadata; href: string; url: string; alt: string }
  );
// two items side by side (stacked on phones)
export type Media = Single | { kind: "pair"; items: [Single, Single] };

export const media: Record<string, Media[]> = {
  regal: [
    {
      kind: "video",
      src: "/work/regal-fetch-reveal.mp4",
      poster: "/work/regal-fetch-reveal.jpg",
      width: 1440,
      height: 810,
      alt: "3D reveal animation of Regal Copilot: an 'Ask Copilot' prompt bar over a purple gradient grid",
      caption: "Voice agent observability with Copilot · Homepage video",
    },
    {
      kind: "pair",
      items: [
        {
          kind: "video",
          src: "/work/regal-benchmark-launch.mp4",
          poster: "/work/regal-benchmark-launch.jpg",
          width: 1080,
          height: 1350,
          alt: "Social launch video for the Regal Voice CX Benchmark: headline stats, the model leaderboard and the quality versus cost chart",
          caption: "Voice CX Benchmark · Social launch",
        },
        {
          kind: "site",
          src: benchmarkPage,
          href: "https://www.regal.ai/voice-cx-benchmark",
          url: "regal.ai/voice-cx-benchmark",
          alt: "The Regal Voice CX Benchmark page: headline stats, model leaderboard, dimension explorer and quality versus cost chart",
          caption: "Voice CX Benchmark · Interactive comparison dashboard",
        },
      ],
    },
  ],

  intuit: [
    {
      kind: "image",
      src: quickbooksCover,
      alt: "QuickBooks cross-sell emails shown on two phones against a QuickBooks green background",
      caption: "QuickBooks cross-sell · Emails to Mailchimp customers",
    },
    {
      kind: "image",
      src: enterpriseQuickbooks,
      alt: "Two phones on a blue background: an Intuit Enterprise Suite email about AI agents, and a QuickBooks email reading 'Less exporting. More reporting.'",
      caption: "Intuit Enterprise Suite & QuickBooks Online Advanced · Emails",
    },
    {
      kind: "video",
      src: "/work/quickbooks-email-scroll-2.mp4",
      poster: "/work/quickbooks-email-scroll-2.jpg",
      width: 1440,
      height: 1078,
      alt: "Scrolling through a QuickBooks cross-sell email",
      caption: "QuickBooks cross-sell · Email",
    },
  ],

  mailchimp: [
    {
      kind: "image",
      src: emailTrio,
      alt: "Three Mailchimp emails on phones: holiday campaigns, templates and the Forward Awards",
      caption: "Lifecycle emails · Holiday report, templates upsell, Forward Awards",
    },
    {
      kind: "image",
      src: multilingualMockup,
      alt: "Multilingual launch email on two phones: 'One marketing platform, now in six languages'",
      caption: "Multilingual launch · Announcement email",
    },
    {
      kind: "image",
      src: pulpCover,
      alt: "The Latest: Mailchimp's product updates page designed as a folded newspaper, on a yellow background",
      caption: "The Latest · Product updates landing page",
    },
    {
      kind: "image",
      src: pulpInside,
      alt: "Inside spread of The Latest, showing product update stories laid out like a newspaper",
      caption: "The Latest · Inside spread",
    },
    {
      kind: "youtube",
      id: "A-VGpRqdPCE",
      title: "Product Updates landing page prototype",
      thumb: pulpThumb,
      caption: "The Latest · Prototype walkthrough",
    },
  ],

  other: [
    {
      kind: "video",
      src: "/work/teeny.mp4",
      poster: "/work/teeny.jpg",
      width: 1440,
      height: 924,
      alt: "Teeny website: a pixel-style transition from a crochet photo into the grid of filet crochet work",
      caption: "Teeny · Ecomm store for filet crochet",
    },
    {
      kind: "image",
      src: allwhere,
      alt: "Allwhere trade show booth with illustrated backdrop of a city, billboard and warehouse, above the same artwork as a printed banner on a stand",
      caption: "Allwhere · Booth backdrop",
    },
  ],

  healthee: [
    {
      kind: "image",
      src: booth,
      alt: "Healthee trade show booth: 'Healthee Takes the Guesswork Out of Healthcare' backdrop, brochure stand and branded counter",
      caption: "Trade show booth",
    },
    {
      kind: "image",
      src: handouts,
      alt: "Healthee benefits flyer and business cards",
      caption: "Sales collateral · Benefits flyer and business cards",
    },
  ],
};
