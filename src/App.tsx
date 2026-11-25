import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Layout from '@/components/Layout'

// Páginas do Sistema
import Login from '@/pages/Login'
import Dashboard from '@/pages/Dashboard'
import WeeklyAgenda from '@/pages/WeeklyAgenda'
import Vehicles from '@/pages/Vehicles'
import Clients from '@/pages/Clients'
import Contracts from '@/pages/Contracts'
import Receivables from '@/pages/Receivables'
import SecurityDeposits from '@/pages/SecurityDeposits'
import Inspections from '@/pages/Inspections'
import Maintenances from '@/pages/Maintenances'
import Fines from '@/pages/Fines'
import Financial from '@/pages/Financial'
import Reports from '@/pages/Reports'
import Settings from '@/pages/Settings'
import Profitability from '@/pages/Profitability'
import NotFound from '@/pages/NotFound'

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner richColors position="top-right" />
        <Routes>
          {/* Rota Pública de Login */}
          <Route path="/login" element={<Login />} />

          {/* Rotas Protegidas sob o Layout com Menu Lateral */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              {/* 1. Dashboard */}
              <Route path="/" element={<Dashboard />} />

              {/* 2. Agenda semanal */}
              <Route path="/agenda" element={<WeeklyAgenda />} />

              {/* 3. Veículos */}
              <Route path="/veiculos" element={<Vehicles />} />

              {/* 4. Clientes */}
              <Route path="/clientes" element={<Clients />} />

              {/* 5. Contratos */}
              <Route path="/contratos" element={<Contracts />} />

              {/* 6. Recebimentos */}
              <Route path="/recebimentos" element={<Receivables />} />

              {/* 7. Cauções */}
              <Route path="/caucoes" element={<SecurityDeposits />} />

              {/* 8. Vistorias */}
              <Route path="/vistorias" element={<Inspections />} />

              {/* 9. Manutenções */}
              <Route path="/manutencoes" element={<Maintenances />} />

              {/* 10. Multas */}
              <Route path="/multas" element={<Fines />} />

              {/* 11. Financeiro */}
              <Route path="/financeiro" element={<Financial />} />

              {/* 12. Relatórios */}
              <Route path="/relatorios" element={<Reports />} />

              {/* 13. Configurações */}
              <Route path="/configuracoes" element={<Settings />} />

              {/* Rentabilidade Individual dos Veículos */}
              <Route path="/rentabilidade" element={<Profitability />} />
            </Route>
          </Route>

          {/* Rota 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App
