import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useApp } from "@/contexts/AppContext";
import { cn } from "@/lib/utils";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

/** RTL-aware search field — replaces the copy-pasted search block on every page. */
export const SearchInput = ({ value, onChange, placeholder, className }: SearchInputProps) => {
  const { isRtl } = useApp();

  return (
    <div className={cn("relative w-full sm:max-w-xs", className)}>
      <Search
        className={cn(
          "pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground",
          isRtl ? "right-3" : "left-3",
        )}
      />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={isRtl ? "pr-9 pl-4" : "pl-9 pr-4"}
      />
    </div>
  );
};

export default SearchInput;
