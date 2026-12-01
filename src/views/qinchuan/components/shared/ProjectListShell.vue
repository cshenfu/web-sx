<template>
  <aside v-if="visible" class="project-list-shell" :class="panelClass">
    <slot name="header" />
    <slot name="filters" />
    <div v-loading="loading" class="project-list-shell__body">
      <article
        v-for="item in list"
        :key="item.id"
        class="project-list-shell__card"
        :class="{ 'is-active': item.id === selectedId }"
        @click="emit('select', item)"
      >
        <slot name="card" :item="item" />
      </article>
      <div v-if="!loading && !list.length" class="project-list-shell__empty">
        {{ emptyText }}
      </div>
    </div>
    <slot name="footer" />
  </aside>
</template>

<script setup>
defineProps({
  visible: { type: Boolean, default: true },
  list: { type: Array, default: () => [] },
  selectedId: { type: [String, Number], default: null },
  loading: { type: Boolean, default: false },
  emptyText: { type: String, default: '暂无项目' },
  panelClass: { type: [String, Array, Object], default: '' },
})
const emit = defineEmits(['select'])
</script>

<style scoped>
.project-list-shell {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: #243447;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.78), rgba(229, 241, 252, 0.72));
  border: 1px solid rgba(255, 255, 255, 0.72);
  border-radius: 8px;
  box-shadow: 0 10px 30px rgba(34, 57, 86, 0.14), inset 0 0 0 1px rgba(255, 255, 255, 0.22);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}
.project-list-shell__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 8px 12px;
  background: transparent;
}
.project-list-shell__card {
  padding: 10px 12px;
  margin-bottom: 8px;
  background: rgba(255, 255, 255, 0.46);
  border: 1px solid rgba(255, 255, 255, 0.52);
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
}
.project-list-shell__card:hover {
  background: rgba(255, 255, 255, 0.76);
  border-color: rgba(148, 180, 215, 0.52);
}
.project-list-shell__card.is-active {
  background: rgba(219, 234, 254, 0.76);
  border-color: rgba(37, 99, 235, 0.52);
  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.08);
}
.project-list-shell__empty {
  padding: 32px 12px;
  color: #8190a3;
  font-size: 12px;
  text-align: center;
}
</style>
