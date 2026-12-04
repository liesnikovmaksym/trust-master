import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, qs } from './http';
import type { Category, ChatDetails, ChatSummary, DemoAccounts, MasterDetails, MasterSummary, Order, OrderDetails, PaymentMethod, Quote, SendResult, FriendsData, InviteInfo, FriendMaster, FriendDeal } from './types';

export const useCategories = () =>
  useQuery({ queryKey: ['categories'], queryFn: () => http<Category[]>('/categories'), staleTime: Infinity });

export const useDistricts = () =>
  useQuery({ queryKey: ['districts'], queryFn: () => http<string[]>('/districts'), staleTime: Infinity });

export const useMasters = (f: { category?: string; district?: string }) =>
  useQuery({ queryKey: ['masters', f], queryFn: () => http<MasterSummary[]>(`/masters${qs(f)}`) });

export const useMaster = (slug: string | undefined) =>
  useQuery({ queryKey: ['master', slug], queryFn: () => http<MasterDetails>(`/masters/${slug}`), enabled: !!slug });

export const useQuote = (price: number | undefined) =>
  useQuery({
    queryKey: ['quote', price],
    queryFn: () => http<Quote>(`/quote${qs({ price })}`),
    enabled: !!price && price >= 100,
    placeholderData: (prev) => prev,
  });

export const useOrders = (userId: string | undefined) =>
  useQuery({ queryKey: ['orders', userId], queryFn: () => http<Order[]>('/orders'), enabled: !!userId });

export const useOrder = (id: string | undefined, userId: string | undefined) =>
  useQuery({ queryKey: ['order', id, userId], queryFn: () => http<OrderDetails>(`/orders/${id}`), enabled: !!id && !!userId });

export const useDemoAccounts = () =>
  useQuery({ queryKey: ['demo-accounts'], queryFn: () => http<DemoAccounts>('/auth/demo'), staleTime: Infinity });

// Дії над замовленням: готовність, етап, акт, повернення, підтвердження.
export const useOrderAction = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ path, body }: { path: string; body?: object }) =>
      http<OrderDetails>(`/orders/${id}/${path}`, { method: 'POST', body: JSON.stringify(body ?? {}) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['order', id] });
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['master'] });
      qc.invalidateQueries({ queryKey: ['masters'] });
    },
  });
};

export interface CreateOrderInput {
  sessionId: string;
  masterSlug: string;
  description: string;
  area?: number;
  price: number;
  preferredDate?: string;
  paymentMethod: PaymentMethod;
}

export const useCreateOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateOrderInput) =>
      http<{ id: string; number: number }>('/orders', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });
};

// ---- Чат з майстром ----
export const useChats = (userId: string | undefined) =>
  useQuery({ queryKey: ['chats', userId], queryFn: () => http<ChatSummary[]>('/chats'), enabled: !!userId, refetchInterval: 15_000 });

export const useChat = (id: string | undefined, userId: string | undefined) =>
  useQuery({ queryKey: ['chat', id, userId], queryFn: () => http<ChatDetails>(`/chats/${id}`), enabled: !!id && !!userId, refetchInterval: 4_000 });

export const useOpenChat = () =>
  useMutation({ mutationFn: (slug: string) => http<{ id: string }>('/chats', { method: 'POST', body: JSON.stringify({ slug }) }) });

export const useSendMessage = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => http<SendResult>(`/chats/${id}/messages`, { method: 'POST', body: JSON.stringify({ text }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chat', id] });
      qc.invalidateQueries({ queryKey: ['chats'] });
    },
  });
};

// ---- Друзі ----
export const useFriends = (userId: string | undefined) =>
  useQuery({ queryKey: ['friends', userId], queryFn: () => http<FriendsData>('/friends'), enabled: !!userId });

export const useInvite = (token: string | undefined, userId: string | undefined) =>
  useQuery({ queryKey: ['invite', token, userId], queryFn: () => http<InviteInfo>(`/friends/invite/${token}`), enabled: !!token, retry: false });

export const useFriendMasters = (userId: string | undefined) =>
  useQuery({ queryKey: ['friend-masters', userId], queryFn: () => http<FriendMaster[]>('/friends/masters'), enabled: !!userId });

export const useFriendDeals = (slug: string | undefined, userId: string | undefined) =>
  useQuery({ queryKey: ['friend-deals', slug, userId], queryFn: () => http<FriendDeal[]>(`/friends/masters/${slug}`), enabled: !!slug && !!userId });

// Будь-яка зміна дружби чи згоди: оновлюємо все, що від неї залежить
const friendKeys = ['friends', 'friend-masters', 'friend-deals', 'invite', 'order'];
export const useFriendAction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ path, method = 'POST', body }: { path: string; method?: string; body?: object }) =>
      http<unknown>(path, { method, body: body ? JSON.stringify(body) : undefined }),
    onSuccess: () => friendKeys.forEach((k) => qc.invalidateQueries({ queryKey: [k] })),
  });
};
