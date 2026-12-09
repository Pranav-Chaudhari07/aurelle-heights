export type Apartment = {
  id: string;
  code: string;
  type: string;
  area: number; // sq ft carpet-ish / saleable shown as sq.ft.
  beds: number;
  baths: number;
  balconies: number;
  facing: string;
  price: string;
  available: boolean;
};

export const FLOORS = Array.from({ length: 16 }, (_, i) => 18 - i); // 18..3

const base: Omit<Apartment, "id" | "code" | "available">[] = [
  { type: "3 Bed Corner", area: 1840, beds: 3, baths: 3, balconies: 2, facing: "East · Lake", price: "₹2.41 Cr" },
  { type: "2 Bed Garden", area: 1285, beds: 2, baths: 2, balconies: 1, facing: "North · Courtyard", price: "₹1.68 Cr" },
  { type: "3 Bed Sky", area: 1965, beds: 3, baths: 4, balconies: 2, facing: "West · Sunset", price: "₹2.57 Cr" },
  { type: "4 Bed Signature", area: 2480, beds: 4, baths: 4, balconies: 3, facing: "South-East · Skyline", price: "₹3.24 Cr" },
];

export function apartmentsForFloor(floor: number): Apartment[] {
  return base.map((a, i) => ({
    ...a,
    id: `${floor}-${i + 1}`,
    code: `${floor}${String.fromCharCode(65 + i)}`,
    area: a.area + (floor >= 15 ? 40 : 0),
    // deterministic pseudo-availability so UI is stable between renders
    available: (floor * 7 + i * 3) % 5 !== 0,
  }));
}

export const PROJECT = {
  name: "Aurelle Heights",
  tagline: "Two sculpted towers. One private sky.",
  location: "Financial District, Hyderabad",
};
