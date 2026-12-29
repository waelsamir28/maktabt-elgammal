import {
  db,
  collection,
  doc,
  query,
  where,
  limit,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { generateId } from './localStore';
import type {
  SaleRecord,
  CustomerRecord,
  CustomerTransaction,
  SupplierRecord,
  SupplierTransaction,
  ShortageRecord,
  ExpenseRecord,
  PaymentType,
  BackupPayload,
} from '../types/erp';

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatMoney(val: number): string {
  return val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function subscribeStoreCollection<T>(
  storeId: string,
  colName: string,
  onData: (rows: T[]) => void,
  onError: (err: Error) => void
) {
  const path = `stores/${storeId}/${colName}`;
  const q = query(
    collection(db, path),
    where('ownerId', '==', storeId),
    limit(250)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Record<string, unknown>),
      })) as T[];
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createSale(
  storeId: string,
  payload: {
    itemName: string;
    qty: number;
    unitPrice: number;
    estCost: number;
    paymentType: PaymentType;
    customerName: string;
    existingCustomerId?: string;
    notes: string;
    saleDate: string;
  }
) {
  const saleId = generateId('sale');
  const totalPrice = Number((payload.qty * payload.unitPrice).toFixed(2));
  const batch = writeBatch(db);

  let customerId = payload.existingCustomerId || '';
  const customerName = payload.customerName.trim().slice(0, 150);

  if (payload.paymentType === 'آجل') {
    if (!customerId) {
      customerId = generateId('cust');
      const custRef = doc(db, `stores/${storeId}/customers`, customerId);
      batch.set(custRef, {
        ownerId: storeId,
        name: customerName,
        phone: '',
        createdAt: serverTimestamp(),
      });
    }

    const txId = generateId('ctx');
    const txRef = doc(db, `stores/${storeId}/customerTransactions`, txId);
    batch.set(txRef, {
      ownerId: storeId,
      customerId,
      transType: 'sale',
      description: `${payload.itemName.trim().slice(0, 180)} (الكمية: ${payload.qty})`.slice(0, 250),
      amount: totalPrice > 0 ? totalPrice : 0.01,
      transDate: payload.saleDate,
      saleId,
      createdAt: serverTimestamp(),
    });
  }

  const saleRef = doc(db, `stores/${storeId}/sales`, saleId);
  const saleData: Record<string, unknown> = {
    ownerId: storeId,
    itemName: payload.itemName.trim().slice(0, 200),
    qty: payload.qty,
    unitPrice: payload.unitPrice,
    estCost: payload.estCost,
    totalPrice,
    paymentType: payload.paymentType,
    notes: payload.notes.trim().slice(0, 300),
    saleDate: payload.saleDate,
    createdAt: serverTimestamp(),
  };

  if (payload.paymentType === 'آجل' && customerId) {
    saleData.customerId = customerId;
    saleData.customerName = customerName;
  }

  batch.set(saleRef, saleData);

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `stores/${storeId}/sales/${saleId}`);
  }
}

export async function updateSaleRecord(
  storeId: string,
  saleId: string,
  updates: {
    itemName: string;
    qty: number;
    unitPrice: number;
    estCost: number;
    notes: string;
    saleDate: string;
  }
) {
  const path = `stores/${storeId}/sales/${saleId}`;
  const totalPrice = Number((updates.qty * updates.unitPrice).toFixed(2));
  try {
    await updateDoc(doc(db, `stores/${storeId}/sales`, saleId), {
      itemName: updates.itemName.trim().slice(0, 200),
      qty: updates.qty,
      unitPrice: updates.unitPrice,
      estCost: updates.estCost,
      totalPrice,
      notes: updates.notes.trim().slice(0, 300),
      saleDate: updates.saleDate,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteSaleWithLinkedTx(
  storeId: string,
  saleId: string,
  linkedTxs: CustomerTransaction[]
) {
  const batch = writeBatch(db);
  batch.delete(doc(db, `stores/${storeId}/sales`, saleId));
  for (const tx of linkedTxs) {
    if (tx.saleId === saleId) {
      batch.delete(doc(db, `stores/${storeId}/customerTransactions`, tx.id));
    }
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `stores/${storeId}/sales/${saleId}`);
  }
}

export async function createCustomer(
  storeId: string,
  name: string,
  phone: string
) {
  const id = generateId('cust');
  const path = `stores/${storeId}/customers/${id}`;
  try {
    await setDoc(doc(db, `stores/${storeId}/customers`, id), {
      ownerId: storeId,
      name: name.trim().slice(0, 150),
      phone: phone.trim().slice(0, 40),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCustomer(
  storeId: string,
  customerId: string,
  name: string,
  phone: string
) {
  const path = `stores/${storeId}/customers/${customerId}`;
  try {
    await updateDoc(doc(db, `stores/${storeId}/customers`, customerId), {
      name: name.trim().slice(0, 150),
      phone: phone.trim().slice(0, 40),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function addCustomerPayment(
  storeId: string,
  customerId: string,
  amount: number,
  description: string,
  transDate: string
) {
  const id = generateId('ctx');
  const path = `stores/${storeId}/customerTransactions/${id}`;
  try {
    await setDoc(doc(db, `stores/${storeId}/customerTransactions`, id), {
      ownerId: storeId,
      customerId,
      transType: 'payment',
      description: (description.trim() || 'دفعة سداد قسط').slice(0, 250),
      amount,
      transDate,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function createSupplier(
  storeId: string,
  name: string,
  category: string,
  phone = ''
) {
  const id = generateId('sup');
  const path = `stores/${storeId}/suppliers/${id}`;
  try {
    await setDoc(doc(db, `stores/${storeId}/suppliers`, id), {
      ownerId: storeId,
      name: name.trim().slice(0, 150),
      category: category.trim().slice(0, 150),
      phone: phone.trim().slice(0, 40),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateSupplier(
  storeId: string,
  supplierId: string,
  name: string,
  category: string,
  phone = ''
) {
  const path = `stores/${storeId}/suppliers/${supplierId}`;
  try {
    await updateDoc(doc(db, `stores/${storeId}/suppliers`, supplierId), {
      name: name.trim().slice(0, 150),
      category: category.trim().slice(0, 150),
      phone: phone.trim().slice(0, 40),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function addSupplierTransaction(
  storeId: string,
  supplierId: string,
  transType: 'invoice' | 'payment',
  amount: number,
  description: string,
  transDate: string
) {
  const id = generateId('stx');
  const path = `stores/${storeId}/supplierTransactions/${id}`;
  try {
    await setDoc(doc(db, `stores/${storeId}/supplierTransactions`, id), {
      ownerId: storeId,
      supplierId,
      transType,
      description: (
        description.trim() ||
        (transType === 'invoice' ? 'فاتورة بضاعة' : 'دفعة سداد نقدية')
      ).slice(0, 250),
      amount,
      transDate,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function createShortage(
  storeId: string,
  itemName: string,
  notes: string,
  addedDate: string
) {
  const id = generateId('shrt');
  const path = `stores/${storeId}/shortages/${id}`;
  try {
    await setDoc(doc(db, `stores/${storeId}/shortages`, id), {
      ownerId: storeId,
      itemName: itemName.trim().slice(0, 200),
      notes: notes.trim().slice(0, 300),
      addedDate,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateShortage(
  storeId: string,
  shortageId: string,
  itemName: string,
  notes: string,
  addedDate: string
) {
  const path = `stores/${storeId}/shortages/${shortageId}`;
  try {
    await updateDoc(doc(db, `stores/${storeId}/shortages`, shortageId), {
      itemName: itemName.trim().slice(0, 200),
      notes: notes.trim().slice(0, 300),
      addedDate,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteShortage(storeId: string, shortageId: string) {
  const path = `stores/${storeId}/shortages/${shortageId}`;
  try {
    await deleteDoc(doc(db, `stores/${storeId}/shortages`, shortageId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function clearAllShortages(storeId: string, shortages: ShortageRecord[]) {
  const batch = writeBatch(db);
  for (const s of shortages) {
    batch.delete(doc(db, `stores/${storeId}/shortages`, s.id));
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `stores/${storeId}/shortages`);
  }
}

export async function createExpense(
  storeId: string,
  reason: string,
  amount: number,
  expenseDate: string
) {
  const id = generateId('exp');
  const path = `stores/${storeId}/expenses/${id}`;
  try {
    await setDoc(doc(db, `stores/${storeId}/expenses`, id), {
      ownerId: storeId,
      reason: reason.trim().slice(0, 250),
      amount,
      expenseDate,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteExpense(storeId: string, expenseId: string) {
  const path = `stores/${storeId}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, `stores/${storeId}/expenses`, expenseId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function restoreBackupData(storeId: string, data: BackupPayload) {
  const ops: { ref: ReturnType<typeof doc>; payload: Record<string, unknown> }[] = [];

  for (const c of data.customers || []) {
    const id = c.id && /^[a-zA-Z0-9_-]+$/.test(c.id) ? c.id : generateId('cust');
    ops.push({
      ref: doc(db, `stores/${storeId}/customers`, id),
      payload: {
        ownerId: storeId,
        name: String(c.name || '').slice(0, 150) || 'عميل',
        phone: String(c.phone || '').slice(0, 40),
        createdAt: serverTimestamp(),
      },
    });
  }

  for (const s of data.suppliers || []) {
    const id = s.id && /^[a-zA-Z0-9_-]+$/.test(s.id) ? s.id : generateId('sup');
    ops.push({
      ref: doc(db, `stores/${storeId}/suppliers`, id),
      payload: {
        ownerId: storeId,
        name: String(s.name || '').slice(0, 150) || 'مورد',
        category: String(s.category || '').slice(0, 150),
        phone: String(s.phone || '').slice(0, 40),
        createdAt: serverTimestamp(),
      },
    });
  }

  for (const sale of data.sales || []) {
    const id = sale.id && /^[a-zA-Z0-9_-]+$/.test(sale.id) ? sale.id : generateId('sale');
    const p: Record<string, unknown> = {
      ownerId: storeId,
      itemName: String(sale.itemName || '').slice(0, 200) || 'صنف',
      qty: Number(sale.qty) > 0 ? Number(sale.qty) : 1,
      unitPrice: Math.max(0, Number(sale.unitPrice) || 0),
      estCost: Math.max(0, Number(sale.estCost) || 0),
      totalPrice: Math.max(0, Number(sale.totalPrice) || 0),
      paymentType: sale.paymentType === 'آجل' ? 'آجل' : 'نقداً',
      notes: String(sale.notes || '').slice(0, 300),
      saleDate: /^\d{4}-\d{2}-\d{2}$/.test(sale.saleDate) ? sale.saleDate : todayISO(),
      createdAt: serverTimestamp(),
    };
    if (sale.customerId) p.customerId = String(sale.customerId).slice(0, 128);
    if (sale.customerName) p.customerName = String(sale.customerName).slice(0, 150);
    ops.push({ ref: doc(db, `stores/${storeId}/sales`, id), payload: p });
  }

  for (const tx of data.customerTransactions || []) {
    if (!tx.customerId) continue;
    const id = tx.id && /^[a-zA-Z0-9_-]+$/.test(tx.id) ? tx.id : generateId('ctx');
    const p: Record<string, unknown> = {
      ownerId: storeId,
      customerId: String(tx.customerId).slice(0, 128),
      transType: tx.transType === 'payment' ? 'payment' : 'sale',
      description: String(tx.description || '').slice(0, 250),
      amount: Math.max(0.01, Number(tx.amount) || 0.01),
      transDate: /^\d{4}-\d{2}-\d{2}$/.test(tx.transDate) ? tx.transDate : todayISO(),
      createdAt: serverTimestamp(),
    };
    if (tx.saleId) p.saleId = String(tx.saleId).slice(0, 128);
    ops.push({ ref: doc(db, `stores/${storeId}/customerTransactions`, id), payload: p });
  }

  for (const tx of data.supplierTransactions || []) {
    if (!tx.supplierId) continue;
    const id = tx.id && /^[a-zA-Z0-9_-]+$/.test(tx.id) ? tx.id : generateId('stx');
    ops.push({
      ref: doc(db, `stores/${storeId}/supplierTransactions`, id),
      payload: {
        ownerId: storeId,
        supplierId: String(tx.supplierId).slice(0, 128),
        transType: tx.transType === 'payment' ? 'payment' : 'invoice',
        description: String(tx.description || '').slice(0, 250),
        amount: Math.max(0.01, Number(tx.amount) || 0.01),
        transDate: /^\d{4}-\d{2}-\d{2}$/.test(tx.transDate) ? tx.transDate : todayISO(),
        createdAt: serverTimestamp(),
      },
    });
  }

  for (const sh of data.shortages || []) {
    const id = sh.id && /^[a-zA-Z0-9_-]+$/.test(sh.id) ? sh.id : generateId('shrt');
    ops.push({
      ref: doc(db, `stores/${storeId}/shortages`, id),
      payload: {
        ownerId: storeId,
        itemName: String(sh.itemName || '').slice(0, 200) || 'صنف',
        notes: String(sh.notes || '').slice(0, 300),
        addedDate: /^\d{4}-\d{2}-\d{2}$/.test(sh.addedDate) ? sh.addedDate : todayISO(),
        createdAt: serverTimestamp(),
      },
    });
  }

  for (const ex of data.expenses || []) {
    const id = ex.id && /^[a-zA-Z0-9_-]+$/.test(ex.id) ? ex.id : generateId('exp');
    ops.push({
      ref: doc(db, `stores/${storeId}/expenses`, id),
      payload: {
        ownerId: storeId,
        reason: String(ex.reason || '').slice(0, 250) || 'مصروف',
        amount: Math.max(0.01, Number(ex.amount) || 0.01),
        expenseDate: /^\d{4}-\d{2}-\d{2}$/.test(ex.expenseDate) ? ex.expenseDate : todayISO(),
        createdAt: serverTimestamp(),
      },
    });
  }

  // Commit in chunks of 400 to respect Firestore batch limits
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + 400);
    for (const op of slice) {
      batch.set(op.ref, op.payload);
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `stores/${storeId}/backup_restore`);
    }
  }
}

export type {
  SaleRecord,
  CustomerRecord,
  CustomerTransaction,
  SupplierRecord,
  SupplierTransaction,
  ShortageRecord,
  ExpenseRecord,
};
