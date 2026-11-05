import { ExpoSecureStoreAdapter } from '../api/supabase/storage';

export interface BodyMeasurement {
  id: string;
  date: string; // ISO date
  waist_cm: number; // Cintura
  chest_cm: number; // Pecho
  leg_cm: number; // Pierna
  arm_cm?: number; // Brazo
  hip_cm?: number; // Cadera
}

export interface MeasurementTrend {
  part: string;
  label: string;
  first: number;
  current: number;
  delta: number;
  percentage: number;
  status: 'loss' | 'gain' | 'equal';
}

export const measurementsService = {
  /**
   * Obtiene las mediciones corporales almacenadas localmente para el usuario.
   */
  async getMeasurements(userId: string = 'guest'): Promise<BodyMeasurement[]> {
    try {
      const raw = await ExpoSecureStoreAdapter.getItem(`body_measurements_${userId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('[measurementsService.getMeasurements] Error reading storage:', e);
    }
    return [];
  },

  /**
   * Registra una nueva toma de medidas corporales.
   */
  async addMeasurement(
    data: {
      waist_cm: number;
      chest_cm: number;
      leg_cm: number;
      arm_cm?: number;
      hip_cm?: number;
    },
    userId: string = 'guest'
  ): Promise<BodyMeasurement[]> {
    const list = await this.getMeasurements(userId);
    const newEntry: BodyMeasurement = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      waist_cm: data.waist_cm,
      chest_cm: data.chest_cm,
      leg_cm: data.leg_cm,
      arm_cm: data.arm_cm,
      hip_cm: data.hip_cm,
    };
    const updated = [newEntry, ...list];
    try {
      await ExpoSecureStoreAdapter.setItem(
        `body_measurements_${userId}`,
        JSON.stringify(updated)
      );
    } catch (e) {
      console.warn('[measurementsService.addMeasurement] Error saving storage:', e);
    }
    return updated;
  },

  /**
   * Calcula la evolución (pérdida o ganancia) comparando la primera y la última medición.
   */
  computeTrends(measurements: BodyMeasurement[]): MeasurementTrend[] {
    if (!measurements || measurements.length === 0) return [];

    // Ordenar de más antiguo a más reciente
    const sorted = [...measurements].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    const oldest = sorted[0];
    const latest = sorted[sorted.length - 1];

    const parts: { key: keyof BodyMeasurement; label: string }[] = [
      { key: 'waist_cm', label: 'Cintura' },
      { key: 'chest_cm', label: 'Pecho' },
      { key: 'leg_cm', label: 'Pierna' },
      { key: 'arm_cm', label: 'Brazo' },
      { key: 'hip_cm', label: 'Cadera' },
    ];

    return parts
      .filter((p) => latest[p.key] !== undefined && latest[p.key] !== null)
      .map((p) => {
        const firstVal = Number(oldest[p.key]) || Number(latest[p.key]);
        const currentVal = Number(latest[p.key]);
        const delta = Math.round((currentVal - firstVal) * 10) / 10;
        const pct = firstVal > 0 ? Math.round((delta / firstVal) * 1000) / 10 : 0;
        return {
          part: p.key,
          label: p.label,
          first: firstVal,
          current: currentVal,
          delta,
          percentage: pct,
          status: delta < 0 ? 'loss' : delta > 0 ? 'gain' : 'equal',
        };
      });
  },

  /**
   * Elimina un registro de medidas por su ID.
   */
  async deleteMeasurement(id: string, userId: string = 'guest'): Promise<BodyMeasurement[]> {
    const list = await this.getMeasurements(userId);
    const updated = list.filter((m) => m.id !== id);
    try {
      await ExpoSecureStoreAdapter.setItem(
        `body_measurements_${userId}`,
        JSON.stringify(updated)
      );
    } catch (e) {
      console.warn('[measurementsService.deleteMeasurement] Error saving storage:', e);
    }
    return updated;
  },
};
