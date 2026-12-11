import { loadThresholds } from "@/lib/safety/table";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    loadThresholds();
  }
}
