import React, { useEffect, useState, useTransition } from 'react'
import {
  TrendingUp,
  Car,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Percent,
  Gauge,
  Calendar,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { fleetApi } from '@/services/fleet'
import { formatCurrencyBRL, formatKm } from '@/lib/formatters'
import type { Vehicle, FinancialEntry, Contract } from '@/types/fleet'
import { toast } from 'sonner'

export default function ProfitabilityPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [entries, setEntries] = useState<FinancialEntry[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('')
  const [, startTransition] = useTransition()

  useEffect(() => {
    document.title = 'Rentabilidade da Frota | Gestão de Locação de Veículos'
    const loadAll = async () => {
      try {
        const [v, ent, ctr] = await Promise.all([
          fleetApi.listVehicles(),
          fleetApi.listFinancialEntries(),
          fleetApi.listContracts(),
        ])
        startTransition(() => {
          setVehicles(v)
          setEntries(ent)
          setContracts(ctr)
          if (v.length > 0 && !selectedVehicleId) {
            setSelectedVehicleId(v[0].id)
          }
        })
      } catch (err) {
        console.error(err)
        toast.error('Erro ao carregar dados de rentabilidade.')
      }
    }
    loadAll()
  }, [])

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0]

  // Cálculo de rentabilidade para o veículo selecionado
  const vehicleEntries = selectedVehicle
    ? entries.filter((e) => e.vehicle === selectedVehicle.id)
    : []

  const totalRevenueCents = vehicleEntries
    .filter((e) => e.nature === 'entrada')
    .reduce((acc, e) => acc + e.amount_cents, 0)

  const maintenanceCostCents = vehicleEntries
    .filter((e) => e.category === 'manutencao' || e.category === 'pneus')
    .reduce((acc, e) => acc + e.amount_cents, 0)

  const insuranceCostCents = vehicleEntries
    .filter((e) => e.category === 'seguro')
    .reduce((acc, e) => acc + e.amount_cents, 0)

  const taxesCostCents = vehicleEntries
    .filter((e) => e.category === 'ipva' || e.category === 'licenciamento')
    .reduce((acc, e) => acc + e.amount_cents, 0)

  const otherCostsCents = vehicleEntries
    .filter(
      (e) =>
        e.nature === 'saida' &&
        !['manutencao', 'pneus', 'seguro', 'ipva', 'licenciamento'].includes(e.category),
    )
    .reduce((acc, e) => acc + e.amount_cents, 0)

  const totalCostsCents =
    maintenanceCostCents + insuranceCostCents + taxesCostCents + otherCostsCents

  const operationalResultCents = totalRevenueCents - totalCostsCents

  // ROI com base no Investimento Inicial de Aquisição
  const initialInvestmentCents = selectedVehicle?.acquisition_value_cents || 1
  const roiPercentage = ((operationalResultCents / initialInvestmentCents) * 100).toFixed(1)

  // Estimativa de Depreciação (10% ao ano sobre aquisição)
  const estimatedDepreciationCents = Math.round(initialInvestmentCents * 0.1)

  // Contratos do veículo e taxa de ocupação
  const vehicleContracts = selectedVehicle
    ? contracts.filter((c) => c.vehicle === selectedVehicle.id)
    : []

  // Receita por KM rodado
  const totalKm = selectedVehicle?.odometer_km || 1
  const revenuePerKmCents = Math.round(totalRevenueCents / totalKm)
  const costPerKmCents = Math.round(totalCostsCents / totalKm)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-blue-700" />
            Rentabilidade Individual da Frota
          </h1>
          <p className="text-sm text-slate-500">
            Demonstrativo de ROI, receitas acumuladas, custos por km e depreciação real do veículo
          </p>
        </div>

        {/* Seletor de Veículo */}
        <div className="w-full sm:w-72">
          <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId}>
            <SelectTrigger className="bg-white dark:bg-slate-900">
              <SelectValue placeholder="Selecione o veículo" />
            </SelectTrigger>
            <SelectContent>
              {vehicles.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.brand} {v.model} ({v.plate})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedVehicle && (
        <div className="space-y-6">
          {/* Card Resumo do Veículo */}
          <Card className="border-blue-200 bg-white dark:bg-slate-900 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold text-sm">
                    <Car className="w-6 h-6" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">
                      {selectedVehicle.brand} {selectedVehicle.model} ({selectedVehicle.year})
                    </CardTitle>
                    <CardDescription className="font-mono text-xs">
                      Placa: {selectedVehicle.plate} • Km Atual:{' '}
                      {formatKm(selectedVehicle.odometer_km)}
                    </CardDescription>
                  </div>
                </div>

                <Badge
                  variant="outline"
                  className={
                    selectedVehicle.status === 'disponivel'
                      ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                      : 'border-blue-500 text-blue-700 bg-blue-50'
                  }
                >
                  {selectedVehicle.status}
                </Badge>
              </div>
            </CardHeader>
          </Card>

          {/* Cards de Métricas Principais */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-slate-500">
                  Investimento Inicial
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                  {formatCurrencyBRL(selectedVehicle.acquisition_value_cents)}
                </p>
                <p className="text-xs text-slate-500 mt-1">Valor de compra do ativo</p>
              </CardContent>
            </Card>

            <Card className="border-emerald-200 bg-emerald-50/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase text-emerald-800">
                  Receita Acumulada
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-emerald-700">
                  {formatCurrencyBRL(totalRevenueCents)}
                </p>
                <p className="text-xs text-emerald-600 mt-1">Locações e km excedente</p>
              </CardContent>
            </Card>

            <Card className="border-rose-200 bg-rose-50/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase text-rose-800">
                  Custos Operacionais
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-rose-700">
                  {formatCurrencyBRL(totalCostsCents)}
                </p>
                <p className="text-xs text-rose-600 mt-1">Manutenção, seguro e taxas</p>
              </CardContent>
            </Card>

            <Card
              className={
                operationalResultCents >= 0
                  ? 'border-blue-200 bg-blue-50/20'
                  : 'border-rose-200 bg-rose-50/20'
              }
            >
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase text-blue-900">
                  Resultado Operacional
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p
                  className={`text-2xl font-bold ${
                    operationalResultCents >= 0 ? 'text-blue-900' : 'text-rose-700'
                  }`}
                >
                  {formatCurrencyBRL(operationalResultCents)}
                </p>
                <p className="text-xs text-slate-500 mt-1">Receita líquida gerada</p>
              </CardContent>
            </Card>
          </div>

          {/* Indicadores de Eficiência e Retorno */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">
                    Retorno sobre Investimento (ROI)
                  </CardTitle>
                  <Percent className="w-4 h-4 text-blue-600" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-extrabold text-blue-700">{roiPercentage}%</p>
                <p className="text-xs text-slate-500 mt-1">
                  Amortizado do valor de aquisição do ativo
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">Receita por KM Rodado</CardTitle>
                  <Gauge className="w-4 h-4 text-emerald-600" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-extrabold text-emerald-700">
                  {formatCurrencyBRL(revenuePerKmCents)}
                  <span className="text-sm font-normal text-slate-500">/km</span>
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Custo médio: {formatCurrencyBRL(costPerKmCents)}/km
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">
                    Depreciação Estimada Anual
                  </CardTitle>
                  <ArrowDownRight className="w-4 h-4 text-amber-600" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-extrabold text-amber-700">
                  {formatCurrencyBRL(estimatedDepreciationCents)}
                </p>
                <p className="text-xs text-slate-500 mt-1">Estimativa de 10% FIPE / ano</p>
              </CardContent>
            </Card>
          </div>

          {/* Detalhamento de Custos do Veículo */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Detalhamento dos Custos do Ativo</CardTitle>
              <CardDescription>
                Composição das despesas operacionais vinculadas diretamente a este veículo
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Grupo de Despesa</TableHead>
                    <TableHead>Valor Total</TableHead>
                    <TableHead>% dos Custos</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium text-xs">Manutenção e Pneus</TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatCurrencyBRL(maintenanceCostCents)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {totalCostsCents > 0
                        ? `${((maintenanceCostCents / totalCostsCents) * 100).toFixed(1)}%`
                        : '0%'}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium text-xs">Seguro do Veículo</TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatCurrencyBRL(insuranceCostCents)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {totalCostsCents > 0
                        ? `${((insuranceCostCents / totalCostsCents) * 100).toFixed(1)}%`
                        : '0%'}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium text-xs">IPVA e Licenciamento</TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatCurrencyBRL(taxesCostCents)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {totalCostsCents > 0
                        ? `${((taxesCostCents / totalCostsCents) * 100).toFixed(1)}%`
                        : '0%'}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium text-xs">
                      Demais Despesas Operacionais
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatCurrencyBRL(otherCostsCents)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {totalCostsCents > 0
                        ? `${((otherCostsCents / totalCostsCents) * 100).toFixed(1)}%`
                        : '0%'}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
