import { parseGedcom, parseExactDate, type TreeNode } from "read-gedcom";
import type { EventType, FamilyMember, Relation } from "../types/family";

const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const relations: Relation[] = ["father", "mother", "son", "daughter", "spouse", "sibling", "self", "grandfather", "grandmother", "grandson", "granddaughter", "uncle", "aunt", "nephew", "niece", "cousin"];
const eventTags: Record<EventType, string> = { marriage: "MARR", graduation: "GRAD", birth: "BIRT", death: "DEAT", job: "OCCU", retirement: "RETI", award: "EVEN", travel: "EVEN", other: "EVEN" };
const eventTypes = Object.keys(eventTags) as EventType[];
const child = (node: TreeNode, tag: string) => node.children.find(n => n.tag === tag);
const value = (node: TreeNode, tag: string) => child(node, tag)?.value ?? "";

// Short UTF-8 lines with standard continuation tags, including embedded newlines.
function textLines(level: number, tag: string, text: string): string[] {
  const result: string[] = [];
  for (const [lineIndex, line] of text.replace(/\r/g, "").split("\n").entries()) {
    const chars = Array.from(line.replace(/@/g, "@@"));
    const chunks = chars.length ? Array.from({ length: Math.ceil(chars.length / 50) }, (_, i) => chars.slice(i * 50, i * 50 + 50).join("")) : [""];
    for (const [i, chunk] of chunks.entries()) {
      result.push(`${lineIndex === 0 && i === 0 ? level : level + 1} ${lineIndex === 0 && i === 0 ? tag : i === 0 ? "CONT" : "CONC"}${chunk ? ` ${chunk}` : ""}`);
    }
  }
  return result;
}

function exportDate(date?: string) {
  if (!date) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return undefined;
  const month = months[Number(match[2]) - 1];
  const formatted = `${Number(match[3])} ${month} ${match[1]}`;
  return month && parseExactDate(formatted) ? formatted : undefined;
}

export function exportGedcom(members: FamilyMember[]): string {
  const pointers = new Map(members.map((m, i) => [m.id, `@I${i + 1}@`]));
  const families: { id: string; fatherId?: string; motherId?: string; children: string[] }[] = [];
  const getFamily = (fatherId?: string, motherId?: string) => {
    let family = families.find(f => f.fatherId === fatherId && f.motherId === motherId);
    if (!family) { family = { id: `@F${families.length + 1}@`, fatherId, motherId, children: [] }; families.push(family); }
    return family;
  };
  for (const m of members) {
    const father = m.fatherId !== m.id && pointers.has(m.fatherId ?? "") ? m.fatherId : undefined;
    const mother = m.motherId !== m.id && pointers.has(m.motherId ?? "") ? m.motherId : undefined;
    if (father || mother) getFamily(father, mother).children.push(m.id);
  }
  for (const m of members) {
    const spouse = members.find(s => s.id === m.spouseId && s.id !== m.id);
    if (!spouse || families.some(f => [f.fatherId, f.motherId].includes(m.id) && [f.fatherId, f.motherId].includes(spouse.id))) continue;
    const first = m.gender === "female" || spouse.gender === "male" ? spouse : m;
    getFamily(first.id, first.id === m.id ? spouse.id : m.id);
  }
  const lines = ["0 HEAD", "1 SOUR FAMILY_TREE", "1 GEDC", "2 VERS 5.5.1", "2 FORM LINEAGE-LINKED", "1 CHAR UTF-8", "1 SUBM @SUB1@", "0 @SUB1@ SUBM", "1 NAME Family Tree"];
  for (const m of members) {
    lines.push(`0 ${pointers.get(m.id)} INDI`, ...textLines(1, "NAME", m.name.replace(/\//g, "")), ...textLines(1, "_APP_NAME", m.name), `1 SEX ${m.gender === "male" ? "M" : m.gender === "female" ? "F" : "U"}`, ...textLines(1, "_APP_ID", m.id), `1 _APP_REL ${m.relation}`);
    for (const [tag, date] of [["BIRT", m.birthDate], ["DEAT", m.deathDate]]) {
      const formatted = exportDate(date);
      if (formatted) lines.push(`1 ${tag}`, `2 DATE ${formatted}`);
    }
    if (m.notes) lines.push(...textLines(1, "NOTE", m.notes));
    for (const event of m.events ?? []) {
      // MARR belongs to a FAM record; EVEN retains the individual's event detail.
      lines.push(`1 ${event.type === "marriage" ? "EVEN" : eventTags[event.type] ?? "EVEN"}`, ...textLines(2, "TYPE", event.title), `2 _APP_TYPE ${event.type}`, ...textLines(2, "_APP_ID", event.id));
      const date = exportDate(event.date);
      if (date) lines.push(`2 DATE ${date}`);
      if (event.description) lines.push(...textLines(2, "NOTE", event.description));
    }
    for (const family of families) {
      if (family.children.includes(m.id)) lines.push(`1 FAMC ${family.id}`);
      if (family.fatherId === m.id || family.motherId === m.id) lines.push(`1 FAMS ${family.id}`);
    }
  }
  for (const f of families) {
    lines.push(`0 ${f.id} FAM`);
    if (f.fatherId) lines.push(`1 HUSB ${pointers.get(f.fatherId)}`);
    if (f.motherId) lines.push(`1 WIFE ${pointers.get(f.motherId)}`);
    for (const id of f.children) lines.push(`1 CHIL ${pointers.get(id)}`);
    const marriage = members.filter(m => m.id === f.fatherId || m.id === f.motherId).flatMap(m => m.events ?? []).find(e => e.type === "marriage");
    if (marriage) {
      lines.push("1 MARR");
      const date = exportDate(marriage.date);
      if (date) lines.push(`2 DATE ${date}`);
      lines.push(...textLines(2, "NOTE", marriage.title), "2 _APP_PERSON_EVENT Y");
    }
  }
  return [...lines, "0 TRLR", ""].join("\r\n");
}

export interface GedcomImport { members: FamilyMember[]; warnings: string[]; }

export function importGedcom(buffer: ArrayBuffer): GedcomImport {
  const root = parseGedcom(buffer, { noIndex: true });
  if (!root.children.some(n => n.tag === "HEAD")) throw new Error("الملف لا يحتوي على ترويسة GEDCOM صالحة");
  const records = root.children.filter(n => n.tag === "INDI");
  if (!records.length) throw new Error("ملف GEDCOM لا يحتوي على أفراد");
  // Namespace foreign IDs by file content: unrelated files often reuse @I1@.
  let hash = 2166136261;
  for (const byte of new Uint8Array(buffer)) hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  const namespace = `ged-${hash.toString(16)}`;
  const warnings = new Set<string>();
  const notes = new Map(root.children.filter(n => n.tag === "NOTE" && n.pointer).map(n => [n.pointer, n.value ?? ""]));
  const readNotes = (node: TreeNode) => node.children.filter(n => n.tag === "NOTE").map(n => notes.get(n.value ?? "") ?? n.value ?? "").join("\n");
  const readDate = (node: TreeNode) => {
    const raw = value(node, "DATE");
    const parsed = parseExactDate(raw);
    if (parsed && parsed.year > 0 && parsed.year <= 9999) return { date: `${String(parsed.year).padStart(4, "0")}-${String(parsed.month).padStart(2, "0")}-${String(parsed.day).padStart(2, "0")}`, note: "" };
    if (raw) warnings.add("التواريخ التقريبية أو غير المكتملة حُفظت في الملاحظات دون افتراض يوم أو شهر.");
    return { date: undefined, note: raw ? `التاريخ الأصلي (${node.tag}): ${raw}` : "" };
  };
  const ids = new Set<string>();
  const byPointer = new Map<string, FamilyMember>();
  const members = records.map((record, index): FamilyMember => {
    let id = value(record, "_APP_ID") || `${namespace}-${record.pointer?.replace(/@/g, "") || index + 1}`;
    if (ids.has(id)) { id = `${namespace}-${index + 1}`; warnings.add("تم إنشاء معرّفات جديدة للأفراد ذوي المعرّفات المكررة."); }
    ids.add(id);
    const relation = value(record, "_APP_REL") as Relation;
    const member: FamilyMember = { id, name: value(record, "_APP_NAME") || value(record, "NAME").replace(/\//g, "").trim() || "بدون اسم", gender: value(record, "SEX") === "M" ? "male" : value(record, "SEX") === "F" ? "female" : "other", relation: relations.includes(relation) ? relation : "sibling" };
    const memberNotes = [readNotes(record)];
    const events: NonNullable<FamilyMember["events"]> = [];
    for (const n of record.children) {
      if (!Object.values(eventTags).includes(n.tag ?? "")) continue;
      const date = readDate(n);
      const customType = value(n, "_APP_TYPE") as EventType;
      if ((n.tag === "BIRT" || n.tag === "DEAT") && !value(n, "_APP_ID") && !customType) {
        if (n.tag === "BIRT") member.birthDate = date.date; else member.deathDate = date.date;
        memberNotes.push(date.note, readNotes(n));
        continue;
      }
      const type = eventTypes.includes(customType) ? customType : eventTypes.find(t => eventTags[t] === n.tag && t !== "award" && t !== "travel") ?? "other";
      events.push({ id: value(n, "_APP_ID") || `${id}-event-${n.indexSource}`, type, title: value(n, "TYPE") || n.value || ({ marriage: "زواج", graduation: "تخرج", job: "عمل", retirement: "تقاعد", birth: "ولادة", death: "وفاة" }[type] ?? "حدث"), date: date.date, description: [readNotes(n), date.note].filter(Boolean).join("\n") || undefined });
    }
    member.notes = memberNotes.filter(Boolean).join("\n") || undefined;
    if (events.length) member.events = events;
    if (record.children.some(n => n.tag === "OBJE")) warnings.add("الصور والملفات المرفقة لم تُستورد؛ يمكن إرفاقها يدوياً.");
    if (record.pointer) byPointer.set(record.pointer, member);
    return member;
  });
  const linkParent = (member: FamilyMember, key: "fatherId" | "motherId", parent?: FamilyMember) => {
    if (!parent || parent.id === member.id) return;
    if (member[key] && member[key] !== parent.id) warnings.add("بعض الأفراد لديهم أكثر من عائلة والدين؛ تم الاحتفاظ بأول رابط.");
    else member[key] = parent.id;
  };
  for (const family of root.children.filter(n => n.tag === "FAM")) {
    const father = byPointer.get(value(family, "HUSB"));
    const mother = byPointer.get(value(family, "WIFE"));
    if (father && mother && father.id !== mother.id) {
      if ((father.spouseId && father.spouseId !== mother.id) || (mother.spouseId && mother.spouseId !== father.id)) warnings.add("التطبيق يدعم رابط زوج/زوجة واحداً لكل فرد؛ تم الاحتفاظ بأول رابط.");
      else { father.spouseId = mother.id; mother.spouseId = father.id; }
    }
    const children = new Set(family.children.filter(n => n.tag === "CHIL").map(n => n.value));
    for (const record of records) {
      if (record.children.some(n => n.tag === "FAMC" && n.value === family.pointer)) children.add(record.pointer);
    }
    for (const pointer of children) {
      const member = byPointer.get(pointer ?? "");
      if (member) { linkParent(member, "fatherId", father); linkParent(member, "motherId", mother); }
    }
    for (const marriage of family.children.filter(n => n.tag === "MARR")) {
      if (value(marriage, "_APP_PERSON_EVENT") === "Y") continue;
      const date = readDate(marriage);
      for (const spouse of [father, mother]) {
        if (!spouse) continue;
        (spouse.events ??= []).push({ id: `${spouse.id}-marriage-${marriage.indexSource}`, type: "marriage", title: value(marriage, "TYPE") || "زواج", date: date.date, description: [readNotes(marriage), date.note].filter(Boolean).join("\n") || undefined });
      }
    }
  }
  return { members, warnings: [...warnings] };
}