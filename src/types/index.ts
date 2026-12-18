import type { Timestamp } from 'firebase/firestore';

export type Language = 'en' | 'ur';

export type UserRole = 'customer' | 'owner' | 'admin';

export type AccountStatus = 'active' | 'suspended';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  preferredLanguage: Language;
  approvedHotelIds: string[];
  accountStatus: AccountStatus;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export type HotelStatus =
  | 'draft'
  | 'pending_approval'
  | 'published'
  | 'suspended'
  | 'archived';

export type VerificationStatus = 'unverified' | 'verified';

export interface Hotel {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string;
  description?: string;
  category?: string;
  address?: string;
  area: string;
  city: string;
  province: string;
  country: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  latitude?: number;
  longitude?: number;
  addressDescription?: string;
  coverImage?: string;
  gallery?: string[];
  ownerIds: string[];
  facilities: string[];
  foodAvailable: boolean;
  foodIncludedInPrice?: boolean;
  checkInTime?: string;
  checkOutTime?: string;
  cancellationPolicy?: string;
  childrenPolicy?: string;
  familyPolicy?: string;
  rules?: string;
  status: HotelStatus;
  verificationStatus: VerificationStatus;
  startingPrice?: number;
  ratingAverage?: number;
  reviewCount?: number;
  isDemo: boolean;
  lastVerifiedAt?: Timestamp | Date | string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface RoomType {
  id: string;
  hotelId: string;
  name: string;
  description?: string;
  pricePerNight: number;
  totalRooms: number;
  maxAdults: number;
  maxChildren: number;
  acStatus: boolean;
  bedType?: string;
  facilities?: string[];
  images?: string[];
  isActive: boolean;
  isDemo: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface DailyInventory {
  id: string;
  hotelId: string;
  roomTypeId: string;
  date: string; // YYYY-MM-DD
  totalRooms: number;
  bookedRooms: number;
  updatedAt?: Timestamp | Date | string;
}

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'cancelled'
  | 'completed';

export interface Booking {
  id: string;
  bookingReference: string;
  customerId: string;
  hotelId: string;
  roomTypeId: string;
  hotelName: string;
  roomTypeName: string;
  checkIn: string;
  checkOut: string;
  numberOfRooms: number;
  adults: number;
  children: number;
  customerName: string;
  customerPhone: string;
  pricePerNightSnapshot: number;
  numberOfNights: number;
  estimatedTotal: number;
  status: BookingStatus;
  specialRequests?: string;
  handledBy?: string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export type FoodCategory =
  | 'breakfast'
  | 'lunch'
  | 'dinner'
  | 'restaurant'
  | 'room_service'
  | 'takeaway';

export type FoodPricingType = 'included' | 'paid' | 'unavailable';

export interface FoodMenuItem {
  id: string;
  hotelId: string;
  hotelName?: string;
  name: string;
  description?: string;
  category: FoodCategory;
  pricingType: FoodPricingType;
  price: number;
  dietaryInfo?: string;
  imageUrl?: string;
  isAvailable: boolean;
  isDemo: boolean;
  updatedAt?: Timestamp | Date | string;
}

export interface FacilityItem {
  id: string;
  hotelId: string;
  name: string;
  description?: string;
  isAvailable: boolean;
  isDemo: boolean;
}

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface OwnerApplication {
  id: string;
  userId: string;
  applicantName: string;
  applicantEmail: string;
  hotelName: string;
  hotelAddress: string;
  area?: string;
  phone: string;
  notes?: string;
  proofDocumentUrls: string[];
  status: ApplicationStatus;
  assignedHotelId?: string;
  reviewedBy?: string;
  reviewedAt?: Timestamp | Date | string;
  createdAt?: Timestamp | Date | string;
}

export type ReviewStatus = 'pending' | 'approved' | 'hidden';

export interface Review {
  id: string;
  hotelId: string;
  hotelName?: string;
  customerId: string;
  customerName: string;
  bookingId: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  isDemo: boolean;
  createdAt?: Timestamp | Date | string;
}

export type NotificationType =
  | 'booking_new'
  | 'booking_confirmed'
  | 'booking_rejected'
  | 'booking_cancelled'
  | 'owner_submitted'
  | 'owner_approved'
  | 'owner_rejected'
  | 'hotel_published'
  | 'hotel_suspended';

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedBookingId?: string;
  isRead: boolean;
  createdAt?: Timestamp | Date | string;
}

export interface ActivityLog {
  id: string;
  actorUserId: string;
  actorName?: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt?: Timestamp | Date | string;
}

export interface PlatformSettings {
  id: string;
  defaultCity: string;
  currency: string;
  supportedLanguages: Language[];
  contactPhone?: string;
  contactWhatsApp?: string;
  contactEmail?: string;
  supportHours?: string;
  demoDataSeeded?: boolean;
  updatedAt?: Timestamp | Date | string;
}

export interface SearchFilters {
  query?: string;
  area?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  roomType?: string;
  maxPrice?: number;
  acOnly?: boolean;
  foodOnly?: boolean;
  facility?: string;
  sortBy?: 'lowest_price' | 'highest_price' | 'name' | 'recent';
}
