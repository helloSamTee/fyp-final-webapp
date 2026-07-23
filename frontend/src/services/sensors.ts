import type { DistrictSensorData, TimePeriod, ApiResult } from "@/lib/types";
import { apiRequest } from "./api";

export async function getDistrictSensorData(
  districtId: string,
  timePeriod: TimePeriod
): Promise<ApiResult<DistrictSensorData>> {
  return apiRequest<DistrictSensorData>(
    `/sensors/${districtId}?period=${timePeriod}`
  );
}
