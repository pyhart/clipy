import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { SmoothScrollProvider } from './components/SmoothScroll.jsx';
import { HomePage } from './pages/HomePage.jsx';

/* Pages load on demand so phones only download what they open. */
const pick = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })));
const product = () => import('./pages/ProductPages.jsx');
const resource = () => import('./pages/ResourcePages.jsx');
const HowItWorksPage = pick(() => import('./pages/HowItWorksPage.jsx'), 'HowItWorksPage');
const PricingPage = pick(() => import('./pages/PricingPage.jsx'), 'PricingPage');
const AuthPage = pick(() => import('./pages/AuthPage.jsx'), 'AuthPage');
const AppShell = pick(() => import('./components/AppShell.jsx'), 'AppShell');
const DashboardPage = pick(() => import('./pages/DashboardPage.jsx'), 'DashboardPage');
const StudioPage = pick(() => import('./pages/StudioPage.jsx'), 'StudioPage');
const SourcesPage = pick(() => import('./pages/SourcesPage.jsx'), 'SourcesPage');
const ClipsPage = pick(() => import('./pages/ClipsPage.jsx'), 'ClipsPage');
const HistoryPage = pick(() => import('./pages/HistoryPage.jsx'), 'HistoryPage');
const WorkspacesPage = pick(() => import('./pages/WorkspacesPage.jsx'), 'WorkspacesPage');
const accountPages = () => import('./pages/AccountPages.jsx');
const ForgotPage = pick(accountPages, 'ForgotPage');
const ResetPage = pick(accountPages, 'ResetPage');
const VerifyPage = pick(accountPages, 'VerifyPage');
const LegalPage = pick(accountPages, 'LegalPage');
const market = () => import('./pages/MarketPages.jsx');
const FindCampaignsPage = pick(market, 'FindCampaignsPage');
const MyCampaignsPage = pick(market, 'MyCampaignsPage');
const CampaignFormPage = pick(market, 'CampaignFormPage');
const CampaignPage = pick(market, 'CampaignPage');
const EarningsPage = pick(market, 'EarningsPage');
const SettingsPage = pick(() => import('./pages/SettingsPage.jsx'), 'SettingsPage');

const admin = () => import('./pages/AdminPages.jsx');
const AdminOnly = pick(admin, 'AdminOnly');
const setup = () => import('./pages/AdminSettingsPages.jsx');
const own = () => import('./pages/SettingsPage.jsx');
const pages = (load, list) => list.map(([path, name]) => ({ path, View: pick(load, name) }));
const ADMIN = [
  ...pages(admin, [['money', 'AdminMoneyPage'], ['money/payments', 'PaymentsPage'], ['money/payouts', 'PayoutsPage'], ['money/refunds', 'RefundsPage'], ['money/waiting', 'WaitingPage'], ['money/history', 'MoneyHistoryPage'],
    ['campaigns', 'AdminCampaignsPage'], ['people', 'AdminPeoplePage'], ['people/:id', 'AdminPersonPage'], ['support', 'AdminSupportPage']]),
  ...pages(setup, [['money/fee', 'FeePage'], ['money/ways', 'WaysPage'], ['money/ways/:way', 'WayPage'], ['messages', 'AdminMessagesPage'], ['messages/bar', 'BarPage'], ['messages/popup', 'PopupPage'], ['messages/send', 'SendPage'],
    ['settings/brand', 'BrandPage'], ['settings/contact', 'ContactPage'], ['settings/home', 'ShowcasePage'], ['settings/email', 'EmailPage'], ['settings/google', 'GooglePage'], ['settings/social', 'SocialPage'], ['settings/legal', 'LegalTextPage']])
];
const OWN = pages(own, [['profile', 'ProfilePage'], ['pay', 'PayPage'], ['login', 'LoginPage'], ['safety', 'SafetyPage']]);
const SiteEditorPage = pick(() => import('./pages/SiteEditorPage.jsx'), 'SiteEditorPage');

const docs = () => import('./pages/DocsPages.jsx');
const company = () => import('./pages/CompanyPages.jsx');
const NotFoundPage = pick(company, 'NotFoundPage');
const PUBLIC = [
  ['/campaigns', product, 'CampaignsPage'],
  ['/modules', product, 'ModulesPage'], ['/modules/:slug', product, 'ModuleDetailPage'],
  ['/customers', product, 'CustomersPage'], ['/customers/:slug', product, 'CustomerPage'],
  ['/platforms', product, 'PlatformsPage'], ['/platforms/:slug', product, 'PlatformPage'],
  ['/convert', product, 'ConversionsPage'], ['/convert/:slug', product, 'ConversionPage'],
  ['/integrations', product, 'IntegrationsPage'], ['/integrations/:slug', product, 'IntegrationPage'],
  ['/blog', resource, 'BlogPage'], ['/blog/:slug', resource, 'PostPage'],
  ['/tools', resource, 'ToolsPage'], ['/tools/:slug', resource, 'ToolPage'],
  ['/help', resource, 'HelpPage'],
  ['/compare', resource, 'ComparePage'], ['/compare/:slug', resource, 'CompareDetailPage'],
  ['/docs', docs, 'DocsPage'], ['/docs/:slug', docs, 'DocPage'], ['/learn', docs, 'LearnPage'], ['/learn/:slug', docs, 'LessonPage'],
  ['/trust', company, 'TrustPage'], ['/trust/:slug', company, 'TrustDetailPage'], ['/topics', company, 'TopicsPage'], ['/topics/:slug', company, 'TopicPage'], ['/templates', company, 'TemplatesPage'], ['/templates/:slug', company, 'TemplatePage'],
  ['/about', company, 'AboutPage'], ['/contact', company, 'ContactPage'], ['/brand', company, 'BrandPage'], ['/status', company, 'StatusPage'], ['/whats-new', company, 'NewsPage'], ['/accessibility', company, 'AccessPage'], ['/words', company, 'WordsPage'], ['/all-pages', company, 'AllPagesPage']
].map(([path, load, name]) => ({ path, View: pick(load, name) }));

const OldUseCase = () => <Navigate to={`/customers/${useParams().slug}`} replace />;

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--muted)' }}>
        Loading...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <SmoothScrollProvider>
          <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            {PUBLIC.map(({ path, View }) => <Route key={path} path={path} element={<View />} />)}
            <Route path="/use-cases" element={<Navigate to="/customers" replace />} />
            <Route path="/use-cases/:slug" element={<OldUseCase />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
            <Route path="/forgot" element={<ForgotPage />} />
            <Route path="/reset" element={<ResetPage />} />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/terms" element={<LegalPage name="terms" />} />
            <Route path="/privacy" element={<LegalPage name="privacy" />} />
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="campaigns" element={<FindCampaignsPage />} />
              <Route path="campaigns/new" element={<CampaignFormPage />} />
              <Route path="campaigns/:id" element={<CampaignPage />} />
              <Route path="campaigns/:id/edit" element={<CampaignFormPage />} />
              <Route path="my-campaigns" element={<MyCampaignsPage />} />
              <Route path="earnings" element={<EarningsPage />} />
              <Route path="studio" element={<StudioPage />} />
              <Route path="sources" element={<SourcesPage />} />
              <Route path="clips" element={<ClipsPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="workspaces" element={<WorkspacesPage />} />
              <Route path="settings" element={<SettingsPage />} />
              {OWN.map(({ path, View }) => <Route key={path} path={`settings/${path}`} element={<View />} />)}
              <Route path="admin" element={<AdminOnly />}>
                <Route index element={<Navigate to="/app" replace />} />
                {ADMIN.map(({ path, View }) => <Route key={path} path={path} element={<View />} />)}
                <Route path="settings" element={<Navigate to="/app/settings" replace />} />
                <Route path="site" element={<SiteEditorPage />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          </Suspense>
          </SmoothScrollProvider>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
