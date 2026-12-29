import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import Logo from "@/components/layout/Logo";
import { useApp } from "@/contexts/AppContext";

const NotFound = () => {
  const location = useLocation();
  const { t } = useApp();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="tread-pattern flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6 text-center">
      <Logo />
      <div>
        <p className="text-7xl font-extrabold tracking-tight text-primary">404</p>
        <h1 className="mt-2 text-2xl font-bold text-foreground">{t("notFound.title")}</h1>
        <p className="mt-1 text-muted-foreground">{t("notFound.desc")}</p>
      </div>
      <Button asChild>
        <Link to="/">
          <Home className="me-2 h-4 w-4" />
          {t("notFound.back")}
        </Link>
      </Button>
    </div>
  );
};

export default NotFound;
