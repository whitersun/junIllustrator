<script setup lang="ts">
import type { brushPath } from '@/editor/brushes'
defineProps<{ path: ReturnType<typeof brushPath> }>()
</script>

<template>
    <path :d="path.d" :transform="'matrix(' + path.transform.join(' ') + ')'" :fill="path.fill ?? 'none'"
        :stroke="path.stroke ?? 'none'" :stroke-width="path.strokeWidth" :opacity="path.opacity"
        stroke-linejoin="round" stroke-linecap="round" />
</template>
