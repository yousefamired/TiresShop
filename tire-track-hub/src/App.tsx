import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider, QueryCache } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProvider } from "@/contexts/AppContext";
import { showApiError } from "@/lib/errors";
import Index from "./pages/Index";
import Inventory from "./pages/Inventory";
import Orders from "./pages/Orders";
import Tires from "./pages/Tires";
import TireModels from "./pages/TireModels";
import Brands from "./pages/Brands";
import Customers from "./pages/Customers";
import Workers from "./pages/Workers";
import Services from "./pages/Services";
import Batteries from "./pages/Batteries";
import Installments from "./pages/Installments";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  // Surface data-loading (GET) failures that would otherwise fail silently.
  queryCache: new QueryCache({
    onError: (error) => showApiError(error),
  }),
  defaultOptions: {
    queries: {
      retry: 1,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AppProvider>
      <TooltipProvider>
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/installments" element={<Installments />} />
            <Route path="/tires" element={<Tires />} />
            <Route path="/tire-models" element={<TireModels />} />
            <Route path="/brands" element={<Brands />} />
            <Route path="/services" element={<Services />} />
            <Route path="/batteries" element={<Batteries />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/workers" element={<Workers />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AppProvider>
  </QueryClientProvider>
);

export default App;
