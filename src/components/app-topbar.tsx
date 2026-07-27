import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Search, Moon, Sun, ChevronDown, UserRound, Shield, Wallet, LogOut } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
import { useRole } from "@/lib/role-store";
import { useAuth, logout } from "@/lib/auth-store";
import { useNavigate } from "@tanstack/react-router";

export function AppTopbar() {
  const [role, setRole] = useRole();
  const [user] = useAuth();
  const navigate = useNavigate();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const roleLabel = { admin: "Administrator", accountant: "Accountant", parent: "Parent" }[role];
  const RoleIcon = role === "parent" ? UserRound : role === "accountant" ? Wallet : Shield;

  const handleLogout = () => {
    logout();
    navigate({ to: "/login" });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/60 bg-background/60 px-3 backdrop-blur-xl sm:px-6">
      <SidebarTrigger />
      <div className="relative hidden max-w-md flex-1 md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search students, receipts, transactions…" className="glass-soft pl-9" />
      </div>
      <div className="flex-1 md:hidden" />
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => setDark(d => !d)} aria-label="Toggle theme">
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="glass-soft gap-2">
              <RoleIcon className="h-4 w-4 text-primary" />
              <span className="hidden text-sm sm:inline">{user?.name || roleLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Switch role</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => { setRole("admin"); navigate({ to: "/" }); }}>
              <Shield className="mr-2 h-4 w-4" /> Administrator
              {role === "admin" && <Badge variant="secondary" className="ml-auto">Active</Badge>}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => { setRole("accountant"); navigate({ to: "/" }); }}>
              <Wallet className="mr-2 h-4 w-4" /> Accountant
              {role === "accountant" && <Badge variant="secondary" className="ml-auto">Active</Badge>}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => { setRole("parent"); navigate({ to: "/parent" }); }}>
              <UserRound className="mr-2 h-4 w-4" /> Parent
              {role === "parent" && <Badge variant="secondary" className="ml-auto">Active</Badge>}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-destructive">
              <LogOut className="mr-2 h-4 w-4" /> Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
