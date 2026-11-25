export type UserRole = 'administrador' | 'financeiro' | 'operacional'

export interface UserRecord {
  id: string
  email: string
  name: string
  role: UserRole
  active: boolean
  avatar?: string
  created: string
  updated: string
}

export interface FinancialAccount {
  id: string
  name: string
  type: 'banco' | 'dinheiro'
  active: boolean
  created: string
  updated: string
}

export type VehicleStatus =
  | 'disponivel'
  | 'alugado'
  | 'manutencao'
  | 'inativo'
  | 'reservado'
  | 'vendido'

export interface Vehicle {
  id: string
  brand: string
  model: string
  year: number
  plate: string
  renavam?: string
  chassis?: string
  color: string
  daily_rate_cents: number
  acquisition_value_cents: number
  insurance_cents?: number
  financing_cents?: number
  odometer_km: number
  status: VehicleStatus
  photos?: string[]
  documents?: string[]
  notes?: string
  created_by?: string
  created: string
  updated: string
}

export type ClientStatus = 'ativo' | 'bloqueado' | 'inativo'

export interface Client {
  id: string
  full_name: string
  cpf: string
  rg?: string
  cnh?: string
  cnh_expiry?: string
  phone: string
  email?: string
  address?: string
  references_notes?: string
  notes?: string
  documents?: string[]
  status: ClientStatus
  created_by?: string
  created: string
  updated: string
}

export type ContractFrequency = 'semanal' | 'quinzenal' | 'mensal'
export type ContractStatus = 'ativo' | 'encerrado' | 'cancelado'

export interface Contract {
  id: string
  contract_number: string
  client: string
  vehicle: string
  start_date: string
  end_date: string
  first_due_date: string
  frequency: ContractFrequency
  installment_count: number
  installment_value_cents: number
  total_value_cents: number
  security_deposit_cents?: number
  mileage_limit_km?: number
  excess_km_rate_cents?: number
  status: ContractStatus
  terms?: string
  closed_at?: string
  created_by?: string
  created: string
  updated: string
  expand?: {
    client?: Client
    vehicle?: Vehicle
  }
}

export type ReceivableStatus = 'aguardando' | 'parcial' | 'pago' | 'cancelado'

export interface Receivable {
  id: string
  contract: string
  due_date: string
  installment_number: number
  base_amount_cents: number
  discount_cents?: number
  interest_cents?: number
  penalty_cents?: number
  received_cents: number
  status: ReceivableStatus
  notes?: string
  created_by?: string
  created: string
  updated: string
  expand?: {
    contract?: Contract & {
      expand?: {
        client?: Client
        vehicle?: Vehicle
      }
    }
  }
}

export type PaymentMethod = 'pix' | 'dinheiro' | 'transferencia' | 'boleto' | 'cartao'

export interface Payment {
  id: string
  receivable: string
  amount_cents: number
  method: PaymentMethod
  paid_on: string
  receipt_number: string
  notes?: string
  created_by?: string
  created: string
  updated: string
  expand?: {
    receivable?: Receivable
  }
}

export type FinancialNature = 'entrada' | 'saida'
export type FinancialCategory =
  | 'locacao'
  | 'quilometragem_excedente'
  | 'juros_multas_contratuais'
  | 'outras_receitas'
  | 'seguro'
  | 'manutencao'
  | 'pneus'
  | 'ipva'
  | 'licenciamento'
  | 'financiamento'
  | 'impostos'
  | 'rastreamento'
  | 'despesas_administrativas'
  | 'outras_despesas'

export interface FinancialEntry {
  id: string
  entry_date: string
  nature: FinancialNature
  category: FinancialCategory
  amount_cents: number
  description: string
  account?: string
  vehicle?: string
  client?: string
  contract?: string
  payment?: string
  automatic?: boolean
  created_by?: string
  created: string
  updated: string
  expand?: {
    account?: FinancialAccount
    vehicle?: Vehicle
    client?: Client
    contract?: Contract
    payment?: Payment
  }
}

export interface SecurityDeposit {
  id: string
  contract: string
  movement_date: string
  type: 'recebimento' | 'devolucao' | 'retencao'
  amount_cents: number
  method: PaymentMethod
  notes?: string
  proof?: string
  created_by?: string
  created: string
  updated: string
  expand?: {
    contract?: Contract & {
      expand?: {
        client?: Client
        vehicle?: Vehicle
      }
    }
  }
}

export type FuelLevel = 'reserva' | '1/4' | '1/2' | '3/4' | 'cheio'

export interface Inspection {
  id: string
  contract: string
  vehicle: string
  client: string
  type: 'entrega' | 'devolucao'
  inspection_date: string
  odometer_km: number
  fuel_level: FuelLevel
  damages?: string
  accessories?: string
  photos?: string[]
  client_confirmed: boolean
  created_by?: string
  created: string
  updated: string
  expand?: {
    contract?: Contract
    vehicle?: Vehicle
    client?: Client
  }
}

export interface Maintenance {
  id: string
  vehicle: string
  service_type: string
  description: string
  provider: string
  service_date: string
  amount_cents: number
  next_service_date?: string
  next_odometer_km?: number
  status: 'agendada' | 'concluida' | 'cancelada'
  financial_entry?: string
  created_by?: string
  created: string
  updated: string
  expand?: {
    vehicle?: Vehicle
  }
}

export interface Fine {
  id: string
  vehicle: string
  contract?: string
  suggested_client?: string
  assigned_client?: string
  infraction: string
  infraction_date: string
  due_date?: string
  amount_cents: number
  status: 'pendente' | 'confirmada' | 'paga' | 'contestada'
  admin_confirmed: boolean
  created_by?: string
  confirmed_by?: string
  created: string
  updated: string
  expand?: {
    vehicle?: Vehicle
    contract?: Contract
    suggested_client?: Client
    assigned_client?: Client
  }
}

export interface ContractEvent {
  id: string
  contract: string
  action: 'criado' | 'renovado' | 'encerrado' | 'cancelado'
  details?: string
  responsible?: string
  created: string
  updated: string
  expand?: {
    responsible?: UserRecord
  }
}
