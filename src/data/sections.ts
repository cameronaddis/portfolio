// Everything the nav pill links to, in page order.
// Every section gets a square: companies in their pastel, About red, Photography green.
import { companies } from "./companies";

export type NavItem = { id: string; label: string; color: string; shape: "square" | "circle" };

export const about: NavItem = { id: "about", label: "About", color: "#FF9C94", shape: "square" };
export const photography: NavItem = { id: "photography", label: "Photography", color: "#A6DDB4", shape: "square" };

export const navItems: NavItem[] = [
  ...companies.map((c) => ({ id: c.id, label: c.name, color: c.color, shape: "square" as const })),
  about,
  photography,
];
