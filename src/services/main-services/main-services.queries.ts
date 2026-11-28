import { useQuery } from "@tanstack/react-query";
import apiClient from "@/services/api-client";
import type { CipApiResponse } from "@/types";
import { mapMainServiceDetail } from "./main-services.mapper";
import type {
  ActiveMainServiceSummaryItem,
  ActiveMainServicesSummaryData,
  MainServiceDetailData,
  ServiceCardViewModel,
  ServiceDetailViewModel,
} from "./main-services.types";
import { formatPrice } from "@/lib/format";

export const mainServiceKeys = {
  all: ["main-services"] as const,
  activeSummary: () => [...mainServiceKeys.all, "active-summary"] as const,
  detail: (id: string) => [...mainServiceKeys.all, "detail", id] as const,
};

const FALLBACK_CARD_IMAGE = "/images/home/service-vip-services.svg";

function resolveImageUrl(item: ActiveMainServiceSummaryItem): string {
  const image = item.mainImage;
  if (!image) return FALLBACK_CARD_IMAGE;
  if (image.isMainImage && image.cdnImage) return image.cdnImage;
  return image.localImage || image.cdnImage || FALLBACK_CARD_IMAGE;
}

export function mapActiveSummaryToServiceCards(
  items: ActiveMainServiceSummaryItem[],
): ServiceCardViewModel[] {
  return items
    .filter((item) => item.mainService.status === "ACTIVE")
    .map((item) => ({
      id: item.mainService.id,
      title: item.mainService.name,
      price: item.minPrice?.price != null ? formatPrice(item.minPrice.price) : "—",
      imageUrl: resolveImageUrl(item),
      isMainService: item.mainService.isMainService,
      // imagePosition stays undefined so ServiceCard uses its design default
    }));
}

async function fetchActiveMainServicesSummary(): Promise<ServiceCardViewModel[]> {
  const { data } = await apiClient.get<CipApiResponse<ActiveMainServicesSummaryData>>(
    "/main-services/active-summary",
    { skipAuth: true },
  );

  return mapActiveSummaryToServiceCards(data.data?.list ?? []);
}

export async function fetchMainServiceDetail(id: string): Promise<ServiceDetailViewModel> {
  const { data } = await apiClient.get<CipApiResponse<MainServiceDetailData>>(
    `/main-services/detail/${id}`,
    { skipAuth: true },
  );

  if (!data.data) {
    throw { message: "خدمت یافت نشد.", status: 404 };
  }

  return mapMainServiceDetail(data.data);
}

export function useActiveMainServices() {
  return useQuery<ServiceCardViewModel[]>({
    queryKey: mainServiceKeys.activeSummary(),
    queryFn: fetchActiveMainServicesSummary,
  });
}

/** Raw ACTIVE main services for reservation service picker cards. */
export function useActiveMainServiceItems(enabled = true) {
  return useQuery<ActiveMainServiceSummaryItem[]>({
    queryKey: [...mainServiceKeys.activeSummary(), "raw"] as const,
    queryFn: async (): Promise<ActiveMainServiceSummaryItem[]> => {
      const { data } = await apiClient.get<CipApiResponse<ActiveMainServicesSummaryData>>(
        "/main-services/active-summary",
        { skipAuth: true },
      );
      return (data.data?.list ?? []).filter(
        (item) =>
          item.mainService.status === "ACTIVE" && item.mainService.isMainService === true,
      );
    },
    enabled,
    staleTime: 60 * 1000,
  });
}

/** Raw ACTIVE non-main services for reservation add-on service picker. */
export function useActiveSubServiceItems(enabled = true) {
  return useQuery<ActiveMainServiceSummaryItem[]>({
    queryKey: [...mainServiceKeys.activeSummary(), "sub"] as const,
    queryFn: async (): Promise<ActiveMainServiceSummaryItem[]> => {
      const { data } = await apiClient.get<CipApiResponse<ActiveMainServicesSummaryData>>(
        "/main-services/active-summary",
        { skipAuth: true },
      );
      return (data.data?.list ?? []).filter(
        (item) =>
          item.mainService.status === "ACTIVE" && item.mainService.isMainService === false,
      );
    },
    enabled,
    staleTime: 60 * 1000,
  });
}

export function useMainServiceDetail(id: string) {
  return useQuery<ServiceDetailViewModel>({
    queryKey: mainServiceKeys.detail(id),
    queryFn: () => fetchMainServiceDetail(id),
    enabled: Boolean(id),
  });
}
