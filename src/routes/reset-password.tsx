import { createFileRoute } from "@tanstack/react-router";
import { BlankSurface } from "@/components/blank-surface";
export function ResetPassword() { return <BlankSurface />; }
export const Route = createFileRoute("/reset-password")({ component: ResetPassword });
