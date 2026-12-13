import { createFileRoute } from "@tanstack/react-router";
import { BlankSurface } from "@/components/blank-surface";
export function CareerPage() { return <BlankSurface />; }
export const Route = createFileRoute("/career")({ component: CareerPage });
