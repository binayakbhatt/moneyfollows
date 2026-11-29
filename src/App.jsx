/**
 * Root application component configuring TanStack Query provider and client-side routes.
 * Public routes render inside AppShell; unlisted Admin Console routes render standalone.
 */
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { HomePage } from '@/pages/HomePage';
import { SchemesPage } from '@/pages/SchemesPage';
import { CreateStrategyPage } from '@/pages/CreateStrategyPage';
import { BlogPage } from '@/pages/BlogPage';
import { BlogPostPage } from '@/pages/BlogPostPage';
import { DeskLoginPage } from '@/pages/DeskLoginPage';
import { DeskCatalogPage } from '@/pages/DeskCatalogPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <HashRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/schemes" element={<SchemesPage />} />
            <Route path="/create-strategy" element={<CreateStrategyPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
          </Route>

          {/* Unlisted Admin Console routes (not linked from public nav, noindex) */}
          <Route path="/admin" element={<Navigate to="/desk-login" replace />} />
          <Route path="/desk-login" element={<DeskLoginPage />} />
          <Route path="/desk/catalog" element={<DeskCatalogPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </QueryClientProvider>
  );
}

export default App;
