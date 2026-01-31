// Deprecated: API-Football detailed stats sync was removed.
// This route is kept as a stub so old clients don't crash.
export async function POST() {
  return Response.json({
    ok: false,
    error:
      "Detailed external stats sync has been disabled. The app now uses only free FPL data.",
  });
}
