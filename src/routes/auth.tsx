import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { BlankSurface } from "@/components/blank-surface";
export function AuthPage(){return <BlankSurface />;}
export function AuthLayout(){const pathname=useLocation({select:location=>location.pathname});return <>{pathname==="/auth"&&<AuthPage/>}<Outlet/></>;}
export const Route=createFileRoute("/auth")({component:AuthLayout});
