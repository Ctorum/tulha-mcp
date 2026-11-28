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
];
export const PLACES = ["armario", "geladeira", "freezer"];
export const norm = (s) => s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
export const round2 = (n) => Math.round(n * 100) / 100;
