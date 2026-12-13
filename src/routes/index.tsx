import { createFileRoute } from "@tanstack/react-router";
import { BlankSurface } from "@/components/blank-surface";
export function HomeRouteComponent() { return <BlankSurface />; }
export const Route = createFileRoute("/")({ component: HomeRouteComponent });
