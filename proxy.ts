import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  getWorkspaceBasePath,
  isAdminWorkspacePath,
} from "@/lib/auth/workspaces";

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const pathname = request.nextUrl.pathname;

  if (!url || !anonKey) {
    if (isAdminWorkspacePath(pathname)) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isAdminWorkspacePath(pathname)) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirectTo", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const { data: profile } = await supabase
      .from("admin_profiles")
      .select("is_active")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!profile?.is_active) {
      return NextResponse.redirect(new URL("/pending-access", request.url));
    }
  }

  if (pathname === "/login" && user) {
    const { data: profile } = await supabase
      .from("admin_profiles")
      .select("role, is_active")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profile?.is_active) {
      if (profile.role === "super_admin") {
        return NextResponse.redirect(new URL("/council", request.url));
      }

      const { data: memberships } = await supabase
        .from("admin_team_memberships")
        .select("teams:team_id ( slug )")
        .eq("user_id", user.id)
        .limit(1);

      const row = memberships?.[0];
      const team = row
        ? Array.isArray(row.teams)
          ? row.teams[0]
          : row.teams
        : null;
      const target = team?.slug
        ? getWorkspaceBasePath(team.slug)
        : "/pending-access";

      return NextResponse.redirect(new URL(target, request.url));
    }
  }

  return response;
}
