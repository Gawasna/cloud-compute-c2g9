import "server-only";
import { NextResponse } from "next/server";
import { createApiHandler, ApiError, isValidUuid } from "@/lib/auth/server";
import { query } from "@/lib/db/client";
import { normalizeText, normalizeOptionalText } from "@/lib/utils/normalize";

export const PATCH = createApiHandler<{ id: string }>(
  async (request, { params }) => {
    const { id } = params;
    if (!isValidUuid(id)) {
      throw new ApiError(400, "Mã danh mục không hợp lệ (yêu cầu định dạng UUID)");
    }

    const body = await request.json().catch(() => ({}));
    const name = normalizeText(body.name);
    if (!name || name.length > 100) {
      throw new ApiError(400, "Tên danh mục không hợp lệ (tối đa 100 ký tự)");
    }

    const hasNameEn =
      Object.prototype.hasOwnProperty.call(body, "nameEn") ||
      Object.prototype.hasOwnProperty.call(body, "name_en");

    let res;
    if (hasNameEn) {
      const nameEn = normalizeOptionalText(body.nameEn ?? body.name_en);
      if (nameEn && nameEn.length > 100) {
        throw new ApiError(400, "Tên tiếng Anh danh mục không hợp lệ (tối đa 100 ký tự)");
      }
      res = await query(
        "update public.categories set name = $1, name_en = $2 where id = $3 returning *",
        [name, nameEn, id]
      );
    } else {
      res = await query(
        "update public.categories set name = $1 where id = $2 returning *",
        [name, id]
      );
    }

    if (!res.rowCount) {
      throw new ApiError(404, "Không tìm thấy danh mục");
    }
    return NextResponse.json(res.rows[0]);
  },
  { roles: ["admin"] }
);

export const DELETE = createApiHandler<{ id: string }>(
  async (_request, { params }) => {
    const { id } = params;
    if (!isValidUuid(id)) {
      throw new ApiError(400, "Mã danh mục không hợp lệ (yêu cầu định dạng UUID)");
    }

    const res = await query("delete from public.categories where id = $1", [id]);
    if (!res.rowCount) {
      throw new ApiError(404, "Không tìm thấy danh mục");
    }

    return NextResponse.json({ deleted: true });
  },
  { roles: ["admin"] }
);
