import { useState, type ReactNode } from "react";
import { Controller, useFormContext, type FieldPath } from "react-hook-form";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import type { PlanFormValues } from "@/lib/plan/schema";

type Name = FieldPath<PlanFormValues>;
type Opt = { value: string; label: string };

function getError(errors: unknown, name: string): string | undefined {
  let cur: unknown = errors;
  for (const k of name.split(".")) {
    if (cur && typeof cur === "object") cur = (cur as Record<string, unknown>)[k];
    else return undefined;
  }
  const m = (cur as { message?: unknown } | undefined)?.message;
  return typeof m === "string" ? m : undefined;
}

export function Field({ name, label, required, hint, children, className }: { name: string; label: string; required?: boolean; hint?: string; children: ReactNode; className?: string }) {
  const { formState } = useFormContext<PlanFormValues>();
  const err = getError(formState.errors, name);
  return (
    <div className={cn("space-y-1.5", className)}>
      <label className="text-sm font-medium text-foreground">
        {label} {required ? <span className="text-destructive">*</span> : <span className="text-xs font-normal text-muted-foreground">(اختياري)</span>}
      </label>
      {children}
      {err ? <p className="text-xs text-destructive">{err}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function TextField({ name, label, required, hint, placeholder, multiline, inputMode, className, type }: { name: Name; label: string; required?: boolean; hint?: string; placeholder?: string; multiline?: boolean; inputMode?: "decimal" | "numeric" | "url"; className?: string; type?: string }) {
  const { register } = useFormContext<PlanFormValues>();
  return (
    <Field name={name} label={label} {...(required ? { required } : {})} {...(hint ? { hint } : {})} {...(className ? { className } : {})}>
      {multiline ? (
        <Textarea {...register(name)} placeholder={placeholder} rows={3} className="bg-surface" />
      ) : (
        <Input {...register(name)} placeholder={placeholder} inputMode={inputMode} type={type ?? "text"} className="bg-surface" />
      )}
    </Field>
  );
}

export function SelectField({ name, label, options, required, hint, className }: { name: Name; label: string; options: readonly Opt[]; required?: boolean; hint?: string; className?: string }) {
  const { control } = useFormContext<PlanFormValues>();
  return (
    <Field name={name} label={label} {...(required ? { required } : {})} {...(hint ? { hint } : {})} {...(className ? { className } : {})}>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Select value={(field.value as string) || undefined} onValueChange={field.onChange} dir="rtl">
            <SelectTrigger className="bg-surface"><SelectValue placeholder="اختر…" /></SelectTrigger>
            <SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
          </Select>
        )}
      />
    </Field>
  );
}

export function SearchSelectField({ name, label, options, required }: { name: Name; label: string; options: readonly Opt[]; required?: boolean }) {
  const { control } = useFormContext<PlanFormValues>();
  const [open, setOpen] = useState(false);
  return (
    <Field name={name} label={label} {...(required ? { required } : {})}>
      <Controller control={control} name={name} render={({ field }) => (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button type="button" className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-surface px-3 text-sm">
              <span className={field.value ? "" : "text-muted-foreground"}>{options.find((o) => o.value === field.value)?.label ?? "ابحث واختر…"}</span>
              <ChevronsUpDown className="h-4 w-4 opacity-50" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
            <Command dir="rtl">
              <CommandInput placeholder="ابحث…" />
              <CommandList>
                <CommandEmpty>لا نتائج</CommandEmpty>
                <CommandGroup>
                  {options.map((o) => (
                    <CommandItem key={o.value} value={o.label} onSelect={() => { field.onChange(o.value); setOpen(false); }}>
                      <Check className={cn("h-4 w-4", field.value === o.value ? "opacity-100" : "opacity-0")} />{o.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      )} />
    </Field>
  );
}

export function ChoiceField({ name, label, options, required, multiple, className }: { name: Name; label: string; options: readonly Opt[]; required?: boolean; multiple?: boolean; className?: string }) {
  const { control } = useFormContext<PlanFormValues>();
  return (
    <Field name={name} label={label} {...(required ? { required } : {})} {...(className ? { className } : {})}>
      <Controller control={control} name={name} render={({ field }) => {
        const val = field.value as string | string[];
        const isOn = (v: string) => (multiple ? (val as string[]).includes(v) : val === v);
        const toggle = (v: string) => {
          if (!multiple) return field.onChange(v);
          const arr = val as string[];
          let next = arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
          if (v === "none" && !arr.includes(v)) next = ["none"];
          else if (v !== "none") next = next.filter((x) => x !== "none");
          field.onChange(next);
        };
        return (
          <div className="flex flex-wrap gap-2" role={multiple ? "group" : "radiogroup"}>
            {options.map((o) => (
              <button key={o.value} type="button" role={multiple ? "checkbox" : "radio"} aria-checked={isOn(o.value)} onClick={() => toggle(o.value)}
                className={cn("rounded-full border px-3.5 py-1.5 text-sm transition-colors", isOn(o.value) ? "border-primary bg-primary text-primary-foreground" : "border-input bg-surface hover:border-primary/50 hover:bg-accent")}>
                {o.label}
              </button>
            ))}
          </div>
        );
      }} />
    </Field>
  );
}

export function TagsField({ name, label, required, placeholder }: { name: "business.targetMarkets"; label: string; required?: boolean; placeholder?: string }) {
  const { control } = useFormContext<PlanFormValues>();
  const [draft, setDraft] = useState("");
  return (
    <Field name={name} label={label} {...(required ? { required } : {})} hint="اكتب الدولة أو المدينة واضغط Enter أو زر الإضافة">
      <Controller control={control} name={name} render={({ field }) => {
        const add = () => {
          const parts = draft.split(/[،,]/).map((x) => x.trim()).filter(Boolean);
          if (parts.length) field.onChange([...new Set([...field.value, ...parts])].slice(0, 15));
          setDraft("");
        };
        return (
          <div className="rounded-md border border-input bg-surface p-2">
            <div className="flex flex-wrap gap-1.5">
              {field.value.map((m) => (
                <span key={m} className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-sm text-accent-foreground">
                  {m}<button type="button" aria-label={`حذف ${m}`} onClick={() => field.onChange(field.value.filter((x) => x !== m))}><X className="h-3 w-3" /></button>
                </span>
              ))}
              <input value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={add}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
                placeholder={placeholder} className="min-w-[140px] flex-1 bg-transparent px-1 py-1 text-sm outline-none" />
            </div>
          </div>
        );
      }} />
    </Field>
  );
}

export function SectionCard({ num, title, desc, children, id }: { num: number; title: string; desc: string; children: ReactNode; id: string }) {
  return (
    <section id={id} className="scroll-mt-6 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-7">
      <div className="mb-6 flex items-start gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-gradient font-display text-base font-bold text-primary-foreground">{num}</span>
        <div>
          <h2 className="text-xl font-bold text-navy">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
