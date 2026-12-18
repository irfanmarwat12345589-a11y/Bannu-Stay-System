import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from './firebase';
import type {
  ActivityLog,
  Booking,
  BookingStatus,
  DailyInventory,
  FacilityItem,
  FoodMenuItem,
  Hotel,
  HotelStatus,
  NotificationItem,
  NotificationType,
  OwnerApplication,
  PlatformSettings,
  Review,
  ReviewStatus,
  RoomType,
  UserProfile,
  UserRole,
} from '../types';
import {
  calculateNights,
  generateSafeId,
  getOccupiedDates,
  slugify,
} from '../utils/dateUtils';

function cleanStr(val: string | undefined, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
}

// ==========================================
// ACTIVITY LOGS & NOTIFICATIONS
// ==========================================

export async function logActivity(
  actorUserId: string,
  actorName: string,
  action: string,
  targetType: string,
  targetId: string,
  details: string,
): Promise<void> {
  const id = generateSafeId('log');
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      actorUserId: cleanStr(actorUserId, 128),
      actorName: cleanStr(actorName, 120),
      action: cleanStr(action, 100),
      targetType: cleanStr(targetType, 60),
      targetId: cleanStr(targetId, 128),
      details: cleanStr(details, 600),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Activity log skipped:', err);
  }
}

export async function createNotification(
  userId: string,
  title: string,
  message: string,
  type: NotificationType,
  relatedBookingId?: string,
): Promise<void> {
  const id = generateSafeId('notif');
  try {
    await setDoc(
      doc(db, 'notifications', id),
      stripUndefined({
        userId: cleanStr(userId, 128),
        title: cleanStr(title, 140),
        message: cleanStr(message, 500),
        type,
        relatedBookingId: relatedBookingId ? cleanStr(relatedBookingId, 128) : undefined,
        isRead: false,
        createdAt: serverTimestamp(),
      }),
    );
  } catch (err) {
    console.warn('Notification creation skipped:', err);
  }
}

export async function fetchUserNotifications(userId: string): Promise<NotificationItem[]> {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(40),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function fetchActivityLogs(maxRows = 60): Promise<ActivityLog[]> {
  try {
    const q = query(
      collection(db, 'activityLogs'),
      orderBy('createdAt', 'desc'),
      limit(maxRows),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLog, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'activityLogs');
  }
}

// ==========================================
// HOTELS
// ==========================================

export async function fetchPublishedHotels(maxRows = 50): Promise<Hotel[]> {
  try {
    const q = query(
      collection(db, 'hotels'),
      where('status', '==', 'published'),
      limit(maxRows),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Hotel, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'hotels');
  }
}

export async function fetchAllHotelsAdmin(maxRows = 100): Promise<Hotel[]> {
  try {
    const q = query(collection(db, 'hotels'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Hotel, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'hotels');
  }
}

export async function fetchOwnerHotels(uid: string): Promise<Hotel[]> {
  try {
    const q = query(
      collection(db, 'hotels'),
      where('ownerIds', 'array-contains', uid),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Hotel, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'hotels');
  }
}

export async function fetchHotelById(hotelId: string): Promise<Hotel | null> {
  try {
    const snap = await getDoc(doc(db, 'hotels', hotelId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Hotel, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `hotels/${hotelId}`);
  }
}

export async function saveHotel(
  hotelData: Partial<Hotel> & { name: string; area: string },
  existingHotelId?: string,
  actorUid?: string,
  actorName?: string,
  isOwnerEdit = false,
): Promise<string> {
  const id = existingHotelId || generateSafeId('hotel');
  const hotelRef = doc(db, 'hotels', id);

  try {
    if (existingHotelId) {
      if (isOwnerEdit) {
        await updateDoc(
          hotelRef,
          stripUndefined({
            name: cleanStr(hotelData.name, 120),
            shortDescription: cleanStr(hotelData.shortDescription, 240),
            description: cleanStr(hotelData.description, 4000),
            category: cleanStr(hotelData.category, 60),
            address: cleanStr(hotelData.address, 240),
            area: cleanStr(hotelData.area, 100),
            phone: cleanStr(hotelData.phone, 30),
            whatsapp: cleanStr(hotelData.whatsapp, 30),
            email: cleanStr(hotelData.email, 160),
            website: cleanStr(hotelData.website, 240),
            latitude: typeof hotelData.latitude === 'number' ? hotelData.latitude : undefined,
            longitude: typeof hotelData.longitude === 'number' ? hotelData.longitude : undefined,
            addressDescription: cleanStr(hotelData.addressDescription, 400),
            coverImage: cleanStr(hotelData.coverImage, 600),
            gallery: (hotelData.gallery || []).slice(0, 12),
            facilities: (hotelData.facilities || []).slice(0, 25),
            foodAvailable: Boolean(hotelData.foodAvailable),
            foodIncludedInPrice: Boolean(hotelData.foodIncludedInPrice),
            checkInTime: cleanStr(hotelData.checkInTime, 40),
            checkOutTime: cleanStr(hotelData.checkOutTime, 40),
            cancellationPolicy: cleanStr(hotelData.cancellationPolicy, 600),
            childrenPolicy: cleanStr(hotelData.childrenPolicy, 400),
            familyPolicy: cleanStr(hotelData.familyPolicy, 400),
            rules: cleanStr(hotelData.rules, 1200),
            startingPrice: typeof hotelData.startingPrice === 'number' ? hotelData.startingPrice : undefined,
            updatedAt: serverTimestamp(),
          }),
        );
      } else {
        const updatePayload: Record<string, unknown> = stripUndefined({
          name: cleanStr(hotelData.name, 120),
          slug: slugify(hotelData.slug || hotelData.name),
          shortDescription: cleanStr(hotelData.shortDescription, 240),
          description: cleanStr(hotelData.description, 4000),
          category: cleanStr(hotelData.category, 60),
          address: cleanStr(hotelData.address, 240),
          area: cleanStr(hotelData.area, 100),
          city: cleanStr(hotelData.city || 'Bannu', 80),
          province: cleanStr(hotelData.province || 'Khyber Pakhtunkhwa', 80),
          country: cleanStr(hotelData.country || 'Pakistan', 80),
          phone: cleanStr(hotelData.phone, 30),
          whatsapp: cleanStr(hotelData.whatsapp, 30),
          email: cleanStr(hotelData.email, 160),
          website: cleanStr(hotelData.website, 240),
          latitude: typeof hotelData.latitude === 'number' ? hotelData.latitude : undefined,
          longitude: typeof hotelData.longitude === 'number' ? hotelData.longitude : undefined,
          addressDescription: cleanStr(hotelData.addressDescription, 400),
          coverImage: cleanStr(hotelData.coverImage, 600),
          gallery: (hotelData.gallery || []).slice(0, 12),
          ownerIds: (hotelData.ownerIds || []).slice(0, 10),
          facilities: (hotelData.facilities || []).slice(0, 25),
          foodAvailable: Boolean(hotelData.foodAvailable),
          foodIncludedInPrice: Boolean(hotelData.foodIncludedInPrice),
          checkInTime: cleanStr(hotelData.checkInTime, 40),
          checkOutTime: cleanStr(hotelData.checkOutTime, 40),
          cancellationPolicy: cleanStr(hotelData.cancellationPolicy, 600),
          childrenPolicy: cleanStr(hotelData.childrenPolicy, 400),
          familyPolicy: cleanStr(hotelData.familyPolicy, 400),
          rules: cleanStr(hotelData.rules, 1200),
          status: hotelData.status || 'draft',
          verificationStatus: hotelData.verificationStatus || 'unverified',
          startingPrice: typeof hotelData.startingPrice === 'number' ? hotelData.startingPrice : undefined,
          updatedAt: serverTimestamp(),
        });
        if (hotelData.verificationStatus === 'verified') {
          updatePayload.lastVerifiedAt = serverTimestamp();
        }
        await updateDoc(hotelRef, updatePayload);
      }
      if (actorUid) {
        await logActivity(actorUid, actorName || 'User', 'update_hotel', 'hotel', id, `Updated hotel ${hotelData.name}`);
      }
    } else {
      const createPayload: Record<string, unknown> = stripUndefined({
        name: cleanStr(hotelData.name, 120),
        slug: slugify(hotelData.slug || hotelData.name),
        shortDescription: cleanStr(hotelData.shortDescription, 240),
        description: cleanStr(hotelData.description, 4000),
        category: cleanStr(hotelData.category || 'Hotel', 60),
        address: cleanStr(hotelData.address, 240),
        area: cleanStr(hotelData.area, 100),
        city: cleanStr(hotelData.city || 'Bannu', 80),
        province: cleanStr(hotelData.province || 'Khyber Pakhtunkhwa', 80),
        country: cleanStr(hotelData.country || 'Pakistan', 80),
        phone: cleanStr(hotelData.phone, 30),
        whatsapp: cleanStr(hotelData.whatsapp, 30),
        email: cleanStr(hotelData.email, 160),
        website: cleanStr(hotelData.website, 240),
        latitude: typeof hotelData.latitude === 'number' ? hotelData.latitude : undefined,
        longitude: typeof hotelData.longitude === 'number' ? hotelData.longitude : undefined,
        addressDescription: cleanStr(hotelData.addressDescription, 400),
        coverImage: cleanStr(hotelData.coverImage, 600),
        gallery: (hotelData.gallery || []).slice(0, 12),
        ownerIds: (hotelData.ownerIds || []).slice(0, 10),
        facilities: (hotelData.facilities || []).slice(0, 25),
        foodAvailable: Boolean(hotelData.foodAvailable),
        foodIncludedInPrice: Boolean(hotelData.foodIncludedInPrice),
        checkInTime: cleanStr(hotelData.checkInTime || '14:00', 40),
        checkOutTime: cleanStr(hotelData.checkOutTime || '12:00', 40),
        cancellationPolicy: cleanStr(hotelData.cancellationPolicy, 600),
        childrenPolicy: cleanStr(hotelData.childrenPolicy, 400),
        familyPolicy: cleanStr(hotelData.familyPolicy, 400),
        rules: cleanStr(hotelData.rules, 1200),
        status: hotelData.status || 'draft',
        verificationStatus: hotelData.verificationStatus || 'unverified',
        startingPrice: typeof hotelData.startingPrice === 'number' ? hotelData.startingPrice : undefined,
        isDemo: Boolean(hotelData.isDemo),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (hotelData.verificationStatus === 'verified') {
        createPayload.lastVerifiedAt = serverTimestamp();
      }
      await setDoc(hotelRef, createPayload);
      if (actorUid) {
        await logActivity(actorUid, actorName || 'Admin', 'create_hotel', 'hotel', id, `Created hotel ${hotelData.name}`);
      }
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingHotelId ? OperationType.UPDATE : OperationType.CREATE, `hotels/${id}`);
  }
}

export async function updateHotelStatus(
  hotelId: string,
  status: HotelStatus,
  verificationStatus?: 'verified' | 'unverified',
  actorUid?: string,
  actorName?: string,
): Promise<void> {
  try {
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (verificationStatus) {
      payload.verificationStatus = verificationStatus;
      if (verificationStatus === 'verified') {
        payload.lastVerifiedAt = serverTimestamp();
      }
    }
    await updateDoc(doc(db, 'hotels', hotelId), payload);
    if (actorUid) {
      await logActivity(actorUid, actorName || 'Admin', `hotel_status_${status}`, 'hotel', hotelId, `Set status=${status}`);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `hotels/${hotelId}`);
  }
}

export async function deleteHotelSafely(hotelId: string, actorUid?: string, actorName?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'hotels', hotelId));
    if (actorUid) {
      await logActivity(actorUid, actorName || 'Admin', 'delete_hotel', 'hotel', hotelId, `Deleted hotel ${hotelId}`);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `hotels/${hotelId}`);
  }
}

// ==========================================
// ROOM TYPES & DAILY INVENTORY
// ==========================================

export async function fetchHotelRooms(hotelId: string, includeInactive = false): Promise<RoomType[]> {
  try {
    const q = includeInactive
      ? query(collection(db, 'roomTypes'), where('hotelId', '==', hotelId), limit(50))
      : query(
          collection(db, 'roomTypes'),
          where('hotelId', '==', hotelId),
          where('isActive', '==', true),
          limit(50),
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RoomType, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'roomTypes');
  }
}

export async function fetchAllActiveRooms(maxRows = 150): Promise<RoomType[]> {
  try {
    const q = query(collection(db, 'roomTypes'), where('isActive', '==', true), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RoomType, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'roomTypes');
  }
}

export async function saveRoomType(
  room: Partial<RoomType> & { hotelId: string; name: string; pricePerNight: number; totalRooms: number },
  existingRoomId?: string,
): Promise<string> {
  const id = existingRoomId || generateSafeId('room');
  const roomRef = doc(db, 'roomTypes', id);
  try {
    if (existingRoomId) {
      await updateDoc(
        roomRef,
        stripUndefined({
          name: cleanStr(room.name, 100),
          description: cleanStr(room.description, 1500),
          pricePerNight: Math.max(0, Number(room.pricePerNight)),
          totalRooms: Math.max(0, Math.round(Number(room.totalRooms))),
          maxAdults: Math.max(1, Math.round(Number(room.maxAdults || 2))),
          maxChildren: Math.max(0, Math.round(Number(room.maxChildren || 0))),
          acStatus: Boolean(room.acStatus),
          bedType: cleanStr(room.bedType || 'Double Bed', 60),
          facilities: (room.facilities || []).slice(0, 20),
          images: (room.images || []).slice(0, 8),
          isActive: room.isActive !== undefined ? Boolean(room.isActive) : true,
          updatedAt: serverTimestamp(),
        }),
      );
    } else {
      await setDoc(
        roomRef,
        stripUndefined({
          hotelId: cleanStr(room.hotelId, 128),
          name: cleanStr(room.name, 100),
          description: cleanStr(room.description, 1500),
          pricePerNight: Math.max(0, Number(room.pricePerNight)),
          totalRooms: Math.max(0, Math.round(Number(room.totalRooms))),
          maxAdults: Math.max(1, Math.round(Number(room.maxAdults || 2))),
          maxChildren: Math.max(0, Math.round(Number(room.maxChildren || 0))),
          acStatus: Boolean(room.acStatus),
          bedType: cleanStr(room.bedType || 'Double Bed', 60),
          facilities: (room.facilities || []).slice(0, 20),
          images: (room.images || []).slice(0, 8),
          isActive: room.isActive !== undefined ? Boolean(room.isActive) : true,
          isDemo: Boolean(room.isDemo),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    }

    // Recompute lowest active room price as hotel startingPrice
    try {
      const rooms = await fetchHotelRooms(room.hotelId, false);
      if (rooms.length > 0) {
        const minPrice = Math.min(...rooms.map((r) => r.pricePerNight));
        await updateDoc(doc(db, 'hotels', room.hotelId), {
          startingPrice: minPrice,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-critical if hotel sync skipped
    }

    return id;
  } catch (err) {
    handleFirestoreError(err, existingRoomId ? OperationType.UPDATE : OperationType.CREATE, `roomTypes/${id}`);
  }
}

export async function deleteRoomType(roomTypeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'roomTypes', roomTypeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `roomTypes/${roomTypeId}`);
  }
}

export async function fetchRoomInventoryRange(
  roomTypeId: string,
  checkIn: string,
  checkOut: string,
): Promise<DailyInventory[]> {
  const dates = getOccupiedDates(checkIn, checkOut);
  if (dates.length === 0) return [];
  try {
    const q = query(
      collection(db, 'dailyInventory'),
      where('roomTypeId', '==', roomTypeId),
      limit(90),
    );
    const snap = await getDocs(q);
    const map = new Map<string, DailyInventory>();
    snap.docs.forEach((d) => {
      const item = { id: d.id, ...(d.data() as Omit<DailyInventory, 'id'>) };
      map.set(item.date, item);
    });
    return dates.map((date) => map.get(date)).filter((x): x is DailyInventory => Boolean(x));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'dailyInventory');
  }
}

export async function fetchHotelDailyInventory(hotelId: string): Promise<DailyInventory[]> {
  try {
    const q = query(
      collection(db, 'dailyInventory'),
      where('hotelId', '==', hotelId),
      limit(120),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DailyInventory, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'dailyInventory');
  }
}

export async function setDailyInventoryTotal(
  hotelId: string,
  roomTypeId: string,
  date: string,
  totalRooms: number,
  bookedRooms = 0,
): Promise<void> {
  const id = `${roomTypeId}_${date}`;
  try {
    await setDoc(doc(db, 'dailyInventory', id), {
      hotelId,
      roomTypeId,
      date,
      totalRooms: Math.max(0, totalRooms),
      bookedRooms: Math.min(Math.max(0, bookedRooms), Math.max(0, totalRooms)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `dailyInventory/${id}`);
  }
}

// ==========================================
// BOOKING REQUESTS & ATOMIC TRANSACTIONS
// ==========================================

export async function submitBookingRequest(params: {
  customerId: string;
  hotel: Hotel;
  roomType: RoomType;
  checkIn: string;
  checkOut: string;
  numberOfRooms: number;
  adults: number;
  children: number;
  customerName: string;
  customerPhone: string;
  specialRequests?: string;
}): Promise<{ id: string; bookingReference: string }> {
  const nights = calculateNights(params.checkIn, params.checkOut);
  if (nights <= 0) {
    throw new Error('Check-out date must be after check-in date.');
  }
  const id = generateSafeId('bk');
  const bookingReference = `BNU-${Math.floor(100000 + Math.random() * 900000)}`;
  const estimatedTotal = params.roomType.pricePerNight * nights * params.numberOfRooms;

  try {
    await setDoc(
      doc(db, 'bookings', id),
      stripUndefined({
        bookingReference,
        customerId: params.customerId,
        hotelId: params.hotel.id,
        roomTypeId: params.roomType.id,
        hotelName: cleanStr(params.hotel.name, 120),
        roomTypeName: cleanStr(params.roomType.name, 100),
        checkIn: params.checkIn,
        checkOut: params.checkOut,
        numberOfRooms: params.numberOfRooms,
        adults: params.adults,
        children: params.children,
        customerName: cleanStr(params.customerName, 120),
        customerPhone: cleanStr(params.customerPhone, 30),
        pricePerNightSnapshot: params.roomType.pricePerNight,
        numberOfNights: nights,
        estimatedTotal,
        status: 'pending' as BookingStatus,
        specialRequests: params.specialRequests ? cleanStr(params.specialRequests, 600) : undefined,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    // Notify assigned hotel owners
    for (const ownerUid of params.hotel.ownerIds || []) {
      await createNotification(
        ownerUid,
        `New Booking Request (${bookingReference})`,
        `${params.customerName} requested ${params.numberOfRooms}x ${params.roomType.name} from ${params.checkIn} to ${params.checkOut}.`,
        'booking_new',
        id,
      );
    }

    await logActivity(
      params.customerId,
      params.customerName,
      'create_booking_request',
      'booking',
      id,
      `Submitted ${bookingReference} for ${params.hotel.name}`,
    );

    return { id, bookingReference };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `bookings/${id}`);
  }
}

export async function confirmBookingWithInventoryTransaction(
  bookingId: string,
  handlerUid: string,
  handlerName: string,
): Promise<void> {
  const bookingRef = doc(db, 'bookings', bookingId);
  try {
    let customerId = '';
    let bookingRefCode = '';
    let hotelName = '';

    await runTransaction(db, async (tx) => {
      const bookingSnap = await tx.get(bookingRef);
      if (!bookingSnap.exists()) {
        throw new Error('Booking record not found.');
      }
      const booking = bookingSnap.data() as Omit<Booking, 'id'>;
      if (booking.status !== 'pending') {
        throw new Error(`Cannot confirm booking in '${booking.status}' state.`);
      }
      customerId = booking.customerId;
      bookingRefCode = booking.bookingReference;
      hotelName = booking.hotelName;

      const roomRef = doc(db, 'roomTypes', booking.roomTypeId);
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) {
        throw new Error('Room type no longer exists.');
      }
      const roomType = roomSnap.data() as Omit<RoomType, 'id'>;

      const occupiedDates = getOccupiedDates(booking.checkIn, booking.checkOut);
      if (occupiedDates.length === 0) {
        throw new Error('Invalid booking date range.');
      }

      // Read all dailyInventory documents BEFORE performing any writes
      const inventoryRefs = occupiedDates.map((d) =>
        doc(db, 'dailyInventory', `${booking.roomTypeId}_${d}`),
      );
      const inventorySnaps = await Promise.all(inventoryRefs.map((r) => tx.get(r)));

      const updates: { ref: ReturnType<typeof doc>; date: string; totalRooms: number; newBooked: number; exists: boolean }[] = [];

      for (let i = 0; i < occupiedDates.length; i++) {
        const snap = inventorySnaps[i];
        const date = occupiedDates[i];
        const totalRooms = snap.exists()
          ? (snap.data() as DailyInventory).totalRooms
          : roomType.totalRooms;
        const currentBooked = snap.exists()
          ? (snap.data() as DailyInventory).bookedRooms
          : 0;
        const nextBooked = currentBooked + booking.numberOfRooms;

        if (nextBooked > totalRooms) {
          throw new Error(
            `Insufficient inventory on ${date}: ${Math.max(0, totalRooms - currentBooked)} room(s) remaining, ${booking.numberOfRooms} requested.`,
          );
        }

        updates.push({
          ref: inventoryRefs[i],
          date,
          totalRooms,
          newBooked: nextBooked,
          exists: snap.exists(),
        });
      }

      for (const u of updates) {
        if (u.exists) {
          tx.update(u.ref, {
            bookedRooms: u.newBooked,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(u.ref, {
            hotelId: booking.hotelId,
            roomTypeId: booking.roomTypeId,
            date: u.date,
            totalRooms: u.totalRooms,
            bookedRooms: u.newBooked,
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.update(bookingRef, {
        status: 'confirmed',
        handledBy: handlerUid,
        updatedAt: serverTimestamp(),
      });
    });

    if (customerId) {
      await createNotification(
        customerId,
        `Booking Confirmed (${bookingRefCode})`,
        `Your reservation request at ${hotelName} has been confirmed.`,
        'booking_confirmed',
        bookingId,
      );
    }
    await logActivity(handlerUid, handlerName, 'confirm_booking', 'booking', bookingId, `Confirmed ${bookingRefCode}`);
  } catch (err) {
    if (err instanceof Error && (err.message.includes('Insufficient inventory') || err.message.includes('Cannot confirm'))) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}

export async function rejectBookingRequest(
  bookingId: string,
  handlerUid: string,
  handlerName: string,
): Promise<void> {
  const bookingRef = doc(db, 'bookings', bookingId);
  try {
    const snap = await getDoc(bookingRef);
    if (!snap.exists()) throw new Error('Booking not found');
    const booking = snap.data() as Omit<Booking, 'id'>;
    await updateDoc(bookingRef, {
      status: 'rejected',
      handledBy: handlerUid,
      updatedAt: serverTimestamp(),
    });
    await createNotification(
      booking.customerId,
      `Booking Declined (${booking.bookingReference})`,
      `Unfortunately, your request at ${booking.hotelName} could not be accommodated for those dates.`,
      'booking_rejected',
      bookingId,
    );
    await logActivity(handlerUid, handlerName, 'reject_booking', 'booking', bookingId, `Rejected ${booking.bookingReference}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}

export async function cancelBookingWithInventoryRestoration(
  bookingId: string,
  actorUid: string,
  actorName: string,
  isHandler = false,
): Promise<void> {
  const bookingRef = doc(db, 'bookings', bookingId);
  try {
    let customerId = '';
    let hotelId = '';
    let bookingRefCode = '';

    await runTransaction(db, async (tx) => {
      const bookingSnap = await tx.get(bookingRef);
      if (!bookingSnap.exists()) throw new Error('Booking not found.');
      const booking = bookingSnap.data() as Omit<Booking, 'id'>;
      customerId = booking.customerId;
      hotelId = booking.hotelId;
      bookingRefCode = booking.bookingReference;

      if (!['pending', 'confirmed'].includes(booking.status)) {
        throw new Error(`Cannot cancel booking in '${booking.status}' status.`);
      }

      if (booking.status === 'confirmed') {
        const occupiedDates = getOccupiedDates(booking.checkIn, booking.checkOut);
        const invRefs = occupiedDates.map((d) =>
          doc(db, 'dailyInventory', `${booking.roomTypeId}_${d}`),
        );
        const invSnaps = await Promise.all(invRefs.map((r) => tx.get(r)));
        for (let i = 0; i < invSnaps.length; i++) {
          const snap = invSnaps[i];
          if (snap.exists()) {
            const cur = (snap.data() as DailyInventory).bookedRooms;
            tx.update(invRefs[i], {
              bookedRooms: Math.max(0, cur - booking.numberOfRooms),
              updatedAt: serverTimestamp(),
            });
          }
        }
      }

      const updateData: Record<string, unknown> = {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      };
      if (isHandler) {
        updateData.handledBy = actorUid;
      }
      tx.update(bookingRef, updateData);
    });

    if (isHandler && customerId) {
      await createNotification(
        customerId,
        `Booking Cancelled (${bookingRefCode})`,
        `Your booking ${bookingRefCode} was cancelled by property management.`,
        'booking_cancelled',
        bookingId,
      );
    } else if (hotelId) {
      const hotelSnap = await getDoc(doc(db, 'hotels', hotelId));
      if (hotelSnap.exists()) {
        const owners = (hotelSnap.data() as Hotel).ownerIds || [];
        for (const oid of owners) {
          await createNotification(
            oid,
            `Booking Cancelled (${bookingRefCode})`,
            `Customer cancelled booking ${bookingRefCode}. Inventory has been restored if confirmed.`,
            'booking_cancelled',
            bookingId,
          );
        }
      }
    }
    await logActivity(actorUid, actorName, 'cancel_booking', 'booking', bookingId, `Cancelled ${bookingRefCode}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}

export async function completeBooking(
  bookingId: string,
  handlerUid: string,
  handlerName: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status: 'completed',
      handledBy: handlerUid,
      updatedAt: serverTimestamp(),
    });
    await logActivity(handlerUid, handlerName, 'complete_booking', 'booking', bookingId, `Completed booking ${bookingId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}

export async function fetchCustomerBookings(customerId: string): Promise<Booking[]> {
  try {
    const q = query(
      collection(db, 'bookings'),
      where('customerId', '==', customerId),
      orderBy('createdAt', 'desc'),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bookings');
  }
}

export async function fetchHotelBookings(hotelId: string): Promise<Booking[]> {
  try {
    const q = query(
      collection(db, 'bookings'),
      where('hotelId', '==', hotelId),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bookings');
  }
}

export async function fetchAllBookingsAdmin(maxRows = 150): Promise<Booking[]> {
  try {
    const q = query(
      collection(db, 'bookings'),
      orderBy('createdAt', 'desc'),
      limit(maxRows),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bookings');
  }
}

export async function fetchBookingById(bookingId: string): Promise<Booking | null> {
  try {
    const snap = await getDoc(doc(db, 'bookings', bookingId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Booking, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `bookings/${bookingId}`);
  }
}

// ==========================================
// FOOD MENUS & FACILITIES
// ==========================================

export async function fetchHotelFoodMenus(hotelId: string, includeUnavailable = false): Promise<FoodMenuItem[]> {
  try {
    const q = includeUnavailable
      ? query(collection(db, 'foodMenus'), where('hotelId', '==', hotelId), limit(60))
      : query(
          collection(db, 'foodMenus'),
          where('hotelId', '==', hotelId),
          where('isAvailable', '==', true),
          limit(60),
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FoodMenuItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'foodMenus');
  }
}

export async function fetchAllAvailableFoodMenus(maxRows = 100): Promise<FoodMenuItem[]> {
  try {
    const q = query(
      collection(db, 'foodMenus'),
      where('isAvailable', '==', true),
      limit(maxRows),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FoodMenuItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'foodMenus');
  }
}

export async function saveFoodMenuItem(
  item: Omit<FoodMenuItem, 'id' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const id = existingId || generateSafeId('menu');
  try {
    const payload = stripUndefined({
      hotelId: cleanStr(item.hotelId, 128),
      hotelName: cleanStr(item.hotelName, 120),
      name: cleanStr(item.name, 120),
      description: cleanStr(item.description, 600),
      category: item.category,
      pricingType: item.pricingType,
      price: Math.max(0, Number(item.price || 0)),
      dietaryInfo: cleanStr(item.dietaryInfo, 120),
      imageUrl: cleanStr(item.imageUrl, 600),
      isAvailable: Boolean(item.isAvailable),
      isDemo: Boolean(item.isDemo),
      updatedAt: serverTimestamp(),
    });
    if (existingId) {
      await updateDoc(doc(db, 'foodMenus', id), payload);
    } else {
      await setDoc(doc(db, 'foodMenus', id), payload);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `foodMenus/${id}`);
  }
}

export async function deleteFoodMenuItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'foodMenus', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `foodMenus/${id}`);
  }
}

export async function fetchHotelFacilities(hotelId: string): Promise<FacilityItem[]> {
  try {
    const q = query(collection(db, 'facilities'), where('hotelId', '==', hotelId), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FacilityItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'facilities');
  }
}

export async function saveFacility(item: Omit<FacilityItem, 'id'>, existingId?: string): Promise<string> {
  const id = existingId || generateSafeId('fac');
  try {
    const payload = stripUndefined({
      hotelId: cleanStr(item.hotelId, 128),
      name: cleanStr(item.name, 100),
      description: cleanStr(item.description, 400),
      isAvailable: Boolean(item.isAvailable),
      isDemo: Boolean(item.isDemo),
    });
    if (existingId) {
      await updateDoc(doc(db, 'facilities', id), payload);
    } else {
      await setDoc(doc(db, 'facilities', id), payload);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `facilities/${id}`);
  }
}

export async function deleteFacility(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'facilities', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `facilities/${id}`);
  }
}

// ==========================================
// REVIEWS
// ==========================================

export async function fetchHotelReviews(hotelId: string, includeAll = false): Promise<Review[]> {
  try {
    const q = includeAll
      ? query(collection(db, 'reviews'), where('hotelId', '==', hotelId), limit(60))
      : query(
          collection(db, 'reviews'),
          where('hotelId', '==', hotelId),
          where('status', '==', 'approved'),
          limit(60),
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function fetchCustomerReviews(customerId: string): Promise<Review[]> {
  try {
    const q = query(collection(db, 'reviews'), where('customerId', '==', customerId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function fetchAllReviewsAdmin(maxRows = 100): Promise<Review[]> {
  try {
    const q = query(collection(db, 'reviews'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function submitVerifiedReview(params: {
  hotelId: string;
  hotelName: string;
  customerId: string;
  customerName: string;
  bookingId: string;
  rating: number;
  comment: string;
}): Promise<void> {
  try {
    await setDoc(doc(db, 'reviews', params.bookingId), {
      hotelId: params.hotelId,
      hotelName: cleanStr(params.hotelName, 120),
      customerId: params.customerId,
      customerName: cleanStr(params.customerName, 120),
      bookingId: params.bookingId,
      rating: Math.min(5, Math.max(1, Math.round(params.rating))),
      comment: cleanStr(params.comment, 1200),
      status: 'pending' as ReviewStatus,
      isDemo: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reviews/${params.bookingId}`);
  }
}

export async function moderateReview(
  reviewId: string,
  hotelId: string,
  status: ReviewStatus,
  actorUid: string,
  actorName: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', reviewId), { status });
    // Recalculate hotel average rating from approved reviews
    const approvedReviews = await fetchHotelReviews(hotelId, false);
    const count = approvedReviews.length;
    const avg = count > 0 ? Number((approvedReviews.reduce((s, r) => s + r.rating, 0) / count).toFixed(1)) : 0;
    await updateDoc(doc(db, 'hotels', hotelId), {
      ratingAverage: avg,
      reviewCount: count,
      updatedAt: serverTimestamp(),
    });
    await logActivity(actorUid, actorName, `review_${status}`, 'review', reviewId, `Moderated review -> ${status}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function deleteReview(reviewId: string, hotelId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
    const approvedReviews = await fetchHotelReviews(hotelId, false);
    const count = approvedReviews.length;
    const avg = count > 0 ? Number((approvedReviews.reduce((s, r) => s + r.rating, 0) / count).toFixed(1)) : 0;
    await updateDoc(doc(db, 'hotels', hotelId), {
      ratingAverage: avg,
      reviewCount: count,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

// ==========================================
// OWNER APPLICATIONS & USERS (ADMIN)
// ==========================================

export async function submitOwnerApplication(params: {
  userId: string;
  applicantName: string;
  applicantEmail: string;
  hotelName: string;
  hotelAddress: string;
  area: string;
  phone: string;
  notes?: string;
  proofDocumentUrls?: string[];
}): Promise<string> {
  const id = generateSafeId('app');
  try {
    await setDoc(
      doc(db, 'ownerApplications', id),
      stripUndefined({
        userId: params.userId,
        applicantName: cleanStr(params.applicantName, 120),
        applicantEmail: cleanStr(params.applicantEmail, 160),
        hotelName: cleanStr(params.hotelName, 120),
        hotelAddress: cleanStr(params.hotelAddress, 240),
        area: cleanStr(params.area, 100),
        phone: cleanStr(params.phone, 30),
        notes: params.notes ? cleanStr(params.notes, 800) : undefined,
        proofDocumentUrls: (params.proofDocumentUrls || []).slice(0, 5),
        status: 'pending',
        createdAt: serverTimestamp(),
      }),
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `ownerApplications/${id}`);
  }
}

export async function fetchMyOwnerApplications(userId: string): Promise<OwnerApplication[]> {
  try {
    const q = query(
      collection(db, 'ownerApplications'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OwnerApplication, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'ownerApplications');
  }
}

export async function fetchAllOwnerApplications(): Promise<OwnerApplication[]> {
  try {
    const q = query(
      collection(db, 'ownerApplications'),
      orderBy('createdAt', 'desc'),
      limit(80),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OwnerApplication, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'ownerApplications');
  }
}

export async function reviewOwnerApplication(params: {
  application: OwnerApplication;
  decision: 'approved' | 'rejected';
  assignedHotelId?: string;
  adminUid: string;
  adminName: string;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    const appRef = doc(db, 'ownerApplications', params.application.id);

    batch.update(
      appRef,
      stripUndefined({
        status: params.decision,
        assignedHotelId: params.assignedHotelId || undefined,
        reviewedBy: params.adminUid,
        reviewedAt: serverTimestamp(),
      }),
    );

    if (params.decision === 'approved') {
      const userRef = doc(db, 'users', params.application.userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const userData = userSnap.data() as UserProfile;
        const hotelIds = Array.from(
          new Set([...(userData.approvedHotelIds || []), ...(params.assignedHotelId ? [params.assignedHotelId] : [])]),
        ).slice(0, 20);
        batch.update(userRef, {
          role: userData.role === 'admin' ? 'admin' : 'owner',
          approvedHotelIds: hotelIds,
          updatedAt: serverTimestamp(),
        });
      }

      if (params.assignedHotelId) {
        const hotelRef = doc(db, 'hotels', params.assignedHotelId);
        const hotelSnap = await getDoc(hotelRef);
        if (hotelSnap.exists()) {
          const hData = hotelSnap.data() as Hotel;
          const nextOwners = Array.from(new Set([...(hData.ownerIds || []), params.application.userId])).slice(0, 10);
          batch.update(hotelRef, {
            ownerIds: nextOwners,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    await batch.commit();

    await createNotification(
      params.application.userId,
      params.decision === 'approved' ? 'Hotel Owner Application Approved' : 'Hotel Owner Application Update',
      params.decision === 'approved'
        ? `Your application for ${params.application.hotelName} has been approved. You can now access the Hotel Owner Portal.`
        : `Your owner application for ${params.application.hotelName} was not approved at this time.`,
      params.decision === 'approved' ? 'owner_approved' : 'owner_rejected',
    );
    await logActivity(
      params.adminUid,
      params.adminName,
      `owner_application_${params.decision}`,
      'ownerApplication',
      params.application.id,
      `${params.decision} ${params.application.applicantEmail}`,
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `ownerApplications/${params.application.id}`);
  }
}

export async function fetchAllUsersAdmin(maxRows = 100): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserProfile, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function updateUserRoleAndHotelsAdmin(
  userId: string,
  role: UserRole,
  approvedHotelIds: string[],
  accountStatus: 'active' | 'suspended',
  adminUid: string,
  adminName: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', userId), {
      role,
      approvedHotelIds: approvedHotelIds.slice(0, 20),
      accountStatus,
      updatedAt: serverTimestamp(),
    });
    if (role === 'admin') {
      const uSnap = await getDoc(doc(db, 'users', userId));
      const email = uSnap.exists() ? (uSnap.data() as UserProfile).email : '';
      if (email) {
        await setDoc(doc(db, 'admins', userId), { email, createdAt: serverTimestamp() });
      }
    }
    await logActivity(adminUid, adminName, 'update_user_role', 'user', userId, `Role=${role}, status=${accountStatus}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
  }
}

export async function updateMyProfile(
  userId: string,
  fullName: string,
  phone: string,
  preferredLanguage: 'en' | 'ur',
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', userId), {
      fullName: cleanStr(fullName, 120),
      phone: cleanStr(phone, 30),
      preferredLanguage,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
  }
}

// ==========================================
// PLATFORM SETTINGS
// ==========================================

export async function fetchPlatformSettings(): Promise<PlatformSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'platformSettings', 'global'));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<PlatformSettings, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'platformSettings/global');
  }
}

export async function savePlatformSettings(
  settings: Omit<PlatformSettings, 'id' | 'updatedAt'>,
): Promise<void> {
  try {
    await setDoc(
      doc(db, 'platformSettings', 'global'),
      stripUndefined({
        defaultCity: cleanStr(settings.defaultCity || 'Bannu', 80),
        currency: cleanStr(settings.currency || 'PKR', 10),
        supportedLanguages: settings.supportedLanguages || ['en', 'ur'],
        contactPhone: cleanStr(settings.contactPhone, 30),
        contactWhatsApp: cleanStr(settings.contactWhatsApp, 30),
        contactEmail: cleanStr(settings.contactEmail, 160),
        supportHours: cleanStr(settings.supportHours, 100),
        demoDataSeeded: Boolean(settings.demoDataSeeded),
        updatedAt: serverTimestamp(),
      }),
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'platformSettings/global');
  }
}

// ==========================================
// FIREBASE STORAGE IMAGE UPLOAD
// ==========================================

export async function uploadImageFile(
  file: File,
  storagePath: string,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Only JPG, PNG, or WEBP images are allowed.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  const storageRef = ref(storage, storagePath);
  const task = uploadBytesResumable(storageRef, file);

  return new Promise((resolve, reject) => {
    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (err) => reject(err),
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        resolve(url);
      },
    );
  });
}

// ==========================================
// ADMIN-TRIGGERED DEMO DATA SEEDER & CLEANER
// ==========================================

export async function seedDemoDataAdmin(adminUid: string, adminName: string): Promise<void> {
  const demoHotels: (Omit<Hotel, 'id' | 'createdAt' | 'updatedAt'> & { id: string })[] = [
    {
      id: 'demo_bannu_grand_hotel',
      name: 'Bannu Grand Hotel (DEMO)',
      slug: 'bannu-grand-hotel-demo',
      shortDescription: 'Sample demo hotel near Bannu City Center with spacious suites and on-site dining.',
      description: 'DEMO LISTING: Fictional demonstration hotel showcasing full Bannu Stay capabilities including room categories, transparent PKR pricing, facilities, and food menu.',
      category: 'Luxury Hotel',
      address: 'Demo Avenue, Circular Road Area, Bannu',
      area: 'Circular Road',
      city: 'Bannu',
      province: 'Khyber Pakhtunkhwa',
      country: 'Pakistan',
      phone: '+92 300 0000101',
      whatsapp: '+92 300 0000101',
      email: 'demo-grand@example.com',
      latitude: 32.9889,
      longitude: 70.6056,
      addressDescription: 'Demo coordinates near Bannu City Center.',
      coverImage: '/src/assets/images/hotel_grand_exterior_1797444287606.jpg',
      gallery: [
        '/src/assets/images/hotel_grand_exterior_1797444287606.jpg',
        '/src/assets/images/promo_luxury_room_1797444289503.jpg',
      ],
      ownerIds: [],
      facilities: ['Wi-Fi', 'Air conditioning', 'Parking', 'Restaurant', 'Backup electricity', 'Security'],
      foodAvailable: true,
      foodIncludedInPrice: true,
      checkInTime: '14:00',
      checkOutTime: '12:00',
      cancellationPolicy: 'Free cancellation up to 24 hours before check-in (DEMO).',
      childrenPolicy: 'Children of all ages are welcome.',
      familyPolicy: 'Dedicated family floors available.',
      rules: 'Valid CNIC / Passport required at check-in.',
      status: 'published',
      verificationStatus: 'unverified',
      startingPrice: 9000,
      ratingAverage: 4.8,
      reviewCount: 1,
      isDemo: true,
    },
    {
      id: 'demo_city_comfort_hotel',
      name: 'City Comfort Hotel (DEMO)',
      slug: 'city-comfort-hotel-demo',
      shortDescription: 'Sample demo hotel in Bannu Cantt Area offering AC rooms, courtyard dining, and room service.',
      description: 'DEMO LISTING: Fictional sample property created to demonstrate search filtering, hotel comparison, and booking requests.',
      category: 'Business & Family Hotel',
      address: 'Demo Road, Cantt Area, Bannu',
      area: 'Cantt Area',
      city: 'Bannu',
      province: 'Khyber Pakhtunkhwa',
      country: 'Pakistan',
      phone: '+92 300 0000102',
      whatsapp: '+92 300 0000102',
      email: 'demo-comfort@example.com',
      latitude: 32.9942,
      longitude: 70.6145,
      addressDescription: 'Demo coordinates in Cantt Area.',
      coverImage: '/src/assets/images/hotel_comfort_exterior_1797444287316.jpg',
      gallery: [
        '/src/assets/images/hotel_comfort_exterior_1797444287316.jpg',
        '/src/assets/images/promo_luxury_room_1797444289503.jpg',
      ],
      ownerIds: [],
      facilities: ['Wi-Fi', 'Air conditioning', 'Restaurant', 'Room service', 'Hot water', 'Laundry'],
      foodAvailable: true,
      foodIncludedInPrice: false,
      checkInTime: '13:00',
      checkOutTime: '12:00',
      cancellationPolicy: 'Notify 12 hours prior to arrival (DEMO).',
      childrenPolicy: 'One child under 6 stays free with parents.',
      familyPolicy: 'Family suites available.',
      rules: 'Respect quiet hours after 11:00 PM.',
      status: 'published',
      verificationStatus: 'unverified',
      startingPrice: 7500,
      ratingAverage: 4.6,
      reviewCount: 1,
      isDemo: true,
    },
    {
      id: 'demo_royal_inn_bannu',
      name: 'Royal Inn Bannu (DEMO)',
      slug: 'royal-inn-bannu-demo',
      shortDescription: 'Sample demo hotel near Kohat Road with free parking and breakfast.',
      description: 'DEMO LISTING: Fictional value accommodation listing for testing map pins, room types, and bilingual Urdu/English views.',
      category: 'Guest House & Inn',
      address: 'Demo Plaza, Kohat Road, Bannu',
      area: 'Kohat Road',
      city: 'Bannu',
      province: 'Khyber Pakhtunkhwa',
      country: 'Pakistan',
      phone: '+92 300 0000103',
      whatsapp: '+92 300 0000103',
      email: 'demo-royal@example.com',
      latitude: 32.9815,
      longitude: 70.5982,
      addressDescription: 'Demo coordinates near Kohat Road.',
      coverImage: '/src/assets/images/hotel_royal_exterior_1797444287917.jpg',
      gallery: ['/src/assets/images/hotel_royal_exterior_1797444287917.jpg'],
      ownerIds: [],
      facilities: ['Wi-Fi', 'Parking', 'Family accommodation', 'Reception', 'Backup electricity'],
      foodAvailable: true,
      foodIncludedInPrice: true,
      checkInTime: '14:00',
      checkOutTime: '11:30',
      cancellationPolicy: 'Flexible cancellation (DEMO).',
      childrenPolicy: 'Family friendly.',
      familyPolicy: 'Families welcome.',
      rules: 'Standard ID check at reception.',
      status: 'published',
      verificationStatus: 'unverified',
      startingPrice: 6500,
      ratingAverage: 4.5,
      reviewCount: 1,
      isDemo: true,
    },
  ];

  const demoRooms: (Omit<RoomType, 'createdAt' | 'updatedAt'>)[] = [
    {
      id: 'demo_room_grand_vip',
      hotelId: 'demo_bannu_grand_hotel',
      name: 'VIP Executive Suite (DEMO)',
      description: 'Spacious AC suite with king bed, seating area, and complimentary breakfast.',
      pricePerNight: 14000,
      totalRooms: 4,
      maxAdults: 3,
      maxChildren: 2,
      acStatus: true,
      bedType: 'King Bed',
      facilities: ['Wi-Fi', 'Air conditioning', 'Hot water', 'Breakfast included'],
      images: ['/src/assets/images/promo_luxury_room_1797444289503.jpg'],
      isActive: true,
      isDemo: true,
    },
    {
      id: 'demo_room_grand_double',
      hotelId: 'demo_bannu_grand_hotel',
      name: 'Deluxe Double Room (DEMO)',
      description: 'Comfortable AC double room ideal for business travellers.',
      pricePerNight: 9000,
      totalRooms: 8,
      maxAdults: 2,
      maxChildren: 1,
      acStatus: true,
      bedType: 'Queen Bed',
      facilities: ['Wi-Fi', 'Air conditioning', 'Hot water'],
      images: ['/src/assets/images/promo_luxury_room_1797444289503.jpg'],
      isActive: true,
      isDemo: true,
    },
    {
      id: 'demo_room_comfort_family',
      hotelId: 'demo_city_comfort_hotel',
      name: 'Family Suite AC (DEMO)',
      description: 'Two-bed family room with air conditioning and room service access.',
      pricePerNight: 10500,
      totalRooms: 5,
      maxAdults: 4,
      maxChildren: 2,
      acStatus: true,
      bedType: '1 King + 2 Twins',
      facilities: ['Wi-Fi', 'Air conditioning', 'Room service'],
      images: ['/src/assets/images/promo_luxury_room_1797444289503.jpg'],
      isActive: true,
      isDemo: true,
    },
    {
      id: 'demo_room_comfort_std',
      hotelId: 'demo_city_comfort_hotel',
      name: 'Standard AC Room (DEMO)',
      description: 'Clean, quiet standard room with private bath.',
      pricePerNight: 7500,
      totalRooms: 10,
      maxAdults: 2,
      maxChildren: 1,
      acStatus: true,
      bedType: 'Double Bed',
      facilities: ['Wi-Fi', 'Air conditioning'],
      images: [],
      isActive: true,
      isDemo: true,
    },
    {
      id: 'demo_room_royal_single',
      hotelId: 'demo_royal_inn_bannu',
      name: 'Standard Non-AC / Fan Room (DEMO)',
      description: 'Budget-friendly clean single/double accommodation with breakfast.',
      pricePerNight: 6500,
      totalRooms: 12,
      maxAdults: 2,
      maxChildren: 1,
      acStatus: false,
      bedType: 'Double Bed',
      facilities: ['Wi-Fi', 'Backup electricity'],
      images: [],
      isActive: true,
      isDemo: true,
    },
  ];

  const demoMenus: (Omit<FoodMenuItem, 'updatedAt'>)[] = [
    {
      id: 'demo_menu_1',
      hotelId: 'demo_bannu_grand_hotel',
      hotelName: 'Bannu Grand Hotel (DEMO)',
      name: 'Traditional Bannu Beef Pulao (DEMO)',
      description: 'Slow-cooked aromatic rice with tender spiced beef and traditional chutney.',
      category: 'dinner',
      pricingType: 'paid',
      price: 1450,
      dietaryInfo: 'Halal',
      imageUrl: '/src/assets/images/dining_pakistani_feast_1797444288638.jpg',
      isAvailable: true,
      isDemo: true,
    },
    {
      id: 'demo_menu_2',
      hotelId: 'demo_bannu_grand_hotel',
      hotelName: 'Bannu Grand Hotel (DEMO)',
      name: 'Morning Breakfast Tray (DEMO)',
      description: 'Paratha, omelette, desi chai, and fresh butter included with VIP & Deluxe stays.',
      category: 'breakfast',
      pricingType: 'included',
      price: 0,
      dietaryInfo: 'Halal · Vegetarian Option',
      imageUrl: '/src/assets/images/dining_pakistani_feast_1797444288638.jpg',
      isAvailable: true,
      isDemo: true,
    },
    {
      id: 'demo_menu_3',
      hotelId: 'demo_city_comfort_hotel',
      hotelName: 'City Comfort Hotel (DEMO)',
      name: 'Peshawari Chicken Karahi (DEMO)',
      description: 'Freshly prepared tomato and ginger chicken karahi with hot tandoori naan.',
      category: 'restaurant',
      pricingType: 'paid',
      price: 2200,
      dietaryInfo: 'Halal',
      imageUrl: '/src/assets/images/dining_pakistani_feast_1797444288638.jpg',
      isAvailable: true,
      isDemo: true,
    },
  ];

  try {
    const batch = writeBatch(db);
    for (const h of demoHotels) {
      const { id, ...rest } = h;
      batch.set(doc(db, 'hotels', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const r of demoRooms) {
      const { id, ...rest } = r;
      batch.set(doc(db, 'roomTypes', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const m of demoMenus) {
      const { id, ...rest } = m;
      batch.set(doc(db, 'foodMenus', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(
      doc(db, 'platformSettings', 'global'),
      {
        defaultCity: 'Bannu',
        currency: 'PKR',
        supportedLanguages: ['en', 'ur'],
        contactEmail: 'support@bannustay.example.com',
        contactPhone: '+92 300 0000100',
        contactWhatsApp: '+92 300 0000100',
        supportHours: '24/7 Traveler Support',
        demoDataSeeded: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    await batch.commit();
    await logActivity(adminUid, adminName, 'seed_demo_data', 'platformSettings', 'global', 'Seeded clearly labeled DEMO hotels, rooms, and menus');
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'demo_seed');
  }
}

export async function clearDemoDataAdmin(adminUid: string, adminName: string): Promise<void> {
  try {
    const collections = ['hotels', 'roomTypes', 'foodMenus', 'facilities', 'reviews'];
    const batch = writeBatch(db);
    for (const col of collections) {
      const q = query(collection(db, col), where('isDemo', '==', true), limit(50));
      const snap = await getDocs(q);
      snap.docs.forEach((d) => batch.delete(d.ref));
    }
    batch.set(
      doc(db, 'platformSettings', 'global'),
      {
        defaultCity: 'Bannu',
        currency: 'PKR',
        supportedLanguages: ['en', 'ur'],
        demoDataSeeded: false,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    await batch.commit();
    await logActivity(adminUid, adminName, 'clear_demo_data', 'platformSettings', 'global', 'Removed all DEMO records');
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'demo_clear');
  }
}
