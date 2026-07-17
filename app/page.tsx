import type { Metadata } from "next";
import { buildDashboardData } from "@/lib/dashboard";
import { EvalForgeDashboard } from "./EvalForgeDashboard";

export const metadata: Metadata = {
  title: "EvalForge — AI release audit",
  description:
    "Compare an AI release with its baseline and catch quality or safety regressions before launch.",
};

export default function Home() {
  return (
    <EvalForgeDashboard initialData={buildDashboardData("candidate", [])} />
  );
}
