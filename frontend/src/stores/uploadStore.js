import { defineStore } from 'pinia'
import * as XLSX from 'xlsx'

const MAX_SIZE = 20 * 1024 * 1024

function readRows(buffer, extension) {
  const workbook = XLSX.read(buffer, {
    type: 'array',
    cellDates: true
  })

  if (!workbook.SheetNames.length) {
    throw new Error('O arquivo não possui nenhuma planilha.')
  }

  const sheetName = workbook.SheetNames[0]
  const worksheet = workbook.Sheets[sheetName]

  return XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    defval: '',
    raw: true,
    blankrows: false
  })
}

export const useUploadStore = defineStore('upload', {
  state: () => ({
    selectedFile: null,
    error: '',
    history: [],
    validationResult: null,
    maxSize: MAX_SIZE,
    allowedExtensions: ['xlsx', 'csv']
  }),

  getters: {
    hasFile: state => state.selectedFile !== null,

    selectedFileName: state => state.selectedFile?.name || '',

    selectedFileSize: state => state.selectedFile?.size || 0,

    totalFiles: state => state.history.length
  },

  actions: {
    async validateFile(file) {
      this.error = ''
      this.validationResult = null
      this.selectedFile = null

      if (!file) {
        this.error = 'Nenhum arquivo foi selecionado.'
        return false
      }

      const extension = file.name
        .split('.')
        .pop()
        .toLowerCase()

      if (!this.allowedExtensions.includes(extension)) {
        this.error = 'Selecione um arquivo .XLSX ou .CSV.'
        return false
      }

      if (file.size > this.maxSize) {
        this.error = 'O arquivo ultrapassa o limite de 20 MB.'
        return false
      }

      if (file.size === 0) {
        this.error = 'O arquivo está vazio.'
        return false
      }

      const entry = {
        id: `${Date.now()}-${Math.random()}`,
        name: file.name,
        date: new Date().toLocaleString('pt-BR'),
        rows: 0,
        errors: 0,
        warnings: 0,
        validRows: 0,
        invalidRows: 0,
        status: 'PROCESSANDO'
      }

      this.selectedFile = file
      this.history.unshift(entry)

      try {
        const buffer = await file.arrayBuffer()
        const rows = readRows(buffer, extension)

        if (!rows.length || rows.length < 2) {
          throw new Error('A planilha está vazia ou contém apenas o cabeçalho.')
        }

        const headers = rows[0].map(h => String(h).trim())
        const dataRows = rows.slice(1)

        // Converte as linhas brutas em objetos mapeados pelo cabeçalho
        const parsedRecords = dataRows.map((row, index) => {
          const record = { linha: index + 2 }
          headers.forEach((header, colIndex) => {
            const cleanKey = header
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .toLowerCase()
              .replace(/\s+/g, '_')
            
            record[cleanKey] = row[colIndex] ?? ''
          })
          return record
        }).filter(record => Object.values(record).some(val => val !== ''))

        // Sem validações restritivas: 100% dos registros são considerados válidos
        const totalLinhas = parsedRecords.length

        this.validationResult = {
          status: 'NORMALIZADO',
          totalLinhas,
          totalValidos: totalLinhas,
          totalInvalidos: 0,
          totalErros: 0,
          totalAvisos: 0,
          erros: [],
          avisos: [],
          registrosValidos: parsedRecords,
          registrosInvalidos: [],
          preview: parsedRecords.slice(0, 100),
          arquivo: file.name
        }

        const historyEntry = this.history.find(item => item.id === entry.id)
        if (historyEntry) {
          historyEntry.rows = totalLinhas
          historyEntry.errors = 0
          historyEntry.warnings = 0
          historyEntry.validRows = totalLinhas
          historyEntry.invalidRows = 0
          historyEntry.status = 'NORMALIZADO'
        }

        return true
      } catch (error) {
        console.error('Erro ao ler a planilha:', error)

        const historyEntry = this.history.find(item => item.id === entry.id)
        if (historyEntry) {
          historyEntry.status = 'ERRO_SCHEMA'
          historyEntry.errors = 1
        }

        this.validationResult = {
          status: 'ERRO_SCHEMA',
          totalLinhas: 0,
          totalValidos: 0,
          totalInvalidos: 0,
          totalErros: 1,
          totalAvisos: 0,
          erros: [{ linha: 1, campo: 'planilha', codigo: 'ERRO_LEITURA', mensagem: 'Não foi possível ler o arquivo. Confira se está íntegro.' }],
          avisos: [],
          registrosValidos: [],
          registrosInvalidos: [],
          preview: [],
          arquivo: file.name
        }

        this.error = 'Não foi possível ler o arquivo selecionado.'
        return false
      }
    },

    removeHistory(id) {
      this.history = this.history.filter(item => item.id !== id)
    },

    clearError() {
      this.error = ''
    },

    clearSelectedFile() {
      this.selectedFile = null
      this.validationResult = null
    },

    clearHistory() {
      this.history = []
    }
  }
})