import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  updateDoc,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { Order, OrderStatus, Product, SentMailRecord, ActivityLog } from '../data';

const ORDERS_COLLECTION = 'orders';
const PRODUCTS_COLLECTION = 'products';
const EMAILS_COLLECTION = 'sent_emails';
const ACTIVITY_LOGS_COLLECTION = 'activity_logs';

/**
 * Persists an order to Firebase Firestore and dispatches cross-tab update
 */
export async function syncOrderToFirestore(order: Order): Promise<void> {
  try {
    const orderRef = doc(db, ORDERS_COLLECTION, order.id);
    await setDoc(orderRef, {
      ...order,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.warn('Firestore order sync notice (offline or rules restricted):', error);
  }
}

/**
 * Updates an order status (e.g. paid -> shipped -> delivered) in Firestore
 */
export async function updateOrderStatusInFirestore(orderId: string, status: OrderStatus): Promise<void> {
  try {
    const orderRef = doc(db, ORDERS_COLLECTION, orderId);
    await updateDoc(orderRef, {
      status,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.warn('Firestore order status update notice:', error);
  }
}

/**
 * Deletes an order from Firebase Firestore
 */
export async function deleteOrderFromFirestore(orderId: string): Promise<void> {
  try {
    const orderRef = doc(db, ORDERS_COLLECTION, orderId);
    await deleteDoc(orderRef);
  } catch (error) {
    console.warn('Firestore order delete notice:', error);
  }
}

/**
 * Real-time listener for orders across all admin devices
 */
export function listenToOrdersFromFirestore(
  onUpdate: (orders: Order[]) => void,
  onError?: (error: Error) => void
): () => void {
  try {
    const q = query(collection(db, ORDERS_COLLECTION), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const remoteOrders: Order[] = [];
        snapshot.forEach((d) => {
          remoteOrders.push(d.data() as Order);
        });
        if (remoteOrders.length > 0) {
          onUpdate(remoteOrders);
        }
      },
      (error) => {
        console.warn('Firestore orders subscription notice:', error);
        onError?.(error);
      }
    );
  } catch (error: any) {
    console.warn('Failed to attach Firestore orders listener:', error);
    return () => {};
  }
}

/**
 * Synchronizes inventory / product updates to Firestore
 */
export async function syncProductToFirestore(product: Product): Promise<void> {
  try {
    const productRef = doc(db, PRODUCTS_COLLECTION, product.id);
    await setDoc(productRef, {
      ...product,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.warn('Firestore product sync notice:', error);
  }
}

/**
 * Real-time listener for product catalog and stock levels
 */
export function listenToProductsFromFirestore(
  onUpdate: (products: Product[]) => void
): () => void {
  try {
    return onSnapshot(
      collection(db, PRODUCTS_COLLECTION),
      (snapshot) => {
        const remoteProducts: Product[] = [];
        snapshot.forEach((d) => {
          remoteProducts.push(d.data() as Product);
        });
        if (remoteProducts.length > 0) {
          onUpdate(remoteProducts);
        }
      },
      (error) => {
        console.warn('Firestore products subscription notice:', error);
      }
    );
  } catch (error) {
    console.warn('Failed to attach Firestore products listener:', error);
    return () => {};
  }
}

/**
 * Persists sent email log to Firestore
 */
export async function syncEmailLogToFirestore(record: SentMailRecord): Promise<void> {
  try {
    const mailRef = doc(db, EMAILS_COLLECTION, record.id);
    await setDoc(mailRef, {
      ...record,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.warn('Firestore email log sync notice:', error);
  }
}

/**
 * Real-time listener for sent email records
 */
export function listenToEmailLogsFromFirestore(
  onUpdate: (records: SentMailRecord[]) => void
): () => void {
  try {
    return onSnapshot(
      collection(db, EMAILS_COLLECTION),
      (snapshot) => {
        const remoteRecords: SentMailRecord[] = [];
        snapshot.forEach((d) => {
          remoteRecords.push(d.data() as SentMailRecord);
        });
        if (remoteRecords.length > 0) {
          onUpdate(remoteRecords);
        }
      },
      (error) => {
        console.warn('Firestore email log listener notice:', error);
      }
    );
  } catch (error) {
    console.warn('Failed to attach Firestore email listener:', error);
    return () => {};
  }
}

/**
 * Persists an activity/audit log record to Firebase Firestore
 */
export async function syncActivityLogToFirestore(log: ActivityLog): Promise<void> {
  try {
    const logRef = doc(db, ACTIVITY_LOGS_COLLECTION, log.id);
    await setDoc(logRef, {
      ...log,
      recordedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.warn('Firestore activity log sync notice:', error);
  }
}

/**
 * Real-time listener for audit and activity logs across all admin devices
 */
export function listenToActivityLogsFromFirestore(
  onUpdate: (logs: ActivityLog[]) => void
): () => void {
  try {
    const q = query(collection(db, ACTIVITY_LOGS_COLLECTION), orderBy('timestamp', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const remoteLogs: ActivityLog[] = [];
        snapshot.forEach((d) => {
          remoteLogs.push(d.data() as ActivityLog);
        });
        if (remoteLogs.length > 0) {
          onUpdate(remoteLogs);
        }
      },
      (error) => {
        console.warn('Firestore activity logs listener notice:', error);
      }
    );
  } catch (error) {
    console.warn('Failed to attach Firestore activity logs listener:', error);
    return () => {};
  }
}
