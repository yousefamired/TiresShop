import { Sun, Moon, Globe, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/contexts/AppContext";
import Logo from "./Logo";

interface HeaderProps {
  title: string;
  subtitle?: string;
  /** Opens the mobile navigation drawer. */
  onMenuClick?: () => void;
}

const Header = ({ title, subtitle, onMenuClick }: HeaderProps) => {
  const { t, language, setLanguage, theme, toggleTheme } = useApp();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70 sm:px-6">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        {/* Mobile: menu + compact logo mark */}
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 md:hidden"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <Logo variant="compact" className="h-8 w-8 shrink-0 md:hidden" />

        <div className="min-w-0">
          <h1 className="page-header truncate text-xl sm:text-2xl">{t(title)}</h1>
          {subtitle && <p className="truncate text-sm text-muted-foreground">{t(subtitle)}</p>}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          title={theme === "dark" ? "Light Mode" : "Dark Mode"}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>

        {/* Language Toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLanguage(language === "en" ? "ar" : "en")}
          className="flex items-center gap-1.5 px-2 font-medium"
          title={language === "en" ? "Switch to Arabic" : "Switch to English"}
        >
          <Globe className="h-4 w-4" />
          <span className="text-xs">{language === "en" ? "العربية" : "EN"}</span>
        </Button>
      </div>
    </header>
  );
};

export default Header;
