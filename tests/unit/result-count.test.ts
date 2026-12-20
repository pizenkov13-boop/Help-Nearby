import { test } from "node:test";
import assert from "node:assert/strict";
import { resultCountLabel } from "../../lib/i18n/resultCount";

test("result labels use Russian and English plural forms", () => {
  const counts = [0, 1, 2, 4, 5, 11, 21];
  assert.deepEqual(counts.map(n => resultCountLabel("ru", n)), ["организаций найдено", "организация найдена", "организации найдены", "организации найдены", "организаций найдено", "организаций найдено", "организация найдена"]);
  assert.deepEqual(counts.map(n => resultCountLabel("en", n)), ["organizations found", "organization found", "organizations found", "organizations found", "organizations found", "organizations found", "organizations found"]);
});
