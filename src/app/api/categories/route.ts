import "server-only";
import { NextResponse } from "next/server";
import { createApiHandler, ApiError } from "@/lib/auth/server";
import { query } from "@/lib/db/client";
import { normalizeText, normalizeOptionalText } from "@/lib/utils/normalize";
import { resolveCategoryOrderBy } from "@/lib/utils/sql";

export const GET = createApiHandler(
  async (_request, { searchParams }) => {
    const orderBy = resolveCategoryOrderBy(
      searchParams.get("sortBy"),
      searchParams.get("sortDir")
    );
    const res = await query(`select * from public.categories order by ${orderBy}`);
    return NextResponse.json(res.rows);
  },
  { roles: ["admin", "staff", "viewer"] }
);

export const POST = createApiHandler(
  async (request) => {
    const body = await request.json().catch(() => ({}));
    const name = normalizeText(body.name);
    const nameEn = normalizeOptionalText(body.nameEn ?? body.name_en);

    if (!name || name.length > 100) {
      throw new ApiError(400, "Tên danh mục không hợp lệ (tối đa 100 ký tự)");
    }
    if (nameEn && nameEn.length > 100) {
      throw new ApiError(400, "Tên tiếng Anh danh mục không hợp lệ (tối đa 100 ký tự)");
    }

    const res = await query(
      "insert into public.categories(name, name_en) values($1, $2) returning *",
      [name, nameEn]
    );
    return NextResponse.json(res.rows[0], { status: 201 });
  },
  { roles: ["admin"] }
);
