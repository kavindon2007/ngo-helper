import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase'

// Generic CRUD helpers
export const firestoreService = {
  // Create
  async create(collectionName, data) {
    const ref = await addDoc(collection(db, collectionName), {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return ref.id
  },

  // Create with specific ID
  async set(collectionName, id, data) {
    await setDoc(doc(db, collectionName, id), {
      ...data,
      updatedAt: serverTimestamp(),
    })
  },

  // Read one
  async get(collectionName, id) {
    const snap = await getDoc(doc(db, collectionName, id))
    return snap.exists() ? { id: snap.id, ...snap.data() } : null
  },

  // Read all
  async getAll(collectionName, filters = [], sortBy = null, maxResults = 100) {
    let q = collection(db, collectionName)
    const constraints = []
    filters.forEach(([field, op, val]) => constraints.push(where(field, op, val)))
    if (sortBy) constraints.push(orderBy(sortBy.field, sortBy.direction || 'asc'))
    constraints.push(limit(maxResults))
    q = query(q, ...constraints)
    const snap = await getDocs(q)
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
  },

  // Update
  async update(collectionName, id, data) {
    await updateDoc(doc(db, collectionName, id), {
      ...data,
      updatedAt: serverTimestamp(),
    })
  },

  // Delete
  async delete(collectionName, id) {
    await deleteDoc(doc(db, collectionName, id))
  },

  // Real-time listener
  listen(collectionName, callback, filters = [], sortBy = null) {
    let q = collection(db, collectionName)
    const constraints = []
    filters.forEach(([field, op, val]) => constraints.push(where(field, op, val)))
    if (sortBy) constraints.push(orderBy(sortBy.field, sortBy.direction || 'desc'))
    q = query(q, ...constraints)
    return onSnapshot(q, snap => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      callback(docs)
    })
  },
}

// Domain-specific helpers
export const zonesService = {
  getAll: () => firestoreService.getAll('zones', [], { field: 'createdAt', direction: 'desc' }),
  get: (id) => firestoreService.get('zones', id),
  create: (data) => firestoreService.create('zones', data),
  update: (id, data) => firestoreService.update('zones', id, data),
  delete: (id) => firestoreService.delete('zones', id),
  listen: (cb) => firestoreService.listen('zones', cb, [], { field: 'updatedAt' }),
}

export const volunteersService = {
  getAll: () => firestoreService.getAll('volunteers', [], { field: 'name' }),
  get: (id) => firestoreService.get('volunteers', id),
  create: (data) => firestoreService.create('volunteers', data),
  update: (id, data) => firestoreService.update('volunteers', id, data),
  delete: (id) => firestoreService.delete('volunteers', id),
  getByZone: (zoneId) => firestoreService.getAll('volunteers', [['zoneId', '==', zoneId]]),
}

export const reportsService = {
  getAll: () => firestoreService.getAll('reports', [], { field: 'createdAt', direction: 'desc' }),
  get: (id) => firestoreService.get('reports', id),
  create: (data) => firestoreService.create('reports', data),
  update: (id, data) => firestoreService.update('reports', id, data),
}

export const alertsService = {
  getRecent: (n = 20) => firestoreService.getAll('alerts', [], { field: 'createdAt', direction: 'desc' }, n),
  create: (data) => firestoreService.create('alerts', data),
  listen: (cb) => firestoreService.listen('alerts', cb, [], { field: 'createdAt' }),
}
