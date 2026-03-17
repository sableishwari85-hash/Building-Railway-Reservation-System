export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface TrainClass {
  price: number;
  totalSeats: number;
  availableSeats?: number;
}

export interface Train {
  id: string;
  trainNumber: string;
  name: string;
  source: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  runsOn: string[];
  classes: {
    [key: string]: TrainClass;
  };
}

export interface Passenger {
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
}

export interface Booking {
  id: string;
  pnr: string;
  userId: string;
  trainId: string;
  trainNumber: string;
  trainName: string;
  journeyDate: string;
  classType: string;
  passengers: Passenger[];
  totalFare: number;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
}
