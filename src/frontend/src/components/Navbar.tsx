import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Loader2, LogIn, LogOut, Shield, UserCircle2 } from "lucide-react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useGetUserRole, useIsAdmin } from "../hooks/useQueries";

export default function Navbar() {
  const { identity, login, clear, isLoggingIn } = useInternetIdentity();
  const queryClient = useQueryClient();
  const isAuthenticated = !!identity;

  const { data: userRole } = useGetUserRole();
  const { data: isAdmin } = useIsAdmin();

  const handleAuth = async () => {
    if (isAuthenticated) {
      await clear();
      queryClient.clear();
    } else {
      login();
    }
  };

  const ROLE_STYLE: Record<string, string> = {
    admin: "bg-accent/20 text-accent-foreground border-accent/40",
    user: "bg-primary/15 text-primary border-primary/30",
    guest: "bg-muted text-muted-foreground border-border",
  };

  return (
    <header className="sticky top-0 z-50 bg-card/95 backdrop-blur border-b border-border shadow-xs">
      <div className="container mx-auto max-w-7xl flex items-center justify-between h-16 px-4">
        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2.5"
          data-ocid="nav.home_link"
        >
          <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary text-primary-foreground">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <span className="font-display font-bold text-lg text-foreground tracking-tight">
              Elect<span className="text-primary">Watch</span>
            </span>
            <span className="hidden sm:block text-[10px] text-muted-foreground uppercase tracking-widest leading-none">
              Election Monitor
            </span>
          </div>
        </Link>

        {/* Nav Links */}
        <nav className="hidden md:flex items-center gap-1">
          <Link
            to="/"
            className="px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
            data-ocid="nav.home_link"
          >
            Elections
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
              data-ocid="nav.admin_link"
            >
              Admin
            </Link>
          )}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {isAuthenticated && userRole && (
            <Badge
              variant="outline"
              className={`hidden sm:flex items-center gap-1 text-xs font-medium capitalize ${
                ROLE_STYLE[userRole] ?? ROLE_STYLE.guest
              }`}
            >
              <UserCircle2 className="w-3 h-3" />
              {userRole}
            </Badge>
          )}
          <Button
            size="sm"
            variant={isAuthenticated ? "outline" : "default"}
            onClick={handleAuth}
            disabled={isLoggingIn}
            className="gap-1.5"
            data-ocid={
              isAuthenticated ? "nav.logout_button" : "nav.login_button"
            }
          >
            {isLoggingIn ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isAuthenticated ? (
              <LogOut className="w-3.5 h-3.5" />
            ) : (
              <LogIn className="w-3.5 h-3.5" />
            )}
            {isLoggingIn ? "Signing in…" : isAuthenticated ? "Logout" : "Login"}
          </Button>
        </div>
      </div>
    </header>
  );
}
