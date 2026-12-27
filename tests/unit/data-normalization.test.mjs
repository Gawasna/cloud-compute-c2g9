import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  OPAQUE_SKU_REGEX,
  normalizeText,
  normalizeOptionalText,
  normalizeSku,
  isValidSku,
  generateOpaqueSku,
} from "../../src/lib/utils/normalize.ts";
import { mapProductFromApi, mapMovementFromApi } from "../../src/components/dashboard/types.ts";

describe("Unit: data normalization and opaque SKU rules", () => {
  it("normalizeText normalizes Unicode NFC, straightens smart quotes, and collapses whitespace", () => {
    const nfd = "A\u0301o   s\u01a1   mi";
    assert.equal(normalizeText(nfd), "Áo sơ mi");
    assert.equal(normalizeText("  Men\u2019s  \u201CWhite\u201D   Shirt \n"), 'Men\'s "White" Shirt');
    assert.equal(normalizeOptionalText("   "), null);
    assert.equal(normalizeOptionalText("  Note  "), "Note");
  });

  it("isValidSku enforces 8-digit opaque numeric SKUs not starting with 0", () => {
    assert.equal(normalizeSku("  48291604  "), "48291604");
    assert.equal(isValidSku("48291604"), true);
    assert.equal(isValidSku("10000000"), true);
    assert.equal(isValidSku("99999999"), true);
    assert.equal(isValidSku("08291604"), false);
    assert.equal(isValidSku("ELE-001"), false);
    assert.equal(isValidSku("IP18"), false);
    assert.equal(isValidSku("4829160"), false);
    assert.equal(isValidSku("482916045"), false);
    assert.equal(isValidSku(""), false);
  });

  it("generateOpaqueSku produces valid unique 8-digit numeric SKUs", () => {
    const seen = new Set();
    for (let i = 0; i < 50; i++) {
      const sku = generateOpaqueSku();
      assert.match(sku, OPAQUE_SKU_REGEX);
      seen.add(sku);
    }
    assert.ok(seen.size >= 48);
  });

  it("mapProductFromApi respects locale for primary name, category, unit, and secondaryName", () => {
    const apiRow = {
      id: "prod-1",
      name: "Bàn phím cơ Keychron K2",
      name_en: "Keychron K2 Mechanical Keyboard",
      sku: "39527184",
      category_id: "cat-1",
      category_name: "Điện tử",
      category_name_en: "Electronics",
      unit_id: "unit-1",
      unit_symbol: "cái",
      unit_symbol_en: "pc",
      cost_price: "1750000.00",
      stock_quantity: 16,
      minimum_stock: 20,
      image_url: "https://cc-media-worker.hunglepy05.workers.dev/media/products/test.webp",
    };

    const viProduct = mapProductFromApi(apiRow, "vi");
    assert.equal(viProduct.name, "Bàn phím cơ Keychron K2");
    assert.equal(viProduct.secondaryName, "Keychron K2 Mechanical Keyboard");
    assert.equal(viProduct.category, "Điện tử");
    assert.equal(viProduct.unit, "cái");

    const enProduct = mapProductFromApi(apiRow, "en");
    assert.equal(enProduct.name, "Keychron K2 Mechanical Keyboard");
    assert.equal(enProduct.secondaryName, "Bàn phím cơ Keychron K2");
    assert.equal(enProduct.category, "Electronics");
    assert.equal(enProduct.unit, "pc");
  });

  it("mapMovementFromApi prioritizes actor_name over role display fallback", () => {
    const roleNames = { admin: "Administrator", staff: "Warehouse Staff" };
    const withName = mapMovementFromApi(
      {
        id: "mov-1",
        sku: "48291604",
        type: "IN",
        quantity: 5,
        performed_by: "user-1",
        actor_role: "admin",
        actor_name: "Quản trị viên",
        created_at: "2026-11-11T09:42:30.292Z",
        note: "Nhập kho lô đầu tiên",
      },
      roleNames
    );
    assert.equal(withName.actor, "Quản trị viên");

    const withoutName = mapMovementFromApi(
      {
        id: "mov-2",
        sku: "48291604",
        type: "OUT",
        quantity: 2,
        performed_by: "user-2",
        actor_role: "staff",
        actor_name: "",
        created_at: "2026-11-11T09:42:30.292Z",
        note: null,
      },
      roleNames
    );
    assert.equal(withoutName.actor, "Warehouse Staff");
  });
});
