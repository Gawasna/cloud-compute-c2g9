import "server-only";
import { NextResponse } from "next/server";
import {
  createApiHandler,
  ApiError,
  isValidUuid,
  profileCache,
  type Role,
} from "@/lib/auth/server";
import { query } from "@/lib/db/client";

export const PATCH = createApiHandler<{ id: string }>(
  async (request, { params, user }) => {
    const { id } = params;
    if (!isValidUuid(id)) {
      throw new ApiError(400, "Mã tài khoản không hợp lệ (yêu cầu định dạng UUID)");
    }
    if (user?.id === id) {
      throw new ApiError(400, "Không thể tự đổi vai trò");
    }

    const body = await request.json().catch(() => ({}));
    const role = body.role as Role;

    if (!["admin", "staff", "viewer"].includes(role)) {
      throw new ApiError(400, "Vai trò không hợp lệ");
    }

    const res = await query<{ id: string; role: Role; created_at?: string; updated_at?: string }>(
      "update public.profiles set role = $1 where id = $2 returning *",
      [role, id]
    );

    if (!res.rowCount) {
      throw new ApiError(404, "Tài khoản không tồn tại");
    }

    const row = res.rows[0];
    profileCache.delete(id); // apply the new role immediately on this instance
    return NextResponse.json({
      id: row.id,
      role: row.role,
      updated_at: row.updated_at ?? row.created_at,
    });
  },
  { roles: ["admin"] }
);
