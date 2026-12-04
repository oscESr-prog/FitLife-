import React, { useId, useState } from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  calculateNom051Seals,
  scaleNutrients,
  type NutrientsPer100,
} from '../../utils/nom051Calculator';

interface NutritionFactsLabelProps {
  productName: string;
  brand?: string;
  storeName?: string;
  packageLabel?: string;
  packageWeightG: number;
  estimatedPriceMxn?: number;
  nutrientsPer100: NutrientsPer100;
  defaultPortionG?: number;
}

export const NutritionFactsLabel: React.FC<NutritionFactsLabelProps> = ({
  productName,
  brand,
  storeName,
  packageLabel,
  packageWeightG,
  estimatedPriceMxn,
  nutrientsPer100,
  defaultPortionG = 100,
}) => {
  const [portionG, setPortionG] = useState(
    Math.min(Math.max(10, defaultPortionG), Math.max(100, packageWeightG))
  );
  const portionId = useId();
  const unit = nutrientsPer100.isLiquid ? 'ml' : 'g';

  const seals = calculateNom051Seals(nutrientsPer100);
  const per100 = scaleNutrients(nutrientsPer100, 100);
  const perPortion = scaleNutrients(nutrientsPer100, portionG);
  const perPackage = scaleNutrients(nutrientsPer100, packageWeightG);

  return (
    <div className="space-y-4">
      {/* Encabezado de empaque y precio MXN */}
      <div className="p-4 rounded-2xl bg-[var(--fl-surface)] border border-[var(--fl-border)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            {storeName && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fl-carbs)] block">
                {storeName}
              </span>
            )}
            <h3 className="text-base font-extrabold m-0 text-[var(--fl-text-primary)]">
              {productName}
            </h3>
            <p className="text-xs text-[var(--fl-text-secondary)] m-0">
              {brand ? `${brand} · ` : ''}
              {packageLabel || `${packageWeightG} ${unit}`}
            </p>
          </div>
          {estimatedPriceMxn !== undefined && (
            <div className="text-end">
              <div className="text-lg font-black tabular-nums">
                ${estimatedPriceMxn.toFixed(2)}{' '}
                <span className="text-xs font-semibold text-[var(--fl-text-muted)]">MXN</span>
              </div>
              <div className="text-[11px] text-[var(--fl-text-muted)]">Precio aprox.</div>
            </div>
          )}
        </div>

        {/* Sellos NOM-051 */}
        <div className="pt-2 border-t border-[var(--fl-border)]">
          {seals.length === 0 ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--fl-carbs)]/15 border border-[var(--fl-carbs)]/40 text-xs font-extrabold text-[var(--fl-carbs)]">
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>0 Sellos — Alimento Base FitLife+</span>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5" aria-label="Sellos de advertencia NOM-051">
                {seals.map((seal) => (
                  <div
                    key={seal.id}
                    title={seal.reason}
                    className="nom051-octagon w-16 h-16 flex flex-col items-center justify-center text-center p-1 select-none"
                  >
                    <span className="text-[8px] font-black leading-tight tracking-tight">
                      {seal.line1}
                    </span>
                    <span className="text-[8px] font-black leading-tight tracking-tight">
                      {seal.line2}
                    </span>
                  </div>
                ))}
              </div>
              <ul className="list-none m-0 p-0 space-y-0.5 text-[11px] text-[var(--fl-text-secondary)]">
                {seals.map((seal) => (
                  <li key={seal.id} className="flex items-center gap-1.5">
                    <ShieldAlert size={12} className="text-[var(--fl-warning)] shrink-0" aria-hidden="true" />
                    <span>
                      <strong>
                        {seal.line1} {seal.line2}:
                      </strong>{' '}
                      {seal.reason}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Control de porción interactivo */}
      <div className="p-3.5 rounded-xl bg-[var(--fl-surface)] border border-[var(--fl-border)] space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <label htmlFor={portionId} className="font-bold text-[var(--fl-text-primary)]">
            Simular porción ({unit})
          </label>
          <span className="font-extrabold tabular-nums text-[var(--fl-carbs)]">
            {portionG} {unit}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <input
            id={portionId}
            type="range"
            min={15}
            max={Math.min(1000, Math.max(250, packageWeightG))}
            step={5}
            value={portionG}
            onChange={(e) => setPortionG(Number(e.target.value))}
            className="flex-1"
          />
          <input
            type="number"
            aria-label={`Cantidad exacta en ${unit}`}
            min={1}
            max={10000}
            value={portionG}
            onChange={(e) => {
              const n = parseInt(e.target.value, 10);
              if (!Number.isNaN(n) && n > 0) setPortionG(n);
            }}
            className="w-20 px-2 py-1 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-xs font-bold text-end"
          />
        </div>
      </div>

      {/* Declaración Nutrimental (NOM-051) */}
      <div className="fl-table-wrapper">
        <table className="fl-table">
          <caption className="text-start px-4 py-3 text-sm font-black uppercase tracking-wide border-b-2 border-[var(--fl-text-primary)] bg-[var(--fl-surface-elevated)]">
            Declaración Nutrimental Aproximada (NOM-051 MX)
          </caption>
          <thead>
            <tr>
              <th scope="col">Nutrimento</th>
              <th scope="col">Por 100 {unit}</th>
              <th scope="col">
                Porción ({portionG} {unit})
              </th>
              <th scope="col">Envase ({packageWeightG} {unit})</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            <tr>
              <th scope="row">Contenido energético</th>
              <td>
                <strong>{per100.calories} kcal</strong>
                <span className="block text-[11px] text-[var(--fl-text-muted)]">
                  ({per100.kilojoules} kJ)
                </span>
              </td>
              <td>
                <strong>{perPortion.calories} kcal</strong>
                <span className="block text-[11px] text-[var(--fl-text-muted)]">
                  ({perPortion.kilojoules} kJ)
                </span>
              </td>
              <td>
                <strong>{perPackage.calories.toLocaleString('es-MX')} kcal</strong>
                <span className="block text-[11px] text-[var(--fl-text-muted)]">
                  ({perPackage.kilojoules.toLocaleString('es-MX')} kJ)
                </span>
              </td>
            </tr>
            <tr>
              <th scope="row">Proteínas</th>
              <td className="font-bold text-[var(--fl-protein)]">{per100.protein} g</td>
              <td className="font-bold text-[var(--fl-protein)]">{perPortion.protein} g</td>
              <td className="font-bold text-[var(--fl-protein)]">{perPackage.protein} g</td>
            </tr>
            <tr>
              <th scope="row">Grasas totales</th>
              <td className="font-semibold text-[var(--fl-fat)]">{per100.fat} g</td>
              <td className="font-semibold text-[var(--fl-fat)]">{perPortion.fat} g</td>
              <td className="font-semibold text-[var(--fl-fat)]">{perPackage.fat} g</td>
            </tr>
            <tr>
              <th scope="row" className="ps-6 font-normal text-[var(--fl-text-secondary)]">
                Grasas saturadas
              </th>
              <td>{per100.satFat} g</td>
              <td>{perPortion.satFat} g</td>
              <td>{perPackage.satFat} g</td>
            </tr>
            <tr>
              <th scope="row">Hidratos de carbono disponibles</th>
              <td className="font-semibold text-[var(--fl-carbs)]">{per100.carbs} g</td>
              <td className="font-semibold text-[var(--fl-carbs)]">{perPortion.carbs} g</td>
              <td className="font-semibold text-[var(--fl-carbs)]">{perPackage.carbs} g</td>
            </tr>
            <tr>
              <th scope="row" className="ps-6 font-normal text-[var(--fl-text-secondary)]">
                Azúcares
              </th>
              <td>{per100.sugars} g</td>
              <td>{perPortion.sugars} g</td>
              <td>{perPackage.sugars} g</td>
            </tr>
            <tr>
              <th scope="row">Fibra dietética</th>
              <td>{per100.fiber} g</td>
              <td>{perPortion.fiber} g</td>
              <td>{perPackage.fiber} g</td>
            </tr>
            <tr>
              <th scope="row">Sodio</th>
              <td>{per100.sodiumMg} mg</td>
              <td>{perPortion.sodiumMg} mg</td>
              <td>{perPackage.sodiumMg.toLocaleString('es-MX')} mg</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
