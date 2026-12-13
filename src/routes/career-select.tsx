import { createFileRoute } from "@tanstack/react-router";
import { BlankSurface } from "@/components/blank-surface";
export type CareerStart = { manager: string; clubId: string };
export function CareerSelect() { return <BlankSurface />; }
export const Route = createFileRoute("/career-select")({ component: CareerSelect });
