import React, { Component, useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  query, 
  where, 
  onSnapshot,
  getDocs,
  addDoc,
  updateDoc,
  serverTimestamp,
  getDocFromServer
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile, Train, Booking } from './types';
import { 
  Train as TrainIcon, 
  Search, 
  User as UserIcon, 
  LogOut, 
  Plus, 
  History, 
  LayoutDashboard,
  Ticket,
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  X
} from 'lucide-react';
import { format, addDays, isSameDay, parseISO } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const Navbar = ({ user, profile, onLogout, onAuthClick, activeTab, setActiveTab }: { 
  user: User | null, 
  profile: UserProfile | null, 
  onLogout: () => void, 
  onAuthClick: () => void,
  activeTab: string,
  setActiveTab: (tab: string) => void
}) => (
  <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between h-16 items-center">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTab('search')}>
          <div className="bg-emerald-600 p-2 rounded-lg">
            <TrainIcon className="text-white w-6 h-6" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900">RailConnect</span>
        </div>
        
        <div className="hidden md:flex items-center space-x-8">
          <button 
            onClick={() => setActiveTab('search')}
            className={cn("text-sm font-medium transition-colors", activeTab === 'search' ? "text-emerald-600" : "text-slate-600 hover:text-slate-900")}
          >
            Search Trains
          </button>
          {user && (
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={cn("text-sm font-medium transition-colors", activeTab === 'dashboard' ? "text-emerald-600" : "text-slate-600 hover:text-slate-900")}
            >
              My Bookings
            </button>
          )}
          {profile?.role === 'admin' && (
            <button 
              onClick={() => setActiveTab('admin')}
              className={cn("text-sm font-medium transition-colors", activeTab === 'admin' ? "text-emerald-600" : "text-slate-600 hover:text-slate-900")}
            >
              Admin Panel
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                  <UserIcon className="w-4 h-4 text-slate-600" />
                </div>
                <span className="text-sm font-medium text-slate-700 hidden sm:block">{user.displayName}</span>
              </div>
              <button 
                onClick={onLogout}
                className="p-2 text-slate-500 hover:text-red-600 transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <button 
              onClick={onAuthClick}
              className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-all"
            >
              Login
            </button>
          )}
        </div>
      </div>
    </div>
  </nav>
);

interface TrainCardProps {
  train: Train;
  onBook: (train: Train, classType: string) => void;
}

const TrainCard: React.FC<TrainCardProps> = ({ train, onBook }) => (
  <motion.div 
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white border border-slate-200 rounded-2xl p-6 hover:shadow-md transition-shadow"
  >
    <div className="flex flex-col md:flex-row justify-between gap-6">
      <div className="flex-1">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xs font-bold bg-emerald-50 text-emerald-700 px-2 py-1 rounded uppercase tracking-wider">
            {train.trainNumber}
          </span>
          <h3 className="text-lg font-bold text-slate-900">{train.name}</h3>
        </div>
        
        <div className="grid grid-cols-3 items-center gap-4">
          <div className="text-center md:text-left">
            <div className="text-2xl font-bold text-slate-900">{train.departureTime}</div>
            <div className="text-sm text-slate-500 font-medium">{train.source}</div>
          </div>
          
          <div className="flex flex-col items-center">
            <div className="w-full h-px bg-slate-200 relative">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-2">
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          </div>

          <div className="text-center md:text-right">
            <div className="text-2xl font-bold text-slate-900">{train.arrivalTime}</div>
            <div className="text-sm text-slate-500 font-medium">{train.destination}</div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 md:w-72">
        {Object.entries(train.classes).map(([type, details]: [string, any]) => (
          <button
            key={type}
            onClick={() => onBook(train, type)}
            className="flex-1 min-w-[100px] border border-slate-200 rounded-xl p-3 text-left hover:border-emerald-500 hover:bg-emerald-50 transition-all group"
          >
            <div className="text-xs font-bold text-slate-500 group-hover:text-emerald-600">{type}</div>
            <div className="text-lg font-bold text-slate-900">₹{details.price}</div>
            <div className="text-[10px] text-emerald-600 font-bold uppercase">Available</div>
          </button>
        ))}
      </div>
    </div>
  </motion.div>
);

const BookingModal = ({ train, classType, onClose, onConfirm }: { 
  train: Train, 
  classType: string, 
  onClose: () => void,
  onConfirm: (passengers: any[]) => void
}) => {
  const [passengers, setPassengers] = useState([{ name: '', age: '', gender: 'male' }]);

  const addPassenger = () => setPassengers([...passengers, { name: '', age: '', gender: 'male' }]);
  const removePassenger = (index: number) => setPassengers(passengers.filter((_, i) => i !== index));
  const updatePassenger = (index: number, field: string, value: any) => {
    const newPassengers = [...passengers];
    newPassengers[index] = { ...newPassengers[index], [field]: value };
    setPassengers(newPassengers);
  };

  const totalFare = passengers.length * ((train.classes[classType] as any)?.price || 0);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl"
      >
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Passenger Details</h2>
            <p className="text-sm text-slate-500">{train.name} ({train.trainNumber}) • {classType}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X className="w-6 h-6 text-slate-400" />
          </button>
        </div>

        <div className="p-6 max-h-[60vh] overflow-y-auto space-y-6">
          {passengers.map((p, i) => (
            <div key={i} className="relative p-4 border border-slate-100 rounded-2xl bg-slate-50/50">
              {i > 0 && (
                <button 
                  onClick={() => removePassenger(i)}
                  className="absolute -top-2 -right-2 bg-white border border-slate-200 p-1 rounded-full text-slate-400 hover:text-red-500"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1 block">Name</label>
                  <input 
                    type="text" 
                    value={p.name}
                    onChange={(e) => updatePassenger(i, 'name', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    placeholder="Full Name"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1 block">Age</label>
                  <input 
                    type="number" 
                    value={p.age}
                    onChange={(e) => updatePassenger(i, 'age', parseInt(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    placeholder="Age"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-1 block">Gender</label>
                  <select 
                    value={p.gender}
                    onChange={(e) => updatePassenger(i, 'gender', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
          
          <button 
            onClick={addPassenger}
            className="w-full py-3 border-2 border-dashed border-slate-200 rounded-2xl text-slate-500 text-sm font-medium hover:border-emerald-500 hover:text-emerald-600 transition-all flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Passenger
          </button>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>
            <div className="text-xs text-slate-500 font-bold uppercase">Total Fare</div>
            <div className="text-2xl font-bold text-slate-900">₹{totalFare}</div>
          </div>
          <button 
            onClick={() => onConfirm(passengers)}
            disabled={passengers.some(p => !p.name || !p.age)}
            className="w-full sm:w-auto bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-600/20"
          >
            Confirm Booking
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// --- Error Boundary ---
interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

class ErrorBoundary extends (Component as any) {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    const { hasError, error } = (this.state as any);
    if (hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center">
            <div className="bg-red-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Something went wrong</h2>
            <p className="text-slate-500 text-sm mb-6">
              {error?.message?.includes('{') 
                ? "A database error occurred. Please check your permissions."
                : "An unexpected error occurred. Please try refreshing the page."}
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 transition-all"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return (this.props as any).children;
  }
}

// --- Main App ---

export default function App() {
  return (
    <ErrorBoundary>
      <RailConnectApp />
    </ErrorBoundary>
  );
}

function RailConnectApp() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('search');
  const [trains, setTrains] = useState<Train[]>([]);
  const [searchResults, setSearchResults] = useState<Train[]>([]);
  const [searchParams, setSearchParams] = useState({ source: '', destination: '', date: format(new Date(), 'yyyy-MM-dd') });
  const [isSearching, setIsSearching] = useState(false);
  const [bookingTrain, setBookingTrain] = useState<{ train: Train, classType: string } | null>(null);
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [showAuthModal, setShowAuthModal] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const docRef = doc(db, 'users', firebaseUser.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || '',
            role: 'user',
            createdAt: new Date().toISOString()
          };
          await setDoc(docRef, newProfile);
          setProfile(newProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    // Fetch all trains
    const trainsUnsubscribe = onSnapshot(collection(db, 'trains'), (snapshot) => {
      const trainsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Train));
      setTrains(trainsData);
    });

    return () => {
      unsubscribe();
      trainsUnsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user) {
      const q = query(collection(db, 'bookings'), where('userId', '==', user.uid));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const bookingsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
        setMyBookings(bookingsData.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      });
      return () => unsubscribe();
    }
  }, [user]);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      setShowAuthModal(false);
    } catch (error) {
      console.error("Auth error:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    setTimeout(() => {
      const results = trains.filter(t => 
        t.source.toLowerCase().includes(searchParams.source.toLowerCase()) &&
        t.destination.toLowerCase().includes(searchParams.destination.toLowerCase())
      );
      setSearchResults(results);
      setIsSearching(false);
    }, 600);
  };

  const handleBookClick = (train: Train, classType: string) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    setBookingTrain({ train, classType });
  };

  const confirmBooking = async (passengers: any[]) => {
    if (!user || !bookingTrain) return;

    const pnr = Math.random().toString().slice(2, 12);
    const totalFare = passengers.length * (bookingTrain.train.classes[bookingTrain.classType]?.price || 0);

    const newBooking: Omit<Booking, 'id'> = {
      pnr,
      userId: user.uid,
      trainId: bookingTrain.train.id,
      trainNumber: bookingTrain.train.trainNumber,
      trainName: bookingTrain.train.name,
      journeyDate: searchParams.date,
      classType: bookingTrain.classType,
      passengers,
      totalFare,
      status: 'confirmed',
      createdAt: new Date().toISOString()
    };

    try {
      await addDoc(collection(db, 'bookings'), newBooking);
      setBookingTrain(null);
      setActiveTab('dashboard');
    } catch (error) {
      console.error("Booking error:", error);
    }
  };

  const cancelBooking = async (bookingId: string) => {
    try {
      await updateDoc(doc(db, 'bookings', bookingId), { status: 'cancelled' });
    } catch (error) {
      console.error("Cancel error:", error);
    }
  };

  // --- Admin Logic ---
  const [newTrain, setNewTrain] = useState<Partial<Train>>({
    trainNumber: '', name: '', source: '', destination: '', departureTime: '', arrivalTime: '',
    runsOn: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    classes: { SL: { price: 450, totalSeats: 72 }, '3A': { price: 1200, totalSeats: 64 }, '2A': { price: 1800, totalSeats: 48 } }
  });

  const addTrain = async () => {
    try {
      await addDoc(collection(db, 'trains'), newTrain);
      setNewTrain({
        trainNumber: '', name: '', source: '', destination: '', departureTime: '', arrivalTime: '',
        runsOn: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        classes: { SL: { price: 450, totalSeats: 72 }, '3A': { price: 1200, totalSeats: 64 }, '2A': { price: 1800, totalSeats: 48 } }
      });
    } catch (error) {
      console.error("Add train error:", error);
    }
  };

  const seedData = async () => {
    const sampleTrains = [
      {
        trainNumber: '12951', name: 'Mumbai Rajdhani', source: 'Mumbai', destination: 'Delhi',
        departureTime: '17:00', arrivalTime: '08:30', runsOn: ['Daily'],
        classes: { '3A': { price: 2400, totalSeats: 64 }, '2A': { price: 3500, totalSeats: 48 }, '1A': { price: 4800, totalSeats: 24 } }
      },
      {
        trainNumber: '12002', name: 'Bhopal Shatabdi', source: 'Delhi', destination: 'Bhopal',
        departureTime: '06:00', arrivalTime: '14:00', runsOn: ['Daily'],
        classes: { 'CC': { price: 1100, totalSeats: 72 }, 'EC': { price: 2200, totalSeats: 48 } }
      },
      {
        trainNumber: '12267', name: 'Ahmedabad Duronto', source: 'Mumbai', destination: 'Ahmedabad',
        departureTime: '23:10', arrivalTime: '05:50', runsOn: ['Mon', 'Wed', 'Fri'],
        classes: { 'SL': { price: 450, totalSeats: 72 }, '3A': { price: 1100, totalSeats: 64 }, '2A': { price: 1600, totalSeats: 48 } }
      }
    ];

    for (const t of sampleTrains) {
      await addDoc(collection(db, 'trains'), t);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-medium">Loading RailConnect...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-emerald-100 selection:text-emerald-900">
      <Navbar 
        user={user} 
        profile={profile} 
        onLogout={handleLogout} 
        onAuthClick={() => setShowAuthModal(true)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {activeTab === 'search' && (
            <motion.div 
              key="search"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-8"
            >
              <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
                <h1 className="text-3xl font-bold text-slate-900 mb-8 tracking-tight">Book Your Journey</h1>
                <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> From
                    </label>
                    <input 
                      type="text" 
                      required
                      value={searchParams.source}
                      onChange={(e) => setSearchParams({ ...searchParams, source: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                      placeholder="Source City"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> To
                    </label>
                    <input 
                      type="text" 
                      required
                      value={searchParams.destination}
                      onChange={(e) => setSearchParams({ ...searchParams, destination: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                      placeholder="Destination City"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Date
                    </label>
                    <input 
                      type="date" 
                      required
                      min={format(new Date(), 'yyyy-MM-dd')}
                      value={searchParams.date}
                      onChange={(e) => setSearchParams({ ...searchParams, date: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <button 
                    type="submit"
                    className="bg-emerald-600 text-white h-[46px] rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
                  >
                    <Search className="w-5 h-5" /> Search Trains
                  </button>
                </form>
              </div>

              <div className="space-y-4">
                {isSearching ? (
                  <div className="py-12 flex flex-col items-center gap-4">
                    <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                    <p className="text-slate-500 text-sm font-medium">Finding available trains...</p>
                  </div>
                ) : searchResults.length > 0 ? (
                  <>
                    <div className="flex justify-between items-center px-2">
                      <h2 className="text-lg font-bold text-slate-900">{searchResults.length} Trains Found</h2>
                      <div className="text-sm text-slate-500 font-medium">Showing results for {format(parseISO(searchParams.date), 'EEE, dd MMM')}</div>
                    </div>
                    {searchResults.map(train => (
                      <TrainCard key={train.id} train={train} onBook={handleBookClick} />
                    ))}
                  </>
                ) : searchParams.source && (
                  <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center">
                    <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                      <AlertCircle className="w-8 h-8 text-slate-400" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">No Trains Found</h3>
                    <p className="text-slate-500 text-sm mt-1">Try searching for different cities or dates.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-slate-900 tracking-tight">My Bookings</h1>
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-2 flex items-center gap-2">
                  <History className="w-4 h-4 text-slate-400" />
                  <span className="text-sm font-bold text-slate-700">{myBookings.length} Total</span>
                </div>
              </div>

              {myBookings.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {myBookings.map(booking => (
                    <div key={booking.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                      <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] font-bold bg-slate-900 text-white px-2 py-1 rounded uppercase tracking-widest">PNR: {booking.pnr}</span>
                          <span className={cn(
                            "text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider",
                            booking.status === 'confirmed' ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                          )}>
                            {booking.status}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 font-medium">{format(parseISO(booking.createdAt), 'dd MMM yyyy, HH:mm')}</span>
                      </div>
                      <div className="p-6">
                        <div className="flex flex-col md:flex-row justify-between gap-8">
                          <div className="space-y-4 flex-1">
                            <div>
                              <h3 className="text-lg font-bold text-slate-900">{booking.trainName}</h3>
                              <p className="text-sm text-slate-500 font-medium">Train #{booking.trainNumber} • {booking.classType}</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-2 text-slate-600">
                                <Calendar className="w-4 h-4" />
                                <span className="text-sm font-medium">{format(parseISO(booking.journeyDate), 'EEE, dd MMM yyyy')}</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="space-y-4 flex-1">
                            <div className="text-xs text-slate-500 font-bold uppercase mb-2">Passengers</div>
                            <div className="space-y-2">
                              {booking.passengers.map((p, i) => (
                                <div key={i} className="flex justify-between items-center text-sm">
                                  <span className="font-medium text-slate-700">{p.name}</span>
                                  <span className="text-slate-500">{p.age} yrs • {p.gender}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-col justify-between items-end gap-4 min-w-[150px]">
                            <div className="text-right">
                              <div className="text-xs text-slate-500 font-bold uppercase">Total Fare</div>
                              <div className="text-xl font-bold text-slate-900">₹{booking.totalFare}</div>
                            </div>
                            {booking.status === 'confirmed' && (
                              <button 
                                onClick={() => cancelBooking(booking.id)}
                                className="text-xs font-bold text-red-600 hover:text-red-700 hover:underline transition-all"
                              >
                                Cancel Ticket
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center">
                  <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Ticket className="w-8 h-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">No Bookings Yet</h3>
                  <p className="text-slate-500 text-sm mt-1">Your journey history will appear here.</p>
                  <button 
                    onClick={() => setActiveTab('search')}
                    className="mt-6 text-emerald-600 font-bold text-sm hover:underline"
                  >
                    Start Booking Now
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'admin' && profile?.role === 'admin' && (
            <motion.div 
              key="admin"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Admin Dashboard</h1>
                <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4" /> Admin Access
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1 space-y-6">
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                    <h2 className="text-lg font-bold text-slate-900 mb-6">Add New Train</h2>
                    <div className="space-y-4">
                      <input 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        placeholder="Train Number (e.g. 12951)"
                        value={newTrain.trainNumber}
                        onChange={(e) => setNewTrain({ ...newTrain, trainNumber: e.target.value })}
                      />
                      <input 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        placeholder="Train Name"
                        value={newTrain.name}
                        onChange={(e) => setNewTrain({ ...newTrain, name: e.target.value })}
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <input 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                          placeholder="Source"
                          value={newTrain.source}
                          onChange={(e) => setNewTrain({ ...newTrain, source: e.target.value })}
                        />
                        <input 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                          placeholder="Destination"
                          value={newTrain.destination}
                          onChange={(e) => setNewTrain({ ...newTrain, destination: e.target.value })}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <input 
                          type="time"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                          value={newTrain.departureTime}
                          onChange={(e) => setNewTrain({ ...newTrain, departureTime: e.target.value })}
                        />
                        <input 
                          type="time"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                          value={newTrain.arrivalTime}
                          onChange={(e) => setNewTrain({ ...newTrain, arrivalTime: e.target.value })}
                        />
                      </div>
                      <button 
                        onClick={addTrain}
                        className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                      >
                        <Plus className="w-5 h-5" /> Create Train
                      </button>
                      
                      <button 
                        onClick={seedData}
                        className="w-full border border-slate-200 text-slate-500 py-2 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all"
                      >
                        Seed Sample Trains
                      </button>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-2 space-y-4">
                  <h2 className="text-lg font-bold text-slate-900 px-2">Active Trains</h2>
                  {trains.map(train => (
                    <div key={train.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex justify-between items-center">
                      <div>
                        <div className="text-xs font-bold text-emerald-600 uppercase tracking-wider">{train.trainNumber}</div>
                        <div className="text-md font-bold text-slate-900">{train.name}</div>
                        <div className="text-xs text-slate-500 font-medium">{train.source} → {train.destination}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-slate-900">{train.departureTime} - {train.arrivalTime}</div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase">Daily Service</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Auth Modal */}
      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl p-8 text-center"
            >
              <div className="bg-emerald-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <UserIcon className="w-8 h-8 text-emerald-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Welcome to RailConnect</h2>
              <p className="text-slate-500 text-sm mb-8">Login to book tickets, check PNR status, and manage your journeys.</p>
              
              <button 
                onClick={handleLogin}
                className="w-full bg-white border border-slate-200 text-slate-700 py-3 rounded-xl font-bold hover:bg-slate-50 transition-all flex items-center justify-center gap-3 mb-4"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
                Continue with Google
              </button>
              
              <button 
                onClick={() => setShowAuthModal(false)}
                className="text-slate-400 text-sm font-medium hover:text-slate-600"
              >
                Cancel
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Booking Modal */}
      {bookingTrain && (
        <BookingModal 
          train={bookingTrain.train} 
          classType={bookingTrain.classType} 
          onClose={() => setBookingTrain(null)}
          onConfirm={confirmBooking}
        />
      )}
    </div>
  );
}
