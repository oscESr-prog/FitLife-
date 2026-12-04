import { describe, expect, it } from 'vitest';
import {
  buildNearbyStoreMapsUrl,
  getDeviceHardwareCapabilities,
  haversineDistanceKm,
  normalizeScannedBarcode,
  resolveNearestMexicoCity,
  vibrateDevice,
} from '../services/deviceHardwareService';

describe('Physical Device Hardware Service (GPS, Barcode, Haptics, Capabilities)', () => {
  it('resolves nearest Mexican city cleanly from GPS coordinates', () => {
    // Puebla Centro coordinates
    const puebla = resolveNearestMexicoCity(19.043, -98.198);
    expect(puebla.city).toBe('Puebla');
    expect(puebla.distanceKm).toBeLessThan(5);

    // Monterrey coordinates
    const mty = resolveNearestMexicoCity(25.675, -100.31);
    expect(mty.city).toBe('Monterrey');
    expect(mty.distanceKm).toBeLessThan(5);

    expect(haversineDistanceKm(19.4326, -99.1332, 19.0414, -98.2063)).toBeGreaterThan(95);
  });

  it('validates and normalizes scanned EAN-13, EAN-8, and UPC barcodes', () => {
    expect(normalizeScannedBarcode('7501055300075')).toBe('7501055300075');
    expect(normalizeScannedBarcode(' 7501-0205-50672 ')).toBe('7501020550672');
    expect(normalizeScannedBarcode('12345678')).toBe('12345678');
    expect(normalizeScannedBarcode('abc')).toBeNull();
    expect(normalizeScannedBarcode('12345')).toBeNull();
  });

  it('builds Google Maps store search URLs with and without GPS fix', () => {
    expect(buildNearbyStoreMapsUrl('Chedraui', 19.0414, -98.2063)).toBe(
      'https://www.google.com/maps/search/Chedraui/@19.0414,-98.2063,14z'
    );
    expect(buildNearbyStoreMapsUrl('Costco')).toBe(
      'https://www.google.com/maps/search/Costco+Mexico'
    );
  });

  it('detects device capabilities and handles vibration safely in headless environment', () => {
    const caps = getDeviceHardwareCapabilities();
    expect(typeof caps.camera).toBe('boolean');
    expect(typeof caps.geolocation).toBe('boolean');
    expect(typeof caps.vibration).toBe('boolean');
    expect(vibrateDevice('scan')).toBe(false);
  });
});
