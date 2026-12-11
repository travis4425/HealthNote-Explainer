import { loadThresholds } from "@/lib/safety/table";
import { loadKeywords, loadCues } from "@/lib/safety/conclusion-data";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    loadThresholds();
    loadKeywords();
    loadCues();
  }
}
