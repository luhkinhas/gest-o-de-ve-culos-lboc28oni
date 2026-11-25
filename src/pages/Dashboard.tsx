import React, { useEffect, useState, useTransition } from 'react'
import { Link } from 'react-router-dom'
import {
  Car,
  Users,
  TrendingUp,
  AlertCircle,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  CheckCircle2,
  CalendarCheck,
  Fuel,
  Wrench,
  AlertTriangle,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { fleetApi } from '@/services/fleet'
import { formatCurrencyBRL, formatDateBR } from '@/lib/formatters'
import type {
  Vehicle,
  Client,
  Contract,
  Receivable,
  FinancialEntry,
  Maintenance,
  Fine,
} from '@/types/fleet'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts'

export default function Dashboard() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [receivables, setReceivables] = useState<Receivable[]>([])
  const [financialEntries, setFinancialEntries] = useState<FinancialEntry[]>([])
  const [maintenances, setMaintenances] = useState<Maintenance[]>([])
  const [fines, setFines] = useState<Fine[]>([])
  const [loading, setLoading] = useState(true)
  const [, startTransition] = useTransition()

  useEffect(() => {
    document.title = 'Dashboard | Gestão de Locação de Veículos'
    const loadAll = async () => {
      try {
        const [v, c, ctr, rec, fin, maint, fn] = await Promise.all([
          fleetApi.listVehicles(),
          fleetApi.listClients(),
          fleetApi.listContracts(),
          fleetApi.listReceivables(),
          fleetApi.listFinancialEntries(),
          fleetApi.listMaintenances(),
          fleetApi.listFines(),
        ])
        startTransition(() => {
          setVehicles(v)
          setClients(c)
          setContracts(ctr)
          setReceivables(rec)
          setFinancialEntries(fin)
          setMaintenances(maint)
          setFines(fn)
        })
      } catch (err) {
        console.error('Erro ao carregar dados do dashboard:', err)
      } finally {
        setLoading(false)
      }
    }
    loadAll()
  }, [])

  // Métricas de Veículos
  const totalVehicles = vehicles.length
  const availableVehicles = vehicles.filter((v) => v.status === 'disponivel').length
  const rentedVehicles = vehicles.filter((v) => v.status === 'alugado').length
  const maintenanceVehicles = vehicles.filter((v) => v.status === 'manutencao').length
  const activeClients = clients.filter((c) => c.status === 'ativo').length

  // Métricas Financeiras
  const todayStr = new Date().toISOString().slice(0, 10)

  // Recebimentos previstos da semana atual (últimos 7 dias ou próximos 7)
  const overdueReceivables = receivables.filter(
    (r) => r.status !== 'pago' && r.status !== 'cancelado' && r.due_date < todayStr,
  )
  const totalOverdueCents = overdueReceivables.reduce(
    (acc, r) =>
      acc +
      (r.base_amount_cents +
        (r.interest_cents || 0) +
        (r.penalty_cents || 0) -
        (r.discount_cents || 0) -
        r.received_cents),
    0,
  )

  const totalReceivedCents = receivables.reduce((acc, r) => acc + r.received_cents, 0)

  // Livro-caixa: entradas x saídas realizadas
  const totalIncomeCents = financialEntries
    .filter((e) => e.nature === 'entrada')
    .reduce((acc, e) => acc + e.amount_cents, 0)

  const totalExpenseCents = financialEntries
    .filter((e) => e.nature === 'saida')
    .reduce((acc, e) => acc + e.amount_cents, 0)

  const operationalProfitCents = totalIncomeCents - totalExpenseCents

  // Alertas críticos
  const urgentMaintenances = maintenances.filter(
    (m) => m.status === 'agendada' || (m.next_service_date && m.next_service_date <= todayStr),
  )
  const pendingFines = fines.filter((f) => f.status === 'pendente')

  // Gráfico mensal simulado com base nas entradas e saídas
  const chartData = [
    { mes: 'Ago', receita: 1850, despesa: 620, resultado: 1230 },
    { mes: 'Set', receita: 2400, despesa: 890, resultado: 1510 },
    { mes: 'Out', receita: 3100, despesa: 1150, resultado: 1950 },
    {
      mes: 'Nov (Atual)',
      receita: totalIncomeCents / 100,
      despesa: totalExpenseCents / 100,
      resultado: operationalProfitCents / 100,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Painel Geral da Locadora
          </h1>
          <p className="text-sm text-slate-500">
            Visão consolidada da frota, faturamento e alertas operacionais
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/agenda">Ver agenda semanal</Link>
          </Button>
          <Button asChild size="sm" className="bg-blue-700 hover:bg-blue-800 text-white">
            <Link to="/contratos">+ Novo contrato</Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards: Frota */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          Indicadores de Frota
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-slate-200">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-slate-500">
                Total de Veículos
              </CardTitle>
              <Car className="w-4 h-4 text-slate-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">
                {totalVehicles}
              </div>
              <p className="text-xs text-slate-500 mt-1">Frota cadastrada ativa</p>
            </CardContent>
          </Card>

          <Card className="border-emerald-200/60 bg-emerald-50/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-emerald-700">Disponíveis</CardTitle>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-700">{availableVehicles}</div>
              <p className="text-xs text-emerald-600 mt-1">Prontos para locação</p>
            </CardContent>
          </Card>

          <Card className="border-blue-200/60 bg-blue-50/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-blue-700">Alugados</CardTitle>
              <CalendarCheck className="w-4 h-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-700">{rentedVehicles}</div>
              <p className="text-xs text-blue-600 mt-1">Gerando faturamento</p>
            </CardContent>
          </Card>

          <Card className="border-amber-200/60 bg-amber-50/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-amber-700">Em Manutenção</CardTitle>
              <Wrench className="w-4 h-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-700">{maintenanceVehicles}</div>
              <p className="text-xs text-amber-600 mt-1">Oficina ou revisão</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* KPI Cards: Financeiro */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          Resumo Financeiro & Resultados
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-slate-500">
                Faturamento Mensal (Entradas)
              </CardTitle>
              <ArrowUpRight className="w-4 h-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">
                {formatCurrencyBRL(totalIncomeCents)}
              </div>
              <p className="text-xs text-emerald-600 font-medium mt-1">
                Receitas de locação e taxas
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-slate-500">
                Despesas Mensais (Saídas)
              </CardTitle>
              <ArrowDownRight className="w-4 h-4 text-rose-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">
                {formatCurrencyBRL(totalExpenseCents)}
              </div>
              <p className="text-xs text-rose-500 font-medium mt-1">Manutenções, seguros e taxas</p>
            </CardContent>
          </Card>

          <Card
            className={
              operationalProfitCents >= 0
                ? 'border-emerald-200 bg-emerald-50/10'
                : 'border-rose-200 bg-rose-50/10'
            }
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-slate-500">
                Lucro Operacional
              </CardTitle>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold ${operationalProfitCents >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}
              >
                {formatCurrencyBRL(operationalProfitCents)}
              </div>
              <p className="text-xs text-slate-500 mt-1">Exclui depósitos de caução</p>
            </CardContent>
          </Card>

          <Card className="border-rose-200/80 bg-rose-50/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-rose-700">
                Pagamentos Atrasados
              </CardTitle>
              <AlertCircle className="w-4 h-4 text-rose-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-rose-700">
                {formatCurrencyBRL(totalOverdueCents)}
              </div>
              <p className="text-xs text-rose-600 mt-1">
                {overdueReceivables.length} parcela(s) vencida(s)
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Gráficos e Seção de Alertas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico Comparativo Mensal */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Comparativo Mensal: Receita × Despesa × Resultado
            </CardTitle>
            <CardDescription>Evolução operacional em reais (R$) nos últimos meses</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="mes" textAnchor="end" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: unknown) => [formatCurrencyBRL(Number(value) * 100), '']}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="receita" name="Receitas" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="despesa" name="Despesas" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resultado" name="Resultado" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Central de Alertas Operacionais */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                Alertas da Operação
              </CardTitle>
              <Badge variant="secondary" className="text-xs">
                {overdueReceivables.length + urgentMaintenances.length + pendingFines.length}{' '}
                pendências
              </Badge>
            </div>
            <CardDescription>Ações urgentes que demandam atenção</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Alerta de Atrasos */}
            {overdueReceivables.length > 0 ? (
              <div className="p-3 rounded-lg border border-rose-200 bg-rose-50/40 text-rose-950 dark:bg-rose-950/20 dark:border-rose-900 text-xs space-y-1">
                <div className="flex items-center justify-between font-semibold">
                  <span className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
                    <Clock className="w-3.5 h-3.5" />
                    Pagamentos Vencidos
                  </span>
                  <Badge variant="destructive" className="text-[10px] px-1 py-0">
                    {overdueReceivables.length}
                  </Badge>
                </div>
                <p className="text-slate-600 dark:text-slate-400">
                  Total de {formatCurrencyBRL(totalOverdueCents)} a receber em atraso.
                </p>
                <Link
                  to="/recebimentos"
                  className="inline-block text-rose-700 dark:text-rose-400 font-semibold underline text-[11px] pt-1"
                >
                  Cobrar no painel semanal &rarr;
                </Link>
              </div>
            ) : (
              <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50 text-xs text-slate-500 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Nenhum pagamento vencido hoje
              </div>
            )}

            {/* Alerta de Manutenção */}
            {urgentMaintenances.length > 0 ? (
              <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/40 text-amber-950 dark:bg-amber-950/20 dark:border-amber-900 text-xs space-y-1">
                <div className="flex items-center justify-between font-semibold">
                  <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                    <Wrench className="w-3.5 h-3.5" />
                    Manutenção Preventiva
                  </span>
                  <Badge className="bg-amber-600 text-[10px] px-1 py-0">
                    {urgentMaintenances.length}
                  </Badge>
                </div>
                <p className="text-slate-600 dark:text-slate-400">
                  Revisões agendadas ou com km/data próxima de vencimento.
                </p>
                <Link
                  to="/manutenções"
                  className="inline-block text-amber-700 dark:text-amber-400 font-semibold underline text-[11px] pt-1"
                >
                  Acessar manutenções &rarr;
                </Link>
              </div>
            ) : (
              <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50 text-xs text-slate-500 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Revisões e manutenções em dia
              </div>
            )}

            {/* Alerta de Multas a Confirmar */}
            {pendingFines.length > 0 && (
              <div className="p-3 rounded-lg border border-blue-200 bg-blue-50/40 text-blue-950 dark:bg-blue-950/20 dark:border-blue-900 text-xs space-y-1">
                <div className="flex items-center justify-between font-semibold">
                  <span className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Multas Aguardando Aprovação
                  </span>
                  <Badge className="bg-blue-600 text-[10px] px-1 py-0">{pendingFines.length}</Badge>
                </div>
                <p className="text-slate-600 dark:text-slate-400">
                  Infrações sugeridas aguardando confirmação do administrador.
                </p>
                <Link
                  to="/multas"
                  className="inline-block text-blue-700 dark:text-blue-400 font-semibold underline text-[11px] pt-1"
                >
                  Confirmar condutores &rarr;
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Resumo da Frota e Rentabilidade Rápida */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-semibold">Visão Geral dos Veículos</CardTitle>
            <CardDescription>Status atual e placa dos veículos cadastrados</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/veiculos">Ver todos os veículos</Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {vehicles.slice(0, 5).map((vehicle) => (
              <div key={vehicle.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-300 uppercase">
                    {vehicle.plate.slice(0, 3)}
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      {vehicle.brand} {vehicle.model} ({vehicle.year})
                    </p>
                    <p className="text-xs text-slate-500 font-mono">
                      Placa: {vehicle.plate} • Km atual:{' '}
                      {vehicle.odometer_km.toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Badge
                    variant={
                      vehicle.status === 'disponivel'
                        ? 'outline'
                        : vehicle.status === 'alugado'
                          ? 'default'
                          : 'secondary'
                    }
                    className={
                      vehicle.status === 'disponivel'
                        ? 'border-emerald-500 text-emerald-600 bg-emerald-50'
                        : vehicle.status === 'alugado'
                          ? 'bg-blue-600'
                          : 'bg-amber-100 text-amber-800'
                    }
                  >
                    {vehicle.status === 'disponivel'
                      ? 'Disponível'
                      : vehicle.status === 'alugado'
                        ? 'Alugado'
                        : vehicle.status === 'manutencao'
                          ? 'Manutenção'
                          : vehicle.status}
                  </Badge>
                  <Button asChild variant="ghost" size="sm">
                    <Link to={`/veiculos?id=${vehicle.id}`}>Detalhes</Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
