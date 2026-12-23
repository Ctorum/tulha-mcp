import { typeid } from "typeid-js";
import { tulhaFetch } from "./client.js";
import { ensureListed, findItem, getState, logEvent } from "./pantry.js";
import { type Ingredient, type Item, type ListEntry, type Recipe, norm, round2 } from "./types.js";

const newRecipeId = () => typeid("recipe").toString();
const newListEntryId = () => typeid("list").toString();

function findRecipe(recipes: Recipe[], name: string): Recipe | undefined {
  return recipes.find((r) => norm(r.name) === norm(name));
}

export type IngredientInput = { name: string; qty: number; unit?: string };
export type UpsertRecipeInput = {
  name: string;
  servings?: number;
  instructions?: string;
  ingredients: IngredientInput[];
};

function resolveIngredients(input: IngredientInput[], items: Item[]): Ingredient[] {
  return input.map((ing) => {
    const item = findItem(items, ing.name);
    return { name: item?.name ?? ing.name, qty: round2(ing.qty), unit: ing.unit ?? item?.unit ?? "", item_id: item?.id ?? null };
  });
}

export async function upsertRecipe(token: string, input: UpsertRecipeInput): Promise<Recipe> {
  const { items, recipes } = await getState(token);
  const existing = findRecipe(recipes, input.name);
  const id = existing?.id ?? newRecipeId();
  return tulhaFetch<Recipe>(token, "PUT", `/recipes/${id}`, {
    name: existing?.name ?? input.name,
    servings: input.servings ?? existing?.servings ?? 2,
    instructions: input.instructions ?? existing?.instructions ?? "",
    ingredients: resolveIngredients(input.ingredients, items),
  });
}

export async function deleteRecipeByName(token: string, name: string): Promise<{ deleted: boolean; name: string }> {
  const { recipes } = await getState(token);
  const recipe = findRecipe(recipes, name);
  if (!recipe) return { deleted: false, name };
  await tulhaFetch(token, "DELETE", `/recipes/${recipe.id}`);
  return { deleted: true, name: recipe.name };
}

export async function listRecipes(token: string): Promise<Recipe[]> {
  const { recipes } = await getState(token);
  return recipes;
}

export type MissingIngredient = { name: string; needed: number; have: number; unit: string; missing: number };
export type RecipeAvailability = { recipe: Recipe; can_cook: boolean; missing: MissingIngredient[] };

function checkAvailability(recipe: Recipe, items: Item[]): RecipeAvailability {
  const missing: MissingIngredient[] = [];
  for (const ing of recipe.ingredients) {
    const item = (ing.item_id ? items.find((i) => i.id === ing.item_id) : undefined) ?? findItem(items, ing.name);
    const have = item?.qty ?? 0;
    if (have < ing.qty) missing.push({ name: ing.name, needed: ing.qty, have, unit: ing.unit, missing: round2(ing.qty - have) });
  }
  return { recipe, can_cook: missing.length === 0, missing };
}

export async function whatCanICook(token: string): Promise<RecipeAvailability[]> {
  const { items, recipes } = await getState(token);
  return recipes
    .map((r) => checkAvailability(r, items))
    .sort((a, b) => a.missing.length - b.missing.length || a.recipe.name.localeCompare(b.recipe.name, "pt-BR"));
}

export type CookResult = {
  recipe: Recipe;
  consumed: { name: string; amount: number; unit: string }[];
  added_to_shopping_list: string[];
  missing: MissingIngredient[];
};

export async function cookRecipe(token: string, name: string, servings?: number): Promise<CookResult> {
  const { items, list, recipes } = await getState(token);
  const recipe = findRecipe(recipes, name);
  if (!recipe) throw new Error(`Não achei a receita "${name}".`);
  const scale = servings && servings > 0 ? servings / recipe.servings : 1;

  const consumed: CookResult["consumed"] = [];
  const addedToList: string[] = [];
  const missing: MissingIngredient[] = [];
  let pantry = items;
  let shoppingList = list;

  for (const ing of recipe.ingredients) {
    const needed = round2(ing.qty * scale);
    const item = (ing.item_id ? pantry.find((i) => i.id === ing.item_id) : undefined) ?? findItem(pantry, ing.name);
    if (!item) {
      missing.push({ name: ing.name, needed, have: 0, unit: ing.unit, missing: needed });
      const already = shoppingList.some((e) => !e.checked && norm(e.name) === norm(ing.name));
      if (!already) {
        const entry: ListEntry = { id: newListEntryId(), name: ing.name, section: "Mercearia", item_id: null, qty: 1, checked: false, expires: null };
        const saved = await tulhaFetch<ListEntry>(token, "PUT", `/list/${entry.id}`, {
          name: entry.name,
          section: entry.section,
          item_id: null,
          qty: 1,
          checked: false,
        });
        shoppingList = [...shoppingList, saved];
        addedToList.push(ing.name);
      }
      continue;
    }
    const taken = Math.min(needed, item.qty);
    const left = round2(Math.max(0, item.qty - needed));
    const saved = await tulhaFetch<Item>(token, "PUT", `/items/${item.id}`, {
      name: item.name,
      place: item.place,
      section: item.section,
      qty: left,
      unit: item.unit,
      min: item.min,
      expires: left === 0 ? null : item.expires,
    });
    await logEvent(token, item, "used", taken);
    pantry = pantry.map((i) => (i.id === saved.id ? saved : i));
    const listed = await ensureListed(token, saved, shoppingList);
    if (listed) {
      shoppingList = [...shoppingList, listed];
      addedToList.push(saved.name);
    }
    if (taken < needed) missing.push({ name: ing.name, needed, have: item.qty, unit: ing.unit, missing: round2(needed - taken) });
    consumed.push({ name: saved.name, amount: taken, unit: ing.unit });
  }

  return { recipe, consumed, added_to_shopping_list: addedToList, missing };
}
