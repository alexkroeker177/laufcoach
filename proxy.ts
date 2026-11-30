import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (neu) => {
          neu.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          neu.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    }
  )

  const { data } = await supabase.auth.getClaims()
  const angemeldet = Boolean(data?.claims.sub)
  const pfad = request.nextUrl.pathname

  if (!angemeldet && pfad.startsWith("/dashboard")) {
    const ziel = request.nextUrl.clone()
    ziel.pathname = "/login"
    ziel.search = ""
    return NextResponse.redirect(ziel)
  }

  return response
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
}
