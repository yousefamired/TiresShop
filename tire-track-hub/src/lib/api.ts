import { ApiError, apiErrorFromResponse } from "./errors";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:7777" +
    "";

export interface Brand {
  id?: number;
  name: string;
  country: string;
  logoUrl?: string;
}

export interface TireModel {
  id?: number;
  name: string;
  description?: string;
  season: "SUMMER" | "WINTER" | "ALL_SEASON" | "OFF_ROAD";
  brandId: number;
  brandName?: string;
  brandCountry?: string;
}

export interface Tire {
  id?: number;
  width: number;
  aspectRatio: number;
  diameter: number;
  construction: string;
  loadIndex: number;
  speedRating: string;
  productionWeek?: number;
  productionYear?: number;
  modelId: number;
  modelName?: string;
  brandName?: string;
  brandCountry?: string;
  itemCode?: string;
}

export interface Battery {
  id?: number;
  brandId: number;
  brandName?: string;
  modelName: string;
  voltage: number;
  capacityAh: number;
  coldCrankingAmps: number;
  terminalType?: string;
}

export interface Product {
  id: number;
  itemCode?: string;
  generateFullName?: string;
}

export interface InventoryItem {
  id: number;
  product: {
    id: number;
    width?: number;
    aspectRatio?: number;
    diameter?: number;
    construction?: string;
    loadIndex?: number;
    speedRating?: string;
    productionWeek?: number;
    productionYear?: number;
    tireModel?: {
      id: number;
      name: string;
      brand: Brand;
    };
    brand?: Brand;
    modelName?: string;
    voltage?: number;
    capacityAh?: number;
  };
  quantity: number;
  price: number;
  originalPrice?: number;
  itemCode: string;
}

export interface InventoryDTO {
  id?: number;
  productId: number;
  price: number;
  originalPrice?: number;
  quantity: number;
  productCode?: string;
  productName?: string;
}

export interface Customer {
  id?: number;
  name: string;
  phone: string;
  carModel?: string;
  carPlateNumber?: string;
  noOfOrders?: number;
}

export interface OrderItemRequest {
  productId: number;
  quantity: number;
}

export interface ServiceItemRequest {
  serviceCatalogId?: number;
  customServiceName?: string;
  quantity: number;
  price: number;
}

export interface OrderRequest {
  customerId?: number;
  customerName: string;
  customerPhone: string;
  items: OrderItemRequest[];
  services: ServiceItemRequest[];
  taxRate: number;
  discountRate: number;
}

export interface OrderItemsDTO {
  quantity: number;
  productId: number;
  productName: string;
  price: number;
}

export interface OrderServicesDTO {
  quantity: number;
  serviceId: number;
  serviceName: string;
  price: number;
}

export interface OrderDTO {
  id: number;
  customerId?: number;
  customerName: string;
  customerPhone: string;
  orderDate: string;
  subTotal?: number;
  discountRate?: number;
  discountAmount?: number;
  taxRate?: number;
  taxAmount?: number;
  totalAmount: number;
  itemsQuantity: number;
  items: OrderItemsDTO[];
  services: OrderServicesDTO[];
  hasInstallmentPlan?: boolean;
  installmentStatus?: "ONGOING" | "PAID" | null;
  installmentPaidAmount?: number | null;
  installmentRemainingAmount?: number | null;
}

export interface ServiceCatalog {
  id?: number;
  name: string;
  description: string;
  price: number;
}

export interface Worker {
  id?: number;
  name: string;
  phone: string;
  dailyRate: number;
  monthlySalary?: number;
  status: "ACTIVE" | "FIRED" | "ON_LEAVE" | string;
  jobTitle: string;
}

export interface ShiftDTO {
  id: number;
  workerId: number;
  workerName?: string;
  startTime: string;
  endTime?: string | null;
  status: boolean;
}

export interface ShiftSummary {
  shiftId: number;
  workerId: number;
  workerName?: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  hoursWorked: number;
  amount: number;
}

export interface DashboardInfo {
  totalRevenue: number;
  totalOrders: number;
  lowStockAlerts: string[];
}

export interface InstallmentPayment {
  id: number;
  amount: number;
  paidAt: string;
  note?: string;
}

export interface InstallmentPlan {
  id: number;
  orderId: number;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  customerId?: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  downPayment?: number;
  status: "ONGOING" | "PAID";
  createdAt: string;
  notes?: string;
  payments: InstallmentPayment[];
}

export interface CreateInstallmentPlanRequest {
  orderId: number;
  downPayment?: number;
  notes?: string;
}

export interface RecordPaymentRequest {
  amount: number;
  note?: string;
}

export interface InstallmentSummary {
  totalOutstanding: number;
  ongoingCount: number;
}

export interface CustomerInstallmentSummary {
  customerId: number;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  totalPaid: number;
  totalRemaining: number;
  ordersCount: number;
  items: OrderItemsDTO[];
  services: OrderServicesDTO[];
  payments: InstallmentPayment[];
}

// Generic API response helpers
async function apiRequest<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers || {}),
      },
    });
  } catch {
    // fetch only rejects on network/transport failures (server down, CORS,
    // offline), never on HTTP error statuses.
    throw new ApiError("NETWORK_ERROR", 0, "Unable to reach the server");
  }

  if (!response.ok) {
    throw await apiErrorFromResponse(response);
  }

  // Spring boot returns empty/204 sometimes, handle empty responses
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : ({} as T);
}

// API Functions
export const api = {
  // Dashboard
  getDashboardInfo: () => apiRequest<DashboardInfo>("/api/dashboard/info"),

  // Brands
  getBrands: () => apiRequest<Brand[]>("/api/brands"),
  getBrandsByCountry: (country: string, page = 0, size = 100) =>
    apiRequest<{ content: Brand[] }>(
      `/api/brand/country?country=${encodeURIComponent(country)}&page=${page}&size=${size}`
    ),
  createBrand: (brand: Brand) =>
    apiRequest<Brand>("/api/brand", {
      method: "POST",
      body: JSON.stringify(brand),
    }),
  patchBrand: (id: number, patch: Partial<Brand>) =>
    apiRequest<Brand>(`/api/brand/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  // Tire Models
  getTireModels: () => apiRequest<TireModel[]>("/api/tire-models"),
  getTireModelsByBrand: (brandId: number) =>
    apiRequest<TireModel[]>(`/api/tire-models/by-brand?brandId=${brandId}`),
  createTireModel: (model: TireModel) =>
    apiRequest<TireModel>("/api/tire-models", {
      method: "POST",
      body: JSON.stringify(model),
    }),
  patchTireModel: (id: number, patch: Partial<TireModel>) =>
    apiRequest<TireModel>(`/api/tire-models/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  // Tires
  getTires: (page = 0, size = 100) =>
    apiRequest<{ content: Tire[] }>(`/api/all-tires?page=${page}&size=${size}`),
  createTire: (tire: Tire) =>
    apiRequest<Tire>("/api/tires", {
      method: "POST",
      body: JSON.stringify(tire),
    }),
  patchTire: (id: number, patch: Partial<Tire>) =>
    apiRequest<Tire>(`/api/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  // Batteries
  getBatteries: () => apiRequest<Battery[]>("/api/batteries"),
  createBattery: (battery: Battery) =>
    apiRequest<Battery>("/api/batteries", {
      method: "POST",
      body: JSON.stringify(battery),
    }),
  patchBattery: (id: number, patch: Partial<Battery>) =>
    apiRequest<Battery>(`/api/batteries/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  deleteBattery: (id: number) =>
    apiRequest<void>(`/api/batteries/${id}`, {
      method: "DELETE",
    }),

  // Inventory
  getInventoryItems: () => apiRequest<InventoryItem[]>("/api/inventory/items"),
  addTireStock: (stock: InventoryDTO) =>
    apiRequest<InventoryDTO>("/api/inventory/tires/stock", {
      method: "POST",
      body: JSON.stringify(stock),
    }),
  addBatteryStock: (stock: InventoryDTO) =>
    apiRequest<InventoryDTO>("/api/inventory/batteries/stock", {
      method: "POST",
      body: JSON.stringify(stock),
    }),
  patchInventoryItem: (id: number, patch: { price: number; quantity: number; originalPrice?: number }) =>
    apiRequest<any>(`/api/inventory/items/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  // Customers
  getCustomers: (page = 0, size = 100) =>
    apiRequest<{ content: Customer[] }>(
      `/api/customers?page=${page}&size=${size}`
    ),
  createCustomer: (customer: Customer) =>
    apiRequest<Customer>("/api/customers/customer", {
      method: "POST",
      body: JSON.stringify(customer),
    }),
  patchCustomer: (id: number, patch: Partial<Customer>) =>
    apiRequest<Customer>(`/api/customers/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  // Orders
  getOrders: () => apiRequest<OrderDTO[]>("/api/orders/orders"),
  placeOrder: (order: OrderRequest) =>
    apiRequest<any>("/api/orders/place-order", {
      method: "POST",
      body: JSON.stringify(order),
    }),

  // Workers
  getWorkers: () => apiRequest<Worker[]>("/api/workers"),
  createWorker: (worker: Worker) =>
    apiRequest<Worker>("/api/workers", {
      method: "POST",
      body: JSON.stringify(worker),
    }),
  patchWorker: (id: number, patch: Partial<Worker>) =>
    apiRequest<Worker>(`/api/workers/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  startShift: (id: number) =>
    apiRequest<ShiftDTO>(`/api/workers/${id}/start-shift`, {
      method: "POST",
    }),
  endShift: (id: number) =>
    apiRequest<ShiftSummary>(`/api/workers/${id}/end-shift`, {
      method: "POST",
    }),
  getActiveShifts: () =>
    apiRequest<ShiftDTO[]>(`/api/workers/shifts/active`),
  updateWorkerRate: (id: number, dailyRate: number) =>
    apiRequest<Worker>(`/api/workers/${id}/daily-rate`, {
      method: "PATCH",
      body: JSON.stringify({ dailyRate }),
    }),

  // Service Catalog Endpoints
  getServices: async (page = 0, size = 1000) => {
    return apiRequest<{ content: ServiceCatalog[] }>(`/api/services?page=${page}&size=${size}`);
  },

  createService: async (service: ServiceCatalog): Promise<ServiceCatalog> => {
    return apiRequest<ServiceCatalog>("/api/services", {
      method: "POST",
      body: JSON.stringify(service),
    });
  },

  patchService: async (id: number, service: Partial<ServiceCatalog>): Promise<ServiceCatalog> => {
    return apiRequest<ServiceCatalog>(`/api/services/${id}`, {
      method: "PATCH",
      body: JSON.stringify(service),
    });
  },

  deleteService: async (id: number): Promise<void> => {
    return apiRequest<void>(`/api/services/${id}`, { method: "DELETE" });
  },

  // Installments
  createInstallmentPlan: (request: CreateInstallmentPlanRequest) =>
    apiRequest<InstallmentPlan>("/api/installments", {
      method: "POST",
      body: JSON.stringify(request),
    }),

  recordPayment: (planId: number, request: RecordPaymentRequest) =>
    apiRequest<InstallmentPlan>(`/api/installments/${planId}/pay`, {
      method: "POST",
      body: JSON.stringify(request),
    }),

  getAllInstallmentPlans: () =>
    apiRequest<InstallmentPlan[]>("/api/installments"),

  getCustomerInstallments: (customerId: number) =>
    apiRequest<InstallmentPlan[]>(`/api/installments/customer/${customerId}`),

  getOrderInstallment: (orderId: number) =>
    apiRequest<InstallmentPlan>(`/api/installments/order/${orderId}`),

  getInstallmentSummary: () =>
    apiRequest<InstallmentSummary>("/api/installments/summary"),

  getInstallmentCustomers: () =>
    apiRequest<CustomerInstallmentSummary[]>("/api/installments/customers"),

  getCustomerInstallmentSummary: (customerId: number) =>
    apiRequest<CustomerInstallmentSummary>(
      `/api/installments/customer/${customerId}/summary`
    ),

  recordCustomerPayment: (customerId: number, request: RecordPaymentRequest) =>
    apiRequest<CustomerInstallmentSummary>(
      `/api/installments/customer/${customerId}/pay`,
      {
        method: "POST",
        body: JSON.stringify(request),
      }
    ),
};

