<script setup>
defineProps({
  blocks: { type: Array, required: true },
})
</script>

<template>
  <div class="chronicle-prose">
    <template v-for="(block, blockIndex) in blocks" :key="blockIndex">
      <blockquote v-if="block.type === 'verse'">
        <p v-for="(line, lineIndex) in block.paragraphs" :key="lineIndex">{{ line }}</p>
      </blockquote>
      <template v-else>
        <p v-for="(paragraph, paragraphIndex) in block.paragraphs" :key="paragraphIndex">{{ paragraph }}</p>
      </template>
    </template>
  </div>
</template>
