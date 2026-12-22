export type TUserRole = "customer" | "manager" | "admin";

export type TUserProfile = {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  image?: string | null;
  role: TUserRole;
  phone?: string;
  address?: string;
  businessName?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type TPaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type TApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  meta?: TPaginationMeta;
};

export type TApiListResponse<T, TSummary = undefined> = {
  success: boolean;
  message: string;
  data: T[];
  meta: TPaginationMeta;
  summary?: TSummary;
};

export type TCategory = {
  _id: string;
  name: string;
  description?: string;
  image?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type TMenuItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  image: string;
};

export type TPackage = {
  _id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  image: string;
  images: string[];
  pricePerPerson: number;
  minGuests: number;
  menuItems: TMenuItem[];
  additionalInfo: string;
  businessName: string;
  managerEmail: string;
  isAvailable: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
};

export type TBookingStatus =
  | "Pending"
  | "Confirmed"
  | "Rejected"
  | "Cancelled"
  | "Preparation"
  | "In Progress"
  | "Completed";

export type TBookingPaymentStatus =
  | "Unpaid"
  | "Pending"
  | "Paid"
  | "Failed"
  | "Refunded";

export type TStatusHistoryEntry = {
  status: TBookingStatus;
  updatedAt: string;
};

export type TPackageSnapshot = {
  name: string;
  categoryName: string;
  image: string;
  pricePerPerson: number;
  minGuests: number;
  menuItems: TMenuItem[];
  businessName: string;
  managerEmail: string;
};

export type TBooking = {
  _id: string;
  packageId: string;
  packageSnapshot: TPackageSnapshot;
  customerEmail: string;
  customerName: string;
  managerEmail: string;
  eventType: string;
  eventDate: string;
  location: string;
  guestCount: number;
  specialInstructions: string;
  pricePerPerson: number;
  totalAmount: number;
  bookingStatus: TBookingStatus;
  paymentStatus: TBookingPaymentStatus;
  transactionId?: string;
  paidAt?: string | null;
  statusHistory?: TStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
};

export type TReview = {
  _id: string;
  bookingId: string;
  packageId: string;
  packageName: string;
  managerEmail: string;
  customerEmail?: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
};

export type TReviewSummary = {
  averageRating: number;
  totalReviews: number;
};

export type TPaymentProvider = "stripe" | "sslcommerz";

export type TPaymentStatus = "Pending" | "Paid" | "Failed" | "Refunded";

export type TPayment = {
  _id: string;
  bookingId: string;
  packageId: string;
  packageName: string;
  customerEmail: string;
  customerName: string;
  managerEmail: string;
  amount: number;
  currency: string;
  provider: TPaymentProvider;
  transactionId: string;
  stripeSessionId: string;
  stripePaymentIntentId: string;
  status: TPaymentStatus;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TPaymentSummary = {
  totalTransactions: number;
  paidTransactions: number;
  totalPaidAmount: number;
};

export type TCheckoutSessionResponse = {
  paymentId: string;
  sessionId: string;
  checkoutUrl: string | null;
  transactionId: string;
  amount: number;
  currency: string;
  provider: TPaymentProvider;
};