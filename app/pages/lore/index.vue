<script setup>
const route = useRoute()
const thread = computed(() => ['single', 'double'].includes(route.query.thread) ? route.query.thread : 'weave')

useHead({
  title: 'Lore — мир Эноа · TKK.club',
  meta: [{
    name: 'description',
    content: 'Самостоятельный раздел истории, географии, фракций и понятий мира Эноа.',
  }],
})
</script>

<template>
  <HubPage initial-system="lore" :sync-query="false">
    <template #lore="{ pendingRoute, previousRoute, navigate, motion }">
      <LoreInnerWeave
        branch-layout
        :pending-route="pendingRoute"
        :previous-route="previousRoute"
        :motion="motion"
        :thread="thread"
        @navigate="navigate"
      />
    </template>
  </HubPage>
</template>
