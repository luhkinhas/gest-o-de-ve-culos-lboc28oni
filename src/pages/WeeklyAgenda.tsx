import React, { useEffect, useState, useTransition } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Car,
  User,
  ArrowRight,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { fleetApi } from '@/services/fleet'
import { formatCurrencyBRL, formatDateBR } from '@/lib/formatters'
import type { Receivable, Contract } from '@/types/fleet'
import { Link } from 'react-router-dom'

export default function WeeklyAgenda() {
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0)
  const [receivables, setReceivables] = useState<Receivable[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [loading, setLoading] = useState(true)
  const [, startTransition] = useTransition()

  // Calcular datas da semana com base no offset
  const getWeekRange = (offset: number) => {
    const now = new Date()
    const currentDay = now.getDay() // 0 = Domingo, 1 = Segunda...
    // Segunda-feira da semana
    const monday = new Date(now)
    const diff = (currentDay === 0 ? -6 : 1) - currentDay
    monday.setDate(now.getDate() + diff + offset * 7)
    monday.setHours(0, 0, 0, 0)

    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 6)
    sunday.setHours(23, 59, 59, 999)

    return { monday, sunday }
  }

  const { monday, sunday } = getWeekRange(currentWeekOffset)
  const startStr = monday.toISOString().slice(0, 10)
  const endStr = sunday.toISOString().slice(0, 10)

  useEffect(() => {
    document.title = 'Agenda Semanal | Gestão de Locação de Veículos'
    const loadData = async () => {
      setLoading(true)
      try {
        const [rec, ctr] = await Promise.all([fleetApi.listReceivables(), fleetApi.listContracts()])
        startTransition(() => {
          setReceivables(rec)
          setContracts(ctr)
        })
      } catch (err) {
        console.error('Erro ao carregar dados da agenda semanal:', err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  // Filtrar parcelas da semana exibida
  const weekReceivables = receivables.filter((r) => r.due_date >= startStr && r.due_date <= endStr)

  // Vencimentos por dia da semana (Segunda a Domingo)
  const daysOfWeek = Array.from({ length: 7 }).map((_, index) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + index)
    const dateStr = d.toISOString().slice(0, 10)
    const dayReceivables = weekReceivables.filter((r) => r.due_date === dateStr)
    const dayContractsEnd = contracts.filter((c) => c.end_date === dateStr && c.status === 'ativo')

    const dayName = d.toLocaleDateString('pt-BR', { weekday: 'short' })
    const dayNumber = d.getDate()
    const month = d.toLocaleDateString('pt-BR', { month: 'short' })

    return {
      date: dateStr,
      dayName,
      dayNumber,
      month,
      receivables: dayReceivables,
      expiringContracts: dayContractsEnd,
      isToday: dateStr === new Date().toISOString().slice(0, 10),
    }
  })

  // Totais da semana
  const totalWeekExpected = weekReceivables.reduce(
    (acc, r) => acc + r.base_amount_cents + (r.interest_cents || 0) - (r.discount_cents || 0),
    0,
  )
  const totalWeekReceived = weekReceivables.reduce((acc, r) => acc + r.received_cents, 0)
  const totalWeekPending = totalWeekExpected - totalWeekReceived

  return (
    <div className="space-y-6">
      {/* Top Header com navegação de semanas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-6 h-6 text-blue-700" />
            Agenda Semanal de Operações
          </h1>
          <p className="text-sm text-slate-500">
            Acompanhamento diário de vencimentos de aluguel e encerramento de contratos
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentWeekOffset((prev) => prev - 1)}
            aria-label="Semana anterior"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Semana anterior
          </Button>

          <Button
            variant={currentWeekOffset === 0 ? 'default' : 'secondary'}
            size="sm"
            onClick={() => setCurrentWeekOffset(0)}
          >
            Semana Atual
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentWeekOffset((prev) => prev + 1)}
            aria-label="Próxima semana"
          >
            Próxima semana
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>

      {/* Intervalo exibido e Indicadores da Semana */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="md:col-span-1 border-blue-200 bg-blue-50/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold uppercase text-blue-900">
              Período da Semana
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-bold text-blue-950">
              {formatDateBR(startStr)} até {formatDateBR(endStr)}
            </p>
            <p className="text-xs text-blue-700 mt-1">
              {weekReceivables.length} recebimento(s) agendado(s)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">Total Previsto</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {formatCurrencyBRL(totalWeekExpected)}
            </p>
            <p className="text-xs text-slate-500 mt-1">Valor base + acréscimos</p>
          </CardContent>
        </Card>

        <Card className="border-emerald-200/60 bg-emerald-50/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-emerald-800">Já Recebido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-emerald-700">
              {formatCurrencyBRL(totalWeekReceived)}
            </p>
            <p className="text-xs text-emerald-600 mt-1">Quitados ou parciais</p>
          </CardContent>
        </Card>

        <Card className="border-amber-200/60 bg-amber-50/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-amber-800">Saldo a Receber</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-amber-700">
              {formatCurrencyBRL(totalWeekPending)}
            </p>
            <p className="text-xs text-amber-600 mt-1">Aguardando liquidação</p>
          </CardContent>
        </Card>
      </div>

      {/* Grade Diária da Semana (Segunda a Domingo) */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
        {daysOfWeek.map((day) => (
          <div
            key={day.date}
            className={`border rounded-xl p-3 flex flex-col min-h-[360px] ${
              day.isToday
                ? 'border-blue-500 bg-blue-50/30 dark:bg-blue-950/20 shadow-sm'
                : 'border-slate-200 bg-white dark:bg-slate-900'
            }`}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 mb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {day.dayName}
                </p>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {day.dayNumber} {day.month}
                </p>
              </div>
              {day.isToday && <Badge className="bg-blue-600 text-[10px] px-1.5 py-0">Hoje</Badge>}
            </div>

            {/* Itens do dia */}
            <div className="flex-1 space-y-2 overflow-y-auto">
              {day.receivables.length === 0 && day.expiringContracts.length === 0 && (
                <div className="text-center py-8 text-xs text-slate-400">
                  Nenhum evento neste dia
                </div>
              )}

              {/* Recebíveis do dia */}
              {day.receivables.map((r) => {
                const isPaid = r.status === 'pago'
                const isPartial = r.status === 'parcial'
                const clientName = r.expand?.contract?.expand?.client?.full_name || 'Cliente'
                const vehiclePlate = r.expand?.contract?.expand?.vehicle?.plate || 'Veículo'

                return (
                  <div
                    key={r.id}
                    className={`p-2 rounded-lg border text-xs space-y-1 ${
                      isPaid
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : isPartial
                          ? 'border-blue-200 bg-blue-50 text-blue-900'
                          : 'border-slate-200 bg-slate-50 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span className="truncate max-w-[110px]" title={clientName}>
                        {clientName}
                      </span>
                      <span className="font-mono">{formatCurrencyBRL(r.base_amount_cents)}</span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-mono font-medium">{vehiclePlate}</span>
                      <Badge
                        variant="outline"
                        className={`text-[9px] px-1 py-0 ${
                          isPaid
                            ? 'border-emerald-500 text-emerald-700 bg-white'
                            : isPartial
                              ? 'border-blue-500 text-blue-700 bg-white'
                              : 'border-slate-400 text-slate-600 bg-white'
                        }`}
                      >
                        {isPaid ? 'Pago' : isPartial ? 'Parcial' : 'Aguardando'}
                      </Badge>
                    </div>
                  </div>
                )
              })}

              {/* Contratos com encerramento neste dia */}
              {day.expiringContracts.map((c) => (
                <div
                  key={c.id}
                  className="p-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-950 text-xs space-y-1"
                >
                  <div className="flex items-center gap-1 font-semibold text-amber-800">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span className="truncate">Término de contrato</span>
                  </div>
                  <p className="text-[11px] truncate">{c.contract_number}</p>
                </div>
              ))}
            </div>

            <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 text-center">
              <Button asChild variant="ghost" size="sm" className="h-7 text-[11px] w-full">
                <Link to="/recebimentos">Ver no painel &rarr;</Link>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
