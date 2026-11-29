// One entry per company section on the homepage, in page order.
// Dates, roles and tools come from the November 2026 resume. Tooling lists
// production tools only (Figma, Claude, Adobe CC apps…), not Slack/Workfront/HubSpot.
// `summary` is what you did there (your function); results go in `highlights`,
// shown under the table. Mailchimp/Healthee numbers come from the resume and the
// old Webflow case studies; everything is a first draft, rewrite freely.
// Each company's work (images, animations, videos) lives in data/media.ts.

export type Company = {
  id: string;
  name: string;
  dates: string; // shown top right of the sticky bar, MM.YYYY
  color: string; // pastel; fills the squares on this section's top line
  strong: string; // saturated version, for the stat shimmer on light backgrounds
  summary?: string; // your function: what you did there (optional)
  highlights: { stat: string; text: string }[]; // results, shown under the table
  role: string;
  deliverables: string[];
  tooling: string[];
  website?: { label: string; href: string }; // row is hidden when there's none
  other?: boolean; // the "Other" section: not a job, so it's left out of the About list
};

export const companies: Company[] = [
  {
    id: "regal",
    name: "Regal AI",
    dates: "04.2026 – Now",
    color: "#CDBEFF",
    strong: "#7B5CFA",
    summary:
      "Leading brand and marketing design for Regal's AI voice agents, from the website rebrand to launch campaigns like the Voice CX Benchmark and product motion for Copilot.",
    highlights: [
      { stat: "47", text: "website pages updated to the new branding" },
      { stat: "45", text: "models compared in Regal's Voice CX Benchmark" },
    ],
    role: "Marketing Designer",
    deliverables: ["Brand", "Marketing design"],
    tooling: ["Figma", "Figma Motion", "Claude"],
    website: { label: "regal.ai", href: "https://www.regal.ai" },
  },
  {
    id: "intuit",
    name: "Intuit",
    dates: "08.2025 – 04.2026",
    color: "#B3CEFF",
    strong: "#2F6BFF",
    summary:
      "Lifecycle campaigns for Intuit's sub-brands as part of Intuition, Intuit's internal agency, after Wink was absorbed into it in 2025.",
    highlights: [
      { stat: "+57%", text: "email click-to-open rate on the QuickBooks cross-sell campaign" },
      { stat: "301", text: "Mailchimp upgrades in the US and UK from the QuickBooks cross-sell campaign" },
      { stat: "87", text: "Mailchimp customers upsold to QuickBooks through the cross-sell campaign" },
    ],
    role: "Brand Designer",
    deliverables: ["Lifecycle campaigns", "Brand design"],
    tooling: ["Figma", "Photoshop", "Premiere Pro"],
    website: { label: "intuit.com", href: "https://www.intuit.com" },
  },
  {
    id: "mailchimp",
    name: "Mailchimp",
    dates: "08.2023 – 08.2025",
    color: "#FFE89A",
    strong: "#F2B705",
    summary:
      "Drove campaigns across the user lifecycle as part of Wink, Mailchimp's in-house creative agency (Ad Age's 2023 In-House Agency of the Year), to deepen engagement, retention and acquisition.",
    highlights: [
      { stat: "$835K", text: "incremental ARR from 13 campaigns for the global SMS launch" },
      { stat: "$723K", text: "forecasted revenue saved by The Latest, the product updates newsletter" },
      { stat: "+24%", text: "feature usage among Spanish-speaking users after the multilingual launch" },
    ],
    role: "Performance Creative Designer",
    deliverables: ["Lifecycle campaigns", "Email", "Landing pages", "Review templates"],
    tooling: ["Figma", "Photoshop", "Premiere Pro"],
    website: { label: "mailchimp.com", href: "https://mailchimp.com" },
  },
  {
    id: "healthee",
    name: "Healthee",
    dates: "06.2022 – 03.2023",
    color: "#FFC8A2",
    strong: "#FF7A1A",
    summary:
      "Founding marketing designer: sales collateral in print and digital, the company website (rebuilt with a developer), and A/B-tested campaigns to help close deals.",
    highlights: [
      { stat: "2×", text: "lead generation after the website rebuild" },
    ],
    role: "Founding Marketing Designer",
    deliverables: ["Sales collateral", "Website", "A/B tests"],
    tooling: ["Figma", "Photoshop", "Premiere Pro"],
    website: { label: "healthee.com", href: "https://healthee.com" },
  },
  {
    // freelance and personal work that isn't tied to a job
    id: "other",
    name: "Other projects",
    dates: "2020 – Now",
    color: "#E9DCC4",
    strong: "#B08A4A",
    other: true,
    highlights: [],
    role: "Freelance & personal",
    deliverables: ["Websites", "Brand", "Motion"],
    tooling: ["Figma", "Claude"],
  },
];
