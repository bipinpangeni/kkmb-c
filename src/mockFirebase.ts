const getInitialData = () => {
  const stored = localStorage.getItem('mockDB');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {}
  }
  
  const dummyPropId = 'mock-prop-1';
  return {
    users: {},
    properties: {
      [dummyPropId]: {
        id: dummyPropId,
        title: "Aether Cliffside Villa",
        description: "A stunning offline villa on the cliffs.",
        location_text: "Bali, Indonesia",
        latitude: -8.84,
        longitude: 115.16,
        price_per_night: 299,
        images: ["https://picsum.photos/seed/bali/800/600", "https://picsum.photos/seed/bali2/800/600"],
        rooms: [{ id: 'rm1', name: 'Master Suite', price_per_night: 299, capacity: 2 }],
        status: 'approved',
        createdAt: new Date().toISOString(),
        owner_id: "mock-admin",
        owner_name: "Mock Host",
        rating: 4.9
      }
    },
    bookings: {},
    reviews: {}
  };
};

let dbState = getInitialData();
const listeners: { [collection: string]: Function[] } = {};

const saveDB = () => {
  localStorage.setItem('mockDB', JSON.stringify(dbState));
  // Notify listeners
  Object.keys(listeners).forEach(coll => {
    triggerListeners(coll);
  });
};

const triggerListeners = (collectionPath: string) => {
  if (listeners[collectionPath]) {
    const snapshot = buildSnapshot(collectionPath);
    listeners[collectionPath].forEach(cb => cb(snapshot));
  }
};

const buildSnapshot = (collectionPath: string, queries: any[] = []) => {
  let data = Object.values(dbState[collectionPath] || {});
  
  // Very basic query filtering 
  queries.forEach(q => {
    if (q.type === 'where') {
      data = data.filter((item: any) => {
        const itemVal = item[q.field];
        if (q.op === '==') return itemVal === q.value;
        if (q.op === '>=') return itemVal >= q.value;
        if (q.op === '<=') return itemVal <= q.value;
        if (q.op === '<') return itemVal < q.value;
        if (q.op === '>') return itemVal > q.value;
        if (q.op === '!=') return itemVal !== q.value;
        return true;
      });
    } else if (q.type === 'orderBy') {
      data = data.sort((a: any, b: any) => {
        if (q.direction === 'desc') {
          return a[q.field] < b[q.field] ? 1 : -1;
        }
        return a[q.field] > b[q.field] ? 1 : -1;
      });
    } else if (q.type === 'limit') {
      data = data.slice(0, q.limit);
    }
  });

  return {
    docs: data.map((d: any) => ({
      id: d.id,
      data: () => d
    })),
    docChanges: () => data.map((d: any) => ({
      type: 'added',
      doc: {
        id: d.id,
        data: () => d
      }
    })),
    forEach: (cb: Function) => {
      data.forEach((d: any) => cb({
        id: d.id,
        data: () => d
      }));
    }
  };
};

// --- FIRESTORE MOCK ---
export function getFirestore() { return {}; }
export function doc(db: any, collection: string, id: string = Math.random().toString(36).substring(2)) {
  return { collection, id };
}
export function collection(db: any, path: string) {
  return { path };
}
export function query(col: any, ...constraints: any[]) {
  return { path: col.path, constraints };
}
export function where(field: string, op: string, value: any) {
  return { type: 'where', field, op, value };
}
export function orderBy(field: string, direction: string = 'asc') {
  return { type: 'orderBy', field, direction };
}
export function limit(num: number) {
  return { type: 'limit', limit: num };
}

export function onSnapshot(q: any, callback: Function) {
  const coll = q.path;
  if (!listeners[coll]) listeners[coll] = [];
  
  const wrappedCallback = () => {
    callback(buildSnapshot(coll, q.constraints || []));
  };
  
  listeners[coll].push(wrappedCallback);
  // Initial fire
  wrappedCallback();

  return () => {
    listeners[coll] = listeners[coll].filter(cb => cb !== wrappedCallback);
  };
}

export async function getDocs(q: any) {
  return buildSnapshot(q.path, q.constraints || []);
}

export async function getDoc(docRef: any) {
  const { collection, id } = docRef;
  const data = (dbState[collection] || {})[id];
  return {
    exists: () => !!data,
    id,
    data: () => data
  };
}

export async function addDoc(colRef: any, data: any) {
  const id = Math.random().toString(36).substring(2) + Date.now().toString(36);
  if (!dbState[colRef.path]) dbState[colRef.path] = {};
  dbState[colRef.path][id] = { ...data, id };
  saveDB();
  return { id };
}

export async function setDoc(docRef: any, data: any, options: any = {}) {
  const { collection, id } = docRef;
  if (!dbState[collection]) dbState[collection] = {};
  
  if (options.merge) {
    dbState[collection][id] = { ...(dbState[collection][id] || {}), ...data, id };
  } else {
    dbState[collection][id] = { ...data, id };
  }
  saveDB();
}

export async function updateDoc(docRef: any, data: any) {
  await setDoc(docRef, data, { merge: true });
}

export async function deleteDoc(docRef: any) {
  const { collection, id } = docRef;
  if (dbState[collection] && dbState[collection][id]) {
    delete dbState[collection][id];
    saveDB();
  }
}

// --- AUTH MOCK ---
let currentUser: any = null;
const authListeners: Function[] = [];
const authInstance = {
  get currentUser() {
    return currentUser;
  }
};

const notifyAuth = () => {
  authListeners.forEach(cb => cb(currentUser));
  localStorage.setItem('mockUser', JSON.stringify(currentUser));
};

export function getAuth() { return authInstance; }
export function initializeAuth() { return authInstance; }
export class GoogleAuthProvider {}
export const browserPopupRedirectResolver = {};
export const browserSessionPersistence = {};

export async function signInWithPopup() {
  const user = {
    uid: 'mock-google-user-' + Math.random().toString(36).substring(2, 6),
    email: 'mockuser@example.com',
    displayName: 'Mock Google User',
    photoURL: 'https://picsum.photos/200'
  };
  currentUser = user;
  notifyAuth();
  return { user };
}

export async function signOut() {
  currentUser = null;
  notifyAuth();
}

export async function createUserWithEmailAndPassword(auth: any, email: string, pass: string) {
  const user = {
    uid: 'mock-email-user-' + Math.random().toString(36).substring(2, 6),
    email,
    displayName: email.split('@')[0],
    photoURL: ''
  };
  currentUser = user;
  notifyAuth();
  return { user };
}

export async function signInWithEmailAndPassword(auth: any, email: string, pass: string) {
  const user = {
    uid: 'mock-email-user-login',
    email,
    displayName: email.split('@')[0],
    photoURL: ''
  };
  currentUser = user;
  notifyAuth();
  return { user };
}

export function onAuthStateChanged(auth: any, cb: Function) {
  authListeners.push(cb);
  const storedUser = localStorage.getItem('mockUser');
  if (!currentUser && storedUser && storedUser !== 'null') {
    try {
      currentUser = JSON.parse(storedUser);
    } catch(e) {}
  }
  setTimeout(() => cb(currentUser), 10);
  return () => {
    const idx = authListeners.indexOf(cb);
    if (idx > -1) authListeners.splice(idx, 1);
  };
}

export async function updateProfile(user: any, data: any) {
  if (currentUser) {
    currentUser = { ...currentUser, ...data };
    notifyAuth();
  }
}

export async function sendPasswordResetEmail() {
  console.log("Mock password reset sent");
}

export function initializeApp() { return {}; }
export function getAnalytics() { return {}; }
export function getStorage() { return {}; }
