import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  setAppLanguage,
  SUPPORTED_LANGUAGES,
  type AppLanguage,
} from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface LanguageSelectProps {
  className?: string;
  compact?: boolean;
}

export function LanguageSelect({ className, compact = false }: LanguageSelectProps) {
  const { t, i18n } = useTranslation();
  const currentLanguage: AppLanguage = i18n.language.startsWith("es") ? "es" : "en";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {!compact && (
        <span className="text-sm text-muted-foreground">{t("language.label")}</span>
      )}
      <Select
        value={currentLanguage}
        onValueChange={(value) => setAppLanguage(value as AppLanguage)}
      >
        <SelectTrigger
          size="sm"
          className={compact ? "w-[132px] bg-background/90" : "w-[180px]"}
        >
          <Languages className="h-4 w-4" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SUPPORTED_LANGUAGES.map((language) => (
            <SelectItem key={language.value} value={language.value}>
              {t(language.labelKey)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
