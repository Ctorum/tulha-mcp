import { typeid } from "typeid-js";
import { tulhaFetch } from "./client.js";
import { norm, round2 } from "./types.js";
const newItemId = () => typeid("item").toString();
const newEntryId = () => typeid("list").toString();
const newEventId = () => typeid("evt").toString();
async function getState() {
    const s = await tulhaFetch("GET", "/state");
    return { items: s.items ?? [], list: s.list ?? [] };
}
function findItem(items, name) {
    return items.find((i) => norm(i.name) === norm(name));
}
async function ensureListed(item, list) {
    if (item.qty > item.min && item.qty > 0)
        return null;
    if (list.some((e) => e.item_id === item.id && !e.checked))
        return null;
    const entry = { id: newEntryId(), name: item.name, section: item.section, item_id: item.id, qty: 1, checked: false, expires: null };
    return tulhaFetch("PUT", `/list/${entry.id}`, {
        name: entry.name,
        section: entry.section,
        item_id: entry.item_id,
        qty: entry.qty,
        checked: false,
    });
}
async function logEvent(item, kind, amount) {
    if (amount <= 0)
        return;
    await tulhaFetch("POST", "/events", {
        id: newEventId(),
        item_id: item.id,
        name: item.name,
        section: item.section,
        unit: item.unit,
        kind,
        amount: round2(amount),
    });
}
export async function upsertItem(input) {
    const { items } = await getState();
    const existing = findItem(items, input.name);
    const id = existing?.id ?? newItemId();
    const qty = round2(existing && input.mode === "add" ? existing.qty + input.qty : input.qty);
    const body = {
        name: existing?.name ?? input.name,
        place: input.place ?? existing?.place ?? "armario",
        section: input.section ?? existing?.section ?? "Mercearia",
        qty,
        unit: input.unit ?? existing?.unit ?? "un",
        min: input.min ?? existing?.min ?? 0,
        expires: input.expires !== undefined ? input.expires : (existing?.expires ?? null),
    };
    return tulhaFetch("PUT", `/items/${id}`, body);
}
export async function deleteItemByName(name) {
    const { items } = await getState();
    const item = findItem(items, name);
    if (!item)
        return { deleted: false, name };
    await tulhaFetch("DELETE", `/items/${item.id}`);
    return { deleted: true, name: item.name };
}
export async function useItem(name, amount) {
    const { items, list } = await getState();
    const item = findItem(items, name);
    if (!item)
        throw new Error(`Não achei "${name}" na despensa.`);
    const consumed = Math.min(amount, item.qty);
    const left = round2(Math.max(0, item.qty - amount));
    const saved = await tulhaFetch("PUT", `/items/${item.id}`, {
        name: item.name,
        place: item.place,
        section: item.section,
        qty: left,
        unit: item.unit,
        min: item.min,
        expires: item.expires,
    });
    await logEvent(item, "used", consumed);
    const listed = await ensureListed(saved, list);
    return { item: saved, added_to_shopping_list: listed !== null, ran_out: left === 0 };
}
export async function discardItem(name, amount) {
    const { items, list } = await getState();
    const item = findItem(items, name);
    if (!item)
        throw new Error(`Não achei "${name}" na despensa.`);
    const discarded = amount === undefined ? item.qty : Math.min(amount, item.qty);
    const left = round2(Math.max(0, item.qty - discarded));
    const saved = await tulhaFetch("PUT", `/items/${item.id}`, {
        name: item.name,
        place: item.place,
        section: item.section,
        qty: left,
        unit: item.unit,
        min: item.min,
        expires: left === 0 ? null : item.expires,
    });
    await logEvent(item, "discarded", discarded);
    const listed = await ensureListed(saved, list);
    return { item: saved, added_to_shopping_list: listed !== null, ran_out: left === 0 };
}
export async function getPantryState() {
    return getState();
}
export async function addShoppingEntry(input) {
    const { items, list } = await getState();
    const existingEntry = list.find((e) => norm(e.name) === norm(input.name) && !e.checked);
    if (existingEntry)
        return existingEntry;
    const linkedItem = findItem(items, input.name);
    const id = newEntryId();
    return tulhaFetch("PUT", `/list/${id}`, {
        name: linkedItem?.name ?? input.name,
        section: input.section ?? linkedItem?.section ?? "Mercearia",
        item_id: linkedItem?.id ?? null,
        qty: input.qty ?? 1,
        checked: false,
    });
}
export async function setShoppingChecked(name, checked) {
    const { list } = await getState();
    const entry = list.find((e) => norm(e.name) === norm(name));
    if (!entry)
        throw new Error(`Não achei "${name}" na lista de compras.`);
    return tulhaFetch("PUT", `/list/${entry.id}`, {
        name: entry.name,
        section: entry.section,
        item_id: entry.item_id,
        qty: entry.qty,
        checked,
    });
}
export async function deleteShoppingEntry(name) {
    const { list } = await getState();
    const entry = list.find((e) => norm(e.name) === norm(name));
    if (!entry)
        return { deleted: false, name };
    await tulhaFetch("DELETE", `/list/${entry.id}`);
    return { deleted: true, name: entry.name };
}
