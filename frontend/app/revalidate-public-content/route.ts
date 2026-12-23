import { revalidateTag } from "next/cache";

import { PUBLIC_CONTENT_CACHE_TAG } from "@/features/public-site/api/public-site-api";
import {
  isValidRevalidateSecret,
  REVALIDATE_SECRET_HEADER,
} from "@/lib/revalidate/is-valid-revalidate-secret";

/** The backend calls this after a dashboard change, so the public pages show it at once. */
export async function POST(request: Request) {
  const isAllowed = isValidRevalidateSecret(
    request.headers.get(REVALIDATE_SECRET_HEADER),
    process.env.REVALIDATE_SECRET,
  );
  if (!isAllowed) {
    return Response.json({ refreshed: false }, { status: 401 });
  }
  revalidateTag(PUBLIC_CONTENT_CACHE_TAG, { expire: 0 });
  return Response.json({ refreshed: true });
}
