import "server-only";
import { NextResponse } from "next/server";
import { createApiHandler, ApiError } from "@/lib/auth/server";
import { query } from "@/lib/db/client";
import { normalizeText, normalizeOptionalText } from "@/lib/utils/normalize";

export const GET = createApiHandler(
  async () => {
    const res = await query("select * from public.units order by name");
    return NextResponse.json(res.rows);
  },
  { roles: ["admin", "staff", "viewer"] }
);

export const POST = createApiHandler(
  async (request) => {
    const body = await request.json().catch(() => ({}));
    const name = normalizeText(body.name);
    const symbol = normalizeText(body.symbol);
    const nameEn = normalizeOptionalText(body.nameEn ?? body.name_en);
    const symbolEn = normalizeOptionalText(body.symbolEn ?? body.symbol_en);

    if (!name || name.length > 60) {
      throw new ApiError(400, "Tên đơn vị tính không hợp lệ (tối đa 60 ký tự)");
    }
    if (!symbol || symbol.length > 20) {
      throw new ApiError(400, "Ký hiệu không hợp lệ (tối đa 20 ký tự)");
    }
    if (nameEn && nameEn.length > 60) {
      throw new ApiError(400, "Tên tiếng Anh đơn vị tính không hợp lệ (tối đa 60 ký tự)");
    }
    if (symbolEn && symbolEn.length > 20) {
      throw new ApiError(400, "Ký hiệu tiếng Anh không hợp lệ (tối đa 20 ký tự)");
    }

    const res = await query(
      "insert into public.units(name, symbol, name_en, symbol_en) values($1, $2, $3, $4) returning *",
      [name, symbol, nameEn, symbolEn]
    );
    return NextResponse.json(res.rows[0], { status: 201 });
  },
  { roles: ["admin"] }
);
