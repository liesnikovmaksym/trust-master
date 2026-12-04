import { createBrowserRouter } from 'react-router';
import { MainLayout } from '@/layout/MainLayout';
import { HomePage } from '@/pages/HomePage';
import { CatalogPage } from '@/pages/CatalogPage';
import { MasterPage } from '@/pages/MasterPage';
import { OrderNewPage } from '@/pages/OrderNewPage';
import { OrdersPage } from '@/pages/OrdersPage';
import { OrderDetailsPage } from '@/pages/OrderDetailsPage';
import { HowItWorksPage } from '@/pages/HowItWorksPage';
import { SafeDealPage } from '@/pages/SafeDealPage';
import { ForMastersPage } from '@/pages/ForMastersPage';
import { ResultsPage } from '@/pages/ResultsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { LoginPage } from '@/pages/LoginPage';
import { CabinetPage } from '@/pages/CabinetPage';
import { ChatPage, ChatStartPage } from '@/pages/ChatPage';
import { FriendsPage, InvitePage } from '@/pages/FriendsPage';

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/catalog', element: <CatalogPage /> },
      { path: '/masters/:slug', element: <MasterPage /> },
      { path: '/order/:slug', element: <OrderNewPage /> },
      { path: '/orders', element: <OrdersPage /> },
      { path: '/orders/:id', element: <OrderDetailsPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/cabinet', element: <CabinetPage /> },
      { path: '/chats', element: <ChatPage /> },
      { path: '/chats/new/:slug', element: <ChatStartPage /> },
      { path: '/chats/:id', element: <ChatPage /> },
      { path: '/friends', element: <FriendsPage /> },
      { path: '/friends/invite/:token', element: <InvitePage /> },
      { path: '/how-it-works', element: <HowItWorksPage /> },
      { path: '/safe-deal', element: <SafeDealPage /> },
      { path: '/for-masters', element: <ForMastersPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  { path: '/results', element: <ResultsPage /> },
]);
