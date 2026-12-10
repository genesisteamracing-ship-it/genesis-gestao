export type EngineeringActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export interface EngineeringWheelReadingDTO {
  id?: string;
  timeSeconds: number;
  rpm: number;
}

export interface EngineeringWheelMetricsDTO {
  peakRpm: number;
  decayRateRpmPerSec: number;
  spinDurationSec: number;
}

export interface EngineeringWheelDTO extends EngineeringWheelMetricsDTO {
  id: string;
  teamId: string;
  name: string;
  notes: string | null;
  weightGrams: number;
  diameterMm: number;
  momentOfInertiaGmm2: number | null;
  imageUrl: string;
  imagePath: string;
  readings: EngineeringWheelReadingDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface WheelComparisonHighlightDTO {
  bestPeakRpmIds: string[];
  bestDecayIds: string[];
  bestWeightIds: string[];
  bestInertiaIds: string[];
}

export interface UploadedEngineeringImageDTO {
  imageUrl: string;
  imagePath: string;
}
