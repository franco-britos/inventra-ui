import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface FilterOption {
  value: string;
  label: string;
}

interface SelectFilter {
  type?: "select";
  key: string;
  label: string;
  allLabel?: string;
  options: FilterOption[];
  width?: string;
}

interface InputFilter {
  type: "input";
  key: string;
  label: string;
  inputType?: "text" | "number";
  placeholder?: string;
  min?: string;
  max?: string;
  step?: string;
  width?: string;
}

interface SearchSelectFilter {
  type: "search-select";
  key: string;
  label: string;
  placeholder?: string;
  options: FilterOption[];
  width?: string;
  storeValue?: "label" | "value";
}

export type FilterDef = SelectFilter | InputFilter | SearchSelectFilter;

interface FilterCardProps {
  filters: FilterDef[];
  values: Record<string, string | undefined>;
  onChange: (key: string, value: string | undefined) => void;
}

interface SearchSelectInputProps {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  placeholder?: string;
  options: FilterOption[];
  width?: string;
  storeValue?: "label" | "value";
}

export function SearchSelectInput({
  value,
  onChange,
  placeholder,
  options,
  width,
  storeValue = "label",
}: SearchSelectInputProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, []);

  const filteredOptions = useMemo(() => {
    const q = (value ?? "").trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, value]);

  return (
    <div ref={containerRef} className={`relative ${width ?? "w-[220px]"}`}>
      <Input
        type="text"
        placeholder={placeholder ?? t("common.search")}
        value={value ?? ""}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value || undefined);
          setOpen(true);
        }}
      />
      {open && (
        <div className="absolute z-50 mt-1 max-h-56 w-full overflow-auto rounded-md border bg-popover p-1 shadow-md">
          {filteredOptions.length === 0 ? (
            <button
              type="button"
              className="w-full rounded-sm px-2 py-1.5 text-left text-sm text-muted-foreground"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange(undefined);
                setOpen(false);
              }}
            >
              {t("common.noMatches", { defaultValue: "No matches" })}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="w-full rounded-sm px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(undefined);
                  setOpen(false);
                }}
              >
                {t("common.all")}
              </button>
              {filteredOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(storeValue === "value" ? opt.value : opt.label);
                    setOpen(false);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function FilterCard({ filters, values, onChange }: FilterCardProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{t("common.filters", { defaultValue: "Filters" })}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-end gap-4">
        {filters.map((f) => (
          <div key={f.key} className="space-y-1">
            <Label className="text-xs text-muted-foreground">{f.label}</Label>
            {f.type === "input" ? (
              <Input
                type={f.inputType ?? "text"}
                placeholder={f.placeholder}
                min={f.min}
                max={f.max}
                step={f.step}
                className={f.width ?? "w-[180px]"}
                value={values[f.key] ?? ""}
                onKeyDown={(e) => {
                  if (
                    f.inputType === "number" &&
                    ["e", "E", "+", "-", "."].includes(e.key)
                  ) {
                    e.preventDefault();
                  }
                }}
                onChange={(e) => {
                  let val = e.target.value;
                  if (f.inputType === "number") {
                    val = val.replace(/[^0-9]/g, "");
                    if (f.max && val && parseInt(val) > parseInt(f.max)) {
                      val = f.max;
                    }
                  }
                  onChange(f.key, val || undefined);
                }}
              />
            ) : f.type === "search-select" ? (
              <SearchSelectInput
                value={values[f.key]}
                onChange={(v) => onChange(f.key, v)}
                placeholder={f.placeholder}
                options={f.options}
                width={f.width}
                storeValue={f.storeValue}
              />
            ) : (
              <Select
                value={values[f.key] ?? "all"}
                onValueChange={(v) =>
                  onChange(f.key, v === "all" ? undefined : v)
                }
              >
                <SelectTrigger className={f.width ?? "w-[180px]"}>
                  <SelectValue placeholder={f.allLabel ?? t("common.all")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{f.allLabel ?? t("common.all")}</SelectItem>
                  {f.options.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
