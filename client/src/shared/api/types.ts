export interface Category { slug: string; name: string; masters: number }

export interface MasterStats {
  dealsTotal: number;
  dealsConfirmed: number;
  dealsUnconfirmed: number;
  repeatClients: number;
  dealReviews: number;
}

export interface MasterSummary {
  id: string;
  slug: string;
  name: string;
  district: string;
  verified: boolean;
  starRating: number | null;
  externalReviews: number;
  yearsExperience: number;
  priceFrom: number;
  priceUnit: string;
  bio: string;
  responseHours: number;
  joinedAt: string;
  category: { slug: string; name: string };
  stats: MasterStats;
  lastDeal: string | null;
}

export interface Deal {
  id: string;
  title: string;
  district: string;
  amount: number;
  paymentConfirmed: boolean;
  repeatClient: boolean;
  visual: string;
  reviewRating: number | null;
  reviewText: string | null;
  completedAt: string;
  order: { number: number; act: Act | null; updates: { photos: StagePhoto[] }[] } | null;
  reviewPhotos?: { id: string }[];
}

export interface MasterDetails extends Omit<MasterSummary, 'lastDeal'> {
  deals: Deal[];
}

export interface Quote { price: number; serviceFee: number; total: number; rate: number; cap: number }

export type PaymentMethod = 'PLATFORM' | 'DIRECT';

export type Role = 'CUSTOMER' | 'MASTER';

export interface AuthUser {
  id: string;
  role: Role;
  name: string;
  email: string;
  masterId: string | null;
  masterSlug: string | null;
}

export interface DemoAccounts {
  password: string;
  users: { email: string; name: string; role: Role; note: string | null }[];
}

export type OrderStatus = 'HELD' | 'IN_PROGRESS' | 'ACT_SUBMITTED' | 'COMPLETED' | 'DIRECT';

export type UpdateKind = 'CREATED' | 'PAID' | 'DIRECT' | 'READY' | 'STAGE' | 'ACT_SUBMITTED' | 'ACT_RETURNED' | 'ACT_CONFIRMED' | 'PAYOUT' | 'REVIEW_WRITTEN' | 'REVIEW_SHOWN';

export type PhotoPhase = 'BEFORE' | 'DURING' | 'AFTER';
export interface StagePhoto { id: string; phase: PhotoPhase }
export interface OrderUpdate { id: string; kind: UpdateKind; text: string | null; createdAt: string; photos: StagePhoto[] }

export interface Act {
  id: string;
  worksDone: string;
  materials: string | null;
  area: number | null;
  amount: number;
  warrantyMonths: number;
  submittedAt: string;
  confirmedAt: string | null;
}

export interface Order {
  id: string;
  number: number;
  description: string;
  area: number | null;
  price: number;
  serviceFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  preferredDate: string | null;
  createdAt: string;
  paidOutAt: string | null;
  shareWithFriends?: boolean;
  master: { slug: string; name: string; district: string };
  customer: { name: string } | null;
}

export interface OrderDetails extends Order {
  phone: string | null;
  updates: OrderUpdate[];
  act: Act | null;
  review: ReviewState | null;
}

// Відгук після акта: дати рахує сервер, точну випадкову дату публікації не віддає.
export interface ReviewState {
  now: string;
  openAt: string;
  canWrite: boolean;
  text: string | null;
  photos: string[];
  writtenAt: string | null;
  showFrom: string | null;
  latestAt: string | null;
  published: boolean;
  publishedAt: string | null;
}

export interface Session { id: string; participant: string | null; seed: number }

export interface ChatSummary {
  id: string;
  title: string;
  subtitle: string;
  masterSlug: string;
  last: { text: string; mine: boolean; at: string } | null;
  unread: number;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  text: string;
  mine: boolean;
  masked: boolean;
  offsite: boolean;
  at: string;
}

export interface ChatRules {
  limit: number;
  blockHours: number;
  strikes: number;
  blockedUntil: string | null;
}

export interface SendResult {
  message: ChatMessage;
  strikes: number;
  blockedUntil: string | null;
}

export interface ChatDetails {
  id: string;
  role: Role;
  customerName: string;
  master: { slug: string; name: string; district: string; responseHours: number; category: { name: string } };
  otherReadAt: string | null;
  rules: ChatRules;
  messages: ChatMessage[];
}

export interface Friend {
  id: string;
  name: string;
  since: string;
}

export interface MyShareableDeal {
  id: string;
  number: number;
  title: string;
  master: { name: string; slug: string };
  confirmedAt: string | null;
  share: boolean;
  review: 'none' | 'waiting' | 'published';
}

export interface FriendsData {
  inviteToken: string;
  friends: Friend[];
  myDeals: MyShareableDeal[];
}

export interface InviteInfo {
  inviter: string;
  self: boolean;
  alreadyFriends: boolean;
}

export interface FriendMaster {
  slug: string;
  friends: string[];
}

export interface FriendDeal {
  orderId: string;
  friend: string;
  title: string;
  amount: number;
  confirmedAt: string;
  review: { text: string; photos: string[] } | null;
}
