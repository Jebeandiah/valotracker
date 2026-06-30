// app/api/cron/bulk-update/route.ts

import { updateAllStalePlayers } from "@/lib/db/playeractions";
import { after } from "next/server";

export async function GET(req: Request) {
  try {
    // Hand over the execution completely to Next.js background context
    after(async () => {
      try {
        await updateAllStalePlayers();
      } catch (err) {
        console.error("[Bulk Update Trigger Failure]:", err);
      }
    });

    // Instantly close the network connection with the client/cron runner
    return Response.json({
      message: "Bulk background sync task scheduled successfully.",
    });

  } catch (error) {
    console.error("[Bulk Update Endpoint Error]:", error);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}