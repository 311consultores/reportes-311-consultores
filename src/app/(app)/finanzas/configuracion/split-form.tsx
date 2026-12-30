"use client";

import { useState } from "react";
import { saveSplit } from "@/app/actions/finance";
import { ActionForm } from "@/components/action-form";
import { HelpTip } from "@/components/help-tip";
import { bpsToPercent, percentToBps, SPLIT_FIELDS, SPLIT_NET_GROUP, utilityBps, type SplitConfig } from "@/lib/ledger-shared";

const TIPS: Record<string, string> = {
  nomina: "Parte de cada cobro que se aparta para pagar sueldos. Se calcula sobre el ingreso neto (sin IVA).",
  ahorro: "Parte de cada cobro que se aparta como ahorro de la empresa.",
  navidad: "Parte de cada cobro que se aparta para el aguinaldo y la celebración de fin de año.",
  gastos: "Parte de cada cobro que se aparta para gastos pequeños del día a día (caja chica).",
  dev: "En proyectos de desarrollo, este porcentaje se descuenta primero para quien programó. Lo que queda es el nuevo 100 % que se reparte entre las demás cajas.",
  ivaImpuestos: "Parte del IVA cobrado que se aparta para pagar impuestos.",
  ivaGanancia: "Parte del IVA cobrado que se queda como ganancia interna.",
  ivaMarketing: "Parte del IVA cobrado que se destina a marketing.",
  socio: "Porcentaje de la utilidad que recibe cada socio. Entre los dos no pueden pasar de 100 %.",
};
const shown = (bps: number) => `${bpsToPercent(bps) || "0"} %`;

export function SplitForm({ config }: { config: SplitConfig }) {
  const groups = [...new Set(SPLIT_FIELDS.map((f) => f.group))];
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(SPLIT_FIELDS.map((f) => [f.key, bpsToPercent(config[f.key])])));

  // La utilidad general se calcula sola con lo que está escrito en el formulario
  const bps = (k: keyof SplitConfig) => percentToBps(vals[k] ?? "") ?? 0;
  const util = utilityBps({ nomina: bps("nomina"), ahorro: bps("ahorro"), navidad: bps("navidad"), gastos: bps("gastos") });
  const partner = Math.round((util * bps("socio")) / 10000); // lo que recibe cada socio, como % de la base

  return (
    <ActionForm action={saveSplit} submitLabel="Guardar porcentajes" successMessage="Porcentajes guardados. Se aplicarán a los próximos cobros." resetOnSuccess={false} className="space-y-6">
      {groups.map((g) => (
        <fieldset key={g} className="space-y-3 rounded-2xl border border-black/5 p-5 dark:border-white/10">
          <legend className="px-2 text-sm font-semibold tracking-tight">{g}</legend>
          <div className="grid gap-4 md:grid-cols-3">
            {SPLIT_FIELDS.filter((f) => f.group === g).map((f) => (
              <div key={f.key}>
                <label className="label" htmlFor={f.key}>{f.label}{TIPS[f.key] && <HelpTip text={TIPS[f.key]} label={`¿Qué es ${f.label}?`} />}</label>
                <div className="relative">
                  <input id={f.key} name={f.key} required inputMode="decimal" className="input pr-8" value={vals[f.key]} onChange={(e) => setVals((v) => ({ ...v, [f.key]: e.target.value }))} />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-zinc-500">%</span>
                </div>
                {f.key === "socio" && <p className="mt-1 text-xs text-zinc-500">Equivale a <strong>{shown(partner)}</strong> del ingreso neto para cada socio.</p>}
              </div>
            ))}
            {g === SPLIT_NET_GROUP && (
              <div>
                <label className="label" htmlFor="utilidad-general">Utilidad general<HelpTip text="Lo que sobra del ingreso neto después de apartar Nómina, Ahorro, Navidad y Gastos. De aquí sale la parte de cada socio." label="¿Qué es la utilidad general?" /></label>
                <div className="relative">
                  <input id="utilidad-general" readOnly tabIndex={-1} className="input pr-8 font-semibold" value={bpsToPercent(util) || "0"} aria-describedby="utilidad-general-hint" />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-zinc-500">%</span>
                </div>
                <p id="utilidad-general-hint" className="mt-1 text-xs text-zinc-500">Se calcula sola: 100 % menos Nómina, Ahorro, Navidad y Gastos.</p>
                {util < 0 && <p className="mt-1 text-xs text-destructive">Los porcentajes suman más de 100 %.</p>}
              </div>
            )}
          </div>
        </fieldset>
      ))}
    </ActionForm>
  );
}
