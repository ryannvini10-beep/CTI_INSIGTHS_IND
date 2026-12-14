<template>
  <div class="min-h-screen bg-[#F3F4F6] px-5 py-7 lg:px-9">
    <!-- CABEÇALHO -->
    <header class="mb-7 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-[#0F172A]">
          Painel de Métricas da Planilha
        </h1>
        <p class="mt-1 text-sm text-slate-500">
          Visão geral dos dados validados importados pelo sistema
        </p>
      </div>

      <div class="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm">
        {{ uploadStore.selectedFile ? uploadStore.selectedFileName : 'Nenhum arquivo carregado' }}
      </div>
    </header>

    <!-- INDICADORES -->
    <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <article
        v-for="kpi in indicadores"
        :key="kpi.titulo"
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
      >
        <div class="flex items-center justify-between gap-2">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {{ kpi.titulo }}
          </p>

          <span
            class="flex h-9 w-9 items-center justify-center rounded-lg"
            :class="kpi.fundo"
          >
            <span class="text-lg font-bold" :class="kpi.cor">
              {{ kpi.icone }}
            </span>
          </span>
        </div>

        <p class="mt-4 text-3xl font-bold tracking-tight text-[#0F172A]">
          {{ kpi.valor }}
        </p>

        <p class="mt-2 text-xs" :class="kpi.cor">
          {{ kpi.descricao }}
        </p>
      </article>
    </section>

    <!-- 💡 SEÇÃO DE INSIGHTS E ANÁLISE AUTOMÁTICA (PYTHON / ETL) -->
    <section v-if="uploadStore.validationResult?.insights?.length > 0 || uploadStore.validationResult?.frases?.length > 0" class="mt-6 rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50/50 via-white to-blue-50/50 p-6 shadow-sm">
      <div class="flex items-center gap-3 mb-4">
        <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 font-bold">
          ✦
        </span>
        <div>
          <h2 class="font-bold text-[#0F172A]">Insights e Análise Inteligente do Lote</h2>
          <p class="text-xs text-slate-500">Resumos analíticos gerados automaticamente pelo processamento em Python</p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div 
          v-for="(insight, index) in (uploadStore.validationResult?.insights || uploadStore.validationResult?.frases)" 
          :key="index"
          class="bg-white/80 backdrop-blur p-3.5 rounded-lg border border-indigo-50 shadow-sm flex items-start gap-2.5 text-sm text-slate-700"
        >
          <span class="text-indigo-500 font-bold mt-0.5">•</span>
          <span>{{ insight }}</span>
        </div>
      </div>
    </section>

    <!-- GRÁFICOS PRINCIPAIS -->
    <section class="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-3">
      <!-- BARRAS -->
      <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
        <div class="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="font-bold text-[#0F172A]">
              Registros analisados
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              Comparação entre registros válidos e inválidos da planilha
            </p>
          </div>
        </div>

        <div class="h-[300px]">
          <Bar
            :data="dadosRegistros"
            :options="opcoesBarras"
          />
        </div>
      </article>

      <!-- ROSCA (Status dos Erros e Avisos) -->
      <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="mb-5">
          <h2 class="font-bold text-[#0F172A]">
            Status do processamento
          </h2>
          <p class="mt-1 text-xs text-slate-500">
            Métricas de erros e avisos encontrados
          </p>
        </div>

        <div class="h-[250px]">
          <Doughnut
            :data="dadosStatus"
            :options="opcoesRosca"
          />
        </div>

        <div class="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div class="flex items-center gap-2">
            <span class="h-2.5 w-2.5 rounded-full bg-[#14B8A6]"></span>
            <span class="text-slate-600">Válidos</span>
          </div>

          <div class="flex items-center gap-2">
            <span class="h-2.5 w-2.5 rounded-full bg-[#F59E0B]"></span>
            <span class="text-slate-600">Avisos</span>
          </div>

          <div class="flex items-center gap-2">
            <span class="h-2.5 w-2.5 rounded-full bg-[#EF4444]"></span>
            <span class="text-slate-600">Erros</span>
          </div>
        </div>
      </article>
    </section>

    <!-- QUALIDADE -->
    <section class="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
      <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3">
        <h2 class="font-bold text-[#0F172A]">
          Qualidade dos dados importados
        </h2>
        <p class="mt-1 text-xs text-slate-500">
          Percentual de aproveitamento do arquivo enviado
        </p>

        <div class="mt-7 space-y-6">
          <div>
            <div class="mb-2 flex justify-between text-sm">
              <span class="text-slate-600">Registros válidos</span>
              <strong class="text-[#14B8A6]">
                {{ qualidade.validos }}%
              </strong>
            </div>

            <div class="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                class="h-full rounded-full bg-[#14B8A6] transition-all duration-500"
                :style="{ width: `${qualidade.validos}%` }"
              ></div>
            </div>
          </div>

          <div>
            <div class="mb-2 flex justify-between text-sm">
              <span class="text-slate-600">Registros com erros/inválidos</span>
              <strong class="text-red-500">
                {{ qualidade.invalidos }}%
              </strong>
            </div>

            <div class="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                class="h-full rounded-full bg-red-400 transition-all duration-500"
                :style="{ width: `${qualidade.invalidos}%` }"
              ></div>
            </div>
          </div>
        </div>
      </article>
    </section>

    <!-- DEBUG DOS ERROS ENCONTRADOS -->
    <section v-if="uploadStore.validationResult?.erros?.length > 0" class="mt-5 rounded-xl border border-red-200 bg-red-50 p-5 shadow-sm">
      <h2 class="font-bold text-red-700">Detalhes dos Erros Encontrados na Planilha</h2>
      <p class="text-xs text-red-500 mb-3">Estes são os motivos pelos quais o validador marcou registros como inválidos:</p>
      
      <ul class="max-h-60 overflow-y-auto space-y-2 text-xs text-red-800">
        <li v-for="(err, index) in uploadStore.validationResult.erros" :key="index" class="bg-white p-2.5 rounded border border-red-100 shadow-sm flex flex-col gap-1">
          <div>
            <strong>Linha {{ err.linha }}</strong> | Campo: <span class="underline font-semibold">{{ err.campo }}</span> | Código: <code class="bg-red-50 px-1 py-0.5 rounded text-red-600">{{ err.codigo }}</code>
          </div>
          <div>Mensagem: {{ err.mensagem }} <span v-if="err.valor" class="text-slate-400">| Valor enviado: "{{ err.valor }}"</span></div>
        </li>
      </ul>
    </section>

    <!-- RODAPÉ -->
    <footer class="mt-7 border-t border-slate-200 pt-4">
      <p class="text-xs text-slate-400">
        InsightBase · Painel analítico conectado à validação do Pinia Store
      </p>
    </footer>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Filler
} from 'chart.js'

import { Bar, Doughnut } from 'vue-chartjs'
import { useUploadStore } from '../stores/uploadStore.js'

ChartJS.register(
  Title,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Filler
)

const uploadStore = useUploadStore()

const resultado = computed(() => uploadStore.validationResult || {
  totalLinhas: 0,
  totalValidos: 0,
  totalInvalidos: 0,
  totalErros: 0,
  totalAvisos: 0
})

const indicadores = computed(() => {
  const total = resultado.value.totalLinhas
  const validos = resultado.value.totalValidos
  const invalidos = resultado.value.totalInvalidos
  
  const taxa = total > 0 ? Math.round((validos / total) * 100) : 0

  return [
    {
      titulo: 'Total de linhas',
      valor: total.toLocaleString('pt-BR'),
      descricao: 'Linhas lidas no arquivo',
      icone: '▤',
      cor: 'text-[#2563EB]',
      fundo: 'bg-blue-50'
    },
    {
      titulo: 'Registros válidos',
      valor: validos.toLocaleString('pt-BR'),
      descricao: `${taxa}% do total`,
      icone: '✓',
      cor: 'text-[#14B8A6]',
      fundo: 'bg-teal-50'
    },
    {
      titulo: 'Registros inválidos',
      valor: invalidos.toLocaleString('pt-BR'),
      descricao: 'Com falhas estruturais/regras',
      icone: '!',
      cor: 'text-red-500',
      fundo: 'bg-red-50'
    },
    {
      titulo: 'Avisos encontrados',
      valor: resultado.value.totalAvisos.toLocaleString('pt-BR'),
      descricao: 'Ex: Códigos duplicados',
      icone: '⚠',
      cor: 'text-[#F59E0B]',
      fundo: 'bg-amber-50'
    }
  ]
})

const qualidade = computed(() => {
  const total = resultado.value.totalLinhas
  const validos = resultado.value.totalValidos
  const percValidos = total > 0 ? Math.round((validos / total) * 100) : 0

  return {
    validos: percValidos,
    invalidos: 100 - percValidos
  }
})

const dadosRegistros = computed(() => ({
  labels: ['Métricas do Arquivo Importado'],
  datasets: [
    {
      label: 'Válidos',
      data: [resultado.value.totalValidos],
      backgroundColor: '#14B8A6',
      borderRadius: 5,
      maxBarThickness: 40
    },
    {
      label: 'Inválidos',
      data: [resultado.value.totalInvalidos],
      backgroundColor: '#F87171',
      borderRadius: 5,
      maxBarThickness: 40
    }
  ]
}))

const dadosStatus = computed(() => ({
  labels: ['Válidos', 'Avisos', 'Erros'],
  datasets: [
    {
      data: [
        resultado.value.totalValidos,
        resultado.value.totalAvisos,
        resultado.value.totalErros
      ],
      backgroundColor: ['#14B8A6', '#F59E0B', '#EF4444'],
      borderColor: '#FFFFFF',
      borderWidth: 3,
      hoverOffset: 8
    }
  ]
}))

const opcoesBarras = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom' },
    tooltip: { enabled: true }
  },
  scales: {
    x: { grid: { display: false } },
    y: { beginAtZero: true, grid: { color: '#E2E8F0' } }
  }
}

const opcoesRosca = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '68%',
  plugins: { legend: { display: false } }
}
</script>