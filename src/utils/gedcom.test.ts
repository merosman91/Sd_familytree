/// <reference types="node" />
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { exportGedcom, importGedcom } from "./gedcom";
import type { FamilyMember } from "../types/family";

const buffer = (text: string) => new TextEncoder().encode(text).buffer;
const family: FamilyMember[] = [
  { id: "dad", name: "محمد عثمان", gender: "male", relation: "father", birthDate: "1960-05-15", deathDate: "2020-03-10", notes: "السطر الأول\nالسطر الثاني", events: [{ id: "event-1", type: "graduation", title: "تخرج من الجامعة", date: "1982-06-20", description: "بامتياز" }] },
  { id: "mom", name: "فاطمة", gender: "female", relation: "mother", spouseId: "dad" },
  { id: "child", name: "أحمد", gender: "male", relation: "self", fatherId: "dad", motherId: "mom" },
];

describe("GEDCOM portability", () => {
  it("exports a standard UTF-8 file with individuals and families", () => {
    const ged = exportGedcom(family);
    assert.ok(ged.includes("2 VERS 5.5.1\r\n"));
    assert.ok(ged.includes("1 CHAR UTF-8"));
    assert.ok(ged.includes("1 HUSB @I1@\r\n1 WIFE @I2@\r\n1 CHIL @I3@"));
    assert.ok(ged.endsWith("0 TRLR\r\n"));
  });
  it("round-trips Arabic names, IDs, dates, notes, and events", () => {
    const result = importGedcom(buffer(exportGedcom(family)));
    assert.deepEqual(result.warnings, []);
    for (const [key, value] of Object.entries(family[0])) assert.deepEqual(result.members[0][key], value);
    for (const [key, value] of Object.entries(family[2])) assert.deepEqual(result.members[2][key], value);
  });
  it("preserves parent and reciprocal spouse links, including one-sided input", () => {
    const { members } = importGedcom(buffer(exportGedcom(family)));
    assert.equal(members[0].spouseId, "mom");
    assert.equal(members[1].spouseId, "dad");
    assert.equal(members[2].fatherId, "dad");
    assert.equal(members[2].motherId, "mom");
  });
  it("imports external records and family marriage events", () => {
    const ged = "0 HEAD\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME John /Smith/\n1 SEX M\n0 @I2@ INDI\n1 NAME Jane /Smith/\n1 SEX F\n0 @I3@ INDI\n1 NAME Child /Smith/\n1 FAMC @F1@\n0 @F1@ FAM\n1 HUSB @I1@\n1 WIFE @I2@\n1 MARR\n2 DATE 15 MAY 1980\n0 TRLR";
    const { members } = importGedcom(buffer(ged));
    assert.equal(members[0].name, "John Smith");
    assert.equal(members[2].fatherId, members[0].id);
    assert.equal(members[2].motherId, members[1].id);
    assert.equal(members[0].events?.[0].type, "marriage");
    assert.equal(members[0].events?.[0].date, "1980-05-15");
  });
  it("keeps approximate dates as notes rather than inventing exact dates", () => {
    const { members, warnings } = importGedcom(buffer("0 HEAD\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME أحمد\n1 BIRT\n2 DATE ABT 1950\n0 TRLR"));
    assert.equal(members[0].birthDate, undefined);
    assert.ok(members[0].notes?.includes("ABT 1950"));
    assert.equal(warnings.length, 1);
  });
  it("supports long and multiline Arabic notes", () => {
    const notes = "ملاحظات عن العائلة ".repeat(80) + "\nسطر جديد";
    const result = importGedcom(buffer(exportGedcom([{ ...family[0], notes }])));
    assert.equal(result.members[0].notes, notes);
  });
  it("uses repeatable foreign IDs without merging unrelated @I1@ records", () => {
    const a = buffer("0 HEAD\n0 @I1@ INDI\n1 NAME أحمد\n0 TRLR");
    const b = buffer("0 HEAD\n0 @I1@ INDI\n1 NAME محمد\n0 TRLR");
    assert.equal(importGedcom(a).members[0].id, importGedcom(a).members[0].id);
    assert.notEqual(importGedcom(a).members[0].id, importGedcom(b).members[0].id);
  });
  it("rejects invalid and empty files", () => {
    assert.throws(() => importGedcom(buffer("not a GEDCOM file")));
    assert.throws(() => importGedcom(buffer("0 HEAD\n0 TRLR")));
  });
  it("exports marriage as a family event and preserves personal event details", () => {
    const marriage = { id: "wedding", type: "marriage" as const, title: "زواج محمد وفاطمة", date: "1980-05-15" };
    const data = family.map(m => m.id === "dad" ? { ...m, events: [marriage] } : m);
    const text = exportGedcom(data);
    assert.ok(text.includes("1 MARR\r\n2 DATE 15 MAY 1980"));
    const result = importGedcom(buffer(text));
    assert.deepEqual(result.members[0].events, [{ ...marriage, description: undefined }]);
  });
});