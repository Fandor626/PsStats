import assert from "node:assert/strict";
import { test } from "node:test";
import { csvCell, toCsv } from "../src/domain/csv.ts";

test("екранування лапок і ком", () => {
  assert.equal(csvCell('a "b", c'), '"a ""b"", c"');
  assert.equal(csvCell(null), "");
  assert.equal(csvCell(12.5), "12.5");
});

test("формули нейтралізуються, від'ємні числа ні", () => {
  assert.equal(csvCell("=SUM(A1)"), "'=SUM(A1)");
  assert.equal(csvCell("-5"), "-5");
});

test("toCsv має BOM і CRLF", () => {
  const out = toCsv(["a", "b"], [[1, "x"]]);
  assert.ok(out.startsWith("\uFEFFa,b\r\n1,x"));
});
