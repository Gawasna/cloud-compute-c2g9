import "server-only";
import { NextResponse } from "next/server";
import {
  createApiHandler,
  ApiError,
  getSupabaseAdminClient,
  isValidUuid,
  profileCache,
} from "@/lib/auth/server";
import { query } from "@/lib/db/client";

export const PATCH = createApiHandler<{ id: string }>(
  async (request, { params, user }) => {
    const { id } = params;
    if (!isValidUuid(id)) {
      throw new ApiError(400, "Mã tài khoản không hợp lệ (yêu cầu định dạng UUID)");
    }
    if (user?.id === id) {
      throw new ApiError(400, "Không thể tự khóa hoặc mở khóa tài khoản");
    }

    const body = await request.json().catch(() => ({}));
    if (typeof body.isActive !== "boolean") {
      throw new ApiError(400, "Trạng thái isActive phải là giá trị boolean");
    }

    const isActive = body.isActive;
    const existing = await query<{ id: string; is_active: boolean }>(
      "select id, is_active from public.profiles where id = $1",
      [id]
    );

    if (!existing.rowCount) {
      throw new ApiError(404, "Tài khoản không tồn tại");
    }

    const admin = getSupabaseAdminClient();
    const { error: banError } = await admin.auth.admin.updateUserById(id, {
      ban_duration: isActive ? "none" : "876000h",
    });

    if (banError) {
      throw new ApiError(500, "Không thay đổi được trạng thái tài khoản trên Auth Service");
    }

    try {
      const result = await query<{ id: string; is_active: boolean; created_at?: string; updated_at?: string }>(
        "update public.profiles set is_active = $1 where id = $2 returning *",
        [isActive, id]
      );
      const row = result.rows[0];
      profileCache.delete(id); // lock/unlock takes effect immediately on this instance
      return NextResponse.json({
        id: row.id,
        is_active: row.is_active,
        updated_at: row.updated_at ?? row.created_at,
      });
    } catch (dbErr) {
      // Best-effort rollback of Supabase Auth ban if DB update fails
      await admin.auth.admin.updateUserById(id, {
        ban_duration: existing.rows[0].is_active ? "none" : "876000h",
      });
      throw dbErr;
    }
  },
  { roles: ["admin"] }
);
