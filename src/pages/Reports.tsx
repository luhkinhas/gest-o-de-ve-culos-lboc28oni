import React, { useEffect, useState, useTransition } from 'react'
import {
  BarChart3,
  Download,
  Printer,
  FileSpreadsheet,
  TrendingUp,
  Car,
  Users,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { fleetApi } from '@/services/fleet'
import { formatCurrencyBRL, formatDateBR } from '@/lib/formatters'
import type { FinancialEntry, Vehicle, Contract, SecurityDeposit } from '@/types/fleet'

export default function ReportsPage() {
  const [entries, setEntries] = useState<FinancialEntry[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [deposits, setDeposits] = useState<SecurityDeposit[]>([])
  const [, startTransition] = useTransition()

  useEffect(() => {
    document.title = 'Relatórios Gerenciais | Gestão de Locação de Veículos'
    const loadData = async () => {
      try {
        const [e, v, c, d] = await Promise.all([
          fleetApi.listFinancialEntries(),
          fleetApi.listVehicles(),
          fleetApi.listContracts(),
          fleetApi.listSecurityDeposits(),
        ])
        startTransition(() => {
          setEntries(e)
          setVehicles(v)
          setContracts(c)
          setDeposits(d)
        })
      } catch (err) {
        console.error(err)
      }
    }
    loadData()
  }, [])

  const handlePrint = () => {
    window.print()
  }

  const totalIncome = entries
    .filter((e) => e.nature === 'entrada')
    .reduce((acc, e) => acc + e.amount_cents, 0)

  const totalExpense = entries
    .filter((e) => e.nature === 'saida')
    .reduce((acc, e) => acc + e.amount_cents, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-blue-700" />
            Relatórios e Demonstrativos Gerenciais
          </h1>
          <p className="text-sm text-slate-500">
            Exportação de dados consolidados e balanços de locação
          </p>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-1" />
            Imprimir Relatório
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-700" />
              Balanço Financeiro Consolidado
            </CardTitle>
            <CardDescription>Resumo de entradas e saídas realizadas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b">
              <span>Faturamento Total:</span>
              <span className="font-bold text-emerald-700">{formatCurrencyBRL(totalIncome)}</span>
            </div>
            <div className="flex justify-between py-1 border-b">
              <span>Despesas Totais:</span>
              <span className="font-bold text-rose-700">{formatCurrencyBRL(totalExpense)}</span>
            </div>
            <div className="flex justify-between py-1 font-bold">
              <span>Resultado de Caixa:</span>
              <span className={totalIncome - totalExpense >= 0 ? 'text-blue-700' : 'text-rose-700'}>
                {formatCurrencyBRL(totalIncome - totalExpense)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Car className="w-4 h-4 text-blue-700" />
              Ocupação da Frota
            </CardTitle>
            <CardDescription>Status dos ativos cadastrados</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b">
              <span>Total de Veículos:</span>
              <span className="font-bold">{vehicles.length}</span>
            </div>
            <div className="flex justify-between py-1 border-b">
              <span>Alugados:</span>
              <span className="font-bold text-blue-700">
                {vehicles.filter((v) => v.status === 'alugado').length}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b">
              <span>Disponíveis:</span>
              <span className="font-bold text-emerald-700">
                {vehicles.filter((v) => v.status === 'disponivel').length}
              </span>
            </div>
            <div className="flex justify-between py-1 font-bold">
              <span>Taxa de Ocupação:</span>
              <span>
                {vehicles.length > 0
                  ? `${Math.round(
                      (vehicles.filter((v) => v.status === 'alugado').length / vehicles.length) *
                        100,
                    )}%`
                  : '0%'}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-700" />
              Custódia de Cauções
            </CardTitle>
            <CardDescription>Garantias financeiras retidas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b">
              <span>Depósitos Ativos:</span>
              <span className="font-bold">{deposits.length} movimentações</span>
            </div>
            <div className="flex justify-between py-1 border-b">
              <span>Garantia em Custódia:</span>
              <span className="font-bold text-blue-700">
                {formatCurrencyBRL(
                  deposits
                    .filter((d) => d.type === 'recebimento')
                    .reduce((acc, d) => acc + d.amount_cents, 0) -
                    deposits
                      .filter((d) => d.type === 'devolucao' || d.type === 'retencao')
                      .reduce((acc, d) => acc + d.amount_cents, 0),
                )}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
