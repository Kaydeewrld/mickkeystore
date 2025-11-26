import { useMutation, useQuery, UseQueryOptions } from "@tanstack/react-query";
import { api } from "./apiService";
import { toast } from "sonner";
import { AxiosError } from "axios";

export interface SparePartRequestData {
    product: string;
    part_name: string;
    part_number: string;
    quantity: number;
    priority: string;
    preferred_supplier: string;
    notes: string;
}

export interface SparePartRequestResponse {
    message: string;
    data: string;
}

export interface GetSparePart {
    branchId: string;
    status?: string;
    priority?: string
    supplier?: string
}

interface ErrorResponse {
    response: {
        data: {
            message: string;
            error: string;
            success: boolean;
        }
    }
}

export const engineerApi = {
    createSparePartRequest: async (sparePartRequestData: SparePartRequestData) => {
        return api.post<SparePartRequestResponse>(`/spare-part-requests`, sparePartRequestData);
      },
      getSparePartRequests: async (data: GetSparePart) => {
        const queryParams = new URLSearchParams();
        if (data.status)
          queryParams.append('status', data.status);
        if (data.priority)
          queryParams.append('priority', data.priority);
        if (data.supplier)
          queryParams.append('supplier', data.supplier);
        return api.get<SparePartRequestResponse>(`/spare-part-requests/branch/${data.branchId}?${queryParams.toString()}`);
      },
};

export const useCreateSparePartRequest = ()=>{
    return useMutation({
        mutationFn: engineerApi.createSparePartRequest,
        onSuccess: () => {
            toast.success("Spare part request created successfully");
        },
        onError: (error: ErrorResponse) => {
            toast.error(error.response?.data?.error);
        },
    });
}

export const useGetSpareParts = (
    params: GetSparePart,
)=> {
    return useQuery({   
        queryKey: ['spare-parts', params],
        queryFn: () => engineerApi.getSparePartRequests(params),
        onSuccess: () => {
            toast.success("Spare parts fetched successfully");
        },
        onError: (error: ErrorResponse) => {
            toast.error(error.response?.data?.error);
        },
    });
}