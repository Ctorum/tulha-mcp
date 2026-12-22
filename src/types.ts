export const SECTIONS = [
  "Hortifrúti",
  "Padaria",
  "Laticínios",
  "Carnes e ovos",
  "Mercearia",
  "Bebidas",
  "Congelados",
  "Limpeza",
  "Higiene",
] as const;
export type Section = (typeof SECTIONS)[number];

export const PLACES = ["armario", "geladeira", "freezer"] as const;
export type Place = (typeof PLACES)[number];

export type Item = {
  id: string;
  name: string;
  place: Place;
  section: Section;
  qty: number;
  unit: string;
  min: number;
  expires: string | null;
  created_at?: string;
  updated_at?: string;
};

export type ListEntry = {
  id: string;
  name: string;
  section: Section;
  item_id: string | null;
  qty: number;
  checked: boolean;
  expires: string | null;
};

export type ConsumeEvent = {
  id: string;
  item_id: string | null;
  name: string;
  section: string;
  unit: string;
  kind: "used" | "discarded";
  amount: number;
  occurred_at: string;
};

export type Ingredient = { name: string; qty: number; unit: string; item_id: string | null };

export type Recipe = {
  id: string;
  name: string;
  servings: number;
  instructions: string;
  ingredients: Ingredient[];
  created_at?: string;
  updated_at?: string;
};

export type PantryState = { items: Item[] | null; list: ListEntry[] | null; recipes: Recipe[] | null };

export type Member = { user_id: string; email: string; role: "owner" | "member"; joined_at: string };
export type Household = {
  id: string;
  name: string;
  role: "owner" | "member";
  invite_code?: string;
  members: Member[];
};

export const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

export const round2 = (n: number) => Math.round(n * 100) / 100;
