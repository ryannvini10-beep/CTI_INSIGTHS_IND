<template>
  <div class="min-h-screen bg-[#F3F4F6] px-5 py-7 lg:px-9">
    <CarteiraClientes :registros="uploadStore.validationResult?.registrosValidos || []" />
  </div>
</template>

<script setup>
import CarteiraClientes from '../components/CarteiraClientes.vue'
import { useUploadStore } from '../stores/uploadStore.js'

const uploadStore = useUploadStore()
</script>