import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "./apiService";
import { toast } from "sonner";

export interface SparePartRequestData {
    part_name: string;
    part_number: string;
    quantity: number;
    priority: string;
    preferred_supplier: string;
    notes: string;
    price: number;
}

export interface SparePartRequestResponse {
    message: string;
    data: {
        "_id": string;
        "product": {
            "_id": string;
            "itemName": string;
        };
        "part_name": string;
        "part_number": string;
        "quantity": number;
        "priority": string;
        "preferred_supplier": string;
        "branch": {
            "_id": string;	
            "name": string;
        };
        "user": {
            "_id": string;
            "firstName": string;
            "lastName": string;
            
            "staffId": string;
        };
        "notes": string;
        "price": string;
        "status": string;
        "createdAt": string;
        "updatedAt": string;
        "__v": number;
    }[];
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
      updateSparePartRequest: async (id: string, sparePartRequestData: Partial<SparePartRequestData>) => {
        return api.patch<SparePartRequestResponse>(`/spare-part-requests/${id}`, sparePartRequestData);
      },
      getSparePartRequests: async (data: GetSparePart) => {
        // Ensure branchId is a string (extract _id if it's an object)
        let branchId: string;
        if (typeof data.branchId === 'string') {
          branchId = data.branchId;
        } else if (data.branchId && typeof data.branchId === 'object' && '_id' in data.branchId) {
          branchId = (data.branchId as { _id: string })._id;
        } else {
          throw new Error('Invalid branchId: must be a string or object with _id property');
        }

        // Build query params only for defined values
        const queryParams = new URLSearchParams();
        if (data.status && data.status.trim()) {
          queryParams.append('status', data.status.trim());
        }
        if (data.priority && data.priority.trim()) {
          queryParams.append('priority', data.priority.trim());
        }
        if (data.supplier && data.supplier.trim()) {
          queryParams.append('supplier', data.supplier.trim());
        }

        // Construct URL with query params only if they exist
        const queryString = queryParams.toString();
        const url = `/spare-part-requests/branch/${branchId}${queryString ? `?${queryString}` : ''}`;
        
        return api.get<SparePartRequestResponse>(url);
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

export const useUpdateSparePartRequest = ()=>{
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: Partial<SparePartRequestData> }) => 
            engineerApi.updateSparePartRequest(id, data),
        onSuccess: () => {
            toast.success("Spare part request updated successfully");
        },
        onError: (error: ErrorResponse) => {
            toast.error(error.response?.data?.error);
        },
    });
}

export const useGetSpareParts = (
    params: GetSparePart,
    options?: { enabled?: boolean }
)=> {
    return useQuery({   
        queryKey: ['spare-parts', params],
        queryFn: () => engineerApi.getSparePartRequests(params),
        enabled: options?.enabled !== false && !!params.branchId && typeof params.branchId === 'string',
        onSuccess: () => {
            toast.success("Spare parts fetched successfully");
        },
        onError: (error: ErrorResponse) => {
            toast.error(error.response?.data?.error);
        },
    });
}