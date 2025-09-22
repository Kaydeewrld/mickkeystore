'use client';

import { useState, useEffect } from 'react';
import { Search, Filter, X, Plus, Loader2, AlertCircle, Package } from 'lucide-react';
import { superAdminProductsApi } from '../../../../api/superAdminProductsApi';
import { useAuth } from '../../../../hooks/useAuth';
import ProtectedRoute from '../../../../components/ProtectedRoute';

// Types for parts/inventory
interface PartsStats {
  totalParts: number;
  totalValue: number;
  lowStockParts: number;
  outOfStockParts: number;
  categoriesCount: number;
}

interface PartsRequest {
  id: string;
  partName: string;
  quantity: number;
  estimatedCost: number;
  repairId: string;
  status: 'pending' | 'approved' | 'ordered' | 'delivered' | 'rejected';
  requestedBy: string;
  requestedAt: string;
  notes?: string;
}

// Mock data for parts requests
const mockPartsRequests: PartsRequest[] = [
  {
    id: 'PR-001',
    partName: 'iPhone 15 Pro Screen',
    quantity: 2,
    estimatedCost: 50000,
    repairId: 'MSR-00086532',
    status: 'pending',
    requestedBy: 'Osas',
    requestedAt: '2024-01-15',
    notes: 'Urgent repair needed'
  },
  {
    id: 'PR-002',
    partName: 'Samsung Galaxy S24 Battery',
    quantity: 1,
    estimatedCost: 25000,
    repairId: 'MSR-00086533',
    status: 'approved',
    requestedBy: 'Osas',
    requestedAt: '2024-01-14'
  },
  {
    id: 'PR-003',
    partName: 'MacBook Pro 2021 Keyboard',
    quantity: 1,
    estimatedCost: 75000,
    repairId: 'MSR-00086534',
    status: 'ordered',
    requestedBy: 'Osas',
    requestedAt: '2024-01-13'
  }
];

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-blue-100 text-blue-700',
  ordered: 'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700'
};

// Parts Request Modal Component
interface PartsRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRequest: (request: Omit<PartsRequest, 'id' | 'requestedBy' | 'requestedAt' | 'status'>) => void;
}

function PartsRequestModal({ isOpen, onClose, onRequest }: PartsRequestModalProps) {
  const [formData, setFormData] = useState({
    partName: '',
    quantity: 1,
    estimatedCost: 0,
    repairId: '',
    notes: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRequest(formData);
    setFormData({
      partName: '',
      quantity: 1,
      estimatedCost: 0,
      repairId: '',
      notes: ''
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gray-100 rounded flex items-center justify-center">
              <Package className="w-5 h-5 text-gray-400" />
            </div>
            <div>
              <div className="text-lg text-gray-700">Request Parts</div>
              <div className="text-sm text-gray-500">Add new parts request</div>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-gray-600 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
            <label className="text-sm text-gray-500 mb-2 block">Part Name</label>
            <input 
              type="text" 
              className="w-full p-2 text-gray-700 border rounded-lg" 
              placeholder="Enter part name"
              value={formData.partName}
              onChange={(e) => setFormData(prev => ({ ...prev, partName: e.target.value }))}
              required
            />
          </div>

              <div>
            <label className="text-sm text-gray-500 mb-2 block">Repair ID</label>
            <input 
              type="text" 
              className="w-full p-2 text-gray-700 border rounded-lg" 
              placeholder="Enter repair ID"
              value={formData.repairId}
              onChange={(e) => setFormData(prev => ({ ...prev, repairId: e.target.value }))}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-500 mb-2 block">Quantity</label>
              <input 
                type="number" 
                min="1"
                className="w-full p-2 text-gray-700 border rounded-lg" 
                value={formData.quantity}
                onChange={(e) => setFormData(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                required
              />
            </div>
                <div>
              <label className="text-sm text-gray-500 mb-2 block">Estimated Cost (₦)</label>
                <input 
                type="number" 
                min="0"
                className="w-full p-2 text-gray-700 border rounded-lg" 
                value={formData.estimatedCost}
                onChange={(e) => setFormData(prev => ({ ...prev, estimatedCost: parseInt(e.target.value) || 0 }))}
                required
              />
            </div>
          </div>

            <div>
            <label className="text-sm text-gray-500 mb-2 block">Notes (Optional)</label>
              <textarea 
              className="w-full p-2 text-gray-700 border rounded-lg resize-none" 
              rows={3}
              placeholder="Add any additional notes..."
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="flex-1 px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600"
            >
              Request Part
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function PartsDashboard() {
  const { user } = useAuth();
  const [partsRequests, setPartsRequests] = useState<PartsRequest[]>(mockPartsRequests);
  const [stats, setStats] = useState<PartsStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [statusFilter, setStatusFilter] = useState('All Status');

  // Load products and stats
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [, statsResponse] = await Promise.all([
          superAdminProductsApi.getProducts({
            search: searchTerm || undefined,
            category: categoryFilter !== 'All Categories' ? categoryFilter : undefined,
            limit: 50
          }),
          superAdminProductsApi.getProductStats()
        ]);

        // Products data is fetched but not used in this component
        // setProducts(productsResponse.data.products);
        setStats({
          totalParts: statsResponse.data.totalProducts,
          totalValue: statsResponse.data.totalValue,
          lowStockParts: statsResponse.data.lowStockProducts,
          outOfStockParts: statsResponse.data.outOfStockProducts,
          categoriesCount: statsResponse.data.categoriesCount
        });
      } catch (err) {
        setError('Failed to load parts data');
        console.error('Error loading parts data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [searchTerm, categoryFilter]);

  const handleRequestPart = (request: Omit<PartsRequest, 'id' | 'requestedBy' | 'requestedAt' | 'status'>) => {
    const newRequest: PartsRequest = {
      ...request,
      id: `PR-${Date.now()}`,
      requestedBy: user?.name || 'Engineer',
      requestedAt: new Date().toISOString().split('T')[0],
      status: 'pending'
    };
    setPartsRequests(prev => [newRequest, ...prev]);
  };

  const filteredRequests = partsRequests.filter(request => {
    if (statusFilter !== 'All Status' && request.status !== statusFilter.toLowerCase()) {
      return false;
    }
    return true;
  });

  return (
    <ProtectedRoute requiredRoles={['Engineer', 'Super Admin']}>
    <div className="p-4 lg:p-4 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
          <h1 className="text-2xl lg:text-2xl font-semibold text-gray-800">
                Hello, {user?.name || 'Engineer'} <span className="text-gray-500 text-lg">Parts & Inventory</span>
          </h1>
          <span className="bg-green-500 text-white text-xs px-2 py-1 rounded">Online</span>
        </div>
            <button 
              onClick={() => setIsRequestModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600"
            >
              <Plus className="w-4 h-4" />
              Request Parts
            </button>
          </div>
          <p className="text-gray-600">Manage parts inventory and track parts requests</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {loading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="bg-white p-4 rounded-lg shadow-sm border">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))
          ) : error ? (
            <div className="col-span-4 bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center gap-2 text-red-600">
                <AlertCircle className="w-5 h-5" />
                <span>Failed to load statistics</span>
              </div>
            </div>
          ) : (
            <>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
                    <p className="text-sm text-gray-600 mb-1">Total Parts</p>
                    <p className="text-2xl text-gray-700 font-bold">{stats?.totalParts || 0}</p>
            </div>
                  <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded">Available</span>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
                    <p className="text-sm text-gray-600 mb-1">Low Stock</p>
                    <p className="text-2xl text-gray-700 font-bold">{stats?.lowStockParts || 0}</p>
            </div>
                  <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-1 rounded">Warning</span>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
                    <p className="text-sm text-gray-600 mb-1">Out of Stock</p>
                    <p className="text-2xl text-gray-700 font-bold">{stats?.outOfStockParts || 0}</p>
            </div>
                  <span className="bg-red-100 text-red-700 text-xs px-2 py-1 rounded">Critical</span>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
                    <p className="text-sm text-gray-600 mb-1">Total Value</p>
                    <p className="text-2xl text-gray-700 font-bold">₦{(stats?.totalValue || 0).toLocaleString()}</p>
                  </div>
                  <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs">₦</div>
            </div>
          </div>
            </>
          )}
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow-sm border mb-6">
        <div className="p-4 border-b">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                  placeholder="Search parts by name, category, or SKU..."
                className="w-full pl-10 pr-4 py-2 text-gray-700 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <button className="flex items-center text-gray-700 text-sm gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                <Filter className="w-4 h-4" />
                <span className="hidden sm:inline">Filters:</span>
              </button>
                <select 
                  className="px-4 py-2 text-gray-700 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option>All Categories</option>
                  <option>Screens</option>
                  <option>Batteries</option>
                  <option>Keyboards</option>
                  <option>Chargers</option>
                </select>
              <select 
                className="px-4 py-2 text-gray-700 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option>All Status</option>
                <option>Pending</option>
                  <option>Approved</option>
                  <option>Ordered</option>
                  <option>Delivered</option>
              </select>
            </div>
          </div>
        </div>

          {/* Parts Requests List */}
        <div className="divide-y">
            {loading ? (
              <div className="p-8 text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400 mb-4" />
                <p className="text-gray-500">Loading parts requests...</p>
              </div>
            ) : error ? (
              <div className="p-8 text-center">
                <AlertCircle className="w-8 h-8 mx-auto text-red-400 mb-4" />
                <p className="text-red-600">Failed to load parts requests</p>
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="p-8 text-center">
                <Package className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">No parts requests found</p>
                <p className="text-sm text-gray-400">Try adjusting your filters or create a new request</p>
              </div>
            ) : (
              filteredRequests.map((request: PartsRequest) => (
                <div key={request.id} className="p-4 hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center text-lg">
                        <Package className="w-6 h-6 text-gray-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-6">
                      <div className="lg:w-32">
                            <div className="font-medium text-gray-700 text-sm">{request.id}</div>
                            <div className="text-xs text-gray-400">{request.requestedAt}</div>
                      </div>
                      <div className="lg:w-40">
                            <div className="font-medium text-gray-700 text-sm">{request.partName}</div>
                            <div className="text-xs text-gray-500">Qty: {request.quantity}</div>
                      </div>
                      <div className="lg:w-32">
                            <div className="text-sm text-gray-700">{request.repairId}</div>
                      </div>
                      <div className="flex-1 min-w-0">
                            <div className="text-sm text-gray-600 truncate">{request.notes || 'No notes'}</div>
                      </div>
                      <div className="flex items-center gap-2">
                            <span className={`px-2 py-1 text-xs rounded-full ${statusColors[request.status]}`}>
                              {request.status}
                        </span>
                            <span className="text-sm text-gray-500">₦{request.estimatedCost.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="ml-4 text-sm text-gray-500">
                      {request.requestedBy}
                    </div>
                  </div>
                </div>
              ))
            )}
        </div>
      </div>

      {/* Modal */}
        <PartsRequestModal 
          isOpen={isRequestModalOpen}
          onClose={() => setIsRequestModalOpen(false)}
          onRequest={handleRequestPart}
      />
    </div>
    </ProtectedRoute>
  );
}
