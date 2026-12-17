export function GET() {
  return Response.json({ status: "UP", service: "redsalud-dreamteam-frontend" }, {
    headers: { "Cache-Control": "no-store" },
  });
}
